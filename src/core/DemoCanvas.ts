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
    desc: string;
    accent: string;
    isPortrait: boolean;
  }
): void {
  const { x, y, w, h, badge, title, desc, accent, isPortrait } = opts;
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fill();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.setLineDash([]);

  const pad = isPortrait ? 20 : 22;
  const badgeFont = isPortrait ? 18 : 16;
  ctx.font = `700 ${badgeFont}px "Noto Sans TC", "PingFang TC", system-ui, sans-serif`;
  const badgeW = Math.min(w - pad * 2, ctx.measureText(badge).width + 24);
  const badgeH = isPortrait ? 34 : 30;
  drawRoundedRectPath(ctx, x + pad, y + pad, badgeW, badgeH, 999);
  ctx.fillStyle = accent;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, x + pad + 12, y + pad + badgeH / 2 + 1);

  ctx.textBaseline = 'top';
  ctx.fillStyle = '#0f172a';
  const titleFont = isPortrait ? 26 : 22;
  ctx.font = `800 ${titleFont}px "Noto Sans TC", "PingFang TC", system-ui, sans-serif`;
  const titleLines = drawWrappedText(
    ctx,
    title,
    x + pad,
    y + pad + badgeH + 14,
    w - pad * 2,
    titleFont * 1.3,
    2
  );

  ctx.fillStyle = '#475569';
  const descFont = isPortrait ? 20 : 17;
  ctx.font = `500 ${descFont}px "Noto Sans TC", "PingFang TC", system-ui, sans-serif`;
  drawWrappedText(
    ctx,
    desc,
    x + pad,
    y + pad + badgeH + 18 + titleLines * titleFont * 1.3,
    w - pad * 2,
    descFont * 1.4,
    3
  );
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
 * 完全零外部圖片資源，切換語系時可即時重繪。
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

  // Crisp soft studio backdrop
  const bg = ctx.createLinearGradient(0, 0, cw, ch);
  bg.addColorStop(0, '#f0fdfa');
  bg.addColorStop(0.55, '#f8fafc');
  bg.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  if (isPortrait) {
    // 9:16 Mobile Portrait Layout (720 x 1280)
    const pad = 40;
    const innerW = cw - pad * 2;

    // Header
    ctx.fillStyle = '#0f766e';
    ctx.font = '800 42px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('GoodShot', pad, 42);
    ctx.fillStyle = '#475569';
    ctx.font = '600 22px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    drawWrappedText(ctx, t('demoSubtitle'), pad, 96, innerW, 30, 2);

    // Guishan Island Hero Card
    const heroY = 158;
    const heroH = 380;
    drawGuishanIllustration(ctx, pad, heroY, innerW, heroH);

    // Arrow hint pill overlaid at bottom-left of hero
    const hintText = t('demoArrowTitle');
    ctx.font = '700 20px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    const hw = Math.min(innerW - 36, ctx.measureText(hintText).width + 36);
    drawRoundedRectPath(ctx, pad + 18, heroY + heroH - 58, hw, 40, 999);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.96)';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.textBaseline = 'middle';
    ctx.fillText(hintText, pad + 36, heroY + heroH - 37);

    // 3 stacked practice zones below hero
    const gap = 22;
    const z1Y = heroY + heroH + 28;
    const zH = 200;
    drawPracticeZone(ctx, {
      x: pad,
      y: z1Y,
      w: innerW,
      h: zH,
      badge: t('demoBadgeText'),
      title: t('demoTextTitle'),
      desc: t('demoTextDesc'),
      accent: '#0ea5e9',
      isPortrait: true
    });
    drawPracticeZone(ctx, {
      x: pad,
      y: z1Y + zH + gap,
      w: innerW,
      h: zH,
      badge: t('demoBadgePen'),
      title: t('demoPenTitle'),
      desc: t('demoPenDesc'),
      accent: '#10b981',
      isPortrait: true
    });
    drawPracticeZone(ctx, {
      x: pad,
      y: z1Y + (zH + gap) * 2,
      w: innerW,
      h: zH,
      badge: t('demoBadgeCrop'),
      title: t('demoCropTitle'),
      desc: t('demoCropDesc'),
      accent: '#f59e0b',
      isPortrait: true
    });
  } else {
    // 16:9 Desktop Landscape Layout (1280 x 720)
    const pad = 48;

    // Header
    ctx.fillStyle = '#0f766e';
    ctx.font = '800 38px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('GoodShot', pad, 36);
    ctx.fillStyle = '#475569';
    ctx.font = '600 20px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    ctx.fillText(t('demoSubtitle'), pad + 210, 48);

    // Left: Guishan Island Hero Card
    const topY = 104;
    const bottomH = ch - topY - pad;
    const leftW = 672;
    drawGuishanIllustration(ctx, pad, topY, leftW, bottomH);

    // Overlay badge inside hero
    const badgeTxt = `${t('demoBadgeArrow')} · ${t('demoArrowTitle')}`;
    ctx.font = '700 18px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    const bw = Math.min(leftW - 44, ctx.measureText(badgeTxt).width + 36);
    drawRoundedRectPath(ctx, pad + 22, topY + 22, bw, 38, 999);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.96)';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeTxt, pad + 40, topY + 42);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    ctx.font = '500 16px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
    ctx.textBaseline = 'bottom';
    ctx.fillText(t('demoArrowDesc'), pad + 24, topY + bottomH - 20);

    // Right column: 3 practice cards
    const rightX = pad + leftW + 28;
    const rightW = cw - rightX - pad;
    const gap = 20;
    const cardH = Math.floor((bottomH - gap * 2) / 3);

    drawPracticeZone(ctx, {
      x: rightX,
      y: topY,
      w: rightW,
      h: cardH,
      badge: t('demoBadgeText'),
      title: t('demoTextTitle'),
      desc: t('demoTextDesc'),
      accent: '#0ea5e9',
      isPortrait: false
    });
    drawPracticeZone(ctx, {
      x: rightX,
      y: topY + cardH + gap,
      w: rightW,
      h: cardH,
      badge: t('demoBadgePen'),
      title: t('demoPenTitle'),
      desc: t('demoPenDesc'),
      accent: '#10b981',
      isPortrait: false
    });
    drawPracticeZone(ctx, {
      x: rightX,
      y: topY + (cardH + gap) * 2,
      w: rightW,
      h: cardH,
      badge: t('demoBadgeCrop'),
      title: t('demoCropTitle'),
      desc: t('demoCropDesc'),
      accent: '#f59e0b',
      isPortrait: false
    });
  }

  return off;
}
