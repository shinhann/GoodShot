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

export function hitTestBgCrop(bgCropBox: Bounds, pos: Point): { id: string; cursor: string } | null {
  for (const h of getBgCropHandles(bgCropBox)) {
    if (Math.hypot(pos.x - h.x, pos.y - h.y) <= 13) {
      return h;
    }
  }
  if (
    pos.x >= bgCropBox.x &&
    pos.x <= bgCropBox.x + bgCropBox.w &&
    pos.y >= bgCropBox.y &&
    pos.y <= bgCropBox.y + bgCropBox.h
  ) {
    return { id: 'move', cursor: 'move' };
  }
  return null;
}
