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
 * Computes proportional Small / Medium / Large presets based on canvas short side.
 */
export function computeSizePresets(width: number, height: number): SizePresets {
  const minSide = Math.max(260, Math.min(width || 920, height || 520));
  const factor = Math.max(0.85, Math.min(2.5, minSide / 720));
  const r = (base: number, minVal: number) => Math.max(minVal, Math.round(base * factor));

  return {
    text: [r(18, 13), r(26, 18), r(42, 28)],
    arrow: [r(4, 2), r(6, 4), r(11, 7)],
    shape: [r(2, 2), r(4, 2), r(7, 4)],
    step: [r(22, 18), r(30, 22), r(46, 32)],
    pen: [r(3, 2), r(6, 4), r(11, 7)],
    highlighter: [r(14, 10), r(22, 16), r(34, 24)],
    emoji: [r(28, 22), r(42, 30), r(64, 46)]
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
