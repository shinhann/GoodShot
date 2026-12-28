import type { Point } from '../types/editor';

export const FREEHAND_SNAP_RADIUS = 24;
export const FREEHAND_MIN_PATH_LEN = 60;
export const LOUPE_RADIUS = 56;
export const LOUPE_OFFSET = 76;
export const LOUPE_ZOOM = 2.2;

export const SCISSORS_CURSOR =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='26' height='26' viewBox='0 0 24 24'%3E%3Cpath fill='%230f172a' stroke='%230f172a' stroke-width='2.4' stroke-linejoin='round' d='M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z'/%3E%3Cpath fill='%23ffffff' d='M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z'/%3E%3C/svg%3E") 12 12, crosshair`;

export function getPathLength(pts: Point[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

export function isPointNearStart(
  pts: Point[],
  pos: Point,
  snapRadius = FREEHAND_SNAP_RADIUS,
  minPathLen = FREEHAND_MIN_PATH_LEN
): boolean {
  if (pts.length < 3) return false;
  if (getPathLength(pts) < minPathLen) return false;
  return Math.hypot(pos.x - pts[0].x, pos.y - pts[0].y) <= snapRadius;
}

export function shouldCloseFreehandPath(
  pts: Point[],
  pos: Point,
  snapRadius = FREEHAND_SNAP_RADIUS,
  minPathLen = FREEHAND_MIN_PATH_LEN
): boolean {
  return isPointNearStart(pts, pos, snapRadius, minPathLen);
}

export function getLoupeCenter(
  pointer: Point,
  canvasW: number,
  canvasH: number,
  radius = LOUPE_RADIUS,
  offset = LOUPE_OFFSET
): Point {
  const pad = 4;
  const maxR = Math.max(20, Math.min(radius, (Math.min(canvasW, canvasH) - pad * 2) / 2));
  let x = pointer.x - offset;
  let y = pointer.y - offset;

  if (x - maxR < pad) {
    x = pointer.x + offset;
  }
  if (y - maxR < pad) {
    y = pointer.y + offset;
  }

  x = Math.max(maxR + pad, Math.min(canvasW - maxR - pad, x));
  y = Math.max(maxR + pad, Math.min(canvasH - maxR - pad, y));

  return { x, y };
}

export interface FreehandCropOverlayOptions {
  points: Point[];
  pointerPos?: Point | null;
  isPointerDown?: boolean;
  isSnapped?: boolean;
  uiScale?: number;
  canvasW: number;
  canvasH: number;
}

let loupeScratchCanvas: HTMLCanvasElement | null = null;

function getLoupeScratch(size: number): HTMLCanvasElement {
  if (!loupeScratchCanvas) {
    loupeScratchCanvas = document.createElement('canvas');
  }
  if (loupeScratchCanvas.width !== size || loupeScratchCanvas.height !== size) {
    loupeScratchCanvas.width = size;
    loupeScratchCanvas.height = size;
  }
  return loupeScratchCanvas;
}

function drawMagnifierLoupe(
  ctx: CanvasRenderingContext2D,
  pointer: Point,
  isSnapped: boolean,
  uiScale: number,
  canvasW: number,
  canvasH: number
): void {
  const rawRadius = LOUPE_RADIUS * uiScale;
  const radius = Math.max(24, Math.min(rawRadius, (Math.min(canvasW, canvasH) - 16) / 2));
  if (radius < 20) return;

  const offset = LOUPE_OFFSET * uiScale;
  const center = getLoupeCenter(pointer, canvasW, canvasH, radius, offset);
  const srcSize = (radius * 2) / LOUPE_ZOOM;
  const sx = pointer.x - srcSize / 2;
  const sy = pointer.y - srcSize / 2;

  const scratchSize = Math.max(1, Math.ceil(radius * 2));
  const scratch = getLoupeScratch(scratchSize);
  const sctx = scratch.getContext('2d');
  if (!sctx) return;

  sctx.clearRect(0, 0, scratchSize, scratchSize);
  sctx.fillStyle = '#0f172a';
  sctx.fillRect(0, 0, scratchSize, scratchSize);
  sctx.drawImage(ctx.canvas, sx, sy, srcSize, srcSize, 0, 0, scratchSize, scratchSize);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 12 * uiScale;
  ctx.shadowOffsetY = 4 * uiScale;
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(scratch, center.x - radius, center.y - radius, radius * 2, radius * 2);

  // Crosshair at exact pointer sample point
  const chLen = 8 * uiScale;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.lineWidth = 3 * uiScale;
  ctx.beginPath();
  ctx.moveTo(center.x - chLen, center.y);
  ctx.lineTo(center.x + chLen, center.y);
  ctx.moveTo(center.x, center.y - chLen);
  ctx.lineTo(center.x, center.y + chLen);
  ctx.stroke();

  ctx.strokeStyle = isSnapped ? '#4ade80' : '#facc15';
  ctx.lineWidth = 1.5 * uiScale;
  ctx.beginPath();
  ctx.moveTo(center.x - chLen, center.y);
  ctx.lineTo(center.x + chLen, center.y);
  ctx.moveTo(center.x, center.y - chLen);
  ctx.lineTo(center.x, center.y + chLen);
  ctx.stroke();
  ctx.restore();

  // Outer ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = isSnapped ? '#22c55e' : '#ffffff';
  ctx.lineWidth = 3 * uiScale;
  ctx.stroke();
  ctx.restore();
}

export function drawFreehandCropOverlay(
  ctx: CanvasRenderingContext2D,
  opts: FreehandCropOverlayOptions
): void {
  const {
    points,
    pointerPos = null,
    isPointerDown = false,
    isSnapped = false,
    uiScale = 1,
    canvasW,
    canvasH
  } = opts;

  // Draw loupe FIRST so it samples the clean underlying image before dashed lines
  if (isPointerDown && pointerPos) {
    drawMagnifierLoupe(ctx, pointerPos, isSnapped, uiScale, canvasW, canvasH);
  }

  if (points.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const dash = [7 * uiScale, 5 * uiScale];

    // Dark contrast under-stroke
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.setLineDash(dash);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = 4 * uiScale;
    ctx.stroke();

    // Bright dashed top stroke
    ctx.strokeStyle = isSnapped ? '#4ade80' : '#facc15';
    ctx.lineWidth = 2.2 * uiScale;
    ctx.stroke();
    ctx.restore();
  }

  if (points.length >= 1) {
    const start = points[0];
    ctx.save();
    if (isSnapped) {
      ctx.shadowColor = 'rgba(34, 197, 94, 0.7)';
      ctx.shadowBlur = 10 * uiScale;
      ctx.beginPath();
      ctx.arc(start.x, start.y, 13 * uiScale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(34, 197, 94, 0.3)';
      ctx.fill();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3 * uiScale;
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.beginPath();
      ctx.arc(start.x, start.y, 5 * uiScale, 0, Math.PI * 2);
      ctx.fillStyle = '#22c55e';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 * uiScale;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(start.x, start.y, 10 * uiScale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5 * uiScale;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(start.x, start.y, 4 * uiScale, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
    }
    ctx.restore();

    // When paused mid-way, mark the tail point so user sees where next stroke resumes
    if (!isPointerDown && points.length >= 2) {
      const tail = points[points.length - 1];
      ctx.save();
      ctx.beginPath();
      ctx.arc(tail.x, tail.y, 5.5 * uiScale, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.lineWidth = 2 * uiScale;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}

export interface FreehandStickerOptions {
  whiteBorder: boolean;
  shadow: boolean;
}

export interface StickerMetrics {
  borderW: number;
  shadowBlur: number;
  shadowOffsetY: number;
  pad: number;
  totalW: number;
  totalH: number;
}

/**
 * 依裁切區域尺寸自動計算貼紙白邊粗細、柔和陰影與外擴安全邊距（避免白邊與陰影被畫布邊界切平）。
 */
export function computeStickerMetrics(
  outW: number,
  outH: number,
  opts: FreehandStickerOptions
): StickerMetrics {
  const shortSide = Math.max(1, Math.min(outW, outH));
  const borderW = opts.whiteBorder ? Math.max(10, Math.min(42, Math.round(shortSide * 0.042))) : 0;
  const shadowBlur = opts.shadow ? Math.max(10, Math.min(34, Math.round(shortSide * 0.032))) : 0;
  const shadowOffsetY = opts.shadow ? Math.max(3, Math.round(shadowBlur * 0.28)) : 0;
  const shadowPad = opts.shadow ? shadowBlur + shadowOffsetY + 4 : 0;
  const pad = borderW + shadowPad;
  return {
    borderW,
    shadowBlur,
    shadowOffsetY,
    pad,
    totalW: outW + pad * 2,
    totalH: outH + pad * 2
  };
}

/**
 * 將不規則圈選區域烘焙為透明背景 PNG 離屏畫布（可選貼紙圓角白邊與單層立體投影，底圖與貼圖共用）。
 */
export function renderFreehandCroppedCanvas(params: {
  sourceImg: CanvasImageSource;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  outW: number;
  outH: number;
  localPoints: Point[];
  options: FreehandStickerOptions;
}): { canvas: HTMLCanvasElement; pad: number; totalW: number; totalH: number } {
  const { sourceImg, sx, sy, sw, sh, outW, outH, localPoints, options } = params;
  const metrics = computeStickerMetrics(outW, outH, options);
  const { borderW, shadowBlur, shadowOffsetY, pad, totalW, totalH } = metrics;

  const off = document.createElement('canvas');
  off.width = totalW;
  off.height = totalH;
  const octx = off.getContext('2d')!;

  const traceShiftedPath = (target: CanvasRenderingContext2D) => {
    target.beginPath();
    target.moveTo(localPoints[0].x + pad, localPoints[0].y + pad);
    for (let i = 1; i < localPoints.length; i++) {
      target.lineTo(localPoints[i].x + pad, localPoints[i].y + pad);
    }
    target.closePath();
  };

  // 下層：貼紙白邊與／或柔和投影
  if (options.whiteBorder && options.shadow) {
    // 先在獨立畫布合併白邊與白底為單一不透明剪影，再一次投影，避免描邊與填色陰影重疊變黑
    const sil = document.createElement('canvas');
    sil.width = totalW;
    sil.height = totalH;
    const sctx = sil.getContext('2d')!;
    sctx.lineJoin = 'round';
    sctx.lineCap = 'round';
    sctx.fillStyle = '#ffffff';
    sctx.strokeStyle = '#ffffff';
    sctx.lineWidth = borderW * 2;
    traceShiftedPath(sctx);
    sctx.stroke();
    sctx.fill();

    octx.save();
    octx.shadowColor = 'rgba(15, 23, 42, 0.34)';
    octx.shadowBlur = shadowBlur;
    octx.shadowOffsetY = shadowOffsetY;
    octx.drawImage(sil, 0, 0);
    octx.restore();
  } else if (options.whiteBorder) {
    octx.save();
    octx.lineJoin = 'round';
    octx.lineCap = 'round';
    octx.fillStyle = '#ffffff';
    octx.strokeStyle = '#ffffff';
    octx.lineWidth = borderW * 2;
    traceShiftedPath(octx);
    octx.stroke();
    octx.fill();
    octx.restore();
  } else if (options.shadow) {
    octx.save();
    octx.shadowColor = 'rgba(15, 23, 42, 0.36)';
    octx.shadowBlur = shadowBlur;
    octx.shadowOffsetY = shadowOffsetY;
    octx.fillStyle = '#ffffff';
    traceShiftedPath(octx);
    octx.fill();
    octx.restore();
  }

  // 上層：套用封閉路徑裁切並繪製原圖
  octx.save();
  traceShiftedPath(octx);
  octx.clip();
  octx.drawImage(sourceImg, sx, sy, sw, sh, pad, pad, outW, outH);
  octx.restore();

  return { canvas: off, pad, totalW, totalH };
}
