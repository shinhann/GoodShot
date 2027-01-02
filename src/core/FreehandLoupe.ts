import type { Point } from '../types/editor';

export const LOUPE_RADIUS = 56;
export const LOUPE_OFFSET = 76;
export const LOUPE_ZOOM = 2.2;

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

/**
 * Compute loupe center placed smoothly on the outer side relative to `focusCenter`,
 * with edge clamping/flipping so the loupe stays inside the canvas and avoids covering the pointer.
 */
export function getLoupeCenter(
  pointer: Point,
  canvasW: number,
  canvasH: number,
  radius = LOUPE_RADIUS,
  offset = LOUPE_OFFSET,
  focusCenter?: Point,
  preferTop = false
): Point {
  const pad = 4;
  const maxR = Math.max(20, Math.min(radius, (Math.min(canvasW, canvasH) - pad * 2) / 2));

  let dirX = -Math.SQRT1_2;
  let dirY = -Math.SQRT1_2;

  if (focusCenter) {
    const dx = pointer.x - focusCenter.x;
    const dy = pointer.y - focusCenter.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      let ux = dx / dist;
      let uy = dy / dist;
      if (preferTop) {
        // Nudge upward so touch fingers don't cover the loupe near the bottom edge
        uy -= 0.45;
        const norm = Math.hypot(ux, uy) || 1;
        ux /= norm;
        uy /= norm;
      }
      // Blend smoothly from default top-left when very close to center to avoid sudden jumping
      const blend = Math.min(1, (dist - 6) / 24);
      dirX = dirX * (1 - blend) + ux * blend;
      dirY = dirY * (1 - blend) + uy * blend;
      const n = Math.hypot(dirX, dirY) || 1;
      dirX /= n;
      dirY /= n;
    }
  }

  let x = pointer.x + dirX * offset;
  let y = pointer.y + dirY * offset;

  // Flip axis when pushed against a canvas edge
  if (x - maxR < pad || x + maxR > canvasW - pad) {
    const flippedX = pointer.x - dirX * offset;
    if (flippedX - maxR >= pad && flippedX + maxR <= canvasW - pad) {
      x = flippedX;
    }
  }
  if (y - maxR < pad || y + maxR > canvasH - pad) {
    const flippedY = pointer.y - dirY * offset;
    if (flippedY - maxR >= pad && flippedY + maxR <= canvasH - pad) {
      y = flippedY;
    }
  }

  x = Math.max(maxR + pad, Math.min(canvasW - maxR - pad, x));
  y = Math.max(maxR + pad, Math.min(canvasH - maxR - pad, y));

  // If clamping pushed the loupe too close to the pointer, move to the opposite quadrant
  const minClearance = maxR * 0.85;
  if (Math.hypot(x - pointer.x, y - pointer.y) < minClearance) {
    const altX = pointer.x < canvasW / 2 ? pointer.x + offset : pointer.x - offset;
    const altY = pointer.y < canvasH / 2 ? pointer.y + offset : pointer.y - offset;
    x = Math.max(maxR + pad, Math.min(canvasW - maxR - pad, altX));
    y = Math.max(maxR + pad, Math.min(canvasH - maxR - pad, altY));
  }

  return { x, y };
}

export interface LoupeSample {
  scratch: HTMLCanvasElement;
  radius: number;
  srcSize: number;
  sx: number;
  sy: number;
}

/**
 * Sample the clean underlying canvas into a reusable scratch canvas.
 * Clamps source coordinates to canvas bounds to prevent black rendering in Safari/iOS.
 */
export function captureLoupeSample(
  ctx: CanvasRenderingContext2D,
  pointer: Point,
  uiScale: number,
  canvasW: number,
  canvasH: number
): LoupeSample | null {
  const rawRadius = LOUPE_RADIUS * uiScale;
  const radius = Math.max(24, Math.min(rawRadius, (Math.min(canvasW, canvasH) - 16) / 2));
  if (radius < 20) return null;

  const srcSize = (radius * 2) / LOUPE_ZOOM;
  const sx = pointer.x - srcSize / 2;
  const sy = pointer.y - srcSize / 2;

  const scratchSize = Math.max(1, Math.ceil(radius * 2));
  const scratch = getLoupeScratch(scratchSize);
  const sctx = scratch.getContext('2d');
  if (!sctx) return null;

  sctx.clearRect(0, 0, scratchSize, scratchSize);
  sctx.fillStyle = '#0f172a';
  sctx.fillRect(0, 0, scratchSize, scratchSize);

  // Clamp source rect to canvas bounds (Safari/iOS draws blank when sx/sy is out of bounds)
  const srcW = ctx.canvas.width;
  const srcH = ctx.canvas.height;
  const clSx = Math.max(0, sx);
  const clSy = Math.max(0, sy);
  const clEx = Math.min(srcW, sx + srcSize);
  const clEy = Math.min(srcH, sy + srcSize);
  const clSw = clEx - clSx;
  const clSh = clEy - clSy;
  if (clSw > 0 && clSh > 0) {
    const scale = scratchSize / srcSize;
    sctx.drawImage(
      ctx.canvas,
      clSx,
      clSy,
      clSw,
      clSh,
      (clSx - sx) * scale,
      (clSy - sy) * scale,
      clSw * scale,
      clSh * scale
    );
  }

  return { scratch, radius, srcSize, sx, sy };
}

