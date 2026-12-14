import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { CertificateRenderData } from '../components/CertificateCanvas';

const LOGICAL_W = 1122;
const LOGICAL_H = 794;
const EXPORT_SCALE = 2; // 2244 x 1588 crisp print/export canvas

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number
) {
  const innerR = outerR * 0.22;
  ctx.save();
  ctx.fillStyle = '#1B458F';
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  ctx.lineTo(cx + innerR, cy - innerR);
  ctx.lineTo(cx + outerR, cy);
  ctx.lineTo(cx + innerR, cy + innerR);
  ctx.lineTo(cx, cy + outerR);
  ctx.lineTo(cx - innerR, cy + innerR);
  ctx.lineTo(cx - outerR, cy);
  ctx.lineTo(cx - innerR, cy - innerR);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawOrnamentalDivider(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number
) {
  ctx.save();
  ctx.strokeStyle = '#1B458F';
  ctx.fillStyle = '#1B458F';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';

  // Left flourish
  ctx.beginPath();
  ctx.moveTo(cx - 102, cy);
  ctx.quadraticCurveTo(cx - 50, cy - 1.2, cx - 12, cy);
  ctx.stroke();

  // Right flourish
  ctx.beginPath();
  ctx.moveTo(cx + 12, cy);
  ctx.quadraticCurveTo(cx + 50, cy - 1.2, cx + 102, cy);
  ctx.stroke();

  // Center oval & dots
  ctx.beginPath();
  ctx.ellipse(cx, cy, 4.2, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx - 16, cy, 1.4, 0, Math.PI * 2);
  ctx.arc(cx + 16, cy, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFacultyWaveEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / 180, h / 64);

  const gradA = ctx.createLinearGradient(0, 18, 180, 46);
  gradA.addColorStop(0, 'rgba(169, 153, 212, 0.88)');
  gradA.addColorStop(0.35, 'rgba(230, 136, 153, 0.88)');
  gradA.addColorStop(0.68, 'rgba(245, 186, 133, 0.85)');
  gradA.addColorStop(1, 'rgba(123, 184, 220, 0.88)');

  ctx.fillStyle = gradA;
  ctx.beginPath();
  ctx.moveTo(4, 32);
  ctx.bezierCurveTo(34, 32, 48, 10, 82, 14);
  ctx.bezierCurveTo(114, 18, 128, 50, 174, 32);
  ctx.bezierCurveTo(138, 42, 114, 14, 80, 18);
  ctx.bezierCurveTo(46, 22, 30, 34, 4, 32);
  ctx.closePath();
  ctx.fill();

  const gradB = ctx.createLinearGradient(0, 45, 180, 15);
  gradB.addColorStop(0, 'rgba(125, 175, 217, 0.72)');
  gradB.addColorStop(0.45, 'rgba(234, 149, 159, 0.78)');
  gradB.addColorStop(1, 'rgba(184, 163, 222, 0.78)');

  ctx.fillStyle = gradB;
  ctx.beginPath();
  ctx.moveTo(8, 33);
  ctx.bezierCurveTo(38, 33, 52, 54, 86, 48);
  ctx.bezierCurveTo(118, 42, 134, 14, 174, 31);
  ctx.bezierCurveTo(136, 22, 118, 46, 84, 42);
  ctx.bezierCurveTo(50, 38, 34, 33, 8, 33);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(245, 184, 130, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(14, 32);
  ctx.bezierCurveTo(42, 28, 60, 20, 88, 26);
  ctx.bezierCurveTo(116, 32, 136, 40, 168, 32);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(143, 159, 224, 0.6)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(18, 33);
  ctx.bezierCurveTo(46, 38, 64, 42, 92, 35);
  ctx.bezierCurveTo(120, 28, 140, 24, 168, 31);
  ctx.stroke();

  ctx.restore();
}

function drawDeanSignature(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number
) {
  ctx.save();
  ctx.translate(cx - 88, topY);
  ctx.scale(176 / 220, 56 / 68);
  ctx.strokeStyle = '#274E8E';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(24, 14);
  ctx.bezierCurveTo(26, 24, 28, 34, 29, 44);
  ctx.moveTo(27, 28);
  ctx.bezierCurveTo(36, 22, 44, 26, 39, 36);
  ctx.bezierCurveTo(36, 41, 47, 26, 56, 26);
  ctx.bezierCurveTo(60, 26, 62, 32, 58, 40);
  ctx.bezierCurveTo(54, 48, 48, 54, 42, 58);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(105, 34);
  ctx.bezierCurveTo(96, 34, 93, 43, 102, 44);
  ctx.bezierCurveTo(111, 45, 113, 35, 105, 34);
  ctx.moveTo(114, 23);
  ctx.bezierCurveTo(116, 21, 119, 23, 116, 26);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(134, 10);
  ctx.bezierCurveTo(136, 23, 138, 35, 138, 45);
  ctx.moveTo(148, 11);
  ctx.bezierCurveTo(150, 23, 151, 35, 152, 45);
  ctx.moveTo(126, 37);
  ctx.bezierCurveTo(138, 37, 150, 36, 162, 36);
  ctx.moveTo(176, 34);
  ctx.bezierCurveTo(170, 33, 167, 41, 174, 43);
  ctx.bezierCurveTo(181, 44, 184, 35, 176, 34);
  ctx.stroke();

  ctx.restore();
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  baseSize: number,
  minSize: number,
  maxWidth: number,
  weight: string,
  family: string
): number {
  let size = baseSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) {
      return size;
    }
    size -= 1;
  }
  return minSize;
}

