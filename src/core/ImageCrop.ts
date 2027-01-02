import type { ImageCropMask, ImageCropMode, ImageObject, Point } from '../types/editor';
import { computeStickerMetrics, renderFreehandCroppedCanvas } from './FreehandCrop';

/**
 * Rotate a 2D point around `center` by `angle` radians.
 */
export function rotatePointAround(pt: Point, center: Point, angle: number): Point {
  if (!angle) return { x: pt.x, y: pt.y };
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = pt.x - center.x;
  const dy = pt.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos
  };
}

/**
 * Return true when `rad` is effectively a multiple of 90 degrees (including 0).
 */
export function isRightAngleRotation(rad: number): boolean {
  if (!rad) return true;
  const k = Math.round(rad / (Math.PI / 2));
  return Math.abs(rad - k * (Math.PI / 2)) < 0.001;
}

export interface ComputeImageCropParams {
  sel: ImageObject;
  mode: ImageCropMode;
  cropRectStart: Point | null;
  cropRectCurrent: Point | null;
  cropPoints: Point[];
  whiteBorder: boolean;
  shadow: boolean;
}

export interface ComputedImageCrop {
  dataUrl: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  cropMask?: ImageCropMask;
  cropBaseImg?: HTMLImageElement;
  whiteBorder: boolean;
  shadow: boolean;
}

/**
 * Given a cropped local box inside `sel`'s unrotated frame, compute the new world `(x, y)`
 * so the kept region stays visually anchored in place under `rotation`.
 */
function placeLocalBoxInWorld(
  oldCenter: Point,
  localBoxCenter: Point,
  newW: number,
  newH: number,
  rotation: number
): { x: number; y: number } {
  const newCenterWorld = rotatePointAround(localBoxCenter, oldCenter, rotation);
  return {
    x: newCenterWorld.x - newW / 2,
    y: newCenterWorld.y - newH / 2
  };
}

/**
 * Compute cropped bitmap and updated geometry for an inserted image annotation,
 * correctly handling both 90-degree and arbitrary rotations.
 */
