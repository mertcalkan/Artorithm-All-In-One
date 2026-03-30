import { ColorTheme } from '../KeithHaring';

const TUBE_WIDTH = 140;
const TUBE_INNER_WIDTH = 110;

export const drawRadiantCutout = (
  ctx: CanvasRenderingContext2D,
  landmarks: any[],
  colors: ColorTheme,
  isHeadFilled: boolean, // Yeni Parametre
  isBodyFilled: boolean  // Yeni Parametre
) => {
  const chains = [
    [11, 13, 15], [12, 14, 16], // Arms
    [11, 23, 25, 27], [12, 24, 26, 28], // Sides/Legs
    [11, 12], [23, 24], // Torso
  ];

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = colors.primary;
  ctx.fillStyle = colors.primary; // Dolgu rengini ayarla

  // 1. Draw Thick Outline (Vücut Ana Hattı)
  chains.forEach((chain) => {
    ctx.beginPath();
    chain.forEach((idx, i) => {
      const p = landmarks[idx];
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.lineWidth = TUBE_WIDTH;
    ctx.stroke();
  });

  // 2. Erase Inner (Cutout) -> Sadece Vücut Boyama KAPALI ise çalışır
  if (!isBodyFilled) {
    ctx.globalCompositeOperation = "destination-out";
    chains.forEach((chain) => {
      ctx.beginPath();
      chain.forEach((idx, i) => {
        const p = landmarks[idx];
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.lineWidth = TUBE_INNER_WIDTH;
      ctx.stroke();
    });
    ctx.globalCompositeOperation = "source-over";
  }

  // 3. Head (Radiant)
  const nose = landmarks[0];
  const leftEar = landmarks[7];
  const rightEar = landmarks[8];

  if (nose && leftEar && rightEar) {
    // 1. dynamic radius
    const headWidth = Math.hypot(
      rightEar.x - leftEar.x,
      rightEar.y - leftEar.y
    );
    const headRadius = headWidth * 0.65;

    // 2. draw head
    ctx.beginPath();
    ctx.arc(nose.x, nose.y - 30, headRadius, 0, Math.PI * 2);

    // Kafa Boyama AÇIK ise doldur
    if (isHeadFilled) {
      ctx.fill();
    }

    ctx.lineWidth = Math.max(12, 1 * 0.25);
    ctx.strokeStyle = colors.primary;
    ctx.stroke();

    // 3. radiant rays (unchanged)
    drawRadiantLines(
      ctx,
      nose.x,
      nose.y - 30,
      headRadius * 1.8,
      colors.primary
    );
  }

  ctx.restore();
};

const drawRadiantLines = (ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) => {
  ctx.lineWidth = 15;
  ctx.strokeStyle = color;
  const count = 7;
  for (let i = 0; i < count; i++) {
    const angle = Math.PI + (i / (count - 1)) * Math.PI;
    const sx = x + Math.cos(angle) * radius;
    const sy = y + Math.sin(angle) * radius;
    const ex = x + Math.cos(angle) * (radius + 40);
    const ey = y + Math.sin(angle) * (radius + 40);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }
};