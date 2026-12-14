import nodemailer from 'nodemailer';
import type { ParticipantRecord } from '../src/types.ts';

function stripHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

export function buildCertificateEmailContent(
  participant: ParticipantRecord,
  appOrigin: string
): { subject: string; text: string; html: string; verifyUrl: string } {
  const safeOrigin = appOrigin.replace(/\/+$/, '');
  const verifyUrl = `${safeOrigin}/?verify=${encodeURIComponent(participant.verificationCode)}`;
  const subject = stripHeaderNewlines(
    `เกียรติบัตรอิเล็กทรอนิกส์ เลขที่ ${participant.certificateNumber} — ${participant.eventSubtitle || participant.eventTitleLine1}`
  );

  const text = [
    `เรียน ${participant.recipientName}`,
    '',
    `คณะนิเทศศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย ขอมอบเกียรติบัตรฉบับนี้ให้แก่ท่าน เพื่อแสดงว่าได้เข้าร่วมการฝึกอบรมเชิงปฏิบัติการ`,
    `${participant.eventTitleLine1} ${participant.eventTitleLine2}`,
    participant.eventSubtitle,
    participant.dateAndVenue,
    '',
    `เลขที่เกียรติบัตร: ${participant.certificateNumber}`,
    `รหัสตรวจสอบความถูกต้อง (Verification Code): ${participant.verificationCode}`,
    `ลิงก์ตรวจสอบและพิมพ์เกียรติบัตรออนไลน์: ${verifyUrl}`,
    '',
    'ขอแสดงความนับถือ',
    participant.signerName,
    participant.signerTitle,
  ].join('\n');

  const html = `<!doctype html>
<html lang="th">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#F7F7FB;font-family:'Noto Sans Thai',sans-serif;color:#1E1D3B;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E6E4F0;border-radius:16px;overflow:hidden;">
    <div style="background:#EEF0FB;padding:24px 28px;border-bottom:1px solid #E6E4F0;">
      <div style="font-size:13px;color:#5B5FC7;font-weight:600;">คณะนิเทศศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย</div>
      <h1 style="margin:6px 0 0;font-size:22px;color:#14123D;">ขอแสดงความยินดีและมอบเกียรติบัตรออนไลน์</h1>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 14px;font-size:15px;">เรียน <strong>${escapeHtml(participant.recipientName)}</strong></p>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.7;color:#474663;">
        คณะนิเทศศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย ขอมอบเกียรติบัตรฉบับนี้เพื่อแสดงว่าท่านได้เข้าร่วมการฝึกอบรมเชิงปฏิบัติการ
      </p>
      <div style="background:#FAF9FE;border:1px solid #E6E4F0;border-radius:12px;padding:16px 18px;margin-bottom:20px;">
        <div style="font-size:15px;font-weight:600;color:#14123D;">${escapeHtml(participant.eventTitleLine1)} ${escapeHtml(participant.eventTitleLine2)}</div>
        <div style="font-size:13px;color:#5B5FC7;margin-top:4px;">${escapeHtml(participant.eventSubtitle)}</div>
        <div style="font-size:12px;color:#686784;margin-top:8px;">${escapeHtml(participant.dateAndVenue)}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:22px;">
        <tr>
          <td style="padding:8px 0;color:#686784;border-bottom:1px solid #F0EFF7;">เลขที่เกียรติบัตร</td>
          <td style="padding:8px 0;text-align:right;font-weight:600;border-bottom:1px solid #F0EFF7;">${escapeHtml(participant.certificateNumber)}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#686784;">รหัสตรวจสอบ QR / Verification</td>
          <td style="padding:8px 0;text-align:right;font-family:monospace;font-weight:600;color:#5B5FC7;">${escapeHtml(participant.verificationCode)}</td>
        </tr>
      </table>
      <div style="text-align:center;margin:24px 0 8px;">
        <a href="${escapeHtml(verifyUrl)}" style="display:inline-block;background:#5B5FC7;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:10px;font-size:14px;font-weight:600;">
          ตรวจสอบความถูกต้องและเปิดดูเกียรติบัตร
        </a>
      </div>
    </div>
    <div style="background:#FAFBFD;padding:16px 28px;border-top:1px solid #E6E4F0;font-size:12px;color:#686784;">
      ${escapeHtml(participant.signerName)} · ${escapeHtml(participant.signerTitle)}
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html, verifyUrl };
}

export function buildEmlDocument(
  participant: ParticipantRecord,
  appOrigin: string
): string {
  const fromAddr = stripHeaderNewlines(
    process.env.SMTP_FROM || process.env.SMTP_USER || 'certificate@commarts.chula.ac.th'
  );
  const toAddr = stripHeaderNewlines(participant.email);
  const { subject, html } = buildCertificateEmailContent(participant, appOrigin);
  const encodedSubject = `=?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`;

  return [
    `From: ${fromAddr}`,
    `To: ${toAddr}`,
    `Subject: ${encodedSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(html, 'utf8').toString('base64'),
  ].join('\r\n');
}

export async function dispatchCertificateEmail(
  participant: ParticipantRecord,
  appOrigin: string
): Promise<{ mode: 'smtp' | 'eml_fallback'; sent: boolean; message: string }> {
  const { subject, text, html } = buildCertificateEmailContent(participant, appOrigin);

  if (!isSmtpConfigured()) {
    return {
      mode: 'eml_fallback',
      sent: false,
      message: 'ยังไม่ได้ตั้งค่า SMTP ใน Secrets — สร้างไฟล์ .eml พร้อมส่งเรียบร้อย',
    };
  }

  const host = process.env.SMTP_HOST!.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.trim();
  const from = stripHeaderNewlines(process.env.SMTP_FROM || user);

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from,
    to: stripHeaderNewlines(participant.email),
    subject,
    text,
    html,
  });

  return {
    mode: 'smtp',
    sent: true,
    message: `ส่งอีเมลผ่าน SMTP ไปยัง ${participant.email} สำเร็จ`,
  };
}
