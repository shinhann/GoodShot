import type { AnnotationObject, PenObject, Point } from '../types/editor';
import { uid } from './colors';

/**
 * 將過長的線段依最大間距等距補點（例如 Shift 拉出的兩點螢光筆直線），
 * 確保局部橡皮擦能從線段正中間精準切開。
 */
export function densifyPoints(points: Point[], maxSpacing = 6): Point[] {
  if (points.length < 2) return points;
  const stepMax = Math.max(2, maxSpacing);
  const out: Point[] = [{ ...points[0] }];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    if (dist > stepMax) {
      const steps = Math.ceil(dist / stepMax);
      const pa = a.p ?? 0.55;
      const pb = b.p ?? 0.55;
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        out.push({
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          p: pa + (pb - pa) * t
        });
      }
    }
    out.push({ ...b });
  }
  return out;
}

function getPenBoundsWithPad(obj: PenObject, pad: number): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of obj.points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const extra = pad + (obj.width || 4) * 0.65;
  return { minX: minX - extra, minY: minY - extra, maxX: maxX + extra, maxY: maxY + extra };
}

function splitSinglePenStroke(
  obj: PenObject,
  cx: number,
  cy: number,
  radius: number
): { changed: boolean; pieces: PenObject[] } {
  if (!obj.points || obj.points.length === 0) {
    return { changed: false, pieces: [obj] };
  }

  // 外接矩形快速篩選，沒碰到橡皮擦圓圈的筆畫直接跳過
  const b = getPenBoundsWithPad(obj, radius);
  if (cx < b.minX || cx > b.maxX || cy < b.minY || cy > b.maxY) {
    return { changed: false, pieces: [obj] };
  }

  const effectiveR = Math.max(2, radius + (obj.width || 4) * 0.25);
  const effectiveR2 = effectiveR * effectiveR;
  const dense = densifyPoints(obj.points, Math.max(3, Math.min(8, radius * 0.4)));

  let erasedAny = false;
  const segments: Point[][] = [];
  let current: Point[] = [];

  for (const pt of dense) {
    const dx = pt.x - cx;
    const dy = pt.y - cy;
    if (dx * dx + dy * dy <= effectiveR2) {
      erasedAny = true;
      if (current.length > 0) {
        segments.push(current);
        current = [];
      }
    } else {
      current.push(pt);
    }
  }
  if (current.length > 0) segments.push(current);

  if (!erasedAny) {
    return { changed: false, pieces: [obj] };
  }

  // 過濾掉單點殘渣（避免擦完留下微不可見的碎點）
  const kept = segments.filter((seg) => seg.length >= 2);
  const pieces: PenObject[] = kept.map((seg, idx) => ({
    ...obj,
    id: idx === 0 ? obj.id : uid(),
    points: seg
  }));
  return { changed: true, pieces };
}

/**
 * 局部擦除所有落在圓形橡皮擦範圍內的筆跡（僅影響 type === 'pen'，保留其他物件與底圖不受影響）。
 */
export function erasePenStrokesAt(
  objects: AnnotationObject[],
  cx: number,
  cy: number,
  radius: number
): { objects: AnnotationObject[]; changed: boolean } {
  let changed = false;
  const next: AnnotationObject[] = [];

  for (const obj of objects) {
    if (obj.type !== 'pen') {
      next.push(obj);
      continue;
    }
    const res = splitSinglePenStroke(obj, cx, cy, radius);
    if (res.changed) {
      changed = true;
      for (const piece of res.pieces) next.push(piece);
    } else {
      next.push(obj);
    }
  }

  return { objects: changed ? next : objects, changed };
}
