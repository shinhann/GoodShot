import type { AnnotationObject, Bounds, ImageObject, Point } from '../types/editor';

export function rotatePoint(px: number, py: number, cx: number, cy: number, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = px - cx;
  const dy = py - cy;
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos
  };
}

export function getImageBounds(obj: ImageObject): Bounds {
  const rot = obj.rotation || 0;
  if (!rot) {
    return { x: obj.x, y: obj.y, w: obj.w, h: obj.h };
  }
  const cx = obj.x + obj.w / 2;
  const cy = obj.y + obj.h / 2;
  const corners = [
    rotatePoint(obj.x, obj.y, cx, cy, rot),
    rotatePoint(obj.x + obj.w, obj.y, cx, cy, rot),
    rotatePoint(obj.x + obj.w, obj.y + obj.h, cx, cy, rot),
    rotatePoint(obj.x, obj.y + obj.h, cx, cy, rot)
  ];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const c of corners) {
    minX = Math.min(minX, c.x);
    minY = Math.min(minY, c.y);
    maxX = Math.max(maxX, c.x);
    maxY = Math.max(maxY, c.y);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

export function getArrowControlPoint(obj: { x1: number; y1: number; x2: number; y2: number; cx?: number; cy?: number }): Point {
  return {
    x: obj.cx !== undefined ? obj.cx : (obj.x1 + obj.x2) / 2,
    y: obj.cy !== undefined ? obj.cy : (obj.y1 + obj.y2) / 2
  };
}

export function getArrowCurveMidpoint(obj: { x1: number; y1: number; x2: number; y2: number; cx?: number; cy?: number }): Point {
  const ctrl = getArrowControlPoint(obj);
  return {
    x: 0.25 * obj.x1 + 0.5 * ctrl.x + 0.25 * obj.x2,
    y: 0.25 * obj.y1 + 0.5 * ctrl.y + 0.25 * obj.y2
  };
}

export function getObjectBounds(obj: AnnotationObject): Bounds {
  if (obj.type === 'arrow') {
    const mid = getArrowCurveMidpoint(obj);
    const minX = Math.min(obj.x1, obj.x2, mid.x) - 10;
    const minY = Math.min(obj.y1, obj.y2, mid.y) - 10;
    const maxX = Math.max(obj.x1, obj.x2, mid.x) + 10;
    const maxY = Math.max(obj.y1, obj.y2, mid.y) + 10;
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }
  if (obj.type === 'text') {
    return { x: obj.x, y: obj.y, w: obj._w || 80, h: obj._h || 36 };
  }
  if (obj.type === 'step' || obj.type === 'emoji') {
    const r = obj.size / 2 + 4;
    return { x: obj.x - r, y: obj.y - r, w: r * 2, h: r * 2 };
  }
  if (obj.type === 'image') {
    return getImageBounds(obj);
  }
  if (obj.type === 'shape') {
    if (obj.shape === 'line') {
      const minX = Math.min(obj.x, obj.x + obj.w) - 10;
      const minY = Math.min(obj.y, obj.y + obj.h) - 10;
      const maxX = Math.max(obj.x, obj.x + obj.w) + 10;
      const maxY = Math.max(obj.y, obj.y + obj.h) + 10;
      return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    }
    const x = obj.w < 0 ? obj.x + obj.w : obj.x;
    const y = obj.h < 0 ? obj.y + obj.h : obj.y;
    const w = Math.abs(obj.w);
    const h = Math.abs(obj.h);
    const rot = obj.rotation || 0;
    if (!rot) {
      return { x, y, w, h };
    }
    const cx = x + w / 2;
    const cy = y + h / 2;
    const corners = [
      rotatePoint(x, y, cx, cy, rot),
      rotatePoint(x + w, y, cx, cy, rot),
      rotatePoint(x + w, y + h, cx, cy, rot),
      rotatePoint(x, y + h, cx, cy, rot)
    ];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const c of corners) {
      minX = Math.min(minX, c.x);
      minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x);
      maxY = Math.max(maxY, c.y);
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }
  if (obj.type === 'mosaic' || obj.type === 'blur') {
    const x = obj.w < 0 ? obj.x + obj.w : obj.x;
    const y = obj.h < 0 ? obj.y + obj.h : obj.y;
    return { x, y, w: Math.abs(obj.w), h: Math.abs(obj.h) };
  }
  if (obj.type === 'pen' && obj.points.length) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of obj.points) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    const pad = (obj.width || 4) + 6;
    return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
  }
  return { x: 0, y: 0, w: 0, h: 0 };
}

