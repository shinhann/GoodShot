import type { Bounds, Point } from '../types/editor';

export interface CropHandle {
  id: string;
  x: number;
  y: number;
  cursor: string;
}

export function parseCropRatio(r: string): number | null {
  if (!r || r === 'free') return null;
  const parts = r.split(':');
  return parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : null;
}

export function getBgCropHandles(b: Bounds): CropHandle[] {
  return [
    { id: 'tl', x: b.x, y: b.y, cursor: 'nwse-resize' },
    { id: 't', x: b.x + b.w / 2, y: b.y, cursor: 'ns-resize' },
    { id: 'tr', x: b.x + b.w, y: b.y, cursor: 'nesw-resize' },
    { id: 'r', x: b.x + b.w, y: b.y + b.h / 2, cursor: 'ew-resize' },
    { id: 'br', x: b.x + b.w, y: b.y + b.h, cursor: 'nwse-resize' },
    { id: 'b', x: b.x + b.w / 2, y: b.y + b.h, cursor: 'ns-resize' },
    { id: 'bl', x: b.x, y: b.y + b.h, cursor: 'nesw-resize' },
    { id: 'l', x: b.x, y: b.y + b.h / 2, cursor: 'ew-resize' }
  ];
}

export function fitBgCropBoxToRatio(ratioStr: string, cw: number, ch: number): Bounds {
  const ratio = parseCropRatio(ratioStr);
  if (!ratio) {
    return { x: 0, y: 0, w: cw, h: ch };
  }
  let w = cw;
  let h = w / ratio;
  if (h > ch) {
    h = ch;
    w = h * ratio;
  }
  return {
    x: Math.round((cw - w) / 2),
    y: Math.round((ch - h) / 2),
    w: Math.round(w),
    h: Math.round(h)
  };
}

export function hitTestBgCrop(
  bgCropBox: Bounds,
  pos: Point,
  hitScale = 1
): { id: string; cursor: string } | null {
  const safeScale = Math.max(0.6, hitScale);
  const cornerR = 22 * safeScale;
  const edgeT = 18 * safeScale;
  const handles = getBgCropHandles(bgCropBox);

  // 1. Prioritize corners first (diagonal resize)
  const cornerIds = ['tl', 'tr', 'br', 'bl'];
  for (const h of handles) {
    if (cornerIds.includes(h.id) && Math.hypot(pos.x - h.x, pos.y - h.y) <= cornerR) {
      return h;
    }
  }

  // 2. Check full edge lines (top / right / bottom / left) so grabbing anywhere along an edge works
  const { x, y, w, h } = bgCropBox;
  const inX = pos.x >= x - edgeT && pos.x <= x + w + edgeT;
  const inY = pos.y >= y - edgeT && pos.y <= y + h + edgeT;
  if (inX && Math.abs(pos.y - y) <= edgeT) return { id: 't', cursor: 'ns-resize' };
  if (inX && Math.abs(pos.y - (y + h)) <= edgeT) return { id: 'b', cursor: 'ns-resize' };
  if (inY && Math.abs(pos.x - x) <= edgeT) return { id: 'l', cursor: 'ew-resize' };
  if (inY && Math.abs(pos.x - (x + w)) <= edgeT) return { id: 'r', cursor: 'ew-resize' };

  // 3. Inside box moves the crop window
  if (pos.x >= x && pos.x <= x + w && pos.y >= y && pos.y <= y + h) {
    return { id: 'move', cursor: 'move' };
  }
  return null;
}