export interface DrawLoupeParams {
  ctx: CanvasRenderingContext2D;
  sample: LoupeSample;
  pointer: Point;
  points: Point[];
  isSnapped: boolean;
  uiScale: number;
  canvasW: number;
  canvasH: number;
  focusCenter?: Point;
  preferTop?: boolean;
}

/**
 * Draw the magnifier loupe ON TOP of the main overlay so main-canvas dashes never cross over it,
 * while re-drawing crisp zoomed dashes & the start marker inside the clipped loupe circle.
 */
export function drawLoupeOverlay(params: DrawLoupeParams): void {
  const { ctx, sample, pointer, points, isSnapped, uiScale, canvasW, canvasH, focusCenter, preferTop } =
    params;
  const { scratch, radius, srcSize, sx, sy } = sample;
  const offset = LOUPE_OFFSET * uiScale;
  const center = getLoupeCenter(pointer, canvasW, canvasH, radius, offset, focusCenter, preferTop);

  // Drop shadow disc
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 12 * uiScale;
  ctx.shadowOffsetY = 4 * uiScale;
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.restore();

  // Clipped interior: sampled image + crisp zoomed path + start marker + crosshair
  ctx.save();
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.clip();

  ctx.drawImage(scratch, center.x - radius, center.y - radius, radius * 2, radius * 2);

  const mapX = (wx: number) => center.x + (wx - pointer.x) * LOUPE_ZOOM;
  const mapY = (wy: number) => center.y + (wy - pointer.y) * LOUPE_ZOOM;
  const padWorld = 8 * uiScale;
  const minX = sx - padWorld;
  const maxX = sx + srcSize + padWorld;
  const minY = sy - padWorld;
  const maxY = sy + srcSize + padWorld;

  if (points.length >= 2) {
    // Only trace segments whose endpoints fall near the loupe viewport
    const traceVisible = () => {
      ctx.beginPath();
      let started = false;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const segMinX = a.x < b.x ? a.x : b.x;
        const segMaxX = a.x > b.x ? a.x : b.x;
        const segMinY = a.y < b.y ? a.y : b.y;
        const segMaxY = a.y > b.y ? a.y : b.y;
        if (segMaxX < minX || segMinX > maxX || segMaxY < minY || segMinY > maxY) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(mapX(a.x), mapY(a.y));
          started = true;
        }
        ctx.lineTo(mapX(b.x), mapY(b.y));
      }
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([7 * uiScale, 5 * uiScale]);

    traceVisible();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = 3.6 * uiScale;
    ctx.stroke();

    traceVisible();
    ctx.strokeStyle = isSnapped ? '#4ade80' : '#facc15';
    ctx.lineWidth = 2 * uiScale;
    ctx.stroke();
    ctx.restore();
  }

  // Start point & snap indicator inside the loupe
  if (points.length >= 1) {
    const start = points[0];
    if (start.x >= minX && start.x <= maxX && start.y >= minY && start.y <= maxY) {
      const lx = mapX(start.x);
      const ly = mapY(start.y);
      ctx.save();
      if (isSnapped) {
        ctx.beginPath();
        ctx.arc(lx, ly, 15 * uiScale, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 197, 94, 0.28)';
        ctx.fill();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2.6 * uiScale;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(lx, ly, 5 * uiScale, 0, Math.PI * 2);
        ctx.fillStyle = '#22c55e';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2 * uiScale;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(lx, ly, 10 * uiScale, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2 * uiScale;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(lx, ly, 4 * uiScale, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15';
        ctx.fill();
      }
      ctx.restore();
    }
  }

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
