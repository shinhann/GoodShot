import type { AnnotationObject, Point } from '../types/editor';

/**
 * 計算「四週加白邊」的邊距像素（介於 60 ~ 120 px，依畫布短邊 10% 計算）。
 */
export function computeWhiteBorderPad(width: number, height: number): number {
  return Math.max(60, Math.min(120, Math.round(Math.min(width, height) * 0.1)));
}

/**
 * 平移所有標註物件的座標（用於加白邊後 +pad、或裁切底圖後 -cx, -cy）。
 */
export function shiftObjects(objects: AnnotationObject[], dx: number, dy: number): void {
  for (const o of objects) {
    if (o.type === 'arrow') {
      o.x1 += dx;
      o.y1 += dy;
      o.x2 += dx;
      o.y2 += dy;
      if (o.cx !== undefined && o.cy !== undefined) {
        o.cx += dx;
        o.cy += dy;
      }
    } else if (o.type === 'pen') {
      for (const p of o.points) {
        p.x += dx;
        p.y += dy;
      }
    } else {
      o.x += dx;
      o.y += dy;
    }
  }
}

/**
 * 計算不規則（套索）底圖裁切的外接矩形範圍。
 */
export function computeFreeCropRect(
  points: Point[],
  canvasW: number,
  canvasH: number
): { cx: number; cy: number; cw: number; ch: number } | null {
  if (points.length <= 2) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const cx = Math.max(0, Math.floor(minX));
  const cy = Math.max(0, Math.floor(minY));
  const cw = Math.min(canvasW - cx, Math.ceil(maxX - cx));
  const ch = Math.min(canvasH - cy, Math.ceil(maxY - cy));
  return { cx, cy, cw, ch };
}

/**
 * 將所有標註物件依底圖旋轉方向（-1 左轉 90° / 1 右轉 90°）同步轉換座標。
 */
export function rotateObjects90(
  objects: AnnotationObject[],
  oldW: number,
  oldH: number,
  dir: -1 | 1
): void {
  const rotPt = (x: number, y: number): Point =>
    dir === 1 ? { x: oldH - y, y: x } : { x: y, y: oldW - x };

  for (const o of objects) {
    if (o.type === 'arrow') {
      const p1 = rotPt(o.x1, o.y1);
      const p2 = rotPt(o.x2, o.y2);
      o.x1 = p1.x;
      o.y1 = p1.y;
      o.x2 = p2.x;
      o.y2 = p2.y;
      if (o.cx !== undefined && o.cy !== undefined) {
        const pc = rotPt(o.cx, o.cy);
        o.cx = pc.x;
        o.cy = pc.y;
      }
    } else if (o.type === 'pen') {
      o.points = o.points.map((p) => {
        const rp = rotPt(p.x, p.y);
        return { ...p, x: rp.x, y: rp.y };
      });
    } else if (o.type === 'mosaic' || o.type === 'blur' || o.type === 'image' || o.type === 'shape') {
      if (o.type === 'shape' && o.shape === 'line') {
        const p1 = rotPt(o.x, o.y);
        const p2 = rotPt(o.x + o.w, o.y + o.h);
        o.x = p1.x;
        o.y = p1.y;
        o.w = p2.x - p1.x;
        o.h = p2.y - p1.y;
      } else {
        const x = o.w < 0 ? o.x + o.w : o.x;
        const y = o.h < 0 ? o.y + o.h : o.y;
        const w = Math.abs(o.w);
        const h = Math.abs(o.h);
        if (dir === 1) {
          o.x = oldH - (y + h);
          o.y = x;
        } else {
          o.x = y;
          o.y = oldW - (x + w);
        }
        o.w = h;
        o.h = w;
      }
    } else {
      const rp = rotPt(o.x, o.y);
      o.x = rp.x;
      o.y = rp.y;
      if (o.type === 'text' || o.type === 'emoji') {
        o.rotation = (o.rotation || 0) + (dir * Math.PI) / 2;
      }
    }
  }
}
