import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminStats,
  CertificateStatus,
  CertificateTemplateSettings,
  EmailLogEntry,
  ParticipantRecord,
  PublicVerificationResult,
} from '../src/types.ts';

interface AdminCredential {
  salt: string;
  passwordHash: string;
  claimedAt: string;
}

interface DatabaseSchema {
  version: number;
  template: CertificateTemplateSettings;
  adminAuth: AdminCredential | null;
  participants: ParticipantRecord[];
  emailLogs: EmailLogEntry[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

export const DEFAULT_TEMPLATE: CertificateTemplateSettings = {
  facultyName: 'คณะนิเทศศาสตร์',
  universityName: 'จุฬาลงกรณ์มหาวิทยาลัย',
  certificateHeading: 'เกียรติบัตร',
  introText: 'ขอมอบเกียรติบัตรฉบับนี้ไว้เพื่อแสดงว่า',
  participationText: 'ได้เข้าร่วมการฝึกอบรมเชิงปฏิบัติการ',
  eventTitleLine1: 'การพัฒนาทักษะการปฏิบัติงานและการบริหารจัดการ',
  eventTitleLine2: 'การเงินผ่านระบบปฏิบัติการเบิกจ่ายอิเล็กทรอนิกส์',
  eventSubtitle: '(CU E-Payment Mastery for Supporting Staff)',
  dateAndVenue: 'เมื่อวันพฤหัสบดีที่ 29 ตุลาคม พ.ศ. 2569 ณ คณะนิเทศศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย',
  signerName: 'รองศาสตราจารย์ ดร.ปรีดา อัครจันทโชติ',
  signerTitle: 'คณบดีคณะนิเทศศาสตร์',
  letterSpacedTitle: true,
};

function generateVerificationCode(certNo: string): string {
  const cleanNo = certNo.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || '001';
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CU-EP-2569-${cleanNo}-${suffix}`;
}

function createInitialDatabase(): DatabaseSchema {
  const now = new Date().toISOString();
  const sampleParticipants: ParticipantRecord[] = [
    {
      id: crypto.randomUUID(),
      certificateNumber: '001',
      verificationCode: 'CU-EP-2569-001-A4F9',
      recipientName: 'นายธนกร ศิริวัฒน์',
      email: 'thanakorn.s@chula.ac.th',
      department: 'ฝ่ายบริหารงานทั่วไป',
      eventTitleLine1: DEFAULT_TEMPLATE.eventTitleLine1,
      eventTitleLine2: DEFAULT_TEMPLATE.eventTitleLine2,
      eventSubtitle: DEFAULT_TEMPLATE.eventSubtitle,
      dateAndVenue: DEFAULT_TEMPLATE.dateAndVenue,
      signerName: DEFAULT_TEMPLATE.signerName,
      signerTitle: DEFAULT_TEMPLATE.signerTitle,
      status: 'issued',
      emailStatus: 'sent',
      emailSentAt: now,
      emailLastNote: 'ส่งอีเมลตัวอย่างเรียบร้อย',
      issuedAt: now,
      verifyCount: 3,
      lastVerifiedAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      certificateNumber: '002',
      verificationCode: 'CU-EP-2569-002-C8B2',
      recipientName: 'นางสาววัชราภรณ์ วีระบุรุษ',
      email: 'watcharaporn.w@chula.ac.th',
      department: 'ฝ่ายการเงินและบัญชี',
      eventTitleLine1: DEFAULT_TEMPLATE.eventTitleLine1,
      eventTitleLine2: DEFAULT_TEMPLATE.eventTitleLine2,
      eventSubtitle: DEFAULT_TEMPLATE.eventSubtitle,
      dateAndVenue: DEFAULT_TEMPLATE.dateAndVenue,
      signerName: DEFAULT_TEMPLATE.signerName,
      signerTitle: DEFAULT_TEMPLATE.signerTitle,
      status: 'issued',
      emailStatus: 'sent',
      emailSentAt: now,
      emailLastNote: 'ส่งอีเมลตัวอย่างเรียบร้อย',
      issuedAt: now,
      verifyCount: 5,
      lastVerifiedAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      certificateNumber: '003',
      verificationCode: 'CU-EP-2569-003-E1D7',
      recipientName: 'นางสาวพิมพ์ชนก รัตนมณี',
      email: 'pimchanok.r@chula.ac.th',
      department: 'ฝ่ายพัสดุและจัดซื้อ',
      eventTitleLine1: DEFAULT_TEMPLATE.eventTitleLine1,
      eventTitleLine2: DEFAULT_TEMPLATE.eventTitleLine2,
      eventSubtitle: DEFAULT_TEMPLATE.eventSubtitle,
      dateAndVenue: DEFAULT_TEMPLATE.dateAndVenue,
      signerName: DEFAULT_TEMPLATE.signerName,
      signerTitle: DEFAULT_TEMPLATE.signerTitle,
      status: 'issued',
      emailStatus: 'pending',
      emailSentAt: null,
      emailLastNote: null,
      issuedAt: now,
      verifyCount: 1,
      lastVerifiedAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      certificateNumber: '004',
      verificationCode: 'CU-EP-2569-004-9K3M',
      recipientName: 'นายกิตติภพ อุดมสุข',
      email: 'kittipop.u@chula.ac.th',
      department: 'ฝ่ายแผนงานและงบประมาณ',
      eventTitleLine1: DEFAULT_TEMPLATE.eventTitleLine1,
      eventTitleLine2: DEFAULT_TEMPLATE.eventTitleLine2,
      eventSubtitle: DEFAULT_TEMPLATE.eventSubtitle,
      dateAndVenue: DEFAULT_TEMPLATE.dateAndVenue,
      signerName: DEFAULT_TEMPLATE.signerName,
      signerTitle: DEFAULT_TEMPLATE.signerTitle,
      status: 'issued',
      emailStatus: 'pending',
      emailSentAt: null,
      emailLastNote: null,
      issuedAt: now,
      verifyCount: 0,
      lastVerifiedAt: null,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      certificateNumber: '005',
      verificationCode: 'CU-EP-2569-005-R6P4',
      recipientName: 'นางสุภาพร เจริญผล',
      email: 'supaporn.c@chula.ac.th',
      department: 'ฝ่ายวิชาการ',
      eventTitleLine1: DEFAULT_TEMPLATE.eventTitleLine1,
      eventTitleLine2: DEFAULT_TEMPLATE.eventTitleLine2,
      eventSubtitle: DEFAULT_TEMPLATE.eventSubtitle,
      dateAndVenue: DEFAULT_TEMPLATE.dateAndVenue,
      signerName: DEFAULT_TEMPLATE.signerName,
      signerTitle: DEFAULT_TEMPLATE.signerTitle,
      status: 'revoked',
      emailStatus: 'pending',
      emailSentAt: null,
      emailLastNote: 'เพิกถอนใบรับรองเนื่องจากออกซ้ำ',
      issuedAt: now,
      verifyCount: 2,
      lastVerifiedAt: now,
      updatedAt: now,
    },
  ];

  return {
    version: 1,
    template: { ...DEFAULT_TEMPLATE },
    adminAuth: null,
    participants: sampleParticipants,
    emailLogs: [],
  };
}

let writeQueue: Promise<void> = Promise.resolve();

function ensureDatabaseFile(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDatabase();
    const tmpPath = `${DB_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(initial, null, 2), 'utf8');
    fs.renameSync(tmpPath, DB_FILE);
    return initial;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  return JSON.parse(raw) as DatabaseSchema;
}

function readDb(): DatabaseSchema {
  return ensureDatabaseFile();
}

function writeDb(db: DatabaseSchema): Promise<void> {
  writeQueue = writeQueue.then(() => {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpPath, DB_FILE);
  });
  return writeQueue;
}

export function getTemplate(): CertificateTemplateSettings {
  return readDb().template;
}

export async function updateTemplate(
  patch: Partial<CertificateTemplateSettings>
): Promise<CertificateTemplateSettings> {
  const db = readDb();
  db.template = {
    ...db.template,
    ...patch,
  };
  await writeDb(db);
  return db.template;
}

export function getAdminAuth(): AdminCredential | null {
  return readDb().adminAuth;
}

export async function setAdminAuth(password: string): Promise<void> {
  const db = readDb();
  if (db.adminAuth) {
    throw new Error('Admin password has already been claimed.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  db.adminAuth = {
    salt,
    passwordHash: hash,
    claimedAt: new Date().toISOString(),
  };
  await writeDb(db);
}

export function verifyStoredAdminPassword(password: string): boolean {
  const cred = readDb().adminAuth;
  if (!cred) return false;
  const candidate = crypto.scryptSync(password, cred.salt, 64);
  const stored = Buffer.from(cred.passwordHash, 'hex');
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

export function listParticipants(): ParticipantRecord[] {
  return readDb().participants;
}

export function getParticipantById(id: string): ParticipantRecord | undefined {
  return readDb().participants.find((p) => p.id === id);
}

export function getNextCertificateNumber(existing: ParticipantRecord[]): string {
  let maxNum = 0;
  for (const p of existing) {
    const parsed = parseInt(p.certificateNumber.replace(/\D/g, ''), 10);
    if (!Number.isNaN(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return String(maxNum + 1).padStart(3, '0');
}

export async function createParticipant(input: {
  recipientName: string;
  email: string;
  department?: string;
  certificateNumber?: string;
  eventTitleLine1?: string;
  eventTitleLine2?: string;
  eventSubtitle?: string;
  dateAndVenue?: string;
  signerName?: string;
  signerTitle?: string;
}): Promise<ParticipantRecord> {
  const db = readDb();
  const now = new Date().toISOString();
  const certNo =
    input.certificateNumber && input.certificateNumber.trim().length > 0
      ? input.certificateNumber.trim()
      : getNextCertificateNumber(db.participants);

  const record: ParticipantRecord = {
    id: crypto.randomUUID(),
    certificateNumber: certNo,
    verificationCode: generateVerificationCode(certNo),
    recipientName: input.recipientName.trim(),
    email: input.email.trim().toLowerCase(),
    department: (input.department ?? '').trim(),
    eventTitleLine1: (input.eventTitleLine1 ?? db.template.eventTitleLine1).trim(),
    eventTitleLine2: (input.eventTitleLine2 ?? db.template.eventTitleLine2).trim(),
    eventSubtitle: (input.eventSubtitle ?? db.template.eventSubtitle).trim(),
    dateAndVenue: (input.dateAndVenue ?? db.template.dateAndVenue).trim(),
    signerName: (input.signerName ?? db.template.signerName).trim(),
    signerTitle: (input.signerTitle ?? db.template.signerTitle).trim(),
    status: 'issued',
    emailStatus: 'pending',
    emailSentAt: null,
    emailLastNote: null,
    issuedAt: now,
    verifyCount: 0,
    lastVerifiedAt: null,
    updatedAt: now,
  };

  db.participants.unshift(record);
  await writeDb(db);
  return record;
}

export async function bulkImportParticipants(
  rows: Array<{ recipientName: string; email: string; department?: string; certificateNumber?: string }>
): Promise<ParticipantRecord[]> {
  const db = readDb();
  const now = new Date().toISOString();
  const created: ParticipantRecord[] = [];

  for (const row of rows) {
    const certNo =
      row.certificateNumber && row.certificateNumber.trim().length > 0
        ? row.certificateNumber.trim()
        : getNextCertificateNumber([...db.participants, ...created]);
    const record: ParticipantRecord = {
      id: crypto.randomUUID(),
      certificateNumber: certNo,
      verificationCode: generateVerificationCode(certNo),
      recipientName: row.recipientName.trim(),
      email: row.email.trim().toLowerCase(),
      department: (row.department ?? '').trim(),
      eventTitleLine1: db.template.eventTitleLine1,
      eventTitleLine2: db.template.eventTitleLine2,
      eventSubtitle: db.template.eventSubtitle,
      dateAndVenue: db.template.dateAndVenue,
      signerName: db.template.signerName,
      signerTitle: db.template.signerTitle,
      status: 'issued',
      emailStatus: 'pending',
      emailSentAt: null,
      emailLastNote: null,
      issuedAt: now,
      verifyCount: 0,
      lastVerifiedAt: null,
      updatedAt: now,
    };
    created.push(record);
  }

  db.participants = [...created.reverse(), ...db.participants];
  await writeDb(db);
  return created;
}

export async function updateParticipant(
  id: string,
  patch: Partial<{
    recipientName: string;
    email: string;
    department: string;
    certificateNumber: string;
    eventTitleLine1: string;
    eventTitleLine2: string;
    eventSubtitle: string;
    dateAndVenue: string;
    signerName: string;
    signerTitle: string;
    status: CertificateStatus;
    emailStatus: ParticipantRecord['emailStatus'];
    emailSentAt: string | null;
    emailLastNote: string | null;
  }>
): Promise<ParticipantRecord | null> {
  const db = readDb();
  const index = db.participants.findIndex((p) => p.id === id);
  if (index === -1) return null;

  const existing = db.participants[index];
  db.participants[index] = {
    ...existing,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await writeDb(db);
  return db.participants[index];
}

export async function deleteParticipant(id: string): Promise<boolean> {
  const db = readDb();
  const before = db.participants.length;
  db.participants = db.participants.filter((p) => p.id !== id);
  if (db.participants.length === before) return false;
  await writeDb(db);
  return true;
}

export async function addEmailLog(entry: Omit<EmailLogEntry, 'id' | 'createdAt'>): Promise<EmailLogEntry> {
  const db = readDb();
  const full: EmailLogEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  db.emailLogs.unshift(full);
  if (db.emailLogs.length > 200) {
    db.emailLogs = db.emailLogs.slice(0, 200);
  }
  await writeDb(db);
  return full;
}

export function listEmailLogs(): EmailLogEntry[] {
  return readDb().emailLogs;
}

export async function verifyCertificateCode(codeOrNumber: string): Promise<PublicVerificationResult | null> {
  const needle = codeOrNumber.trim().toLowerCase();
  if (!needle) return null;

  const db = readDb();
  const index = db.participants.findIndex(
    (p) =>
      p.verificationCode.toLowerCase() === needle ||
      p.certificateNumber.toLowerCase() === needle
  );
  if (index === -1) return null;

  const target = db.participants[index];
  const now = new Date().toISOString();
  target.verifyCount = (target.verifyCount || 0) + 1;
  target.lastVerifiedAt = now;
  await writeDb(db);

  return {
    found: true,
    valid: target.status === 'issued',
    certificateNumber: target.certificateNumber,
    verificationCode: target.verificationCode,
    recipientName: target.recipientName,
    department: target.department,
    eventTitleLine1: target.eventTitleLine1,
    eventTitleLine2: target.eventTitleLine2,
    eventSubtitle: target.eventSubtitle,
    dateAndVenue: target.dateAndVenue,
    signerName: target.signerName,
    signerTitle: target.signerTitle,
    status: target.status,
    issuedAt: target.issuedAt,
    verifyCount: target.verifyCount,
    lastVerifiedAt: target.lastVerifiedAt,
  };
}

export function getAdminStats(): AdminStats {
  const participants = readDb().participants;
  const issuedCount = participants.filter((p) => p.status === 'issued').length;
  const revokedCount = participants.filter((p) => p.status === 'revoked').length;
  const emailsSentCount = participants.filter((p) => p.emailStatus === 'sent').length;
  const emailsPendingCount = participants.filter(
    (p) => p.emailStatus === 'pending' || p.emailStatus === 'eml_ready'
  ).length;
  const totalVerifications = participants.reduce((acc, p) => acc + (p.verifyCount || 0), 0);

  const recentVerifications = [...participants]
    .filter((p) => p.lastVerifiedAt)
    .sort((a, b) => (b.lastVerifiedAt ?? '').localeCompare(a.lastVerifiedAt ?? ''))
    .slice(0, 6)
    .map((p) => ({
      recipientName: p.recipientName,
      certificateNumber: p.certificateNumber,
      verificationCode: p.verificationCode,
      lastVerifiedAt: p.lastVerifiedAt as string,
      verifyCount: p.verifyCount,
    }));

  return {
    totalParticipants: participants.length,
    issuedCount,
    revokedCount,
    emailsSentCount,
    emailsPendingCount,
    totalVerifications,
    recentVerifications,
  };
}
