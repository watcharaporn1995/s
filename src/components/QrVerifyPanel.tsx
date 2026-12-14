import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileDown,
  ImageDown,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { CertificateTemplateSettings, PublicVerificationResult } from '../types';
import { CertificateCanvas, type CertificateRenderData } from './CertificateCanvas';
import {
  downloadCertificatePdf,
  downloadCertificatePng,
} from '../utils/exportCertificate';

interface QrVerifyPanelProps {
  initialCode: string;
  template: CertificateTemplateSettings;
}

function extractVerifyCode(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const url = new URL(trimmed);
      const param = url.searchParams.get('verify');
      if (param) return param.trim();
    }
  } catch {
    // Not a full URL, treat as direct code
  }
  return trimmed;
}

export const QrVerifyPanel: React.FC<QrVerifyPanelProps> = ({
  initialCode,
  template,
}) => {
  const [queryCode, setQueryCode] = useState(initialCode || 'CU-EP-2569-002-C8B2');
  const [loading, setLoading] = useState(false);
  const [downloadingType, setDownloadingType] = useState<'pdf' | 'png' | null>(null);
  const [result, setResult] = useState<PublicVerificationResult | null>(null);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);

  const runVerify = async (raw: string) => {
    const code = extractVerifyCode(raw);
    if (!code) return;
    setQueryCode(code);
    setLoading(true);
    setNotFoundError(null);
    try {
      const res = await fetch(`/api/verify/${encodeURIComponent(code)}`);
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        setNotFoundError(data.error || 'ไม่พบข้อมูลประกาศนียบัตรนี้ในระบบ');
      } else {
        setResult(data as PublicVerificationResult);
      }
    } catch {
      setResult(null);
      setNotFoundError('ไม่สามารถเชื่อมต่อระบบตรวจสอบได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      runVerify(initialCode);
    } else {
      runVerify('CU-EP-2569-002-C8B2');
    }
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runVerify(queryCode);
  };

  const buildRenderData = (res: PublicVerificationResult): CertificateRenderData => ({
    facultyName: template.facultyName,
    universityName: template.universityName,
    certificateHeading: template.certificateHeading,
    introText: template.introText,
    participationText: template.participationText,
    recipientName: res.recipientName,
    eventTitleLine1: res.eventTitleLine1,
    eventTitleLine2: res.eventTitleLine2,
    eventSubtitle: res.eventSubtitle,
    dateAndVenue: res.dateAndVenue,
    signerName: res.signerName,
    signerTitle: res.signerTitle,
    certificateNumber: res.certificateNumber,
    verificationCode: res.verificationCode,
    letterSpacedTitle: template.letterSpacedTitle,
    showSignature: true,
    showQrCode: true,
    pastelPinkWatermark: true,
    status: res.status,
  });

  const handleDownload = async (type: 'pdf' | 'png') => {
    if (!result) return;
    setDownloadingType(type);
    try {
      const renderData = buildRenderData(result);
      if (type === 'pdf') {
        await downloadCertificatePdf(renderData);
      } else {
        await downloadCertificatePng(renderData);
      }
    } finally {
      setDownloadingType(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & QR Lookup Card */}
      <div className="no-print bg-white border border-[#F2D8E4] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-[#2A1924] flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#C74B7A]" />
              <span>ตรวจสอบความถูกต้องของประกาศนียบัตรผ่าน QR Code</span>
            </h2>
            <p className="text-sm text-[#705363] mt-1">
              กรอกรหัสตรวจสอบ (Verification Code) เลขที่ใบรับรอง หรือวางลิงก์ที่สแกนได้จาก QR Code
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#7A5D6C]">ตัวอย่างทดสอบ:</span>
            <button
              type="button"
              onClick={() => runVerify('CU-EP-2569-002-C8B2')}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-[#FDF0F5] hover:bg-[#F9E1EB] text-[#9E315B] font-mono-tabular cursor-pointer transition-colors"
            >
              002 (ถูกต้อง)
            </button>
            <button
              type="button"
              onClick={() => runVerify('CU-EP-2569-005-R6P4')}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] font-mono-tabular cursor-pointer transition-colors"
            >
              005 (ถูกเพิกถอน)
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8B6D7C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={queryCode}
              onChange={(e) => setQueryCode(e.target.value)}
              placeholder="เช่น CU-EP-2569-002-C8B2 หรือ 002"
              className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-xl border border-[#ECCAD9] bg-[#FFF9FB] text-sm font-mono-tabular text-[#2A1924] focus:outline-none focus:ring-2 focus:ring-[#C74B7A]/30 focus:border-[#C74B7A]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[46px] px-6 py-2 rounded-xl bg-[#C74B7A] hover:bg-[#B23B68] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{loading ? 'กำลังตรวจสอบ...' : 'ตรวจสอบเอกสาร'}</span>
          </button>
        </form>
      </div>

      {/* Not Found State */}
      {notFoundError && !loading && (
        <div className="no-print bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-6 flex items-start gap-4">
          <XCircle className="w-6 h-6 text-[#DC2626] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base font-semibold text-[#991B1B]">
              ไม่พบข้อมูลประกาศนียบัตรในระบบ
            </h3>
            <p className="text-sm text-[#B91C1C] mt-1">
              {notFoundError} โปรดตรวจสอบรหัสอีกครั้ง หรือติดต่อผู้จัดอบรมคณะนิเทศศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย
            </p>
          </div>
        </div>
      )}

      {/* Verification Result */}
      {result && !loading && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Verification Summary Card */}
          <div className="no-print xl:col-span-5 bg-white border border-[#F2D8E4] rounded-2xl overflow-hidden">
            <div
              className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
                result.valid
                  ? 'bg-[#EEF9F4] border-[#CDECE0]'
                  : 'bg-[#FEF2F2] border-[#FECACA]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {result.valid ? (
                  <CheckCircle2 className="w-6 h-6 text-[#1F7A5A] shrink-0" />
                ) : (
                  <AlertTriangle className="w-6 h-6 text-[#DC2626] shrink-0" />
                )}
                <div>
                  <div
                    className={`text-sm font-semibold ${
                      result.valid ? 'text-[#165B43]' : 'text-[#991B1B]'
                    }`}
                  >
                    {result.valid
                      ? 'ผ่านการตรวจสอบ · เอกสารถูกต้อง'
                      : 'เอกสารถูกเพิกถอน (Revoked)'}
                  </div>
                  <div className="text-xs text-[#705363] font-mono-tabular">
                    {result.verificationCode}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownload('pdf')}
                  disabled={downloadingType !== null}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#C74B7A] hover:bg-[#B23B68] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>{downloadingType === 'pdf' ? 'กำลังสร้าง...' : 'PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload('png')}
                  disabled={downloadingType !== null}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#ECCAD9] text-[#2A1924] hover:bg-[#FFF7FA] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <ImageDown className="w-3.5 h-3.5 text-[#C74B7A]" />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#ECCAD9] text-[#2A1924] hover:bg-[#FFF7FA] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>พิมพ์</span>
                </button>
              </div>
            </div>

            <dl className="divide-y divide-[#F7E7EF] px-5 py-2 text-sm">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#7A5D6C] shrink-0">ผู้ได้รับประกาศนียบัตร</dt>
                <dd className="font-semibold text-[#2A1924] text-right">
                  {result.recipientName}
                </dd>
              </div>
              {result.department && (
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#7A5D6C] shrink-0">สังกัด / ฝ่าย</dt>
                  <dd className="text-[#4D303F] text-right">{result.department}</dd>
                </div>
              )}
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#7A5D6C] shrink-0">เลขที่ประกาศนียบัตร</dt>
                <dd className="font-mono-tabular font-semibold text-[#2A1924]">
                  {result.certificateNumber}
                </dd>
              </div>
              <div className="py-3 flex flex-col gap-1">
                <dt className="text-[#7A5D6C]">หลักสูตรอบรม</dt>
                <dd className="text-[#2A1924] font-medium leading-relaxed">
                  {result.eventTitleLine1} {result.eventTitleLine2}
                </dd>
                {result.eventSubtitle && (
                  <dd className="text-xs text-[#C74B7A]">{result.eventSubtitle}</dd>
                )}
              </div>
              <div className="py-3 flex flex-col gap-1">
                <dt className="text-[#7A5D6C]">วันที่และสถานที่</dt>
                <dd className="text-[#4D303F] text-xs leading-relaxed">
                  {result.dateAndVenue}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#7A5D6C] shrink-0">ผู้ลงนาม</dt>
                <dd className="text-right text-[#4D303F]">
                  <div className="font-medium text-[#2A1924]">{result.signerName}</div>
                  <div className="text-xs text-[#7A5D6C]">{result.signerTitle}</div>
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#7A5D6C] shrink-0">จำนวนครั้งที่ตรวจสอบ</dt>
                <dd className="font-mono-tabular text-[#C74B7A] font-semibold">
                  {result.verifyCount} ครั้ง
                </dd>
              </div>
            </dl>
          </div>

          {/* Verified Certificate Preview */}
          <div className="xl:col-span-7 bg-[#FDF4F8] border border-[#F2D8E4] rounded-2xl p-3 sm:p-5">
            <CertificateCanvas
              printTarget
              data={{
                facultyName: template.facultyName,
                universityName: template.universityName,
                certificateHeading: template.certificateHeading,
                introText: template.introText,
                participationText: template.participationText,
                recipientName: result.recipientName,
                eventTitleLine1: result.eventTitleLine1,
                eventTitleLine2: result.eventTitleLine2,
                eventSubtitle: result.eventSubtitle,
                dateAndVenue: result.dateAndVenue,
                signerName: result.signerName,
                signerTitle: result.signerTitle,
                certificateNumber: result.certificateNumber,
                verificationCode: result.verificationCode,
                letterSpacedTitle: template.letterSpacedTitle,
                showSignature: true,
                showQrCode: true,
                pastelPinkWatermark: true,
                status: result.status,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