export function getRotatableHandles(obj: AnnotationObject): {
  cx: number;
  cy: number;
  w: number;
  h: number;
  rot: number;
  del: Point;
  resize: Point;
  rotate: Point;
} | null {
  if (obj.type === 'image') {
    const rot = obj.rotation || 0;
    const cx = obj.x + obj.w / 2;
    const cy = obj.y + obj.h / 2;
    return {
      cx,
      cy,
      w: obj.w,
      h: obj.h,
      rot,
      del: rotatePoint(obj.x + obj.w, obj.y, cx, cy, rot),
      resize: rotatePoint(obj.x + obj.w, obj.y + obj.h, cx, cy, rot),
      rotate: rotatePoint(obj.x, obj.y + obj.h, cx, cy, rot)
    };
  }
  if (obj.type === 'text') {
    const w = obj._w || 80;
    const h = obj._h || 36;
    const rot = obj.rotation || 0;
    const cx = obj.x + w / 2;
    const cy = obj.y + h / 2;
    return {
      cx,
      cy,
      w,
      h,
      rot,
      del: rotatePoint(obj.x + w, obj.y, cx, cy, rot),
      resize: rotatePoint(obj.x + w, obj.y + h, cx, cy, rot),
      rotate: rotatePoint(obj.x, obj.y + h, cx, cy, rot)
    };
  }
  if (obj.type === 'emoji') {
    const r = obj.size / 2 + 4;
    const w = r * 2;
    const h = r * 2;
    const rot = obj.rotation || 0;
    const cx = obj.x;
    const cy = obj.y;
    return {
      cx,
      cy,
      w,
      h,
      rot,
      del: rotatePoint(cx + r, cy - r, cx, cy, rot),
      resize: rotatePoint(cx + r, cy + r, cx, cy, rot),
      rotate: rotatePoint(cx - r, cy + r, cx, cy, rot)
    };
  }
  if (obj.type === 'shape' && obj.shape !== 'line') {
    const x = obj.w < 0 ? obj.x + obj.w : obj.x;
    const y = obj.h < 0 ? obj.y + obj.h : obj.y;
    const w = Math.abs(obj.w);
    const h = Math.abs(obj.h);
    const rot = obj.rotation || 0;
    const cx = x + w / 2;
    const cy = y + h / 2;
    return {
      cx,
      cy,
      w,
      h,
      rot,
      del: rotatePoint(x + w, y, cx, cy, rot),
      resize: rotatePoint(x + w, y + h, cx, cy, rot),
      rotate: rotatePoint(x, y + h, cx, cy, rot)
    };
  }
  return null;
}

export function getImageHandles(obj: ImageObject): { del: Point; resize: Point; rotate: Point } {
  const h = getRotatableHandles(obj)!;
  return { del: h.del, resize: h.resize, rotate: h.rotate };
}

export function getDeleteBtnCenter(obj: AnnotationObject, uiScale = 1): Point {
  const offset = 14 * uiScale;
  const rh = getRotatableHandles(obj);
  if (rh) {
    return rotatePoint(rh.cx + rh.w / 2 + offset, rh.cy - rh.h / 2 - offset, rh.cx, rh.cy, rh.rot);
  }
  const b = getObjectBounds(obj);
  return { x: b.x + b.w + offset, y: b.y - offset };
}

export function getGroupBounds(objects: AnnotationObject[], selectedIds: string[]): Bounds | null {
  if (selectedIds.length <= 1) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let count = 0;
  for (const id of selectedIds) {
    const o = objects.find((item) => item.id === id);
    if (!o) continue;
    const b = getObjectBounds(o);
    minX = Math.min(minX, b.x);
    minY = Math.min(minY, b.y);
    maxX = Math.max(maxX, b.x + b.w);
    maxY = Math.max(maxY, b.y + b.h);
    count++;
  }
  if (count <= 1) return null;
  const pad = 6;
  return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
}