export function computeImageCrop(params: ComputeImageCropParams): ComputedImageCrop | null {
  const { sel, mode, cropRectStart, cropRectCurrent, cropPoints, whiteBorder, shadow } = params;
  if (!sel.img || !mode) return null;

  const rot = sel.rotation || 0;
  const oldCenter: Point = { x: sel.x + sel.w / 2, y: sel.y + sel.h / 2 };
  const sxRatio = sel.img.naturalWidth / sel.w;
  const syRatio = sel.img.naturalHeight / sel.h;

  // Arbitrary oblique angle + rectangular crop: bake the visible rotated pixels into a straight rect
  if (mode === 'rect' && !isRightAngleRotation(rot) && cropRectStart && cropRectCurrent) {
    const cornersWorld: Point[] = [
      { x: sel.x, y: sel.y },
      { x: sel.x + sel.w, y: sel.y },
      { x: sel.x + sel.w, y: sel.y + sel.h },
      { x: sel.x, y: sel.y + sel.h }
    ].map((c) => rotatePointAround(c, oldCenter, rot));

    let imgMinX = Infinity;
    let imgMinY = Infinity;
    let imgMaxX = -Infinity;
    let imgMaxY = -Infinity;
    for (const c of cornersWorld) {
      imgMinX = Math.min(imgMinX, c.x);
      imgMinY = Math.min(imgMinY, c.y);
      imgMaxX = Math.max(imgMaxX, c.x);
      imgMaxY = Math.max(imgMaxY, c.y);
    }

    const cx = Math.max(imgMinX, Math.min(cropRectStart.x, cropRectCurrent.x));
    const cy = Math.max(imgMinY, Math.min(cropRectStart.y, cropRectCurrent.y));
    const x2 = Math.min(imgMaxX, Math.max(cropRectStart.x, cropRectCurrent.x));
    const y2 = Math.min(imgMaxY, Math.max(cropRectStart.y, cropRectCurrent.y));
    const cw = x2 - cx;
    const ch = y2 - cy;
    if (cw < 10 || ch < 10) return null;

    const scale = Math.max(sxRatio, syRatio, 1);
    const outW = Math.max(1, Math.round(cw * scale));
    const outH = Math.max(1, Math.round(ch * scale));
    const off = document.createElement('canvas');
    off.width = outW;
    off.height = outH;
    const octx = off.getContext('2d')!;
    octx.translate((oldCenter.x - cx) * scale, (oldCenter.y - cy) * scale);
    octx.rotate(rot);
    octx.drawImage(
      sel.img,
      (-sel.w / 2) * scale,
      (-sel.h / 2) * scale,
      sel.w * scale,
      sel.h * scale
    );

    return {
      dataUrl: off.toDataURL('image/png'),
      x: cx,
      y: cy,
      w: cw,
      h: ch,
      rotation: 0,
      cropMask: undefined,
      cropBaseImg: undefined,
      whiteBorder: false,
      shadow: false
    };
  }

  let cx = 0;
  let cy = 0;
  let cw = 0;
  let ch = 0;
  let localCropPoints: Point[] = [];

  if (mode === 'rect' && cropRectStart && cropRectCurrent) {
    const p1 = rotatePointAround(cropRectStart, oldCenter, -rot);
    const p2 = rotatePointAround(cropRectCurrent, oldCenter, -rot);
    cx = Math.max(sel.x, Math.min(p1.x, p2.x));
    cy = Math.max(sel.y, Math.min(p1.y, p2.y));
    const x2 = Math.min(sel.x + sel.w, Math.max(p1.x, p2.x));
    const y2 = Math.min(sel.y + sel.h, Math.max(p1.y, p2.y));
    cw = x2 - cx;
    ch = y2 - cy;
  } else if (mode === 'free' && cropPoints.length > 2) {
    localCropPoints = cropPoints.map((p) => rotatePointAround(p, oldCenter, -rot));
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of localCropPoints) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    cx = Math.max(sel.x, minX);
    cy = Math.max(sel.y, minY);
    cw = Math.min(sel.x + sel.w, maxX) - cx;
    ch = Math.min(sel.y + sel.h, maxY) - cy;
  }

  if (cw < 10 || ch < 10) return null;

  const outW = Math.max(1, Math.round(cw * sxRatio));
  const outH = Math.max(1, Math.round(ch * syRatio));

  if (mode === 'free') {
    const localPoints = localCropPoints.map((p) => ({
      x: (p.x - cx) * sxRatio,
      y: (p.y - cy) * syRatio
    }));
    const sx = (cx - sel.x) * sxRatio;
    const sy = (cy - sel.y) * syRatio;
    const sw = cw * sxRatio;
    const sh = ch * syRatio;
    const cropMask: ImageCropMask = { sx, sy, sw, sh, outW, outH, localPoints };
    const { canvas: croppedCanvas, pad } = renderFreehandCroppedCanvas({
      sourceImg: sel.img,
      sx,
      sy,
      sw,
      sh,
      outW,
      outH,
      localPoints,
      options: { whiteBorder, shadow }
    });
    const padX = pad / sxRatio;
    const padY = pad / syRatio;
    const newW = cw + padX * 2;
    const newH = ch + padY * 2;
    const localBoxCenter: Point = { x: cx + cw / 2, y: cy + ch / 2 };
    const { x, y } = placeLocalBoxInWorld(oldCenter, localBoxCenter, newW, newH, rot);

    return {
      dataUrl: croppedCanvas.toDataURL('image/png'),
      x,
      y,
      w: newW,
      h: newH,
      rotation: rot,
      cropMask,
      cropBaseImg: sel.img,
      whiteBorder,
      shadow
    };
  }

  const off = document.createElement('canvas');
  off.width = outW;
  off.height = outH;
  const octx = off.getContext('2d')!;
  octx.drawImage(
    sel.img,
    (cx - sel.x) * sxRatio,
    (cy - sel.y) * syRatio,
    cw * sxRatio,
    ch * syRatio,
    0,
    0,
    off.width,
    off.height
  );

  const localBoxCenter: Point = { x: cx + cw / 2, y: cy + ch / 2 };
  const { x, y } = placeLocalBoxInWorld(oldCenter, localBoxCenter, cw, ch, rot);

  return {
    dataUrl: off.toDataURL('image/png'),
    x,
    y,
    w: cw,
    h: ch,
    rotation: rot,
    cropMask: undefined,
    cropBaseImg: undefined,
    whiteBorder: false,
    shadow: false
  };
}

/**
 * Re-bake white border / shadow on a freehand-cropped image using its exact crop source image.
 */
export function rebakeImageSticker(
  sel: ImageObject,
  nextBorder: boolean,
  nextShadow: boolean
): { dataUrl: string; x: number; y: number; w: number; h: number } | null {
  const sourceImg = sel.cropBaseImg || sel.origImg;
  const mask = sel.cropMask;
  if (!mask || !sourceImg) return null;

  const prevMetrics = computeStickerMetrics(mask.outW, mask.outH, {
    whiteBorder: Boolean(sel.whiteBorder),
    shadow: Boolean(sel.shadow)
  });
  const scaleX = sel.w / prevMetrics.totalW;
  const scaleY = sel.h / prevMetrics.totalH;
  const baseX = sel.x + prevMetrics.pad * scaleX;
  const baseY = sel.y + prevMetrics.pad * scaleY;

  const { canvas: nextCanvas, pad, totalW, totalH } = renderFreehandCroppedCanvas({
    sourceImg,
    sx: mask.sx,
    sy: mask.sy,
    sw: mask.sw,
    sh: mask.sh,
    outW: mask.outW,
    outH: mask.outH,
    localPoints: mask.localPoints,
    options: { whiteBorder: nextBorder, shadow: nextShadow }
  });

  return {
    dataUrl: nextCanvas.toDataURL('image/png'),
    x: baseX - pad * scaleX,
    y: baseY - pad * scaleY,
    w: totalW * scaleX,
    h: totalH * scaleY
  };
}