const OFFICIAL_LOGO_PATH =
  '/assets/aistudio/Logo____________________________________________________________________0cf7398d.jpg';

async function drawOfficialPhraKiaoWatermark(
  ctx: CanvasRenderingContext2D
): Promise<void> {
  try {
    const img = await loadImage(OFFICIAL_LOGO_PATH);
    // Crop strictly the left Phra Kiao emblem (x: 60..755, y: 70..950 of 2590x1018)
    const sx = 60;
    const sy = 70;
    const sw = 695;
    const sh = 880;

    const tmp = document.createElement('canvas');
    tmp.width = sw;
    tmp.height = sh;
    const tctx = tmp.getContext('2d');
    if (!tctx) return;

    tctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    const imageData = tctx.getImageData(0, 0, sw, sh);
    const pixels = imageData.data;

    // Make near-white background pixels transparent so pink watermark blends cleanly
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      const minC = Math.min(r, g, b);
      if (minC >= 245) {
        pixels[i + 3] = 0;
      } else if (minC > 210) {
        pixels[i + 3] = Math.round(((245 - minC) / 35) * 255);
      }
    }
    tctx.putImageData(imageData, 0, 0);

    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.drawImage(tmp, 391, 182, 340, 430);
    ctx.restore();
  } catch {
    // Skip watermark if image fails to load
  }
}

