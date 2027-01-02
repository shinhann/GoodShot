import type {
  AnnotationObject,
  ArrowObject,
  BgCropMode,
  Bounds,
  EmojiObject,
  ImageCropMode,
  ImageObject,
  MaskObject,
  PenObject,
  Point,
  ShapeObject,
  StepObject,
  TextObject
} from '../types/editor';
import { getContrastStroke, getContrastText } from './colors';
import { drawPenStroke } from './Brushes';
import { drawFreehandCropOverlay } from './FreehandCrop';
import { getArrowCurveMidpoint, getDeleteBtnCenter, getGroupBounds, getObjectBounds, getRotatableHandles, rotatePoint } from './HitTest';

export function formatCircledNumber(n: number): string {
  if (n >= 1 && n <= 20) return String.fromCharCode(0x245f + n);
  return String(n);
}

export function drawShape(c: CanvasRenderingContext2D, obj: ShapeObject): void {
  c.save();
  c.strokeStyle = obj.color;
  c.lineWidth = Math.max(1, obj.strokeWidth);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (obj.dashed) {
    c.setLineDash([Math.max(6, obj.strokeWidth * 2), Math.max(5, obj.strokeWidth * 1.5)]);
  }
  if (obj.shadow) {
    c.shadowColor = 'rgba(0, 0, 0, 0.35)';
    c.shadowBlur = 8;
    c.shadowOffsetY = 2;
  }

  if (obj.shape === 'line') {
    c.beginPath();
    c.moveTo(obj.x, obj.y);
    c.lineTo(obj.x + obj.w, obj.y + obj.h);
    c.stroke();
    c.restore();
    return;
  }

  const x = obj.w < 0 ? obj.x + obj.w : obj.x;
  const y = obj.h < 0 ? obj.y + obj.h : obj.y;
  const w = Math.abs(obj.w);
  const h = Math.abs(obj.h);
  if (w < 2 || h < 2) {
    c.restore();
    return;
  }

  const rot = obj.rotation || 0;
  let drawX = x;
  let drawY = y;
  if (rot) {
    c.translate(x + w / 2, y + h / 2);
    c.rotate(rot);
    drawX = -w / 2;
    drawY = -h / 2;
  }

  c.beginPath();
  if (obj.shape === 'ellipse') {
    c.ellipse(drawX + w / 2, drawY + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (obj.shape === 'roundRect') {
    const r = Math.min(obj.borderRadius ?? 18, w / 2, h / 2);
    c.roundRect(drawX, drawY, w, h, r);
  } else {
    c.rect(drawX, drawY, w, h);
  }
  const fillMode = obj.fillMode ?? 'none';
  if (fillMode === 'soft' || fillMode === 'solid') {
    c.save();
    c.fillStyle = obj.color;
    c.globalAlpha = fillMode === 'soft' ? 0.22 : 1;
    c.fill();
    c.restore();
    if (fillMode === 'solid') {
      // Remove outer drop shadow duplication on stroke when solid fill already cast it
      c.shadowColor = 'transparent';
    }
  }
  if (fillMode !== 'solid' || obj.dashed) {
    c.stroke();
  }
  c.restore();
}

export function drawSpotlights(
  c: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  spotlights: ShapeObject[]
): void {
  if (spotlights.length === 0) return;
  const maxOpacity = Math.max(...spotlights.map((s) => s.spotlightOpacity || 0.55));
  c.save();
  c.fillStyle = `rgba(0, 0, 0, ${Math.max(0.15, Math.min(0.85, maxOpacity))})`;
  c.beginPath();
  c.rect(0, 0, cw, ch);
  for (const s of spotlights) {
    const x = s.w < 0 ? s.x + s.w : s.x;
    const y = s.h < 0 ? s.y + s.h : s.y;
    const w = Math.abs(s.w);
    const h = Math.abs(s.h);
    if (w < 2 || h < 2) continue;
    const rot = s.rotation || 0;
    c.save();
    let sx = x;
    let sy = y;
    if (rot) {
      c.translate(x + w / 2, y + h / 2);
      c.rotate(rot);
      sx = -w / 2;
      sy = -h / 2;
    }
    if (s.shape === 'ellipse') {
      c.moveTo(sx + w, sy + h / 2);
      c.ellipse(sx + w / 2, sy + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (s.shape === 'roundRect') {
      const r = Math.min(s.borderRadius ?? 18, w / 2, h / 2);
      c.roundRect(sx, sy, w, h, r);
    } else {
      c.rect(sx, sy, w, h);
    }
    c.restore();
  }
  c.fill('evenodd');
  c.restore();
}

export function drawArrow(c: CanvasRenderingContext2D, obj: ArrowObject): void {
  const { x1, y1, x2, y2, color, style } = obj;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const stroke = getContrastStroke(color);
  // 箭頭本體維持黃金比例；obj.width 滑桿改為專門控制外框粗細（0 = 無外框，100% 相容舊專案檔）
  const borderWidth = Math.max(0, (obj.width !== undefined ? obj.width : 8) * 1.25);

  if (obj.cx !== undefined && obj.cy !== undefined) {
    const cx = obj.cx;
    const cy = obj.cy;
    const tx = x2 - cx;
    const ty = y2 - cy;
    const endAngle = Math.hypot(tx, ty) > 1 ? Math.atan2(ty, tx) : Math.atan2(dy, dx);
    const cosA = Math.cos(endAngle);
    const sinA = Math.sin(endAngle);

    c.save();
    if (obj.shadow !== false) {
      c.shadowColor = 'rgba(0, 0, 0, 0.25)';
      c.shadowBlur = 8;
      c.shadowOffsetY = 2;
    }

    if (style === 'tapered') {
      const tailR = Math.max(1.8, len * 0.016);
      const neckW = Math.max(6, len * 0.13);
      const headL = Math.max(18, len * 0.34);
      const headW = Math.max(18, len * 0.34);
      const notch = headL * 0.32;
      const neckDist = Math.max(4, headL - notch);
      const neckTargetX = x2 - cosA * neckDist;
      const neckTargetY = y2 - sinA * neckDist;

      const steps = 16;
      const leftPts: Array<{ x: number; y: number }> = [];
      const rightPts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const mt = 1 - t;
        const px = mt * mt * x1 + 2 * mt * t * cx + t * t * neckTargetX;
        const py = mt * mt * y1 + 2 * mt * t * cy + t * t * neckTargetY;
        const dtx = 2 * mt * (cx - x1) + 2 * t * (neckTargetX - cx);
        const dty = 2 * mt * (cy - y1) + 2 * t * (neckTargetY - cy);
        const dLen = Math.hypot(dtx, dty) || 1;
        const nx = -dty / dLen;
        const ny = dtx / dLen;
        const hw = tailR + (neckW / 2 - tailR) * t;
        leftPts.push({ x: px + nx * hw, y: py + ny * hw });
        rightPts.push({ x: px - nx * hw, y: py - ny * hw });
      }

      const baseX = x2 - cosA * headL;
      const baseY = y2 - sinA * headL;
      const perpX = -sinA;
      const perpY = cosA;

      c.beginPath();
      c.moveTo(leftPts[0].x, leftPts[0].y);
      for (let i = 1; i < leftPts.length; i++) c.lineTo(leftPts[i].x, leftPts[i].y);
      c.lineTo(baseX + perpX * (headW / 2), baseY + perpY * (headW / 2));
      c.lineTo(x2, y2);
      c.lineTo(baseX - perpX * (headW / 2), baseY - perpY * (headW / 2));
      for (let i = rightPts.length - 1; i >= 0; i--) c.lineTo(rightPts[i].x, rightPts[i].y);
      c.closePath();

      c.lineJoin = 'round';
      if (borderWidth > 0) {
        c.strokeStyle = stroke;
        c.lineWidth = borderWidth;
        c.stroke();
      }
      c.shadowColor = 'transparent';
      c.fillStyle = color;
      c.fill();
    } else {
      const sw = Math.max(2.5, len * 0.055);
      const hl = Math.max(14, len * 0.28);
      const wy = hl * 0.65;
      const baseX = x2 - cosA * hl;
      const baseY = y2 - sinA * hl;
      const perpX = -sinA;
      const perpY = cosA;
      c.lineCap = 'round';
      c.lineJoin = 'round';

      const path = () => {
        c.beginPath();
        c.moveTo(x1, y1);
        c.quadraticCurveTo(cx, cy, x2 - cosA * 2, y2 - sinA * 2);
        c.moveTo(baseX + perpX * wy, baseY + perpY * wy);
        c.lineTo(x2, y2);
        c.lineTo(baseX - perpX * wy, baseY - perpY * wy);
      };
      if (borderWidth > 0) {
        path();
        c.strokeStyle = stroke;
        c.lineWidth = sw + borderWidth;
        c.stroke();
      }
      c.shadowColor = 'transparent';
      path();
      c.strokeStyle = color;
      c.lineWidth = sw;
      c.stroke();
    }
    c.restore();
    return;
  }

  const angle = Math.atan2(dy, dx);

  c.save();
  c.translate(x1, y1);
  c.rotate(angle);
  if (obj.shadow !== false) {
    c.shadowColor = 'rgba(0, 0, 0, 0.25)';
    c.shadowBlur = 8;
    c.shadowOffsetY = 2;
  }

  if (style === 'tapered') {
    const tailR = Math.max(1.8, len * 0.016);
    const neckW = Math.max(6, len * 0.13);
    const headL = Math.max(18, len * 0.34);
    const headW = Math.max(18, len * 0.34);
    const notch = headL * 0.32;

    c.beginPath();
    c.arc(tailR, 0, tailR, Math.PI * 0.5, Math.PI * 1.5);
    c.lineTo(len - headL + notch, -neckW / 2);
    c.lineTo(len - headL, -headW / 2);
    c.lineTo(len, 0);
    c.lineTo(len - headL, headW / 2);
    c.lineTo(len - headL + notch, neckW / 2);
    c.closePath();

    c.lineJoin = 'round';
    if (borderWidth > 0) {
      c.strokeStyle = stroke;
      c.lineWidth = borderWidth;
      c.stroke();
    }
    c.shadowColor = 'transparent';
    c.fillStyle = color;
    c.fill();
  } else {
    const sw = Math.max(2.5, len * 0.055);
    const hl = Math.max(14, len * 0.28);
    const wy = hl * 0.65;
    c.lineCap = 'round';
    c.lineJoin = 'round';

    const path = () => {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(len - 2, 0);
      c.moveTo(len - hl, -wy);
      c.lineTo(len, 0);
      c.lineTo(len - hl, wy);
    };
    if (borderWidth > 0) {
      path();
      c.strokeStyle = stroke;
      c.lineWidth = sw + borderWidth;
      c.stroke();
    }
    c.shadowColor = 'transparent';
    path();
    c.strokeStyle = color;
    c.lineWidth = sw;
    c.stroke();
  }
  c.restore();
}

export function drawPen(c: CanvasRenderingContext2D, obj: PenObject): void {
  drawPenStroke(c, obj);
}

export function drawTextObj(c: CanvasRenderingContext2D, obj: TextObject): void {
  c.save();
  const ff = obj.fontFamily || '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
  const isBpmf = ff.includes('Bpmf Iansui');
  c.font = `${isBpmf ? 400 : 700} ${obj.fontSize}px ${ff}`;
  c.textBaseline = 'middle';
  const extCtx = c as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in extCtx && obj.style === 'outline' && !isBpmf) {
    extCtx.letterSpacing = `${Math.max(1, Math.round(obj.fontSize * 0.04))}px`;
  }
  const lines = (obj.text || '').split('\n');
  const lh = obj.fontSize * 1.25;
  const maxW = Math.max(...lines.map((l) => c.measureText(l).width), 20);
  const padX = Math.max(8, obj.fontSize * 0.43);
  const padY = Math.max(5, obj.fontSize * 0.28);
  const w = maxW + padX * 2;
  const h = lines.length * lh + padY * 2;
  obj._w = w;
  obj._h = h;

  const useShadow = obj.shadow !== false;

  if (obj.rotation) {
    c.translate(obj.x + w / 2, obj.y + h / 2);
    c.rotate(obj.rotation);
    c.translate(-(obj.x + w / 2), -(obj.y + h / 2));
  }

  if (obj.style === 'capsule') {
    if (useShadow) {
      c.shadowColor = 'rgba(0,0,0,0.28)';
      c.shadowBlur = 8;
      c.shadowOffsetY = 2;
    }
    c.fillStyle = obj.color;
    c.strokeStyle = getContrastStroke(obj.color);
    c.lineWidth = Math.max(2, obj.fontSize * 0.11);
    c.beginPath();
    c.roundRect(obj.x, obj.y, w, h, Math.min(Math.max(18, obj.fontSize * 0.65), h / 2));
    c.fill();
    c.stroke();
    c.shadowColor = 'transparent';
    c.fillStyle = getContrastText(obj.color);
    lines.forEach((l, i) => c.fillText(l, obj.x + padX, obj.y + padY + (i + 0.5) * lh));
  } else {
    c.lineJoin = 'round';
    const outlineW =
      obj.outlineWidth !== undefined
        ? Math.max(0, obj.outlineWidth)
        : isBpmf
          ? Math.max(1.8, obj.fontSize * 0.08)
          : Math.max(3, obj.fontSize * 0.14);
    c.lineWidth = outlineW;
    c.strokeStyle = getContrastStroke(obj.color);
    c.fillStyle = obj.color;
    lines.forEach((l, i) => {
      const cy = obj.y + padY + (i + 0.5) * lh;
      if (useShadow) {
        c.shadowColor = 'rgba(0,0,0,0.26)';
        c.shadowBlur = 4;
        c.shadowOffsetY = 2;
      }
      if (outlineW > 0) {
        c.strokeText(l, obj.x + padX, cy);
        c.shadowColor = 'transparent';
      }
      c.fillText(l, obj.x + padX, cy);
    });
  }
  c.restore();
}

export function drawStep(c: CanvasRenderingContext2D, obj: StepObject): void {
  const r = obj.size / 2;
  c.save();
  c.translate(obj.x, obj.y);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (obj.style === 'circle') {
    c.shadowColor = 'rgba(0,0,0,0.3)';
    c.shadowBlur = 6;
    c.fillStyle = obj.color;
    c.strokeStyle = getContrastStroke(obj.color);
    c.lineWidth = Math.max(3, Math.round(obj.size * 0.07));
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.shadowColor = 'transparent';
    c.fillStyle = getContrastText(obj.color);
    c.font = `700 ${Math.round(obj.size * 0.56)}px sans-serif`;
    c.fillText(String(obj.num), 0, 1);
  } else {
    const txt = formatCircledNumber(obj.num);
    c.font = `700 ${Math.round(obj.size * 1.05)}px sans-serif`;
    c.lineWidth = 4;
    c.strokeStyle = getContrastStroke(obj.color);
    c.strokeText(txt, 0, 1);
    c.fillStyle = obj.color;
    c.fillText(txt, 0, 1);
  }
  c.restore();
}

export function drawEmoji(c: CanvasRenderingContext2D, obj: EmojiObject): void {
  c.save();
  c.translate(obj.x, obj.y);
  if (obj.rotation) {
    c.rotate(obj.rotation);
  }
  c.font = `${obj.size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (obj.emoji === '✔') {
    c.fillStyle = '#22c55e';
  }
  c.fillText(obj.emoji, 0, 0);
  c.restore();
}

export function drawImageObj(c: CanvasRenderingContext2D, obj: ImageObject): void {
  if (!obj.img) return;
  c.save();
  const rot = obj.rotation || 0;
  if (rot) {
    const cx = obj.x + obj.w / 2;
    const cy = obj.y + obj.h / 2;
    c.translate(cx, cy);
    c.rotate(rot);
    c.drawImage(obj.img, -obj.w / 2, -obj.h / 2, obj.w, obj.h);
  } else {
    c.drawImage(obj.img, obj.x, obj.y, obj.w, obj.h);
  }
  c.restore();
}

const maskCache = new WeakMap<MaskObject, { key: string; canvas: HTMLCanvasElement }>();

export function drawMask(c: CanvasRenderingContext2D, obj: MaskObject, useCache = true): void {
  let { x, y, w, h } = obj;
  const { type, shape, strength } = obj;
  if (w < 0) {
    x += w;
    w = Math.abs(w);
  }
  if (h < 0) {
    y += h;
    h = Math.abs(h);
  }
  if (w < 4 || h < 4) return;

  const rx = Math.max(0, Math.floor(x));
  const ry = Math.max(0, Math.floor(y));
  const rw = Math.min(c.canvas.width - rx, Math.floor(w));
  const rh = Math.min(c.canvas.height - ry, Math.floor(h));
  if (rw <= 0 || rh <= 0) return;

  const cacheKey = `${c.canvas.width}x${c.canvas.height}:${rx},${ry},${rw},${rh}:${type}:${shape}:${strength}`;
  if (useCache) {
    const cached = maskCache.get(obj);
    if (cached && cached.key === cacheKey) {
      c.save();
      c.beginPath();
      if (shape === 'ellipse') {
        c.ellipse(rx + rw / 2, ry + rh / 2, rw / 2, rh / 2, 0, 0, Math.PI * 2);
      } else {
        c.rect(rx, ry, rw, rh);
      }
      c.clip();
      c.drawImage(cached.canvas, rx, ry);
      c.restore();
      return;
    }
  }

  c.save();
  c.beginPath();
  if (shape === 'ellipse') {
    c.ellipse(rx + rw / 2, ry + rh / 2, rw / 2, rh / 2, 0, 0, Math.PI * 2);
  } else {
    c.rect(rx, ry, rw, rh);
  }
  c.clip();

  const outMask = document.createElement('canvas');
  outMask.width = rw;
  outMask.height = rh;
  const octx = outMask.getContext('2d');

  if (type === 'mosaic') {
    const blockSize = Math.max(4, Number(strength) || 14);
    const sw = Math.max(1, Math.ceil(rw / blockSize));
    const sh = Math.max(1, Math.ceil(rh / blockSize));
    const temp = document.createElement('canvas');
    temp.width = sw;
    temp.height = sh;
    const tctx = temp.getContext('2d');
    if (tctx && octx) {
      tctx.drawImage(c.canvas, rx, ry, rw, rh, 0, 0, sw, sh);
      octx.imageSmoothingEnabled = false;
      octx.drawImage(temp, 0, 0, sw, sh, 0, 0, rw, rh);
      c.drawImage(outMask, rx, ry);
      if (useCache) maskCache.set(obj, { key: cacheKey, canvas: outMask });
    }
  } else if (octx) {
    octx.filter = `blur(${Math.max(2, (Number(strength) || 14) * 0.7)}px)`;
    octx.drawImage(c.canvas, rx, ry, rw, rh, 0, 0, rw, rh);
    c.drawImage(outMask, rx, ry);
    if (useCache) maskCache.set(obj, { key: cacheKey, canvas: outMask });
  }
  c.restore();
}

export function drawHandle(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  color = '#3b82f6',
  uiScale = 1
): void {
  c.save();
  c.fillStyle = '#fff';
  c.strokeStyle = color;
  c.lineWidth = 2.5 * uiScale;
  c.beginPath();
  c.arc(x, y, 7 * uiScale, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
}

function drawDeleteBadge(c: CanvasRenderingContext2D, x: number, y: number, uiScale: number): void {
  const r = 11 * uiScale;
  const xOff = 4 * uiScale;
  c.save();
  c.fillStyle = '#ef4444';
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2 * uiScale;
  c.shadowColor = 'rgba(0,0,0,0.35)';
  c.shadowBlur = 6 * uiScale;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.shadowColor = 'transparent';
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2.2 * uiScale;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - xOff, y - xOff);
  c.lineTo(x + xOff, y + xOff);
  c.moveTo(x + xOff, y - xOff);
  c.lineTo(x - xOff, y + xOff);
  c.stroke();
  c.restore();
}

export function drawGroupSelection(
  c: CanvasRenderingContext2D,
  b: Bounds,
  uiScale = 1,
  showDeleteHandle = true,
  angle = 0
): void {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  c.save();
  if (angle) {
    c.translate(cx, cy);
    c.rotate(angle);
    c.strokeStyle = '#3b82f6';
    c.lineWidth = 2 * uiScale;
    c.setLineDash([6 * uiScale, 4 * uiScale]);
    c.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
    c.restore();

    const resizePt = rotatePoint(b.x + b.w, b.y + b.h, cx, cy, angle);
    const rotatePt = rotatePoint(b.x, b.y + b.h, cx, cy, angle);
    drawHandle(c, resizePt.x, resizePt.y, '#3b82f6', uiScale);
    drawRotateHandle(c, rotatePt.x, rotatePt.y, uiScale);
    if (showDeleteHandle) {
      const delPt = rotatePoint(b.x + b.w + 14 * uiScale, b.y - 14 * uiScale, cx, cy, angle);
      drawDeleteBadge(c, delPt.x, delPt.y, uiScale);
    }
    return;
  }

  c.strokeStyle = '#3b82f6';
  c.lineWidth = 2 * uiScale;
  c.setLineDash([6 * uiScale, 4 * uiScale]);
  c.strokeRect(b.x, b.y, b.w, b.h);
  c.restore();

  drawHandle(c, b.x + b.w, b.y + b.h, '#3b82f6', uiScale);
  drawRotateHandle(c, b.x, b.y + b.h, uiScale);
  if (showDeleteHandle) {
    drawDeleteBadge(c, b.x + b.w + 14 * uiScale, b.y - 14 * uiScale, uiScale);
  }
}

export function drawRotateHandle(c: CanvasRenderingContext2D, x: number, y: number, uiScale = 1): void {
  c.save();
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#3b82f6';
  c.lineWidth = 2 * uiScale;
  c.shadowColor = 'rgba(0,0,0,0.28)';
  c.shadowBlur = 5 * uiScale;
  c.beginPath();
  c.arc(x, y, 10 * uiScale, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.shadowColor = 'transparent';
  c.strokeStyle = '#3b82f6';
  c.fillStyle = '#3b82f6';
  c.lineWidth = 1.85 * uiScale;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const ar = 4.6 * uiScale;

  // Top arc (clockwise from left-top to right-top) + filled arrowhead pointing right-down
  c.beginPath();
  c.arc(x, y, ar, Math.PI * 1.05, Math.PI * 1.72);
  c.stroke();
  const tx = x + Math.cos(Math.PI * 1.72) * ar;
  const ty = y + Math.sin(Math.PI * 1.72) * ar;
  c.save();
  c.translate(tx, ty);
  c.rotate(Math.PI * 0.22);
  c.beginPath();
  c.moveTo(2.4 * uiScale, 0);
  c.lineTo(-1.6 * uiScale, -2.2 * uiScale);
  c.lineTo(-1.6 * uiScale, 2.2 * uiScale);
  c.closePath();
  c.fill();
  c.restore();

  // Bottom arc (clockwise from right-bottom to left-bottom) + filled arrowhead pointing left-up
  c.beginPath();
  c.arc(x, y, ar, Math.PI * 0.05, Math.PI * 0.72);
  c.stroke();
  const bx = x + Math.cos(Math.PI * 0.72) * ar;
  const by = y + Math.sin(Math.PI * 0.72) * ar;
  c.save();
  c.translate(bx, by);
  c.rotate(Math.PI * 1.22);
  c.beginPath();
  c.moveTo(2.4 * uiScale, 0);
  c.lineTo(-1.6 * uiScale, -2.2 * uiScale);
  c.lineTo(-1.6 * uiScale, 2.2 * uiScale);
  c.closePath();
  c.fill();
  c.restore();

  c.restore();
}

export function drawSelection(
  c: CanvasRenderingContext2D,
  obj: AnnotationObject,
  isPrimary: boolean,
  uiScale = 1,
  showDeleteHandle = true
): void {
  const b = getObjectBounds(obj);
  c.save();
  c.strokeStyle = '#3b82f6';
  c.lineWidth = 1.5 * uiScale;
  c.setLineDash([5 * uiScale, 4 * uiScale]);
  const rh = getRotatableHandles(obj);
  if (rh && rh.rot) {
    c.translate(rh.cx, rh.cy);
    c.rotate(rh.rot);
    c.strokeRect(-rh.w / 2, -rh.h / 2, rh.w, rh.h);
  } else {
    c.strokeRect(b.x, b.y, b.w, b.h);
  }
  c.restore();

  if (!isPrimary) return;

  if (obj.type === 'arrow') {
    const mid = getArrowCurveMidpoint(obj);
    drawHandle(c, obj.x1, obj.y1, '#3b82f6', uiScale);
    drawHandle(c, obj.x2, obj.y2, '#3b82f6', uiScale);
    drawHandle(c, mid.x, mid.y, '#22c55e', uiScale);
  } else if (obj.type === 'shape' && obj.shape === 'line') {
    drawHandle(c, obj.x, obj.y, '#3b82f6', uiScale);
    drawHandle(c, obj.x + obj.w, obj.y + obj.h, '#3b82f6', uiScale);
  } else if (rh) {
    drawHandle(c, rh.resize.x, rh.resize.y, '#3b82f6', uiScale);
    drawRotateHandle(c, rh.rotate.x, rh.rotate.y, uiScale);
  } else if (
    obj.type === 'step' ||
    obj.type === 'mosaic' ||
    obj.type === 'blur' ||
    obj.type === 'shape'
  ) {
    drawHandle(c, b.x + b.w, b.y + b.h, '#3b82f6', uiScale);
  }

  if (showDeleteHandle) {
    const dc = getDeleteBtnCenter(obj, uiScale);
    drawDeleteBadge(c, dc.x, dc.y, uiScale);
  }
}

export interface RenderState {
  bgImage: HTMLImageElement | null;
  bgWidth?: number;
  bgHeight?: number;
  uiScale?: number;
  showDeleteHandle?: boolean;
  objects: AnnotationObject[];
  activeObj: AnnotationObject | null;
  selectedId: string | null;
  selectedIds: string[];
  groupFrame?: { bounds: Bounds; angle: number } | null;
  currentTool: string;
  lassoPoints: Point[];
  isCroppingImage: boolean;
  imageCropMode: ImageCropMode;
  cropRectStart: Point | null;
  cropRectCurrent: Point | null;
  cropPoints: Point[];
  isBgCropping: boolean;
  bgCropMode: BgCropMode;
  bgCropBox: Bounds;
  bgCropFreePoints: Point[];
  freehandPointerPos?: Point | null;
  freehandPointerDown?: boolean;
  freehandSnapped?: boolean;
  eraserCursor?: { x: number; y: number; radius: number; mode: 'object' | 'partial' } | null;
}

export function renderScene(
  targetCtx: CanvasRenderingContext2D,
  state: RenderState,
  includeSelection = true
): void {
  const cw = state.bgWidth ?? targetCtx.canvas.width;
  const ch = state.bgHeight ?? targetCtx.canvas.height;
  const uiScale = state.uiScale ?? 1;
  if (state.bgWidth === undefined) {
    targetCtx.clearRect(0, 0, cw, ch);
  }
  if (state.bgImage) {
    targetCtx.drawImage(state.bgImage, 0, 0, cw, ch);
  }

  const bypassCache = state.bgWidth !== undefined;
  for (const o of state.objects) {
    if (o.type === 'mosaic' || o.type === 'blur') drawMask(targetCtx, o, !bypassCache);
  }
  if (state.activeObj && (state.activeObj.type === 'mosaic' || state.activeObj.type === 'blur')) {
    drawMask(targetCtx, state.activeObj, false);
  }

  // Spotlight dimming layer (above background & masks, below annotations)
  const spotlights: ShapeObject[] = [];
  for (const o of state.objects) {
    if (o.type === 'shape' && o.spotlight && o.shape !== 'line') spotlights.push(o);
  }
  if (state.activeObj && state.activeObj.type === 'shape' && state.activeObj.spotlight && state.activeObj.shape !== 'line') {
    spotlights.push(state.activeObj);
  }
  drawSpotlights(targetCtx, cw, ch, spotlights);

  for (const o of state.objects) {
    if (o.type === 'image') drawImageObj(targetCtx, o);
    else if (o.type === 'pen') drawPen(targetCtx, o);
    else if (o.type === 'shape') drawShape(targetCtx, o);
    else if (o.type === 'arrow') drawArrow(targetCtx, o);
    else if (o.type === 'text') drawTextObj(targetCtx, o);
    else if (o.type === 'step') drawStep(targetCtx, o);
    else if (o.type === 'emoji') drawEmoji(targetCtx, o);
  }

  if (state.activeObj && state.activeObj.type !== 'mosaic' && state.activeObj.type !== 'blur') {
    if (state.activeObj.type === 'pen') drawPen(targetCtx, state.activeObj);
    else if (state.activeObj.type === 'shape') drawShape(targetCtx, state.activeObj);
    else if (state.activeObj.type === 'arrow') drawArrow(targetCtx, state.activeObj);
  }

  if (!includeSelection) return;

  if (state.selectedIds.length > 1) {
    const gf = state.groupFrame;
    const gb = gf ? gf.bounds : getGroupBounds(state.objects, state.selectedIds);
    if (gb) drawGroupSelection(targetCtx, gb, uiScale, state.showDeleteHandle ?? true, gf ? gf.angle : 0);
  } else if (state.selectedId) {
    const sel = state.objects.find((o) => o.id === state.selectedId);
    if (sel) drawSelection(targetCtx, sel, true, uiScale, state.showDeleteHandle ?? true);
  }

  if (state.currentTool === 'lasso' && state.lassoPoints.length >= 2) {
    const p0 = state.lassoPoints[0];
    const p1 = state.lassoPoints[state.lassoPoints.length - 1];
    const rx = Math.min(p0.x, p1.x);
    const ry = Math.min(p0.y, p1.y);
    const rw = Math.abs(p1.x - p0.x);
    const rh = Math.abs(p1.y - p0.y);
    targetCtx.save();
    targetCtx.strokeStyle = '#60a5fa';
    targetCtx.fillStyle = 'rgba(59,130,246,0.18)';
    targetCtx.lineWidth = 2;
    targetCtx.setLineDash([5, 4]);
    targetCtx.fillRect(rx, ry, rw, rh);
    targetCtx.strokeRect(rx, ry, rw, rh);
    targetCtx.restore();
  }

  if (state.isCroppingImage && state.imageCropMode === 'rect' && state.cropRectStart && state.cropRectCurrent) {
    targetCtx.save();
    targetCtx.strokeStyle = '#f59e0b';
    targetCtx.fillStyle = 'rgba(245,158,11,0.22)';
    targetCtx.lineWidth = 2;
    targetCtx.setLineDash([6, 4]);
    const rx = Math.min(state.cropRectStart.x, state.cropRectCurrent.x);
    const ry = Math.min(state.cropRectStart.y, state.cropRectCurrent.y);
    const rw = Math.abs(state.cropRectCurrent.x - state.cropRectStart.x);
    const rh = Math.abs(state.cropRectCurrent.y - state.cropRectStart.y);
    targetCtx.fillRect(rx, ry, rw, rh);
    targetCtx.strokeRect(rx, ry, rw, rh);
    targetCtx.restore();
  } else if (
    state.imageCropMode === 'free' &&
    (state.cropPoints.length > 0 || (state.freehandPointerDown && state.freehandPointerPos))
  ) {
    const selObj = state.selectedId ? state.objects.find((o) => o.id === state.selectedId) : null;
    const focusCenter =
      selObj && selObj.type === 'image'
        ? { x: selObj.x + selObj.w / 2, y: selObj.y + selObj.h / 2 }
        : { x: cw / 2, y: ch / 2 };
    const preferTop = typeof window !== 'undefined' && window.innerWidth < 768;
    drawFreehandCropOverlay(targetCtx, {
      points: state.cropPoints,
      pointerPos: state.freehandPointerPos,
      isPointerDown: state.freehandPointerDown,
      isSnapped: state.freehandSnapped,
      uiScale,
      canvasW: cw,
      canvasH: ch,
      focusCenter,
      preferTop
    });
  }

  if (state.isBgCropping) {
    if (state.bgCropMode === 'rect') {
      const b = state.bgCropBox;
      targetCtx.save();
      targetCtx.fillStyle = 'rgba(0,0,0,0.52)';
      targetCtx.beginPath();
      targetCtx.rect(0, 0, cw, ch);
      targetCtx.rect(b.x, b.y, b.w, b.h);
      targetCtx.fill('evenodd');

      targetCtx.strokeStyle = 'rgba(255,255,255,0.45)';
      targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      targetCtx.moveTo(b.x + b.w / 3, b.y);
      targetCtx.lineTo(b.x + b.w / 3, b.y + b.h);
      targetCtx.moveTo(b.x + (b.w * 2) / 3, b.y);
      targetCtx.lineTo(b.x + (b.w * 2) / 3, b.y + b.h);
      targetCtx.moveTo(b.x, b.y + b.h / 3);
      targetCtx.lineTo(b.x + b.w, b.y + b.h / 3);
      targetCtx.moveTo(b.x, b.y + (b.h * 2) / 3);
      targetCtx.lineTo(b.x + b.w, b.y + (b.h * 2) / 3);
      targetCtx.stroke();

      targetCtx.strokeStyle = 'rgba(255,255,255,0.9)';
      targetCtx.lineWidth = Math.max(1.5, 2 * uiScale);
      targetCtx.strokeRect(b.x, b.y, b.w, b.h);

      // Google Slides / ChromeOS-style bold inset L-brackets + pill edge bars so handles never clip at canvas edges
      const arm = Math.min(26 * uiScale, Math.max(10, Math.min(b.w, b.h) * 0.28));
      const thick = Math.max(4, 5.5 * uiScale);
      const halfT = thick / 2;
      const barLen = Math.min(30 * uiScale, Math.max(12, Math.min(b.w, b.h) * 0.3));
      const inset = halfT + Math.max(1, 1 * uiScale);

      const drawCropMarks = () => {
        targetCtx.beginPath();
        // Top-left L
        targetCtx.moveTo(b.x + inset, b.y + inset + arm);
        targetCtx.lineTo(b.x + inset, b.y + inset);
        targetCtx.lineTo(b.x + inset + arm, b.y + inset);
        // Top-right L
        targetCtx.moveTo(b.x + b.w - inset - arm, b.y + inset);
        targetCtx.lineTo(b.x + b.w - inset, b.y + inset);
        targetCtx.lineTo(b.x + b.w - inset, b.y + inset + arm);
        // Bottom-right L
        targetCtx.moveTo(b.x + b.w - inset, b.y + b.h - inset - arm);
        targetCtx.lineTo(b.x + b.w - inset, b.y + b.h - inset);
        targetCtx.lineTo(b.x + b.w - inset - arm, b.y + b.h - inset);
        // Bottom-left L
        targetCtx.moveTo(b.x + inset + arm, b.y + b.h - inset);
        targetCtx.lineTo(b.x + inset, b.y + b.h - inset);
        targetCtx.lineTo(b.x + inset, b.y + b.h - inset - arm);
        // Top / bottom edge bars
        targetCtx.moveTo(b.x + b.w / 2 - barLen / 2, b.y + inset);
        targetCtx.lineTo(b.x + b.w / 2 + barLen / 2, b.y + inset);
        targetCtx.moveTo(b.x + b.w / 2 - barLen / 2, b.y + b.h - inset);
        targetCtx.lineTo(b.x + b.w / 2 + barLen / 2, b.y + b.h - inset);
        // Left / right edge bars
        targetCtx.moveTo(b.x + inset, b.y + b.h / 2 - barLen / 2);
        targetCtx.lineTo(b.x + inset, b.y + b.h / 2 + barLen / 2);
        targetCtx.moveTo(b.x + b.w - inset, b.y + b.h / 2 - barLen / 2);
        targetCtx.lineTo(b.x + b.w - inset, b.y + b.h / 2 + barLen / 2);
      };

      targetCtx.lineCap = 'round';
      targetCtx.lineJoin = 'round';
      // Outer dark halo for high contrast on bright photos
      drawCropMarks();
      targetCtx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      targetCtx.lineWidth = thick + Math.max(2, 2.5 * uiScale);
      targetCtx.stroke();
      // Crisp white inner brackets
      drawCropMarks();
      targetCtx.strokeStyle = '#ffffff';
      targetCtx.lineWidth = thick;
      targetCtx.stroke();
      targetCtx.restore();
    } else if (
      state.bgCropMode === 'free' &&
      (state.bgCropFreePoints.length > 0 || (state.freehandPointerDown && state.freehandPointerPos))
    ) {
      const preferTop = typeof window !== 'undefined' && window.innerWidth < 768;
      drawFreehandCropOverlay(targetCtx, {
        points: state.bgCropFreePoints,
        pointerPos: state.freehandPointerPos,
        isPointerDown: state.freehandPointerDown,
        isSnapped: state.freehandSnapped,
        uiScale,
        canvasW: cw,
        canvasH: ch,
        focusCenter: { x: cw / 2, y: ch / 2 },
        preferTop
      });
    }
  }

  if (includeSelection && state.eraserCursor) {
    const ec = state.eraserCursor;
    targetCtx.save();
    if (ec.mode === 'partial') {
      targetCtx.beginPath();
      targetCtx.arc(ec.x, ec.y, ec.radius, 0, Math.PI * 2);
      targetCtx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      targetCtx.fill();
      targetCtx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      targetCtx.lineWidth = Math.max(2, 3 * uiScale);
      targetCtx.stroke();
      targetCtx.strokeStyle = '#ffffff';
      targetCtx.lineWidth = Math.max(1.2, 1.5 * uiScale);
      targetCtx.stroke();
    } else {
      targetCtx.beginPath();
      targetCtx.arc(ec.x, ec.y, ec.radius, 0, Math.PI * 2);
      targetCtx.fillStyle = 'rgba(239, 68, 68, 0.14)';
      targetCtx.fill();
      targetCtx.setLineDash([Math.max(4, 5 * uiScale), Math.max(3, 4 * uiScale)]);
      targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      targetCtx.lineWidth = Math.max(2, 3 * uiScale);
      targetCtx.stroke();
      targetCtx.strokeStyle = '#ef4444';
      targetCtx.lineWidth = Math.max(1.2, 1.6 * uiScale);
      targetCtx.stroke();
      targetCtx.setLineDash([]);
      const arm = Math.max(3, Math.min(6, ec.radius * 0.35));
      targetCtx.beginPath();
      targetCtx.moveTo(ec.x - arm, ec.y - arm);
      targetCtx.lineTo(ec.x + arm, ec.y + arm);
      targetCtx.moveTo(ec.x + arm, ec.y - arm);
      targetCtx.lineTo(ec.x - arm, ec.y + arm);
      targetCtx.strokeStyle = '#ef4444';
      targetCtx.lineWidth = Math.max(1.5, 2 * uiScale);
      targetCtx.lineCap = 'round';
      targetCtx.stroke();
    }
    targetCtx.restore();
  }
}