export function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function pointInPolygon(pt: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    if ((yi > pt.y) !== (yj > pt.y) && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export interface HitTestOptions {
  ignorePen?: boolean;
}

export function hitTest(
  objects: AnnotationObject[],
  pos: Point,
  hitScale = 1,
  options?: HitTestOptions
): { obj: AnnotationObject; mode: 'move' } | null {
  const segTol = 14 * hitScale;
  const boxPad = 6 * hitScale;
  const ignorePen = options?.ignorePen ?? false;
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (ignorePen && o.type === 'pen') continue;
    if (o.type === 'arrow') {
      if (o.cx !== undefined && o.cy !== undefined) {
        const steps = 10;
        let hitCurve = false;
        let px = o.x1;
        let py = o.y1;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const mt = 1 - t;
          const qx = mt * mt * o.x1 + 2 * mt * t * o.cx + t * t * o.x2;
          const qy = mt * mt * o.y1 + 2 * mt * t * o.cy + t * t * o.y2;
          if (distToSegment(pos.x, pos.y, px, py, qx, qy) <= segTol) {
            hitCurve = true;
            break;
          }
          px = qx;
          py = qy;
        }
        if (hitCurve) return { obj: o, mode: 'move' };
      } else if (distToSegment(pos.x, pos.y, o.x1, o.y1, o.x2, o.y2) <= segTol) {
        return { obj: o, mode: 'move' };
      }
    } else if (o.type === 'shape' && o.shape === 'line') {
      if (distToSegment(pos.x, pos.y, o.x, o.y, o.x + o.w, o.y + o.h) <= segTol) {
        return { obj: o, mode: 'move' };
      }
    } else if (o.type === 'shape') {
      const rx = o.w < 0 ? o.x + o.w : o.x;
      const ry = o.h < 0 ? o.y + o.h : o.y;
      const rw = Math.abs(o.w);
      const rh = Math.abs(o.h);
      const rot = o.rotation || 0;
      const local = rot ? rotatePoint(pos.x, pos.y, rx + rw / 2, ry + rh / 2, -rot) : pos;
      const pad = Math.max(10 * hitScale, o.strokeWidth);
      const nearOuter =
        local.x >= rx - pad && local.x <= rx + rw + pad && local.y >= ry - pad && local.y <= ry + rh + pad;
      const isFilled = Boolean(o.fillMode && o.fillMode !== 'none');
      const insideInner =
        !o.spotlight &&
        !isFilled &&
        rw > pad * 2.5 &&
        rh > pad * 2.5 &&
        local.x > rx + pad &&
        local.x < rx + rw - pad &&
        local.y > ry + pad &&
        local.y < ry + rh - pad;
      if (nearOuter && !insideInner) {
        return { obj: o, mode: 'move' };
      }
    } else if (o.type === 'image' || o.type === 'text' || o.type === 'emoji') {
      const rh = getRotatableHandles(o);
      if (rh && rh.rot) {
        const local = rotatePoint(pos.x, pos.y, rh.cx, rh.cy, -rh.rot);
        if (
          local.x >= rh.cx - rh.w / 2 - boxPad &&
          local.x <= rh.cx + rh.w / 2 + boxPad &&
          local.y >= rh.cy - rh.h / 2 - boxPad &&
          local.y <= rh.cy + rh.h / 2 + boxPad
        ) {
          return { obj: o, mode: 'move' };
        }
      } else {
        const b = getObjectBounds(o);
        if (
          pos.x >= b.x - boxPad &&
          pos.x <= b.x + b.w + boxPad &&
          pos.y >= b.y - boxPad &&
          pos.y <= b.y + b.h + boxPad
        ) {
          return { obj: o, mode: 'move' };
        }
      }
    } else {
      const b = getObjectBounds(o);
      if (
        pos.x >= b.x - boxPad &&
        pos.x <= b.x + b.w + boxPad &&
        pos.y >= b.y - boxPad &&
        pos.y <= b.y + b.h + boxPad
      ) {
        return { obj: o, mode: 'move' };
      }
    }
  }
  return null;
}

