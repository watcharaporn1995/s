export interface CertificateTemplateSettings {
  facultyName: string;
  universityName: string;
  certificateHeading: string;
  introText: string;
  participationText: string;
  eventTitleLine1: string;
  eventTitleLine2: string;
  eventSubtitle: string;
  dateAndVenue: string;
  signerName: string;
  signerTitle: string;
  letterSpacedTitle: boolean;
}

export type CertificateStatus = 'issued' | 'revoked';
export type EmailDeliveryStatus = 'pending' | 'sent' | 'eml_ready' | 'failed';

export interface ParticipantRecord {
  id: string;
  certificateNumber: string;
  verificationCode: string;
  recipientName: string;
  email: string;
  department: string;
  eventTitleLine1: string;
  eventTitleLine2: string;
  eventSubtitle: string;
  dateAndVenue: string;
  signerName: string;
  signerTitle: string;
  status: CertificateStatus;
  emailStatus: EmailDeliveryStatus;
  emailSentAt: string | null;
  emailLastNote: string | null;
  issuedAt: string;
  verifyCount: number;
  lastVerifiedAt: string | null;
  updatedAt: string;
}

export interface EmailLogEntry {
  id: string;
  participantId: string;
  recipientName: string;
  recipientEmail: string;
  certificateNumber: string;
  deliveryMode: 'smtp' | 'eml_fallback';
  status: 'sent' | 'queued_eml' | 'failed';
  message: string;
  createdAt: string;
}

export interface PublicVerificationResult {
  found: boolean;
  valid: boolean;
  certificateNumber: string;
  verificationCode: string;
  recipientName: string;
  department: string;
  eventTitleLine1: string;
  eventTitleLine2: string;
  eventSubtitle: string;
  dateAndVenue: string;
  signerName: string;
  signerTitle: string;
  status: CertificateStatus;
  issuedAt: string;
  verifyCount: number;
  lastVerifiedAt: string | null;
}

export interface AdminStats {
  totalParticipants: number;
  issuedCount: number;
  revokedCount: number;
  emailsSentCount: number;
  emailsPendingCount: number;
  totalVerifications: number;
  recentVerifications: Array<{
    recipientName: string;
    certificateNumber: string;
    verificationCode: string;
    lastVerifiedAt: string;
    verifyCount: number;
  }>;
}

export interface AuthStatusResponse {
  needsClaim: boolean;
  hasEnvPasscode: boolean;
  smtpConfigured: boolean;
  authenticated: boolean;
}
