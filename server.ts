import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { Request } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  addEmailLog,
  bulkImportParticipants,
  createParticipant,
  deleteParticipant,
  getAdminStats,
  getParticipantById,
  getTemplate,
  listEmailLogs,
  listParticipants,
  updateParticipant,
  updateTemplate,
  verifyCertificateCode,
} from './server/store.ts';
import {
  buildEmlDocument,
  dispatchCertificateEmail,
  isSmtpConfigured,
} from './server/mailer.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200;
}

function getAppOrigin(req: Request): string {
  if (process.env.APP_URL && /^https?:\/\//.test(process.env.APP_URL)) {
    return process.env.APP_URL;
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Template defaults
  app.get('/api/template', (_req, res) => {
    res.json(getTemplate());
  });

  // Public QR verification endpoint (NO PII exposed)
  app.get('/api/verify/:code', async (req, res) => {
    const rawCode = String(req.params.code || '').trim();
    if (!rawCode || rawCode.length > 100) {
      res.status(400).json({ error: 'รหัสตรวจสอบไม่ถูกต้อง' });
      return;
    }
    const result = await verifyCertificateCode(rawCode);
    if (!result) {
      res.status(404).json({
        found: false,
        valid: false,
        error: 'ไม่พบข้อมูลประกาศนียบัตรนี้ในระบบ',
      });
      return;
    }
    res.json(result);
  });

  // System capabilities status (no secrets exposed)
  app.get('/api/auth/status', (_req, res) => {
    res.json({
      needsClaim: false,
      hasEnvPasscode: false,
      smtpConfigured: isSmtpConfigured(),
      authenticated: true,
    });
  });

  // Update certificate template defaults
  app.put('/api/template', async (req, res) => {
    const body = req.body ?? {};
    const strField = (val: unknown, fallback?: string): string | undefined => {
      if (typeof val !== 'string') return fallback;
      return val.trim().slice(0, 300);
    };
    const updated = await updateTemplate({
      facultyName: strField(body.facultyName),
      universityName: strField(body.universityName),
      certificateHeading: strField(body.certificateHeading),
      introText: strField(body.introText),
      participationText: strField(body.participationText),
      eventTitleLine1: strField(body.eventTitleLine1),
      eventTitleLine2: strField(body.eventTitleLine2),
      eventSubtitle: strField(body.eventSubtitle),
      dateAndVenue: strField(body.dateAndVenue),
      signerName: strField(body.signerName),
      signerTitle: strField(body.signerTitle),
      letterSpacedTitle:
        typeof body.letterSpacedTitle === 'boolean' ? body.letterSpacedTitle : undefined,
    });
    res.json(updated);
  });

  // Dashboard stats
  app.get('/api/stats', (_req, res) => {
    res.json(getAdminStats());
  });

  // List all participants
  app.get('/api/participants', (_req, res) => {
    res.json(listParticipants());
  });

  // Create participant (optionally auto-send email)
  app.post('/api/participants', async (req, res) => {
    const body = req.body ?? {};
    const recipientName = typeof body.recipientName === 'string' ? body.recipientName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';

    if (!recipientName || recipientName.length > 200) {
      res.status(400).json({ error: 'กรุณาระบุชื่อ-นามสกุลผู้รับประกาศนียบัตร' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'รูปแบบอีเมลไม่ถูกต้อง' });
      return;
    }

    const record = await createParticipant({
      recipientName,
      email,
      department: typeof body.department === 'string' ? body.department.slice(0, 150) : '',
      certificateNumber:
        typeof body.certificateNumber === 'string' ? body.certificateNumber.slice(0, 40) : '',
      eventTitleLine1:
        typeof body.eventTitleLine1 === 'string' ? body.eventTitleLine1.slice(0, 300) : undefined,
      eventTitleLine2:
        typeof body.eventTitleLine2 === 'string' ? body.eventTitleLine2.slice(0, 300) : undefined,
      eventSubtitle:
        typeof body.eventSubtitle === 'string' ? body.eventSubtitle.slice(0, 300) : undefined,
      dateAndVenue:
        typeof body.dateAndVenue === 'string' ? body.dateAndVenue.slice(0, 300) : undefined,
      signerName:
        typeof body.signerName === 'string' ? body.signerName.slice(0, 200) : undefined,
      signerTitle:
        typeof body.signerTitle === 'string' ? body.signerTitle.slice(0, 200) : undefined,
    });

    if (body.autoSendEmail === true) {
      try {
        const origin = getAppOrigin(req);
        const result = await dispatchCertificateEmail(record, origin);
        const updated = await updateParticipant(record.id, {
          emailStatus: result.sent ? 'sent' : 'eml_ready',
          emailSentAt: result.sent ? new Date().toISOString() : null,
          emailLastNote: result.message,
        });
        await addEmailLog({
          participantId: record.id,
          recipientName: record.recipientName,
          recipientEmail: record.email,
          certificateNumber: record.certificateNumber,
          deliveryMode: result.mode,
          status: result.sent ? 'sent' : 'queued_eml',
          message: result.message,
        });
        res.status(201).json(updated || record);
        return;
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'ส่งอีเมลไม่สำเร็จ';
        const updated = await updateParticipant(record.id, {
          emailStatus: 'failed',
          emailLastNote: errMsg,
        });
        await addEmailLog({
          participantId: record.id,
          recipientName: record.recipientName,
          recipientEmail: record.email,
          certificateNumber: record.certificateNumber,
          deliveryMode: 'smtp',
          status: 'failed',
          message: errMsg,
        });
        res.status(201).json(updated || record);
        return;
      }
    }

    res.status(201).json(record);
  });

  // Bulk import participants
  app.post('/api/participants/import', async (req, res) => {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (rows.length === 0 || rows.length > 200) {
      res.status(400).json({ error: 'กรุณาส่งรายชื่อผู้เข้าร่วม 1–200 รายการ' });
      return;
    }

    const validRows: Array<{
      recipientName: string;
      email: string;
      department?: string;
      certificateNumber?: string;
    }> = [];

    for (const row of rows) {
      const name = typeof row?.recipientName === 'string' ? row.recipientName.trim() : '';
      const email = typeof row?.email === 'string' ? row.email.trim() : '';
      if (name && name.length <= 200 && isValidEmail(email)) {
        validRows.push({
          recipientName: name,
          email,
          department: typeof row?.department === 'string' ? row.department.slice(0, 150) : '',
          certificateNumber:
            typeof row?.certificateNumber === 'string' ? row.certificateNumber.slice(0, 40) : '',
        });
      }
    }

    if (validRows.length === 0) {
      res.status(400).json({ error: 'ไม่พบรายชื่อและอีเมลที่รูปแบบถูกต้อง' });
      return;
    }

    const created = await bulkImportParticipants(validRows);
    res.status(201).json({ imported: created.length, items: created });
  });

  // Update participant
  app.patch('/api/participants/:id', async (req, res) => {
    const id = String(req.params.id || '');
    const body = req.body ?? {};
    const patch: Parameters<typeof updateParticipant>[1] = {};

    if (typeof body.recipientName === 'string' && body.recipientName.trim()) {
      patch.recipientName = body.recipientName.trim().slice(0, 200);
    }
    if (typeof body.email === 'string') {
      if (!isValidEmail(body.email.trim())) {
        res.status(400).json({ error: 'รูปแบบอีเมลไม่ถูกต้อง' });
        return;
      }
      patch.email = body.email.trim().toLowerCase();
    }
    if (typeof body.department === 'string') {
      patch.department = body.department.trim().slice(0, 150);
    }
    if (typeof body.certificateNumber === 'string' && body.certificateNumber.trim()) {
      patch.certificateNumber = body.certificateNumber.trim().slice(0, 40);
    }
    if (body.status === 'issued' || body.status === 'revoked') {
      patch.status = body.status;
    }

    const updated = await updateParticipant(id, patch);
    if (!updated) {
      res.status(404).json({ error: 'ไม่พบข้อมูลผู้เข้าร่วม' });
      return;
    }
    res.json(updated);
  });

  // Delete participant
  app.delete('/api/participants/:id', async (req, res) => {
    const ok = await deleteParticipant(String(req.params.id || ''));
    if (!ok) {
      res.status(404).json({ error: 'ไม่พบข้อมูลผู้เข้าร่วม' });
      return;
    }
    res.json({ deleted: true });
  });

  // Send email to single participant
  app.post('/api/email/send', async (req, res) => {
    const participantId = typeof req.body?.participantId === 'string' ? req.body.participantId : '';
    const participant = getParticipantById(participantId);
    if (!participant) {
      res.status(404).json({ error: 'ไม่พบข้อมูลผู้เข้าร่วม' });
      return;
    }
    const origin = getAppOrigin(req);
    try {
      const result = await dispatchCertificateEmail(participant, origin);
      const updated = await updateParticipant(participant.id, {
        emailStatus: result.sent ? 'sent' : 'eml_ready',
        emailSentAt: result.sent ? new Date().toISOString() : null,
        emailLastNote: result.message,
      });
      await addEmailLog({
        participantId: participant.id,
        recipientName: participant.recipientName,
        recipientEmail: participant.email,
        certificateNumber: participant.certificateNumber,
        deliveryMode: result.mode,
        status: result.sent ? 'sent' : 'queued_eml',
        message: result.message,
      });
      res.json({ ok: true, mode: result.mode, message: result.message, participant: updated });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'ส่งอีเมลไม่สำเร็จ';
      await updateParticipant(participant.id, {
        emailStatus: 'failed',
        emailLastNote: errMsg,
      });
      await addEmailLog({
        participantId: participant.id,
        recipientName: participant.recipientName,
        recipientEmail: participant.email,
        certificateNumber: participant.certificateNumber,
        deliveryMode: 'smtp',
        status: 'failed',
        message: errMsg,
      });
      res.status(500).json({ error: errMsg });
    }
  });

  // Batch send emails to pending / specified participants
  app.post('/api/email/send-batch', async (req, res) => {
    const ids: string[] = Array.isArray(req.body?.participantIds)
      ? req.body.participantIds.filter((x: unknown) => typeof x === 'string')
      : [];
    const all = listParticipants();
    const targets =
      ids.length > 0
        ? all.filter((p) => ids.includes(p.id) && p.status === 'issued')
        : all.filter((p) => p.status === 'issued' && p.emailStatus !== 'sent');

    if (targets.length === 0) {
      res.status(400).json({ error: 'ไม่มีรายการที่รอส่งอีเมล' });
      return;
    }

    const origin = getAppOrigin(req);
    let sentCount = 0;
    let emlCount = 0;
    let failedCount = 0;

    for (const participant of targets) {
      try {
        const result = await dispatchCertificateEmail(participant, origin);
        if (result.sent) sentCount += 1;
        else emlCount += 1;

        await updateParticipant(participant.id, {
          emailStatus: result.sent ? 'sent' : 'eml_ready',
          emailSentAt: result.sent ? new Date().toISOString() : null,
          emailLastNote: result.message,
        });
        await addEmailLog({
          participantId: participant.id,
          recipientName: participant.recipientName,
          recipientEmail: participant.email,
          certificateNumber: participant.certificateNumber,
          deliveryMode: result.mode,
          status: result.sent ? 'sent' : 'queued_eml',
          message: result.message,
        });
      } catch (err) {
        failedCount += 1;
        const errMsg = err instanceof Error ? err.message : 'ส่งอีเมลไม่สำเร็จ';
        await updateParticipant(participant.id, {
          emailStatus: 'failed',
          emailLastNote: errMsg,
        });
        await addEmailLog({
          participantId: participant.id,
          recipientName: participant.recipientName,
          recipientEmail: participant.email,
          certificateNumber: participant.certificateNumber,
          deliveryMode: 'smtp',
          status: 'failed',
          message: errMsg,
        });
      }
    }

    res.json({
      total: targets.length,
      sentCount,
      emlCount,
      failedCount,
      smtpConfigured: isSmtpConfigured(),
    });
  });

  // Download .eml draft for any participant
  app.get('/api/email/eml/:id', (req, res) => {
    const participant = getParticipantById(String(req.params.id || ''));
    if (!participant) {
      res.status(404).json({ error: 'ไม่พบข้อมูลผู้เข้าร่วม' });
      return;
    }
    const eml = buildEmlDocument(participant, getAppOrigin(req));
    const safeFilename = participant.certificateNumber.replace(/[^a-zA-Z0-9_-]/g, '') || 'certificate';
    res.setHeader('Content-Type', 'message/rfc822; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="certificate-${safeFilename}.eml"`
    );
    res.send(eml);
  });

  // Email dispatch logs
  app.get('/api/email/logs', (_req, res) => {
    res.json(listEmailLogs());
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