export interface SelectedUIHit {
  mode: string;
  obj?: AnnotationObject;
  cursor: string;
}

export function hitTestSelectedUI(
  objects: AnnotationObject[],
  selectedId: string | null,
  selectedIds: string[],
  pos: Point,
  hitScale = 1,
  showDeleteHandle = true,
  groupFrame?: { bounds: Bounds; angle: number } | null
): SelectedUIHit | null {
  const hr = 14 * hitScale;
  if (selectedIds.length > 1) {
    const gb = groupFrame ? groupFrame.bounds : getGroupBounds(objects, selectedIds);
    if (gb) {
      const angle = groupFrame?.angle || 0;
      const lp = angle
        ? rotatePoint(pos.x, pos.y, gb.x + gb.w / 2, gb.y + gb.h / 2, -angle)
        : pos;
      if (
        showDeleteHandle &&
        Math.hypot(lp.x - (gb.x + gb.w + 14 * hitScale), lp.y - (gb.y - 14 * hitScale)) <= hr
      ) {
        return { mode: 'group-delete', cursor: 'pointer' };
      }
      if (Math.hypot(lp.x - gb.x, lp.y - (gb.y + gb.h)) <= hr) {
        return { mode: 'group-rotate', cursor: 'grab' };
      }
      if (Math.hypot(lp.x - (gb.x + gb.w), lp.y - (gb.y + gb.h)) <= hr) {
        return { mode: 'group-resize', cursor: 'nwse-resize' };
      }
      if (lp.x >= gb.x && lp.x <= gb.x + gb.w && lp.y >= gb.y && lp.y <= gb.y + gb.h) {
        return { mode: 'group-move', cursor: 'move' };
      }
    }
    return null;
  }

  if (!selectedId) return null;
  const obj = objects.find((o) => o.id === selectedId);
  if (!obj) return null;

  if (showDeleteHandle) {
    const dc = getDeleteBtnCenter(obj, hitScale);
    if (Math.hypot(pos.x - dc.x, pos.y - dc.y) <= hr) {
      return { mode: 'delete', obj, cursor: 'pointer' };
    }
  }

  if (obj.type === 'arrow') {
    if (Math.hypot(pos.x - obj.x1, pos.y - obj.y1) <= hr) {
      return { mode: 'start', obj, cursor: 'crosshair' };
    }
    if (Math.hypot(pos.x - obj.x2, pos.y - obj.y2) <= hr) {
      return { mode: 'end', obj, cursor: 'crosshair' };
    }
    const mid = getArrowCurveMidpoint(obj);
    if (Math.hypot(pos.x - mid.x, pos.y - mid.y) <= hr) {
      return { mode: 'curve', obj, cursor: 'grab' };
    }
  } else if (obj.type === 'shape' && obj.shape === 'line') {
    if (Math.hypot(pos.x - obj.x, pos.y - obj.y) <= hr) {
      return { mode: 'line-start', obj, cursor: 'crosshair' };
    }
    if (Math.hypot(pos.x - (obj.x + obj.w), pos.y - (obj.y + obj.h)) <= hr) {
      return { mode: 'line-end', obj, cursor: 'crosshair' };
    }
  } else if (
    obj.type === 'image' ||
    obj.type === 'text' ||
    obj.type === 'emoji' ||
    (obj.type === 'shape' && obj.shape !== 'line')
  ) {
    const h = getRotatableHandles(obj)!;
    if (Math.hypot(pos.x - h.rotate.x, pos.y - h.rotate.y) <= hr) {
      return { mode: obj.type === 'image' ? 'rotate-image' : 'rotate-obj', obj, cursor: 'grab' };
    }
    if (Math.hypot(pos.x - h.resize.x, pos.y - h.resize.y) <= hr) {
      return { mode: 'resize-' + obj.type, obj, cursor: 'nwse-resize' };
    }
  } else if (obj.type === 'step' || obj.type === 'mosaic' || obj.type === 'blur') {
    const b = getObjectBounds(obj);
    if (Math.hypot(pos.x - (b.x + b.w), pos.y - (b.y + b.h)) <= hr) {
      return { mode: 'resize-' + obj.type, obj, cursor: 'nwse-resize' };
    }
  }

  return null;
}
