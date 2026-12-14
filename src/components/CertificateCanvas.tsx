import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';

export interface CertificateRenderData {
  facultyName: string;
  universityName: string;
  certificateHeading: string;
  introText: string;
  recipientName: string;
  participationText: string;
  eventTitleLine1: string;
  eventTitleLine2: string;
  eventSubtitle: string;
  dateAndVenue: string;
  signerName: string;
  signerTitle: string;
  certificateNumber: string;
  verificationCode?: string;
  letterSpacedTitle?: boolean;
  showSignature?: boolean;
  showQrCode?: boolean;
  pastelPinkWatermark?: boolean;
  status?: 'issued' | 'revoked';
}

interface CertificateCanvasProps {
  data: CertificateRenderData;
  printTarget?: boolean;
}

const LOGICAL_WIDTH = 1122;
const LOGICAL_HEIGHT = 794;

function OrnamentalDivider() {
  return (
    <svg
      viewBox="0 0 260 16"
      className="w-56 h-4 mx-auto"
      aria-hidden="true"
    >
      <path
        d="M 8 8 Q 65 7 118 8"
        stroke="#1B458F"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M 142 8 Q 195 7 252 8"
        stroke="#1B458F"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="130" cy="8" rx="4.2" ry="5.4" fill="#1B458F" />
      <circle cx="114" cy="8" r="1.4" fill="#1B458F" />
      <circle cx="146" cy="8" r="1.4" fill="#1B458F" />
    </svg>
  );
}

function FourPointStar({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 1 L14.2 9.8 L23 12 L14.2 14.2 L12 23 L9.8 14.2 L1 12 L9.8 9.8 Z"
        fill="#1B458F"
      />
    </svg>
  );
}

function FacultyWaveEmblem() {
  return (
    <svg
      viewBox="0 0 180 64"
      className="w-[126px] h-[45px] shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cuWaveA" x1="0%" y1="30%" x2="100%" y2="70%">
          <stop offset="0%" stopColor="#A999D4" stopOpacity="0.88" />
          <stop offset="35%" stopColor="#E68899" stopOpacity="0.88" />
          <stop offset="68%" stopColor="#F5BA85" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#7BB8DC" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id="cuWaveB" x1="0%" y1="70%" x2="100%" y2="20%">
          <stop offset="0%" stopColor="#7DAFD9" stopOpacity="0.72" />
          <stop offset="45%" stopColor="#EA959F" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#B8A3DE" stopOpacity="0.78" />
        </linearGradient>
      </defs>
      {/* Flowing multi-strand ribbon wave matching CU Communication Arts mark */}
      <path
        d="M 4 32 C 34 32, 48 10, 82 14 C 114 18, 128 50, 174 32 C 138 42, 114 14, 80 18 C 46 22, 30 34, 4 32 Z"
        fill="url(#cuWaveA)"
      />
      <path
        d="M 8 33 C 38 33, 52 54, 86 48 C 118 42, 134 14, 174 31 C 136 22, 118 46, 84 42 C 50 38, 34 33, 8 33 Z"
        fill="url(#cuWaveB)"
      />
      <path
        d="M 14 32 C 42 28, 60 20, 88 26 C 116 32, 136 40, 168 32"
        stroke="#F5B882"
        strokeWidth="1.5"
        fill="none"
        strokeOpacity="0.65"
      />
      <path
        d="M 18 33 C 46 38, 64 42, 92 35 C 120 28, 140 24, 168 31"
        stroke="#8F9FE0"
        strokeWidth="1.2"
        fill="none"
        strokeOpacity="0.6"
      />
    </svg>
  );
}

