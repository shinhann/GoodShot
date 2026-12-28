import type { TranslationKey } from '../i18n/locales';

/**
 * 在指定最大寬度內自動斷行繪製文字（支援無空白的 CJK 字元與有空白的英文單字）。
 */
function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const lines: string[] = [];
  const hasSpaces = text.includes(' ');
  if (hasSpaces && !/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(text)) {
    const words = text.split(' ');
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
  } else {
    let cur = '';
    for (const ch of text) {
      const test = cur + ch;
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = ch;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
  }
  const shown = lines.slice(0, maxLines);
  shown.forEach((line, idx) => ctx.fillText(line, x, y + idx * lineHeight));
  return shown.length;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

function drawPracticeZone(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    w: number;
    h: number;
    badge: string;
    title: string;
    desc?: string;
    samplePill?: string;
    accent: string;
    compact?: boolean;
  }
): void {
  const { x, y, w, h, badge, title, desc, samplePill, accent, compact = false } = opts;
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fill();
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.setLineDash([]);

  const pad = compact ? 16 : 20;
  const badgeFont = compact ? 14 : 15;
  ctx.font = `700 ${badgeFont}px "Noto Sans TC", "PingFang TC", system-ui, sans-serif`;
  const badgeW = Math.min(w - pad * 2, ctx.measureText(badge).width + 20);
  const badgeH = compact ? 26 : 28;
  drawRoundedRectPath(ctx, x + pad, y + pad, badgeW, badgeH, 999);
  ctx.fillStyle = accent;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, x + pad + 10, y + pad + badgeH / 2 + 0.5);

  ctx.textBaseline = 'top';
  ctx.fillStyle = '#0f172a';
  const titleFont = compact ? 19 : 21;
  ctx.font = `800 ${titleFont}px "Noto Sans TC", "PingFang TC", system-ui, sans-serif`;
  const titleY = y + pad + badgeH + 10;
  const titleLines = drawWrappedText(ctx, title, x + pad, titleY, w - pad * 2, titleFont * 1.28, 2);

  const afterTitleY = titleY + titleLines * titleFont * 1.28 + 8;

  if (samplePill) {
    const pillH = compact ? 42 : 48;
    const pillY = Math.min(y + h - pad - pillH, afterTitleY + 6);
    drawRoundedRectPath(ctx, x + pad, pillY, w - pad * 2, pillH, 10);
    ctx.fillStyle = '#fef2f2';
    ctx.fill();
    ctx.strokeStyle = '#fecaca';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#991b1b';
    ctx.font = `800 ${compact ? 20 : 22}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textBaseline = 'middle';
    ctx.fillText(samplePill, x + pad + 14, pillY + pillH / 2 + 1);
  } else if (desc) {
    ctx.fillStyle = '#475569';
    const descFont = compact ? 15 : 16;
    ctx.font = `500 ${descFont}px "Noto Sans TC", "PingFang TC", system-ui, sans-serif`;
    drawWrappedText(ctx, desc, x + pad, afterTitleY, w - pad * 2, descFont * 1.38, 3);
  }
  ctx.restore();
}

function drawGuishanIllustration(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, 24);
  ctx.clip();

  // Deep teal / ink-green sky matching GoodShot v5 PWA icon
  const sky = ctx.createLinearGradient(x, y, x + w * 0.35, y + h);
  sky.addColorStop(0, '#0d9488');
  sky.addColorStop(0.55, '#0f766e');
  sky.addColorStop(1, '#0f172a');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);

  // Subtle mountain silhouette of Guishan Island (Yilan)
  const horizonY = y + h * 0.72;
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.06, horizonY);
  ctx.lineTo(x + w * 0.24, horizonY - h * 0.14);
  ctx.lineTo(x + w * 0.44, horizonY - h * 0.42);
  ctx.lineTo(x + w * 0.56, horizonY - h * 0.30);
  ctx.lineTo(x + w * 0.71, horizonY - h * 0.12);
  ctx.lineTo(x + w * 0.82, horizonY - h * 0.20);
  ctx.lineTo(x + w * 0.94, horizonY);
  ctx.closePath();
  ctx.fillStyle = '#042f2e';
  ctx.fill();

  // Sunlit ridge highlight
  ctx.beginPath();
  ctx.moveTo(x + w * 0.44, horizonY - h * 0.42);
  ctx.lineTo(x + w * 0.56, horizonY - h * 0.30);
  ctx.lineTo(x + w * 0.48, horizonY);
  ctx.lineTo(x + w * 0.24, horizonY - h * 0.14);
  ctx.closePath();
  ctx.fillStyle = 'rgba(20, 184, 166, 0.28)';
  ctx.fill();
  ctx.restore();

  // Pacific Ocean strip & right-side wave sparkles
  const sea = ctx.createLinearGradient(0, horizonY, 0, y + h);
  sea.addColorStop(0, '#0b3f3d');
  sea.addColorStop(1, '#020617');
  ctx.fillStyle = sea;
  ctx.fillRect(x, horizonY, w, y + h - horizonY);

  const ripples = [
    { rx: 0.62, ry: 0.24, rw: 0.24, rh: 0.022, a: 0.42 },
    { rx: 0.67, ry: 0.46, rw: 0.17, rh: 0.018, a: 0.3 },
    { rx: 0.72, ry: 0.68, rw: 0.1, rh: 0.014, a: 0.2 }
  ];
  const seaH = y + h - horizonY;
  for (const rp of ripples) {
    ctx.fillStyle = `rgba(153, 246, 228, ${rp.a})`;
    drawRoundedRectPath(ctx, x + w * rp.rx, horizonY + seaH * rp.ry, w * rp.rw, Math.max(4, seaH * rp.rh), 99);
    ctx.fill();
  }

  // Gentle target marker circle near Guishan summit so users know where to point an arrow
  const peakX = x + w * 0.44;
  const peakY = horizonY - h * 0.42;
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(peakX, peakY, Math.min(w, h) * 0.08, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

/**
 * 即時繪製龜山島互動練習畫布（桌機 16:9：1280×720／手機直向 9:16：720×1280）。
 * 內建 5 大互動練習區：箭頭、文字/便利貼、筆刷/局部擦、馬賽克/模糊、插入圖片→不規則裁切。
 */
export function buildDemoCanvas(
  t: (key: TranslationKey) => string,
  isPortrait: boolean
): HTMLCanvasElement {
  const cw = isPortrait ? 720 : 1280;
  const ch = isPortrait ? 1280 : 720;
  const off = document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const ctx = off.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, cw, ch);
  bg.addColorStop(0, '#f0fdfa');
  bg.addColorStop(0.55, '#f8fafc');
  bg.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  if (isPortrait) {
    // 9:16 Mobile Portrait Layout (720 x 1280)
    const pad = 34;
    const innerW = cw - pad * 2;

    ctx.fillStyle = '#0f766e';
    ctx.font = '800 38px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('GoodShot', pad, 30);
    ctx.fillStyle = '#475569';
    ctx.font = '600 19px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    drawWrappedText(ctx, t('demoSubtitle'), pad, 78, innerW, 26, 2);

    const heroY = 136;
    const heroH = 310;
    drawGuishanIllustration(ctx, pad, heroY, innerW, heroH);

    const hintText = `${t('demoBadgeArrow')} · ${t('demoArrowTitle')}`;
    ctx.font = '700 18px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    const hw = Math.min(innerW - 32, ctx.measureText(hintText).width + 32);
    drawRoundedRectPath(ctx, pad + 16, heroY + heroH - 52, hw, 36, 999);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.96)';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.textBaseline = 'middle';
    ctx.fillText(hintText, pad + 32, heroY + heroH - 33);

    // 4 stacked compact practice cards
    const gap = 16;
    const startY = heroY + heroH + 22;
    const cardH = Math.floor((ch - startY - pad - gap * 3) / 4);
    drawPracticeZone(ctx, {
      x: pad,
      y: startY,
      w: innerW,
      h: cardH,
      badge: t('demoBadgeText'),
      title: t('demoTextTitle'),
      desc: t('demoTextDesc'),
      accent: '#0ea5e9',
      compact: true
    });
    drawPracticeZone(ctx, {
      x: pad,
      y: startY + (cardH + gap),
      w: innerW,
      h: cardH,
      badge: t('demoBadgePen'),
      title: t('demoPenTitle'),
      desc: t('demoPenDesc'),
      accent: '#10b981',
      compact: true
    });
    drawPracticeZone(ctx, {
      x: pad,
      y: startY + (cardH + gap) * 2,
      w: innerW,
      h: cardH,
      badge: t('demoBadgeMask'),
      title: t('demoMaskTitle'),
      samplePill: t('demoMaskSample'),
      accent: '#ef4444',
      compact: true
    });
    drawPracticeZone(ctx, {
      x: pad,
      y: startY + (cardH + gap) * 3,
      w: innerW,
      h: cardH,
      badge: t('demoBadgeCrop'),
      title: t('demoCropTitle'),
      desc: t('demoCropDesc'),
      accent: '#f59e0b',
      compact: true
    });
  } else {
    // 16:9 Desktop Landscape Layout (1280 x 720)
    const pad = 42;

    ctx.fillStyle = '#0f766e';
    ctx.font = '800 36px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('GoodShot', pad, 32);
    ctx.fillStyle = '#475569';
    ctx.font = '600 19px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    ctx.fillText(t('demoSubtitle'), pad + 204, 44);

    // Left: Guishan Island Hero Card
    const topY = 96;
    const bottomH = ch - topY - pad;
    const leftW = 540;
    drawGuishanIllustration(ctx, pad, topY, leftW, bottomH);

    const badgeTxt = `${t('demoBadgeArrow')} · ${t('demoArrowTitle')}`;
    ctx.font = '700 17px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    const bw = Math.min(leftW - 40, ctx.measureText(badgeTxt).width + 32);
    drawRoundedRectPath(ctx, pad + 20, topY + 20, bw, 36, 999);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.96)';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeTxt, pad + 36, topY + 39);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    ctx.font = '500 15px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    ctx.textBaseline = 'bottom';
    drawWrappedText(ctx, t('demoArrowDesc'), pad + 22, topY + bottomH - 42, leftW - 44, 22, 2);

    // Right 2x2 grid of practice zones
    const rightX = pad + leftW + 24;
    const rightW = cw - rightX - pad;
    const gap = 18;
    const cellW = Math.floor((rightW - gap) / 2);
    const cellH = Math.floor((bottomH - gap) / 2);

    drawPracticeZone(ctx, {
      x: rightX,
      y: topY,
      w: cellW,
      h: cellH,
      badge: t('demoBadgeText'),
      title: t('demoTextTitle'),
      desc: t('demoTextDesc'),
      accent: '#0ea5e9'
    });
    drawPracticeZone(ctx, {
      x: rightX + cellW + gap,
      y: topY,
      w: cellW,
      h: cellH,
      badge: t('demoBadgePen'),
      title: t('demoPenTitle'),
      desc: t('demoPenDesc'),
      accent: '#10b981'
    });
    drawPracticeZone(ctx, {
      x: rightX,
      y: topY + cellH + gap,
      w: cellW,
      h: cellH,
      badge: t('demoBadgeMask'),
      title: t('demoMaskTitle'),
      samplePill: t('demoMaskSample'),
      accent: '#ef4444'
    });
    drawPracticeZone(ctx, {
      x: rightX + cellW + gap,
      y: topY + cellH + gap,
      w: cellW,
      h: cellH,
      badge: t('demoBadgeCrop'),
      title: t('demoCropTitle'),
      desc: t('demoCropDesc'),
      accent: '#f59e0b'
    });
  }

  return off;
}
