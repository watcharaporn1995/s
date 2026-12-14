import { useCallback, useEffect, useState } from 'react';
import { Award, LayoutDashboard, QrCode } from 'lucide-react';
import type {
  AdminStats,
  AuthStatusResponse,
  CertificateTemplateSettings,
  EmailLogEntry,
  ParticipantRecord,
} from './types';
import { CertificateStudio } from './components/CertificateStudio';
import { QrVerifyPanel } from './components/QrVerifyPanel';
import { AdminDashboard } from './components/AdminDashboard';

type AppTab = 'studio' | 'verify' | 'admin';

const FALLBACK_TEMPLATE: CertificateTemplateSettings = {
  facultyName: 'คณะนิเทศศาสตร์',
  universityName: 'จุฬาลงกรณ์มหาวิทยาลัย',
  certificateHeading: 'เกียรติบัตร',
  introText: 'ขอมอบเกียรติบัตรฉบับนี้ไว้เพื่อแสดงว่า',
  participationText: 'ได้เข้าร่วมการฝึกอบรมเชิงปฏิบัติการ',
  eventTitleLine1: 'การพัฒนาทักษะการปฏิบัติงานและการบริหารจัดการ',
  eventTitleLine2: 'การเงินผ่านระบบปฏิบัติการเบิกจ่ายอิเล็กทรอนิกส์',
  eventSubtitle: '(CU E-Payment Mastery for Supporting Staff)',
  dateAndVenue:
    'เมื่อวันพฤหัสบดีที่ 29 ตุลาคม พ.ศ. 2569 ณ คณะนิเทศศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย',
  signerName: 'รองศาสตราจารย์ ดร.ปรีดา อัครจันทโชติ',
  signerTitle: 'คณบดีคณะนิเทศศาสตร์',
  letterSpacedTitle: true,
};

export default function App() {
  const initialVerifyParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('verify') || ''
      : '';

  const [activeTab, setActiveTab] = useState<AppTab>(
    initialVerifyParam ? 'verify' : 'studio'
  );
  const [verifyCode, setVerifyCode] = useState(initialVerifyParam);

  const [template, setTemplate] =
    useState<CertificateTemplateSettings>(FALLBACK_TEMPLATE);
  const [smtpConfigured, setSmtpConfigured] = useState(false);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [participants, setParticipants] = useState<ParticipantRecord[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLogEntry[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  const [selectedParticipant, setSelectedParticipant] =
    useState<ParticipantRecord | null>(null);

  const loadAllData = useCallback(async () => {
    setLoadingAdminData(true);
    try {
      const [tplRes, authRes, statsRes, partRes, logsRes] = await Promise.all([
        fetch('/api/template'),
        fetch('/api/auth/status'),
        fetch('/api/stats'),
        fetch('/api/participants'),
        fetch('/api/email/logs'),
      ]);
      if (tplRes.ok) {
        setTemplate((await tplRes.json()) as CertificateTemplateSettings);
      }
      if (authRes.ok) {
        const authData = (await authRes.json()) as AuthStatusResponse;
        setSmtpConfigured(Boolean(authData.smtpConfigured));
      }
      if (statsRes.ok) setStats((await statsRes.json()) as AdminStats);
      if (partRes.ok)
        setParticipants((await partRes.json()) as ParticipantRecord[]);
      if (logsRes.ok) setEmailLogs((await logsRes.json()) as EmailLogEntry[]);
    } finally {
      setLoadingAdminData(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleSaveParticipantFromStudio = async (payload: {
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
    autoSendEmail: boolean;
  }): Promise<ParticipantRecord | null> => {
    const res = await fetch('/api/participants', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'ไม่สามารถบันทึกข้อมูลได้');
    }
    await loadAllData();
    return data as ParticipantRecord;
  };

  const handleUpdateTemplate = async (next: CertificateTemplateSettings) => {
    const res = await fetch('/api/template', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(next),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'บันทึกแม่แบบไม่สำเร็จ');
    }
    setTemplate(data as CertificateTemplateSettings);
  };

  const handleNavigateToVerify = (code: string) => {
    setVerifyCode(code);
    setActiveTab('verify');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('verify', code);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handlePreviewParticipant = (p: ParticipantRecord) => {
    setSelectedParticipant(p);
    setActiveTab('studio');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9FB] text-[#2A1924]">
      {/* Desktop & Mobile Top Navigation Bar (Strict 3-zone contract) */}
      <header className="no-print sticky top-0 z-30 bg-[#FFFDFE]/92 backdrop-blur-md border-b border-[#F2D8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('studio');
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-[#2A1924] whitespace-nowrap shrink-0"
          >
            CU Certify Studio
          </a>

          {/* Zone 2: Clean text navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#705363]">
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'studio'
                  ? 'text-[#2A1924] underline underline-offset-8 decoration-2 decoration-[#C74B7A]'
                  : 'hover:text-[#2A1924]'
              }`}
            >
              สร้างและดาวน์โหลด
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('verify')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'verify'
                  ? 'text-[#2A1924] underline underline-offset-8 decoration-2 decoration-[#C74B7A]'
                  : 'hover:text-[#2A1924]'
              }`}
            >
              ตรวจสอบ QR Code
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'admin'
                  ? 'text-[#2A1924] underline underline-offset-8 decoration-2 decoration-[#C74B7A]'
                  : 'hover:text-[#2A1924]'
              }`}
            >
              แดชบอร์ดจัดการ
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C74B7A] hover:bg-[#B23B68] text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              แดชบอร์ด
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-10">
        {activeTab === 'studio' && (
          <CertificateStudio
            template={template}
            selectedParticipant={selectedParticipant}
            onSaveParticipant={handleSaveParticipantFromStudio}
            onNavigateToVerify={handleNavigateToVerify}
          />
        )}

        {activeTab === 'verify' && (
          <QrVerifyPanel initialCode={verifyCode} template={template} />
        )}

        {activeTab === 'admin' && (
          <AdminDashboard
            smtpConfigured={smtpConfigured}
            stats={stats}
            participants={participants}
            emailLogs={emailLogs}
            template={template}
            loadingData={loadingAdminData}
            onRefresh={loadAllData}
            onPreviewParticipant={handlePreviewParticipant}
            onNavigateToVerify={handleNavigateToVerify}
            onUpdateTemplate={handleUpdateTemplate}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone Ergonomics, <= 15% mobile height) */}
      <nav
        aria-label="เมนูหลักบนมือถือ"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFDFE]/95 backdrop-blur-md border-t border-[#F2D8E4] pb-safe"
      >
        <div className="grid grid-cols-3 h-16 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === 'studio' ? 'text-[#C74B7A]' : 'text-[#7A5D6C]'
            }`}
          >
            <Award className="w-5 h-5" />
            <span className="text-[11px] font-medium">สร้าง & โหลด</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('verify')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === 'verify' ? 'text-[#C74B7A]' : 'text-[#7A5D6C]'
            }`}
          >
            <QrCode className="w-5 h-5" />
            <span className="text-[11px] font-medium">ตรวจ QR Code</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === 'admin' ? 'text-[#C74B7A]' : 'text-[#7A5D6C]'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[11px] font-medium">แดชบอร์ด</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
