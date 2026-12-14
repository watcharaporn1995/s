import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  Download,
  FileDown,
  FileSpreadsheet,
  Mail,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AdminStats,
  CertificateTemplateSettings,
  EmailLogEntry,
  ParticipantRecord,
} from '../types';
import { downloadCertificatePdf } from '../utils/exportCertificate';

interface AdminDashboardProps {
  smtpConfigured: boolean;
  stats: AdminStats | null;
  participants: ParticipantRecord[];
  emailLogs: EmailLogEntry[];
  template: CertificateTemplateSettings;
  loadingData: boolean;
  onRefresh: () => Promise<void>;
  onPreviewParticipant: (p: ParticipantRecord) => void;
  onNavigateToVerify: (code: string) => void;
  onUpdateTemplate: (next: CertificateTemplateSettings) => Promise<void>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  smtpConfigured,
  stats,
  participants,
  emailLogs,
  template,
  loadingData,
  onRefresh,
  onPreviewParticipant,
  onNavigateToVerify,
  onUpdateTemplate,
}) => {

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'issued' | 'pending_email' | 'revoked'
  >('all');
  const [activeSubTab, setActiveSubTab] = useState<
    'participants' | 'email_logs' | 'settings'
  >('participants');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newCertNo, setNewCertNo] = useState('');
  const [newAutoSend, setNewAutoSend] = useState(true);

  const [bulkText, setBulkText] = useState(
    'นางสาวศิริลักษณ์ มั่นคง, sirilak.m@chula.ac.th, ฝ่ายบริหาร\nนายภาคภูมิ ใจดี, pakpoom.j@chula.ac.th, ฝ่ายการเงิน'
  );

  const [templateForm, setTemplateForm] =
    useState<CertificateTemplateSettings>(template);

  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [batchSending, setBatchSending] = useState(false);

  React.useEffect(() => {
    setTemplateForm(template);
  }, [template]);

  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return participants.filter((p) => {
      if (statusFilter === 'issued' && p.status !== 'issued') return false;
      if (statusFilter === 'revoked' && p.status !== 'revoked') return false;
      if (
        statusFilter === 'pending_email' &&
        (p.emailStatus === 'sent' || p.status !== 'issued')
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.recipientName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.certificateNumber.toLowerCase().includes(q) ||
        p.verificationCode.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
      );
    });
  }, [participants, searchQuery, statusFilter]);

  const jsonHeaders = (): Record<string, string> => ({
    'Content-Type': 'application/json',
  });

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMessage(null);
    setBusyId('add');
    try {
      const res = await fetch('/api/participants', {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify({
          recipientName: newName,
          email: newEmail,
          department: newDept,
          certificateNumber: newCertNo,
          autoSendEmail: newAutoSend,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'เพิ่มผู้เข้าร่วมไม่สำเร็จ');
      setNewName('');
      setNewEmail('');
      setNewDept('');
      setNewCertNo('');
      setShowAddModal(false);
      await onRefresh();
      setActionMessage({
        type: 'success',
        text: `เพิ่ม ${data.recipientName} (เลขที่ ${data.certificateNumber}) เรียบร้อยแล้ว`,
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาด',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMessage(null);
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const rows = lines
      .map((line) => {
        const parts = line.split(/[,\t;]+/).map((s) => s.trim());
        return {
          recipientName: parts[0] || '',
          email: parts[1] || '',
          department: parts[2] || '',
          certificateNumber: parts[3] || '',
        };
      })
      .filter((r) => r.recipientName && r.email);

    if (rows.length === 0) {
      setActionMessage({
        type: 'error',
        text: 'กรุณาระบุข้อมูลอย่างน้อย 1 แถวในรูปแบบ: ชื่อ-นามสกุล, อีเมล, สังกัด',
      });
      return;
    }

    setBusyId('import');
    try {
      const res = await fetch('/api/participants/import', {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify({ rows }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'นำเข้าข้อมูลไม่สำเร็จ');
      setShowImportModal(false);
      await onRefresh();
      setActionMessage({
        type: 'success',
        text: `นำเข้าผู้เข้าร่วมสำเร็จ ${data.imported} รายการ พร้อมสร้างรหัส QR อัตโนมัติ`,
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาด',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSendSingleEmail = async (p: ParticipantRecord) => {
    setBusyId(p.id);
    setActionMessage(null);
    try {
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify({ participantId: p.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ส่งอีเมลไม่สำเร็จ');
      await onRefresh();
      setActionMessage({
        type: 'success',
        text: data.message,
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'ส่งอีเมลไม่สำเร็จ',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleBatchSendEmails = async () => {
    setBatchSending(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/email/send-batch', {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ส่งอีเมลแบบกลุ่มไม่สำเร็จ');
      await onRefresh();
      setActionMessage({
        type: 'success',
        text: data.smtpConfigured
          ? `ส่งอีเมลอัตโนมัติสำเร็จ ${data.sentCount} รายการ (ผิดพลาด ${data.failedCount})`
          : `เตรียมไฟล์ .eml พร้อมส่งสำหรับ ${data.emlCount} รายการแล้ว (ตั้งค่า SMTP ใน Secrets เพื่อส่งตรงอัตโนมัติ)`,
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาด',
      });
    } finally {
      setBatchSending(false);
    }
  };

  const handleDownloadEml = async (p: ParticipantRecord) => {
    try {
      const res = await fetch(`/api/email/eml/${encodeURIComponent(p.id)}`);
      if (!res.ok) throw new Error('ไม่สามารถดาวน์โหลดไฟล์ .eml ได้');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `certificate-${p.certificateNumber}.eml`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'ดาวน์โหลดไม่สำเร็จ',
      });
    }
  };

  const handleDownloadParticipantPdf = async (p: ParticipantRecord) => {
    setBusyId(p.id);
    setActionMessage(null);
    try {
      await downloadCertificatePdf({
        facultyName: template.facultyName,
        universityName: template.universityName,
        certificateHeading: template.certificateHeading,
        introText: template.introText,
        participationText: template.participationText,
        recipientName: p.recipientName,
        eventTitleLine1: p.eventTitleLine1,
        eventTitleLine2: p.eventTitleLine2,
        eventSubtitle: p.eventSubtitle,
        dateAndVenue: p.dateAndVenue,
        signerName: p.signerName,
        signerTitle: p.signerTitle,
        certificateNumber: p.certificateNumber,
        verificationCode: p.verificationCode,
        letterSpacedTitle: template.letterSpacedTitle,
        showSignature: true,
        showQrCode: true,
        pastelPinkWatermark: true,
        status: p.status,
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถสร้างไฟล์ PDF ได้',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (p: ParticipantRecord) => {
    setBusyId(p.id);
    try {
      const nextStatus = p.status === 'issued' ? 'revoked' : 'issued';
      const res = await fetch(`/api/participants/${encodeURIComponent(p.id)}`, {
        method: 'PATCH',
        headers: jsonHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('อัปเดตสถานะไม่สำเร็จ');
      await onRefresh();
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาด',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (p: ParticipantRecord) => {
    setBusyId(p.id);
    try {
      const res = await fetch(`/api/participants/${encodeURIComponent(p.id)}`, {
        method: 'DELETE',
        headers: jsonHeaders(),
      });
      if (!res.ok) throw new Error('ลบข้อมูลไม่สำเร็จ');
      await onRefresh();
      setActionMessage({
        type: 'success',
        text: `ลบข้อมูล ${p.recipientName} เรียบร้อยแล้ว`,
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาด',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'CertificateNo',
      'VerificationCode',
      'RecipientName',
      'Email',
      'Department',
      'Status',
      'EmailStatus',
      'VerifyCount',
    ];
    const escapeCsv = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;
    const rows = participants.map((p) =>
      [
        p.certificateNumber,
        p.verificationCode,
        p.recipientName,
        p.email,
        p.department,
        p.status,
        p.emailStatus,
        p.verifyCount,
      ]
        .map(escapeCsv)
        .join(',')
    );
    const bom = '\uFEFF';
    const blob = new Blob([bom + [header.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cu-certificates-participants.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('template');
    setActionMessage(null);
    try {
      await onUpdateTemplate(templateForm);
      setActionMessage({
        type: 'success',
        text: 'บันทึกการตั้งค่าแม่แบบประกาศนียบัตรเรียบร้อยแล้ว',
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'บันทึกการตั้งค่าไม่สำเร็จ',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="no-print space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#2A1924]">
            แดชบอร์ดผู้ดูแลระบบ
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#686784] mt-1">
            <span>จัดการฐานข้อมูลผู้เข้าร่วม</span>
            <span aria-hidden="true">·</span>
            <span>
              สถานะอีเมล:{' '}
              {smtpConfigured
                ? 'เชื่อมต่อ SMTP พร้อมส่งอัตโนมัติ'
                : 'โหมดสร้างไฟล์ .eml (ยังไม่ได้ตั้งค่า SMTP)'}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onRefresh()}
            disabled={loadingData}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#ECCAD9] bg-white hover:bg-[#FFF7FA] text-xs font-medium text-[#3F3D56] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>รีเฟรช</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#F2D8E4] rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-[#686784]">ผู้เข้าร่วมทั้งหมด</div>
          <div className="text-2xl sm:text-3xl font-bold text-[#2A1924] tabular-nums mt-1.5">
            {stats?.totalParticipants ?? participants.length}
          </div>
          <div className="text-xs text-[#5C5A72] mt-1">
            จัดเก็บในฐานข้อมูลระบบ
          </div>
        </div>

        <div className="bg-[#FDF0F5]/60 border border-[#F2D8E4] rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-[#524F8C]">ออกเกียรติบัตรแล้ว</div>
          <div className="text-2xl sm:text-3xl font-bold text-[#2A1924] tabular-nums mt-1.5">
            {stats?.issuedCount ?? 0}
          </div>
          <div className="text-xs text-[#686784] mt-1 tabular-nums">
            เพิกถอน {stats?.revokedCount ?? 0} รายการ
          </div>
        </div>

        <div className="bg-[#EEF9F4]/70 border border-[#D4ECE1] rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-[#1F7A5A]">ส่งอีเมลแล้ว</div>
          <div className="text-2xl sm:text-3xl font-bold text-[#165B43] tabular-nums mt-1.5">
            {stats?.emailsSentCount ?? 0}
          </div>
          <div className="text-xs text-[#2F7D61] mt-1 tabular-nums">
            รอส่ง {stats?.emailsPendingCount ?? 0} รายการ
          </div>
        </div>

        <div className="bg-[#FDF8F6] border border-[#F0E1DC] rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-[#9D536D]">ยอดสแกนตรวจ QR</div>
          <div className="text-2xl sm:text-3xl font-bold text-[#2A1924] tabular-nums mt-1.5">
            {stats?.totalVerifications ?? 0}
          </div>
          <div className="text-xs text-[#7D666E] mt-1">ครั้งที่ตรวจสอบทั้งหมด</div>
        </div>
      </div>

      {actionMessage && (
        <div
          className={`rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            actionMessage.type === 'success'
              ? 'bg-[#EEF9F4] text-[#165B43] border border-[#CDECE0]'
              : 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]'
          }`}
        >
          <span>{actionMessage.text}</span>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            className="text-xs underline cursor-pointer shrink-0"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F2D8E4] pb-3">
        <div className="flex items-center gap-1 p-1 bg-[#FDF0F5] rounded-xl">
          <button
            type="button"
            onClick={() => setActiveSubTab('participants')}
            className={`min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeSubTab === 'participants'
                ? 'bg-white text-[#2A1924] shadow-sm'
                : 'text-[#5C5A72] hover:text-[#2A1924]'
            }`}
          >
            รายชื่อผู้เข้าร่วม ({participants.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('email_logs')}
            className={`min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeSubTab === 'email_logs'
                ? 'bg-white text-[#2A1924] shadow-sm'
                : 'text-[#5C5A72] hover:text-[#2A1924]'
            }`}
          >
            ประวัติส่งอีเมล ({emailLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('settings')}
            className={`min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
              activeSubTab === 'settings'
                ? 'bg-white text-[#2A1924] shadow-sm'
                : 'text-[#5C5A72] hover:text-[#2A1924]'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>แม่แบบ & อีเมล</span>
          </button>
        </div>

        {activeSubTab === 'participants' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#C74B7A] hover:bg-[#B23B68] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มรายชื่อ</span>
            </button>
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#ECCAD9] bg-white hover:bg-[#FFF7FA] text-xs sm:text-sm font-medium text-[#3F3D56] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>นำเข้าหลายคน</span>
            </button>
            <button
              type="button"
              onClick={handleBatchSendEmails}
              disabled={batchSending}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#CDECE0] bg-[#EEF9F4] hover:bg-[#E0F4EB] text-xs sm:text-sm font-medium text-[#165B43] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>
                {batchSending ? 'กำลังส่งอีเมล...' : 'ส่งอีเมลที่รอทั้งหมด'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#ECCAD9] bg-white hover:bg-[#FFF7FA] text-xs sm:text-sm font-medium text-[#3F3D56] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>ส่งออก CSV</span>
            </button>
          </div>
        )}
      </div>

      {/* Participants Tab */}
      {activeSubTab === 'participants' && (
        <div className="space-y-4">
          {/* Search & Segmented Filter */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#76748F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อ อีเมล เลขที่ หรือรหัส QR..."
                className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl border border-[#ECCAD9] bg-white text-sm text-[#2A1924] focus:outline-none focus:ring-2 focus:ring-[#C74B7A]/30"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#FDF0F5] rounded-xl overflow-x-auto">
              {[
                { key: 'all', label: 'ทั้งหมด' },
                { key: 'issued', label: 'ออกแล้ว' },
                { key: 'pending_email', label: 'รอส่งอีเมล' },
                { key: 'revoked', label: 'เพิกถอน' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    setStatusFilter(
                      item.key as 'all' | 'issued' | 'pending_email' | 'revoked'
                    )
                  }
                  className={`min-h-[36px] px-3 py-1 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                    statusFilter === item.key
                      ? 'bg-white text-[#2A1924] shadow-sm'
                      : 'text-[#5C5A72] hover:text-[#2A1924]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white border border-[#F2D8E4] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EFEFF6] bg-[#FFF7FA] text-xs font-semibold text-[#5C5A72]">
                    <th className="py-3 px-4">เลขที่</th>
                    <th className="py-3 px-4">ชื่อ-นามสกุล / สังกัด</th>
                    <th className="py-3 px-4">อีเมล</th>
                    <th className="py-3 px-4">สถานะเอกสาร</th>
                    <th className="py-3 px-4">อีเมล</th>
                    <th className="py-3 px-4 text-right">สแกน QR</th>
                    <th className="py-3 px-4 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EFF7] text-sm">
                  {filteredParticipants.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-sm text-[#686784]"
                      >
                        ไม่พบรายชื่อผู้เข้าร่วมที่ตรงกับเงื่อนไข
                      </td>
                    </tr>
                  ) : (
                    filteredParticipants.map((p) => (
                      <tr
                        key={p.id}
                        className="hover:bg-[#FFF7FA]/70 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono-tabular font-semibold text-[#2A1924]">
                          {p.certificateNumber}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#2A1924]">
                            {p.recipientName}
                          </div>
                          <div className="text-xs text-[#686784] flex items-center gap-1.5 mt-0.5">
                            <span>{p.department || 'ไม่ระบุสังกัด'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">
                              {p.verificationCode}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4A4865]">
                          {p.email}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {p.status === 'issued' ? (
                            <span className="inline-flex items-center gap-1.5 text-[#1F7A5A] font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>ใช้งานได้</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[#DC2626] font-medium">
                              <Ban className="w-3.5 h-3.5" />
                              <span>ถูกเพิกถอน</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {p.emailStatus === 'sent' ? (
                            <span className="inline-flex items-center gap-1 text-[#1F7A5A] font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>ส่งแล้ว</span>
                            </span>
                          ) : p.emailStatus === 'eml_ready' ? (
                            <span className="inline-flex items-center gap-1 text-[#C74B7A] font-medium">
                              <Mail className="w-3.5 h-3.5" />
                              <span>พร้อม .eml</span>
                            </span>
                          ) : p.emailStatus === 'failed' ? (
                            <span className="inline-flex items-center gap-1 text-[#DC2626] font-medium">
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>ส่งไม่สำเร็จ</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#B45309] font-medium">
                              <Clock className="w-3.5 h-3.5" />
                              <span>รอส่ง</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-[#3F3D56]">
                          {p.verifyCount}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleDownloadParticipantPdf(p)}
                              disabled={busyId === p.id}
                              title="ดาวน์โหลดไฟล์ PDF"
                              className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#FDF0F5] hover:bg-[#E7E4F5] text-[#454370] text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onPreviewParticipant(p)}
                              title="เปิดดูและพิมพ์"
                              className="min-h-[36px] px-2.5 py-1.5 rounded-lg hover:bg-[#FDF0F5] text-[#3F3D56] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>พิมพ์</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSendSingleEmail(p)}
                              disabled={busyId === p.id}
                              title="ส่งอีเมลประกาศนียบัตร"
                              className="min-h-[36px] px-2.5 py-1.5 rounded-lg hover:bg-[#EEF9F4] text-[#1F7A5A] text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>ส่งเมล</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadEml(p)}
                              title="ดาวน์โหลดไฟล์อีเมล .eml"
                              className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg hover:bg-[#FDF0F5] text-[#C74B7A] inline-flex items-center justify-center cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigateToVerify(p.verificationCode)}
                              title="หน้าตรวจสอบ QR"
                              className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg hover:bg-[#FDF0F5] text-[#C74B7A] inline-flex items-center justify-center cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(p)}
                              disabled={busyId === p.id}
                              title={
                                p.status === 'issued'
                                  ? 'เพิกถอนเอกสาร'
                                  : 'เปิดใช้งานเอกสารอีกครั้ง'
                              }
                              className="min-h-[36px] px-2 py-1 rounded-lg hover:bg-[#FDF2F6] text-xs text-[#9D2B5B] cursor-pointer"
                            >
                              {p.status === 'issued' ? 'เพิกถอน' : 'เปิดใช้'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(p)}
                              disabled={busyId === p.id}
                              title="ลบรายการ"
                              className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg hover:bg-[#FEF2F2] text-[#DC2626] inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden space-y-3">
            {filteredParticipants.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-[#F2D8E4] rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#2A1924]">
                      {p.recipientName}
                    </div>
                    <div className="text-xs text-[#686784] mt-0.5">
                      เลขที่ {p.certificateNumber} · {p.email}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      p.status === 'issued' ? 'text-[#1F7A5A]' : 'text-[#DC2626]'
                    }`}
                  >
                    {p.status === 'issued' ? 'ใช้งานได้' : 'เพิกถอน'}
                  </span>
                </div>
                <div className="text-xs text-[#5C5A72] flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular">{p.verificationCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    อีเมล: {p.emailStatus === 'sent' ? 'ส่งแล้ว' : 'รอส่ง'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">ตรวจ {p.verifyCount} ครั้ง</span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F0EFF7]">
                  <button
                    type="button"
                    onClick={() => handleDownloadParticipantPdf(p)}
                    disabled={busyId === p.id}
                    className="min-h-[44px] rounded-xl bg-[#C74B7A] text-white text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>โหลด PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendSingleEmail(p)}
                    disabled={busyId === p.id}
                    className="min-h-[44px] rounded-xl bg-[#EEF9F4] text-[#165B43] text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ส่งเมล</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPreviewParticipant(p)}
                    className="min-h-[44px] rounded-xl border border-[#ECCAD9] text-[#3F3D56] text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>ปรับแต่ง</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Email Logs Tab */}
      {activeSubTab === 'email_logs' && (
        <div className="bg-white border border-[#F2D8E4] rounded-2xl overflow-hidden">
          {emailLogs.length === 0 ? (
            <div className="py-12 px-6 text-center text-sm text-[#686784]">
              ยังไม่มีประวัติการส่งอีเมลในรอบนี้ กด “ส่งเมล” ในหน้าตารางรายชื่อเพื่อทดสอบส่งอีเมลได้เลยครับ
            </div>
          ) : (
            <div className="divide-y divide-[#F0EFF7]">
              {emailLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <div className="font-medium text-[#2A1924]">
                      {log.recipientName} ({log.recipientEmail})
                    </div>
                    <div className="text-xs text-[#686784] mt-0.5">
                      เลขที่ {log.certificateNumber} · {log.message}
                    </div>
                  </div>
                  <div className="text-xs font-mono-tabular text-[#5C5A72] shrink-0">
                    {new Date(log.createdAt).toLocaleString('th-TH')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Settings Tab */}
      {activeSubTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveTemplate}
            className="lg:col-span-7 bg-white border border-[#F2D8E4] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-[#2A1924]">
              ค่าเริ่มต้นแม่แบบประกาศนียบัตร
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  ชื่อคณะ
                </label>
                <input
                  type="text"
                  value={templateForm.facultyName}
                  onChange={(e) =>
                    setTemplateForm({ ...templateForm, facultyName: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#ECCAD9] bg-[#FAFBFD] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  ชื่อมหาวิทยาลัย
                </label>
                <input
                  type="text"
                  value={templateForm.universityName}
                  onChange={(e) =>
                    setTemplateForm({
                      ...templateForm,
                      universityName: e.target.value,
                    })
                  }
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#ECCAD9] bg-[#FAFBFD] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4865] mb-1">
                ชื่อหลักสูตร (บรรทัดที่ 1)
              </label>
              <input
                type="text"
                value={templateForm.eventTitleLine1}
                onChange={(e) =>
                  setTemplateForm({
                    ...templateForm,
                    eventTitleLine1: e.target.value,
                  })
                }
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#ECCAD9] bg-[#FAFBFD] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4865] mb-1">
                ชื่อหลักสูตร (บรรทัดที่ 2)
              </label>
              <input
                type="text"
                value={templateForm.eventTitleLine2}
                onChange={(e) =>
                  setTemplateForm({
                    ...templateForm,
                    eventTitleLine2: e.target.value,
                  })
                }
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#ECCAD9] bg-[#FAFBFD] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4865] mb-1">
                ชื่อภาษาอังกฤษ / Subtitle
              </label>
              <input
                type="text"
                value={templateForm.eventSubtitle}
                onChange={(e) =>
                  setTemplateForm({
                    ...templateForm,
                    eventSubtitle: e.target.value,
                  })
                }
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#ECCAD9] bg-[#FAFBFD] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A4865] mb-1">
                วันที่และสถานที่
              </label>
              <input
                type="text"
                value={templateForm.dateAndVenue}
                onChange={(e) =>
                  setTemplateForm({
                    ...templateForm,
                    dateAndVenue: e.target.value,
                  })
                }
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#ECCAD9] bg-[#FAFBFD] text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  ผู้ลงนาม
                </label>
                <input
                  type="text"
                  value={templateForm.signerName}
                  onChange={(e) =>
                    setTemplateForm({
                      ...templateForm,
                      signerName: e.target.value,
                    })
                  }
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#ECCAD9] bg-[#FAFBFD] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  ตำแหน่ง
                </label>
                <input
                  type="text"
                  value={templateForm.signerTitle}
                  onChange={(e) =>
                    setTemplateForm({
                      ...templateForm,
                      signerTitle: e.target.value,
                    })
                  }
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#ECCAD9] bg-[#FAFBFD] text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busyId === 'template'}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#C74B7A] hover:bg-[#B23B68] text-white text-sm font-semibold cursor-pointer"
            >
              บันทึกแม่แบบเริ่มต้น
            </button>
          </form>

          <div className="lg:col-span-5 bg-[#FFF7FA] border border-[#F2D8E4] rounded-2xl p-5 sm:p-6 space-y-3">
            <h3 className="text-base font-semibold text-[#2A1924]">
              การตั้งค่าเซิร์ฟเวอร์ส่งอีเมลอัตโนมัติ (SMTP)
            </h3>
            <p className="text-sm text-[#4A4865] leading-relaxed">
              ปัจจุบันระบบ{' '}
              <strong>
                {smtpConfigured
                  ? 'เชื่อมต่อ SMTP เรียบร้อยแล้วและพร้อมส่งอีเมลจริงอัตโนมัติ'
                  : 'ทำงานในโหมดสร้างไฟล์ .eml พร้อมส่ง (สามารถดาวน์โหลดไปส่งต่อได้ทันที)'}
              </strong>
            </p>
            <p className="text-xs text-[#686784] leading-relaxed">
              หากต้องการให้ระบบส่งอีเมลอัตโนมัติออกจากเซิร์ฟเวอร์โดยตรง กรุณาเพิ่มค่าตัวแปรใน
              Secrets ของโปรเจกต์:
            </p>
            <ul className="text-xs font-mono-tabular text-[#3F3D56] bg-white border border-[#F2D8E4] rounded-xl p-3.5 space-y-1">
              <li>SMTP_HOST=smtp.gmail.com</li>
              <li>SMTP_PORT=587</li>
              <li>SMTP_USER=your-email@chula.ac.th</li>
              <li>SMTP_PASS=your-app-password</li>
              <li>SMTP_FROM=คณะนิเทศศาสตร์ &lt;your-email@chula.ac.th&gt;</li>
            </ul>
          </div>
        </div>
      )}

      {/* Add Single Participant Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddParticipant}
            className="w-full max-w-md bg-white border border-[#F2D8E4] rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-semibold text-[#2A1924]">
              เพิ่มผู้เข้าร่วมใหม่
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  ชื่อ-นามสกุล
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#ECCAD9] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  อีเมล
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#ECCAD9] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A4865] mb-1">
                    สังกัด / ฝ่าย
                  </label>
                  <input
                    type="text"
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#ECCAD9] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A4865] mb-1">
                    เลขที่ (เว้นว่าง=รันอัตโนมัติ)
                  </label>
                  <input
                    type="text"
                    value={newCertNo}
                    onChange={(e) => setNewCertNo(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#ECCAD9] text-sm font-mono-tabular"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-[#3F3D56] pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAutoSend}
                  onChange={(e) => setNewAutoSend(e.target.checked)}
                  className="w-4 h-4 accent-[#C74B7A]"
                />
                <span>ส่งอีเมลประกาศนียบัตรอัตโนมัติทันที</span>
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#ECCAD9] text-sm font-medium cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={busyId === 'add'}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#C74B7A] text-white text-sm font-semibold cursor-pointer"
              >
                {busyId === 'add' ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleBulkImport}
            className="w-full max-w-lg bg-white border border-[#F2D8E4] rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-semibold text-[#2A1924]">
              นำเข้ารายชื่อผู้เข้าร่วมแบบกลุ่ม
            </h3>
            <p className="text-xs text-[#686784]">
              วางรายชื่อทีละบรรทัดในรูปแบบ: ชื่อ-นามสกุล, อีเมล, สังกัด (ระบบจะสร้างเลขที่และรหัส QR ให้อัตโนมัติ)
            </p>
            <textarea
              rows={6}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-[#ECCAD9] bg-[#FAFBFD] text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#C74B7A]/30"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#ECCAD9] text-sm font-medium cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={busyId === 'import'}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#C74B7A] text-white text-sm font-semibold cursor-pointer"
              >
                {busyId === 'import' ? 'กำลังนำเข้า...' : 'นำเข้าทั้งหมด'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
