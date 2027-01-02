export interface SizePresets {
  text: [number, number, number];
  arrow: [number, number, number];
  shape: [number, number, number];
  step: [number, number, number];
  pen: [number, number, number];
  highlighter: [number, number, number];
  emoji: [number, number, number];
}

export function isMobileLayout(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  return w < 768 || (h <= 500 && isCoarse);
}

export function isChromebook(): boolean {
  if (typeof navigator === 'undefined') return false;
  const uaDataPlatform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform;
  if (uaDataPlatform === 'Chrome OS') return true;
  return /\bCrOS\b/i.test(navigator.userAgent);
}

export function canUseNativeFileShare(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  );
}

/**
 * Computes screen-space UI scale factor so selection handles stay easy to tap
 * regardless of canvas resolution or zoom level.
 */
export function getScreenUiScale(renderedScale: number, isCoarsePointer: boolean): number {
  const safeScale = Math.max(0.08, renderedScale || 1);
  const targetMultiplier = isCoarsePointer ? 1.45 : 1.0;
  return Math.max(0.6, Math.min(12, targetMultiplier / safeScale));
}

/**
 * Computes proportional Small / Medium / Large presets based on image area (geometric mean)
 * so both wide photos and tall mobile screenshots get comfortable, visible markers.
 */
export function computeSizePresets(width: number, height: number): SizePresets {
  const w = Math.max(260, width || 920);
  const h = Math.max(260, height || 520);
  const ref = Math.max(400, Math.sqrt(w * h));
  const factor = Math.max(0.9, Math.min(3.5, ref / 720));
  const r = (base: number, minVal: number) => Math.max(minVal, Math.round(base * factor));

  return {
    text: [r(20, 14), r(28, 20), r(46, 30)],
    arrow: [r(3, 2), r(5, 4), r(9, 7)],
    shape: [r(4, 2), r(7, 4), r(12, 6)],
    step: [r(36, 24), r(56, 36), r(84, 52)],
    pen: [r(4, 2), r(7, 4), r(14, 8)],
    highlighter: [r(18, 12), r(30, 18), r(48, 28)],
    emoji: [r(48, 32), r(72, 48), r(112, 72)]
  };
}

/**
 * Calculates new scroll offsets when zooming around a specific viewport point
 * and simultaneously panning by (panDx, panDy).
 */
export function computePinchZoomScroll(params: {
  oldScale: number;
  newScale: number;
  oldScrollLeft: number;
  oldScrollTop: number;
  focalOffsetX: number;
  focalOffsetY: number;
  panDx: number;
  panDy: number;
}): { scrollLeft: number; scrollTop: number } {
  const ratio = params.newScale / Math.max(0.05, params.oldScale);
  const contentX = params.oldScrollLeft + params.focalOffsetX;
  const contentY = params.oldScrollTop + params.focalOffsetY;
  return {
    scrollLeft: Math.max(0, contentX * ratio - params.focalOffsetX - params.panDx),
    scrollTop: Math.max(0, contentY * ratio - params.focalOffsetY - params.panDy)
  };
}

/**
 * Downscales oversized mobile photos (e.g. 4000x3000) to keep memory low and rendering smooth.
 */
export function downscaleImageIfNeeded(
  img: HTMLImageElement,
  maxSide = 2400
): Promise<{ img: HTMLImageElement; downscaled: boolean }> {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const longest = Math.max(w, h);
  if (longest <= maxSide) {
    return Promise.resolve({ img, downscaled: false });
  }
  const scale = maxSide / longest;
  const nw = Math.round(w * scale);
  const nh = Math.round(h * scale);
  const off = document.createElement('canvas');
  off.width = nw;
  off.height = nh;
  const ctx = off.getContext('2d');
  if (!ctx) return Promise.resolve({ img, downscaled: false });
  ctx.drawImage(img, 0, 0, nw, nh);

  return new Promise((resolve) => {
    const out = new Image();
    out.onload = () => resolve({ img: out, downscaled: true });
    out.onerror = () => resolve({ img, downscaled: false });
    out.src = off.toDataURL('image/png');
  });
}
