import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FileDown,
  ImageDown,
  Mail,
  Printer,
  RotateCcw,
  Save,
} from 'lucide-react';
import type { CertificateTemplateSettings, ParticipantRecord } from '../types';
import { CertificateCanvas, type CertificateRenderData } from './CertificateCanvas';
import {
  downloadCertificatePdf,
  downloadCertificatePng,
} from '../utils/exportCertificate';

interface CertificateStudioProps {
  template: CertificateTemplateSettings;
  selectedParticipant: ParticipantRecord | null;
  onSaveParticipant: (payload: {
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
  }) => Promise<ParticipantRecord | null>;
  onNavigateToVerify: (code: string) => void;
}

export const CertificateStudio: React.FC<CertificateStudioProps> = ({
  template,
  selectedParticipant,
  onSaveParticipant,
  onNavigateToVerify,
}) => {
  const [recipientName, setRecipientName] = useState(
    selectedParticipant?.recipientName ?? 'นางสาววัชราภรณ์ วีระบุรุษ'
  );
  const [email, setEmail] = useState(
    selectedParticipant?.email ?? 'watcharaporn.w@chula.ac.th'
  );
  const [department, setDepartment] = useState(
    selectedParticipant?.department ?? 'ฝ่ายการเงินและบัญชี'
  );
  const [certificateNumber, setCertificateNumber] = useState(
    selectedParticipant?.certificateNumber ?? '002'
  );
  const [verificationCode, setVerificationCode] = useState(
    selectedParticipant?.verificationCode ?? 'CU-EP-2569-002-C8B2'
  );

  const [eventTitleLine1, setEventTitleLine1] = useState(
    selectedParticipant?.eventTitleLine1 ?? template.eventTitleLine1
  );
  const [eventTitleLine2, setEventTitleLine2] = useState(
    selectedParticipant?.eventTitleLine2 ?? template.eventTitleLine2
  );
  const [eventSubtitle, setEventSubtitle] = useState(
    selectedParticipant?.eventSubtitle ?? template.eventSubtitle
  );
  const [dateAndVenue, setDateAndVenue] = useState(
    selectedParticipant?.dateAndVenue ?? template.dateAndVenue
  );
  const [signerName, setSignerName] = useState(
    selectedParticipant?.signerName ?? template.signerName
  );
  const [signerTitle, setSignerTitle] = useState(
    selectedParticipant?.signerTitle ?? template.signerTitle
  );

  const [letterSpacedTitle, setLetterSpacedTitle] = useState(
    template.letterSpacedTitle
  );
  const [showSignature, setShowSignature] = useState(true);
  const [showQrCode, setShowQrCode] = useState(true);
  const [pastelPinkWatermark, setPastelPinkWatermark] = useState(true);
  const [autoSendEmail, setAutoSendEmail] = useState(true);

  const [saving, setSaving] = useState(false);
  const [downloadingType, setDownloadingType] = useState<'pdf' | 'png' | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Sync whenever a different participant is selected from the Admin list
  React.useEffect(() => {
    if (!selectedParticipant) return;
    setRecipientName(selectedParticipant.recipientName);
    setEmail(selectedParticipant.email);
    setDepartment(selectedParticipant.department);
    setCertificateNumber(selectedParticipant.certificateNumber);
    setVerificationCode(selectedParticipant.verificationCode);
    setEventTitleLine1(selectedParticipant.eventTitleLine1);
    setEventTitleLine2(selectedParticipant.eventTitleLine2);
    setEventSubtitle(selectedParticipant.eventSubtitle);
    setDateAndVenue(selectedParticipant.dateAndVenue);
    setSignerName(selectedParticipant.signerName);
    setSignerTitle(selectedParticipant.signerTitle);
    setFeedback(null);
  }, [selectedParticipant]);

  const certData: CertificateRenderData = useMemo(
    () => ({
      facultyName: template.facultyName,
      universityName: template.universityName,
      certificateHeading: template.certificateHeading,
      introText: template.introText,
      participationText: template.participationText,
      recipientName,
      eventTitleLine1,
      eventTitleLine2,
      eventSubtitle,
      dateAndVenue,
      signerName,
      signerTitle,
      certificateNumber,
      verificationCode,
      letterSpacedTitle,
      showSignature,
      showQrCode,
      pastelPinkWatermark,
      status: selectedParticipant?.status ?? 'issued',
    }),
    [
      template,
      recipientName,
      eventTitleLine1,
      eventTitleLine2,
      eventSubtitle,
      dateAndVenue,
      signerName,
      signerTitle,
      certificateNumber,
      verificationCode,
      letterSpacedTitle,
      showSignature,
      showQrCode,
      pastelPinkWatermark,
      selectedParticipant?.status,
    ]
  );

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = async (type: 'pdf' | 'png') => {
    setFeedback(null);
    setDownloadingType(type);
    try {
      if (type === 'pdf') {
        await downloadCertificatePdf(certData);
      } else {
        await downloadCertificatePng(certData);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถดาวน์โหลดไฟล์ได้',
      });
    } finally {
      setDownloadingType(null);
    }
  };

  const handleResetSample = () => {
    setRecipientName('นางสาววัชราภรณ์ วีระบุรุษ');
    setEmail('watcharaporn.w@chula.ac.th');
    setDepartment('ฝ่ายการเงินและบัญชี');
    setCertificateNumber('002');
    setVerificationCode('CU-EP-2569-002-C8B2');
    setEventTitleLine1(template.eventTitleLine1);
    setEventTitleLine2(template.eventTitleLine2);
    setEventSubtitle(template.eventSubtitle);
    setDateAndVenue(template.dateAndVenue);
    setSignerName(template.signerName);
    setSignerTitle(template.signerTitle);
    setLetterSpacedTitle(template.letterSpacedTitle);
    setShowSignature(true);
    setShowQrCode(true);
    setFeedback(null);
  };

  const handleCopyVerifyLink = async () => {
    if (!verificationCode) return;
    const url = `${window.location.origin}/?verify=${encodeURIComponent(
      verificationCode
    )}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({
        type: 'error',
        text: 'ไม่สามารถคัดลอกลิงก์ได้อัตโนมัติ',
      });
    }
  };

  const handleSaveToDatabase = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!recipientName.trim() || !email.trim()) {
      setFeedback({
        type: 'error',
        text: 'กรุณากรอกชื่อ-นามสกุล และอีเมลผู้รับให้ครบถ้วน',
      });
      return;
    }
    setSaving(true);
    try {
      const created = await onSaveParticipant({
        recipientName: recipientName.trim(),
        email: email.trim(),
        department: department.trim(),
        certificateNumber: certificateNumber.trim(),
        eventTitleLine1: eventTitleLine1.trim(),
        eventTitleLine2: eventTitleLine2.trim(),
        eventSubtitle: eventSubtitle.trim(),
        dateAndVenue: dateAndVenue.trim(),
        signerName: signerName.trim(),
        signerTitle: signerTitle.trim(),
        autoSendEmail,
      });
      if (created) {
        setVerificationCode(created.verificationCode);
        setCertificateNumber(created.certificateNumber);
        setFeedback({
          type: 'success',
          text:
            created.emailStatus === 'sent'
              ? `บันทึกข้อมูลและส่งอีเมลไปยัง ${created.email} เรียบร้อยแล้ว`
              : `บันทึกประกาศนียบัตรเลขที่ ${created.certificateNumber} ลงฐานข้อมูลแล้ว (${created.emailLastNote || 'พร้อมส่งอีเมล'})`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการบันทึก',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-[#FDF0F5]/90 border border-[#F2D8E4] rounded-2xl p-4 sm:p-5">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-[#2A1924]">
            ออกแบบและดาวน์โหลดประกาศนียบัตรทันที
          </h2>
          <p className="text-sm text-[#705363] mt-0.5">
            ปรับแต่งชื่อผู้เข้าร่วม พื้นหลังชมพูพาสเทลพร้อมลายน้ำตราพระเกี้ยว แล้วดาวน์โหลด PDF หรือ PNG ได้ทันที
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyVerifyLink}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#ECCAD9] bg-white text-[#523445] hover:bg-[#FFF7FA] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[#2F9E77]" />
            ) : (
              <Copy className="w-4 h-4 text-[#C74B7A]" />
            )}
            <span>{copied ? 'คัดลอกลิงก์แล้ว' : 'คัดลอกลิงก์ QR'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownload('png')}
            disabled={downloadingType !== null}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#ECCAD9] bg-white text-[#2A1924] hover:bg-[#FFF7FA] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <ImageDown className="w-4 h-4 text-[#C74B7A]" />
            <span>{downloadingType === 'png' ? 'กำลังสร้าง PNG...' : 'ดาวน์โหลด PNG'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownload('pdf')}
            disabled={downloadingType !== null}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#C74B7A] hover:bg-[#B23B68] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <FileDown className="w-4 h-4" />
            <span>{downloadingType === 'pdf' ? 'กำลังสร้าง PDF...' : 'ดาวน์โหลด PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#ECCAD9] bg-white text-[#523445] hover:bg-[#FFF7FA] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>พิมพ์</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Live Certificate Canvas + Customization Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Live Preview (Always visible on screen AND dedicated print target) */}
        <div className="xl:col-span-8 space-y-3">
          <div className="bg-[#FDF4F8] border border-[#F2D8E4] rounded-2xl p-3 sm:p-5">
            <CertificateCanvas data={certData} printTarget />
          </div>
          <div className="no-print flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#7A5D6C]">
            <div className="flex flex-wrap items-center gap-2">
              <span>ขนาดมาตรฐาน A4 แนวนอน</span>
              <span aria-hidden="true">·</span>
              <span>เลขที่ {certificateNumber || '-'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{verificationCode}</span>
            </div>
            {verificationCode && (
              <button
                type="button"
                onClick={() => onNavigateToVerify(verificationCode)}
                className="text-[#C74B7A] hover:underline font-medium cursor-pointer"
              >
                ทดสอบหน้าตรวจสอบ QR Code →
              </button>
            )}
          </div>
        </div>

        {/* Customization Form */}
        <form
          onSubmit={handleSaveToDatabase}
          className="no-print xl:col-span-4 bg-white border border-[#F2D8E4] rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#F7E7EF]">
            <h3 className="text-base font-semibold text-[#2A1924]">
              ปรับแต่งข้อมูลประกาศนียบัตร
            </h3>
            <button
              type="button"
              onClick={handleResetSample}
              className="text-xs text-[#C74B7A] hover:text-[#9E315B] inline-flex items-center gap-1 min-h-[36px] px-2 rounded-lg hover:bg-[#FDF0F5] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ค่าเริ่มต้นตัวอย่าง</span>
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#4A4865] mb-1">
                ชื่อ-นามสกุลผู้รับประกาศนียบัตร
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="เช่น นางสาววัชราภรณ์ วีระบุรุษ"
                maxLength={200}
                required
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDDBE9] bg-[#FAFBFD] text-sm text-[#1E1D3B] focus:outline-none focus:ring-2 focus:ring-[#5B5FC7]/30 focus:border-[#5B5FC7]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  เลขที่ประกาศนียบัตร
                </label>
                <input
                  type="text"
                  value={certificateNumber}
                  onChange={(e) => setCertificateNumber(e.target.value)}
                  placeholder="002"
                  maxLength={40}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDDBE9] bg-[#FAFBFD] text-sm font-mono-tabular text-[#1E1D3B] focus:outline-none focus:ring-2 focus:ring-[#5B5FC7]/30 focus:border-[#5B5FC7]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  สังกัด / ฝ่าย
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="ฝ่ายการเงินและบัญชี"
                  maxLength={150}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDDBE9] bg-[#FAFBFD] text-sm text-[#1E1D3B] focus:outline-none focus:ring-2 focus:ring-[#5B5FC7]/30 focus:border-[#5B5FC7]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A4865] mb-1">
                อีเมลสำหรับรับประกาศนียบัตร
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@chula.ac.th"
                maxLength={200}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDDBE9] bg-[#FAFBFD] text-sm text-[#1E1D3B] focus:outline-none focus:ring-2 focus:ring-[#5B5FC7]/30 focus:border-[#5B5FC7]"
              />
            </div>

            <div className="pt-2 border-t border-[#EFEFF6] space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  ชื่อหลักสูตร (บรรทัดที่ 1)
                </label>
                <input
                  type="text"
                  value={eventTitleLine1}
                  onChange={(e) => setEventTitleLine1(e.target.value)}
                  maxLength={300}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDDBE9] bg-[#FAFBFD] text-sm text-[#1E1D3B] focus:outline-none focus:ring-2 focus:ring-[#5B5FC7]/30 focus:border-[#5B5FC7]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  ชื่อหลักสูตร (บรรทัดที่ 2)
                </label>
                <input
                  type="text"
                  value={eventTitleLine2}
                  onChange={(e) => setEventTitleLine2(e.target.value)}
                  maxLength={300}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDDBE9] bg-[#FAFBFD] text-sm text-[#1E1D3B] focus:outline-none focus:ring-2 focus:ring-[#5B5FC7]/30 focus:border-[#5B5FC7]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  ชื่อภาษาอังกฤษ / Subtitle
                </label>
                <input
                  type="text"
                  value={eventSubtitle}
                  onChange={(e) => setEventSubtitle(e.target.value)}
                  maxLength={300}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDDBE9] bg-[#FAFBFD] text-sm text-[#1E1D3B] focus:outline-none focus:ring-2 focus:ring-[#5B5FC7]/30 focus:border-[#5B5FC7]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4865] mb-1">
                  วันที่และสถานที่จัดอบรม
                </label>
                <input
                  type="text"
                  value={dateAndVenue}
                  onChange={(e) => setDateAndVenue(e.target.value)}
                  maxLength={300}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDDBE9] bg-[#FAFBFD] text-sm text-[#1E1D3B] focus:outline-none focus:ring-2 focus:ring-[#5B5FC7]/30 focus:border-[#5B5FC7]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A4865] mb-1">
                    ผู้ลงนาม
                  </label>
                  <input
                    type="text"
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    maxLength={200}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDDBE9] bg-[#FAFBFD] text-sm text-[#1E1D3B] focus:outline-none focus:ring-2 focus:ring-[#5B5FC7]/30 focus:border-[#5B5FC7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A4865] mb-1">
                    ตำแหน่ง
                  </label>
                  <input
                    type="text"
                    value={signerTitle}
                    onChange={(e) => setSignerTitle(e.target.value)}
                    maxLength={200}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDDBE9] bg-[#FAFBFD] text-sm text-[#1E1D3B] focus:outline-none focus:ring-2 focus:ring-[#5B5FC7]/30 focus:border-[#5B5FC7]"
                  />
                </div>
              </div>
            </div>

            {/* Display options */}
            <div className="pt-2 border-t border-[#F7E7EF] space-y-2.5 text-sm text-[#4D303F]">
              <label className="flex items-center justify-between min-h-[40px] cursor-pointer">
                <span>พื้นหลังชมพูพาสเทล & ลายน้ำพระเกี้ยว</span>
                <input
                  type="checkbox"
                  checked={pastelPinkWatermark}
                  onChange={(e) => setPastelPinkWatermark(e.target.checked)}
                  className="w-4 h-4 accent-[#C74B7A]"
                />
              </label>
              <label className="flex items-center justify-between min-h-[40px] cursor-pointer">
                <span>จัดระยะตัวอักษรแบบต้นฉบับ</span>
                <input
                  type="checkbox"
                  checked={letterSpacedTitle}
                  onChange={(e) => setLetterSpacedTitle(e.target.checked)}
                  className="w-4 h-4 accent-[#C74B7A]"
                />
              </label>
              <label className="flex items-center justify-between min-h-[40px] cursor-pointer">
                <span>แสดงลายเซ็นอิเล็กทรอนิกส์</span>
                <input
                  type="checkbox"
                  checked={showSignature}
                  onChange={(e) => setShowSignature(e.target.checked)}
                  className="w-4 h-4 accent-[#C74B7A]"
                />
              </label>
              <label className="flex items-center justify-between min-h-[40px] cursor-pointer">
                <span>แสดง QR Code ตรวจสอบบนใบประกาศ</span>
                <input
                  type="checkbox"
                  checked={showQrCode}
                  onChange={(e) => setShowQrCode(e.target.checked)}
                  className="w-4 h-4 accent-[#C74B7A]"
                />
              </label>
              <label className="flex items-center justify-between min-h-[40px] cursor-pointer">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-[#C74B7A]" />
                  <span>ส่งอีเมลอัตโนมัติทันทีที่บันทึก</span>
                </span>
                <input
                  type="checkbox"
                  checked={autoSendEmail}
                  onChange={(e) => setAutoSendEmail(e.target.checked)}
                  className="w-4 h-4 accent-[#C74B7A]"
                />
              </label>
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                feedback.type === 'success'
                  ? 'bg-[#EEF9F4] text-[#1F7A5A] border border-[#CDECE0]'
                  : 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="pt-1 space-y-2.5">
            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#FDF0F5] hover:bg-[#F9E1EB] text-[#9E315B] border border-[#ECCAD9] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>
                {saving
                  ? 'กำลังบันทึกและออกใบรับรอง...'
                  : 'บันทึกผู้เข้าร่วม & ออกรหัส QR'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