export async function renderCertificateCanvas(
  data: CertificateRenderData
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = LOGICAL_W * EXPORT_SCALE;
  canvas.height = LOGICAL_H * EXPORT_SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ไม่สามารถสร้าง Canvas สำหรับส่งออกไฟล์ได้');
  }

  ctx.scale(EXPORT_SCALE, EXPORT_SCALE);

  const thaiFont =
    '"Noto Sans Thai", "IBM Plex Sans Thai", "Plus Jakarta Sans", sans-serif';
  const monoFont = '"JetBrains Mono", monospace';
  const showPinkWatermark = data.pastelPinkWatermark !== false;

  // 1. Paper canvas (Chula pastel pink radial wash or pure white)
  if (showPinkWatermark) {
    const bgGrad = ctx.createRadialGradient(
      LOGICAL_W * 0.5,
      LOGICAL_H * 0.44,
      40,
      LOGICAL_W * 0.5,
      LOGICAL_H * 0.5,
      LOGICAL_W * 0.65
    );
    bgGrad.addColorStop(0, '#FFFFFF');
    bgGrad.addColorStop(0.48, '#FFF9FB');
    bgGrad.addColorStop(1, '#FDF0F6');
    ctx.fillStyle = bgGrad;
  } else {
    ctx.fillStyle = '#FFFFFF';
  }
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  // 2. Soft pastel circle glow behind left side of recipient name
  ctx.save();
  ctx.fillStyle = showPinkWatermark
    ? 'rgba(252, 228, 238, 0.6)'
    : 'rgba(252, 249, 232, 0.72)';
  ctx.beginPath();
  ctx.arc(408, 340, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2b. Centered Chulalongkorn University Official Phra Kiao watermark
  if (showPinkWatermark) {
    await drawOfficialPhraKiaoWatermark(ctx);
  }

  // 3. Subtle decorative corner geometric wave arcs
  ctx.save();
  ctx.strokeStyle = showPinkWatermark ? '#EED2DF' : '#EAE8F3';
  ctx.lineWidth = 1.2;

  const leftArcs: Array<[number, number, number, number, number, number]> = [
    [-40, 490, 150, 510, 270, 810],
    [-40, 530, 130, 550, 235, 810],
    [-40, 570, 110, 590, 200, 810],
    [-40, 610, 90, 630, 165, 810],
    [-40, 650, 70, 670, 130, 810],
    [-40, 690, 50, 710, 95, 810],
  ];
  for (const [x0, y0, cx, cy, x1, y1] of leftArcs) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
  }

  const rightArcs: Array<[number, number, number, number, number, number]> = [
    [540, 810, 740, 520, 1140, 470],
    [590, 810, 770, 555, 1140, 510],
    [640, 810, 800, 590, 1140, 550],
    [690, 810, 830, 625, 1140, 590],
    [740, 810, 860, 660, 1140, 630],
    [790, 810, 890, 695, 1140, 670],
    [680, 510, 820, 650, 860, 810],
    [730, 490, 870, 630, 920, 810],
    [780, 475, 920, 610, 980, 810],
    [830, 465, 970, 595, 1040, 810],
    [880, 458, 1020, 580, 1100, 810],
  ];
  for (const [x0, y0, cx, cy, x1, y1] of rightArcs) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Double royal blue borders & side diamond cutouts
  ctx.save();
  ctx.strokeStyle = '#1B458F';
  ctx.fillStyle = '#1B458F';

  // Top & Bottom outer
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(20, 22);
  ctx.lineTo(1102, 22);
  ctx.moveTo(20, 766);
  ctx.lineTo(1102, 766);
  // Left & Right outer segments
  ctx.moveTo(25, 17);
  ctx.lineTo(25, 335);
  ctx.moveTo(25, 455);
  ctx.lineTo(25, 771);
  ctx.moveTo(1097, 17);
  ctx.lineTo(1097, 335);
  ctx.moveTo(1097, 455);
  ctx.lineTo(1097, 771);
  ctx.stroke();

  // Top & Bottom inner
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(42, 48);
  ctx.lineTo(1080, 48);
  ctx.moveTo(42, 740);
  ctx.lineTo(1080, 740);
  // Left & Right inner segments
  ctx.moveTo(44, 47);
  ctx.lineTo(44, 335);
  ctx.moveTo(44, 455);
  ctx.lineTo(44, 741);
  ctx.moveTo(1078, 47);
  ctx.lineTo(1078, 335);
  ctx.moveTo(1078, 455);
  ctx.lineTo(1078, 741);
  ctx.stroke();

  // Left & Right diamonds
  ctx.beginPath();
  ctx.moveTo(34, 376);
  ctx.lineTo(54, 395);
  ctx.lineTo(34, 414);
  ctx.lineTo(14, 395);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(1087, 376);
  ctx.lineTo(1107, 395);
  ctx.lineTo(1087, 414);
  ctx.lineTo(1067, 395);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5. Faculty emblem & header text
  const emblemW = 126;
  const emblemH = 45;
  ctx.font = `700 20px ${thaiFont}`;
  const facWidth = ctx.measureText(data.facultyName).width;
  const headerTotalW = emblemW + 14 + Math.max(facWidth, 160);
  const headerStartX = (LOGICAL_W - headerTotalW) / 2;

  drawFacultyWaveEmblem(ctx, headerStartX, 74, emblemW, emblemH);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#45435E';
  ctx.font = `700 20px ${thaiFont}`;
  ctx.fillText(data.facultyName, headerStartX + emblemW + 14, 75);

  ctx.fillStyle = '#5B5973';
  ctx.font = `500 12.5px ${thaiFont}`;
  ctx.fillText(data.universityName, headerStartX + emblemW + 14, 102);

  // 6. Main Heading & Intro
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#14123D';
  ctx.font = `600 62px ${thaiFont}`;
  ctx.fillText(data.certificateHeading, LOGICAL_W / 2, 198);

  ctx.fillStyle = '#1E1D3B';
  ctx.font = `400 19px ${thaiFont}`;
  ctx.fillText(data.introText, LOGICAL_W / 2, 232);

  drawOrnamentalDivider(ctx, LOGICAL_W / 2, 254);

  // 7. Recipient Name + 4-point sparkle stars
  const nameText = data.recipientName || 'ระบุชื่อ-นามสกุลผู้รับ';
  const nameSize = fitFontSize(ctx, nameText, 48, 28, 820, '600', thaiFont);
  ctx.font = `600 ${nameSize}px ${thaiFont}`;
  ctx.fillStyle = '#14123D';
  const nameMetrics = ctx.measureText(nameText);
  const nameY = 330;
  ctx.fillText(nameText, LOGICAL_W / 2, nameY);

  const halfNameW = nameMetrics.width / 2;
  drawFourPointStar(ctx, LOGICAL_W / 2 + halfNameW + 20, nameY - nameSize * 0.72, 8);
  drawFourPointStar(ctx, LOGICAL_W / 2 - halfNameW - 18, nameY + 10, 7);

  // 8. Course / Workshop Details
  ctx.fillStyle = '#2A2945';
  ctx.font = `400 18px ${thaiFont}`;
  ctx.fillText(data.participationText, LOGICAL_W / 2, 386);

  const title1 = data.letterSpacedTitle
    ? data.eventTitleLine1.split('').join(' ')
    : data.eventTitleLine1;
  const title2 = data.letterSpacedTitle
    ? data.eventTitleLine2.split('').join(' ')
    : data.eventTitleLine2;

  ctx.fillStyle = '#14123D';
  const t1Size = fitFontSize(ctx, title1, 22, 14, 920, '600', thaiFont);
  ctx.font = `600 ${t1Size}px ${thaiFont}`;
  ctx.fillText(title1, LOGICAL_W / 2, 426);

  if (title2) {
    const t2Size = fitFontSize(ctx, title2, 22, 14, 920, '600', thaiFont);
    ctx.font = `600 ${t2Size}px ${thaiFont}`;
    ctx.fillText(title2, LOGICAL_W / 2, 460);
  }

  if (data.eventSubtitle) {
    ctx.fillStyle = '#252440';
    const subSize = fitFontSize(
      ctx,
      data.eventSubtitle,
      21,
      14,
      880,
      '400',
      thaiFont
    );
    ctx.font = `400 ${subSize}px ${thaiFont}`;
    ctx.fillText(data.eventSubtitle, LOGICAL_W / 2, 496);
  }

  ctx.fillStyle = '#2A2945';
  const dvSize = fitFontSize(ctx, data.dateAndVenue, 18, 13, 920, '400', thaiFont);
  ctx.font = `400 ${dvSize}px ${thaiFont}`;
  ctx.fillText(data.dateAndVenue, LOGICAL_W / 2, 534);

  // 9. Second ornamental divider & Signature block
  drawOrnamentalDivider(ctx, LOGICAL_W / 2, 578);

  if (data.showSignature !== false) {
    drawDeanSignature(ctx, LOGICAL_W / 2, 590);
  }

  ctx.fillStyle = '#14123D';
  ctx.font = `700 14px ${thaiFont}`;
  ctx.fillText(data.signerName, LOGICAL_W / 2, 668);

  ctx.fillStyle = '#3B3957';
  ctx.font = `400 12px ${thaiFont}`;
  ctx.fillText(data.signerTitle, LOGICAL_W / 2, 688);

  // 10. Revoked Stamp if revoked
  if (data.status === 'revoked') {
    ctx.save();
    ctx.fillStyle = 'rgba(254, 242, 242, 0.95)';
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 2;
    ctx.fillRect(830, 62, 220, 36);
    ctx.strokeRect(830, 62, 220, 36);
    ctx.fillStyle = '#DC2626';
    ctx.font = `600 14px ${thaiFont}`;
    ctx.fillText('เอกสารถูกเพิกถอน (REVOKED)', 940, 85);
    ctx.restore();
  }

  // 11. Scannable QR Code badge inside bottom-right inner frame
  if (data.showQrCode && data.verificationCode) {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://example.com';
    const verifyUrl = `${origin}/?verify=${encodeURIComponent(data.verificationCode)}`;
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#14123D', light: '#FFFFFF' },
    });
    const qrImg = await loadImage(qrDataUrl);

    const boxW = 166;
    const boxH = 68;
    const boxX = 1054 - boxW;
    const boxY = 734 - boxH - 6;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.strokeStyle = showPinkWatermark ? '#ECCAD9' : '#DDDBE9';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.drawImage(qrImg, boxX + 6, boxY + 6, 56, 56);

    ctx.textAlign = 'left';
    ctx.fillStyle = showPinkWatermark ? '#C74B7A' : '#5B5FC7';
    ctx.font = `600 9px ${thaiFont}`;
    ctx.fillText('สแกนตรวจสอบ', boxX + 68, boxY + 20);

    ctx.fillStyle = '#474663';
    ctx.font = `500 8.5px ${monoFont}`;
    ctx.fillText(data.verificationCode, boxX + 68, boxY + 36);

    ctx.fillStyle = '#76748F';
    ctx.font = `400 8px ${thaiFont}`;
    ctx.fillText('CU Certify Verify', boxX + 68, boxY + 52);
    ctx.restore();
  }

  // 12. Bottom-right certificate number outside frame
  if (data.certificateNumber) {
    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#4A4865';
    ctx.font = `400 12px ${monoFont}`;
    ctx.fillText(data.certificateNumber, 1096, 787);
    ctx.restore();
  }

  return canvas;
}

function buildSafeFilename(data: CertificateRenderData, ext: 'pdf' | 'png'): string {
  const num = (data.certificateNumber || '001').replace(/[^\w-]/g, '');
  const cleanName = (data.recipientName || 'certificate')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[\\/:*?"<>|]/g, '')
    .slice(0, 40);
  return `certificate-${num}-${cleanName}.${ext}`;
}

export async function downloadCertificatePng(
  data: CertificateRenderData
): Promise<void> {
  const canvas = await renderCertificateCanvas(data);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png', 1.0)
  );
  if (!blob) {
    throw new Error('ไม่สามารถสร้างไฟล์ PNG ได้');
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = buildSafeFilename(data, 'png');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadCertificatePdf(
  data: CertificateRenderData
): Promise<void> {
  const canvas = await renderCertificateCanvas(data);
  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  pdf.addImage(imgData, 'PNG', 0, 0, 297, 210, undefined, 'FAST');
  pdf.save(buildSafeFilename(data, 'pdf'));
}
