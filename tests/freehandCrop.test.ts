import { describe, expect, it } from 'vitest';
import {
  computeStickerMetrics,
  getLoupeCenter,
  getPathLength,
  isPointNearStart,
  shouldCloseFreehandPath
} from '../src/core/FreehandCrop';

describe('FreehandCrop geometry helpers', () => {
  it('computes total path length accurately', () => {
    expect(getPathLength([])).toBe(0);
    expect(getPathLength([{ x: 0, y: 0 }])).toBe(0);
    expect(
      getPathLength([
        { x: 0, y: 0 },
        { x: 30, y: 40 },
        { x: 30, y: 80 }
      ])
    ).toBeCloseTo(90, 5);
  });

  it('rejects snapping when path is too short or has fewer than 3 points', () => {
    const shortPts = [
      { x: 100, y: 100 },
      { x: 110, y: 100 },
      { x: 105, y: 102 }
    ];
    expect(isPointNearStart(shortPts, { x: 100, y: 100 }, 24, 60)).toBe(false);
    expect(
      isPointNearStart(
        [
          { x: 0, y: 0 },
          { x: 200, y: 0 }
        ],
        { x: 0, y: 0 },
        24,
        60
      )
    ).toBe(false);
  });

  it('snaps and closes once path is long enough and returns near start', () => {
    const loopPts = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      { x: 200, y: 180 },
      { x: 120, y: 150 }
    ];
    expect(isPointNearStart(loopPts, { x: 112, y: 105 }, 24, 60)).toBe(true);
    expect(shouldCloseFreehandPath(loopPts, { x: 112, y: 105 }, 24, 60)).toBe(true);
    expect(isPointNearStart(loopPts, { x: 160, y: 160 }, 24, 60)).toBe(false);
  });

  it('flips loupe center away from top-left edges and clamps inside canvas', () => {
    // Normal middle position -> above-left
    const mid = getLoupeCenter({ x: 300, y: 300 }, 800, 600, 50, 80);
    expect(mid.x).toBeLessThan(300);
    expect(mid.y).toBeLessThan(300);

    // Near top-left corner -> flips to below-right
    const tl = getLoupeCenter({ x: 20, y: 20 }, 800, 600, 50, 80);
    expect(tl.x).toBeGreaterThan(20);
    expect(tl.y).toBeGreaterThan(20);

    // Near bottom-right corner -> stays clamped inside canvas bounds
    const br = getLoupeCenter({ x: 790, y: 590 }, 800, 600, 50, 80);
    expect(br.x).toBeLessThanOrEqual(800 - 50 - 4);
    expect(br.y).toBeLessThanOrEqual(600 - 50 - 4);
  });

  it('computes zero padding when sticker border and shadow are off, and safe outer padding when on', () => {
    const plain = computeStickerMetrics(400, 300, { whiteBorder: false, shadow: false });
    expect(plain.pad).toBe(0);
    expect(plain.totalW).toBe(400);
    expect(plain.totalH).toBe(300);

    const borderOnly = computeStickerMetrics(400, 300, { whiteBorder: true, shadow: false });
    expect(borderOnly.borderW).toBeGreaterThanOrEqual(6);
    expect(borderOnly.pad).toBe(borderOnly.borderW);
    expect(borderOnly.totalW).toBe(400 + borderOnly.pad * 2);

    const both = computeStickerMetrics(400, 300, { whiteBorder: true, shadow: true });
    expect(both.shadowBlur).toBeGreaterThanOrEqual(8);
    expect(both.pad).toBeGreaterThan(borderOnly.pad);
    expect(both.totalH).toBe(300 + both.pad * 2);
  });
});