function DeanSignatureSvg() {
  return (
    <svg
      viewBox="0 0 220 68"
      className="w-44 h-14 mx-auto"
      aria-label="ลายเซ็นผู้ลงนาม"
    >
      <path
        d="M 24 14 C 26 24, 28 34, 29 44 M 27 28 C 36 22, 44 26, 39 36 C 36 41, 47 26, 56 26 C 60 26, 62 32, 58 40 C 54 48, 48 54, 42 58"
        stroke="#274E8E"
        strokeWidth="2.3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 105 34 C 96 34, 93 43, 102 44 C 111 45, 113 35, 105 34 Z M 114 23 C 116 21, 119 23, 116 26"
        stroke="#274E8E"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M 134 10 C 136 23, 138 35, 138 45 M 148 11 C 150 23, 151 35, 152 45 M 126 37 C 138 37, 150 36, 162 36 M 176 34 C 170 33, 167 41, 174 43 C 181 44, 184 35, 176 34 Z"
        stroke="#274E8E"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const CertificateCanvas: React.FC<CertificateCanvasProps> = ({
  data,
  printTarget = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(Math.min(1, width / LOGICAL_WIDTH));
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    if (!data.showQrCode || !data.verificationCode) {
      setQrDataUrl('');
      return;
    }
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://example.com';
    const verifyUrl = `${origin}/?verify=${encodeURIComponent(data.verificationCode)}`;

    QRCode.toDataURL(verifyUrl, {
      width: 180,
      margin: 1,
      color: {
        dark: '#14123D',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [data.showQrCode, data.verificationCode]);

  const titleLine1 = data.letterSpacedTitle
    ? data.eventTitleLine1.split('').join(' ')
    : data.eventTitleLine1;
  const titleLine2 = data.letterSpacedTitle
    ? data.eventTitleLine2.split('').join(' ')
    : data.eventTitleLine2;

  const showPinkWatermark = data.pastelPinkWatermark !== false;

  return (
    <div
      ref={containerRef}
      className={`w-full flex justify-center ${printTarget ? 'print-only-sheet' : ''}`}
      style={{
        height: printTarget ? undefined : `${Math.round(LOGICAL_HEIGHT * scale)}px`,
      }}
    >
      <div
        className={`relative text-[#14123D] font-cert select-none overflow-hidden shadow-[0_12px_40px_rgba(168,69,108,0.10)] rounded-lg border border-[#F0D6E2] ${
          printTarget ? 'print-certificate-frame' : ''
        }`}
        style={{
          width: `${LOGICAL_WIDTH}px`,
          height: `${LOGICAL_HEIGHT}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top center',
          flexShrink: 0,
          background: showPinkWatermark
            ? 'radial-gradient(circle at 50% 44%, #FFFFFF 0%, #FFF9FB 48%, #FDF0F6 100%)'
            : '#FFFFFF',
        }}
      >
        {/* Subtle decorative background geometric mesh & Phra Kiao watermark */}
        <svg
          viewBox="0 0 1122 794"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          {/* Soft pale pastel glow behind recipient name left side */}
          <circle
            cx="408"
            cy="340"
            r="68"
            fill={showPinkWatermark ? '#FCE4EE' : '#FCF9E8'}
            fillOpacity={showPinkWatermark ? '0.6' : '0.72'}
          />

          {/* Centered Chulalongkorn University Official Phra Kiao Image Watermark */}
          {showPinkWatermark && (
            <svg
              x="391"
              y="182"
              width="340"
              height="430"
              viewBox="60 70 695 880"
              style={{ mixBlendMode: 'multiply', opacity: 0.14 }}
            >
              <image
                href="/assets/aistudio/Logo____________________________________________________________________0cf7398d.jpg"
                x="0"
                y="0"
                width="2590"
                height="1018"
              />
            </svg>
          )}

          {/* Bottom-left curved wireframe arcs */}
          <g
            stroke={showPinkWatermark ? '#EED2DF' : '#EAE8F3'}
            strokeWidth="1.2"
            fill="none"
          >
            <path d="M -40 490 Q 150 510 270 810" />
            <path d="M -40 530 Q 130 550 235 810" />
            <path d="M -40 570 Q 110 590 200 810" />
            <path d="M -40 610 Q 90 630 165 810" />
            <path d="M -40 650 Q 70 670 130 810" />
            <path d="M -40 690 Q 50 710 95 810" />
          </g>

          {/* Bottom-right intersecting curved mesh */}
          <g
            stroke={showPinkWatermark ? '#EED2DF' : '#EAE8F3'}
            strokeWidth="1.2"
            fill="none"
          >
            <path d="M 540 810 Q 740 520 1140 470" />
            <path d="M 590 810 Q 770 555 1140 510" />
            <path d="M 640 810 Q 800 590 1140 550" />
            <path d="M 690 810 Q 830 625 1140 590" />
            <path d="M 740 810 Q 860 660 1140 630" />
            <path d="M 790 810 Q 890 695 1140 670" />
            <path d="M 680 510 Q 820 650 860 810" />
            <path d="M 730 490 Q 870 630 920 810" />
            <path d="M 780 475 Q 920 610 980 810" />
            <path d="M 830 465 Q 970 595 1040 810" />
            <path d="M 880 458 Q 1020 580 1100 810" />
          </g>

          {/* Double royal blue border with left & right diamond breakouts */}
          {/* Top outer & inner */}
          <line x1="20" y1="22" x2="1102" y2="22" stroke="#1B458F" strokeWidth="10" />
          <line x1="42" y1="48" x2="1080" y2="48" stroke="#1B458F" strokeWidth="3.2" />

          {/* Bottom outer & inner */}
          <line x1="20" y1="766" x2="1102" y2="766" stroke="#1B458F" strokeWidth="10" />
          <line x1="42" y1="740" x2="1080" y2="740" stroke="#1B458F" strokeWidth="3.2" />

          {/* Left top segment */}
          <line x1="25" y1="17" x2="25" y2="335" stroke="#1B458F" strokeWidth="10" />
          <line x1="44" y1="47" x2="44" y2="335" stroke="#1B458F" strokeWidth="3.2" />

          {/* Left bottom segment */}
          <line x1="25" y1="455" x2="25" y2="771" stroke="#1B458F" strokeWidth="10" />
          <line x1="44" y1="455" x2="44" y2="741" stroke="#1B458F" strokeWidth="3.2" />

          {/* Left diamond */}
          <polygon points="34,376 54,395 34,414 14,395" fill="#1B458F" />

          {/* Right top segment */}
          <line x1="1097" y1="17" x2="1097" y2="335" stroke="#1B458F" strokeWidth="10" />
          <line x1="1078" y1="47" x2="1078" y2="335" stroke="#1B458F" strokeWidth="3.2" />

          {/* Right bottom segment */}
          <line x1="1097" y1="455" x2="1097" y2="771" stroke="#1B458F" strokeWidth="10" />
          <line x1="1078" y1="455" x2="1078" y2="741" stroke="#1B458F" strokeWidth="3.2" />

          {/* Right diamond */}
          <polygon points="1087,376 1107,395 1087,414 1067,395" fill="#1B458F" />
        </svg>

        {/* Revoked ribbon overlay if revoked */}
        {data.status === 'revoked' && (
          <div className="absolute top-14 right-16 z-20 border-2 border-[#DC2626] text-[#DC2626] bg-[#FEF2F2]/95 px-4 py-1.5 rounded-md font-semibold text-sm tracking-wide">
            เอกสารถูกเพิกถอน (REVOKED)
          </div>
        )}

        {/* Certificate inner content */}
        <div className="relative z-10 h-full flex flex-col items-center justify-between pt-[72px] pb-[66px] px-[96px] text-center">
          {/* Top Brand Header */}
          <div className="flex items-center justify-center gap-3.5">
            <FacultyWaveEmblem />
            <div className="text-left leading-tight">
              <div className="text-[20px] font-bold tracking-[0.06em] text-[#45435E]">
                {data.facultyName}
              </div>
              <div className="text-[12.5px] font-medium tracking-[0.08em] text-[#5B5973] mt-0.5">
                {data.universityName}
              </div>
            </div>
          </div>

          {/* Main Heading & Intro */}
          <div className="mt-1">
            <h1 className="text-[62px] font-semibold leading-[1.08] tracking-tight text-[#14123D]">
              {data.certificateHeading}
            </h1>
            <p className="text-[19px] font-normal text-[#1E1D3B] mt-2">
              {data.introText}
            </p>
            <div className="mt-2.5">
              <OrnamentalDivider />
            </div>
          </div>

          {/* Recipient Name with Flanking 4-point Stars */}
          <div className="relative inline-flex items-center justify-center px-10 py-1 my-1 max-w-[860px]">
            <FourPointStar className="w-4 h-4 absolute -top-1 right-2" />
            <div className="text-[48px] font-semibold leading-[1.2] text-[#14123D] break-words">
              {data.recipientName || 'ระบุชื่อ-นามสกุลผู้รับ'}
            </div>
            <FourPointStar className="w-3.5 h-3.5 absolute -bottom-1 left-2" />
          </div>

          {/* Course / Workshop Details */}
          <div className="space-y-1.5 max-w-[900px]">
            <p className="text-[18px] text-[#2A2945]">{data.participationText}</p>
            <div className="text-[23px] font-semibold text-[#14123D] leading-[1.45] pt-0.5">
              <div>{titleLine1}</div>
              {titleLine2 && <div>{titleLine2}</div>}
            </div>
            {data.eventSubtitle && (
              <p className="text-[21px] font-normal text-[#252440] pt-0.5">
                {data.eventSubtitle}
              </p>
            )}
            <p className="text-[18px] font-normal text-[#2A2945] pt-1">
              {data.dateAndVenue}
            </p>
          </div>

          {/* Signature Block */}
          <div className="w-full flex flex-col items-center pt-1">
            <OrnamentalDivider />
            <div className="h-[58px] flex items-center justify-center mt-0.5">
              {data.showSignature !== false ? <DeanSignatureSvg /> : null}
            </div>
            <div className="text-[14px] font-bold text-[#14123D] leading-snug">
              {data.signerName}
            </div>
            <div className="text-[12px] font-normal text-[#3B3957] mt-0.5">
              {data.signerTitle}
            </div>
          </div>
        </div>

        {/* Bottom-right QR verification badge inside the inner border */}
        {data.showQrCode && qrDataUrl && data.verificationCode && (
          <div
            className={`absolute bottom-[60px] right-[68px] z-20 flex items-center gap-2 bg-white/95 rounded-md p-1.5 border ${
              showPinkWatermark ? 'border-[#ECCAD9]' : 'border-[#DDDBE9]'
            }`}
          >
            <img
              src={qrDataUrl}
              alt={`QR ตรวจสอบ ${data.verificationCode}`}
              className="w-[56px] h-[56px] block"
            />
            <div className="text-left pr-1 leading-tight">
              <div
                className={`text-[9px] font-semibold ${
                  showPinkWatermark ? 'text-[#C74B7A]' : 'text-[#5B5FC7]'
                }`}
              >
                สแกนตรวจสอบ
              </div>
              <div className="text-[8.5px] font-mono-tabular text-[#474663] mt-0.5">
                {data.verificationCode}
              </div>
              <div className="text-[8px] text-[#76748F] mt-0.5">
                CU Certify Verify
              </div>
            </div>
          </div>
        )}

        {/* Bottom-right sequence number outside frame matching sample PDF "002" */}
        {data.certificateNumber && (
          <div className="absolute bottom-[4px] right-[26px] text-[12px] font-mono-tabular text-[#4A4865]">
            {data.certificateNumber}
          </div>
        )}
      </div>
    </div>
  );
};
