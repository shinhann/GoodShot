import { describe, expect, it } from 'vitest';
import {
  computePinchZoomScroll,
  computeSizePresets,
  getScreenUiScale
} from '../src/core/ViewportMath';
import { hitTest, hitTestSelectedUI } from '../src/core/HitTest';
import type { PenObject, StepObject } from '../src/types/editor';

describe('ViewportMath', () => {
  it('computes larger uiScale when high-res canvas is shrunk on coarse pointer', () => {
    const desktop = getScreenUiScale(1, false);
    const mobileShrunk = getScreenUiScale(0.25, true);
    expect(desktop).toBe(1);
    expect(mobileShrunk).toBeGreaterThan(desktop);
    expect(mobileShrunk).toBeLessThanOrEqual(12);
  });

  it('computes proportional Small / Medium / Large presets from canvas size', () => {
    const smallCanvas = computeSizePresets(600, 400);
    const largeCanvas = computeSizePresets(2400, 1800);

    expect(smallCanvas.text[0]).toBeLessThan(smallCanvas.text[1]);
    expect(smallCanvas.text[1]).toBeLessThan(smallCanvas.text[2]);
    expect(largeCanvas.text[1]).toBeGreaterThan(smallCanvas.text[1]);
    expect(largeCanvas.arrow[1]).toBeGreaterThan(smallCanvas.arrow[1]);
    expect(largeCanvas.pen[1]).toBeGreaterThan(smallCanvas.pen[1]);
    // Keeps arrow sleek rather than oversized on both screenshots and 2400x1800 photos
    expect(smallCanvas.arrow[1]).toBeLessThanOrEqual(6);
    expect(largeCanvas.arrow[1]).toBeLessThanOrEqual(16);
  });

  it('keeps focal point anchored during pinch zoom + pan', () => {
    const next = computePinchZoomScroll({
      oldScale: 1,
      newScale: 2,
      oldScrollLeft: 100,
      oldScrollTop: 50,
      focalOffsetX: 220,
      focalOffsetY: 160,
      panDx: 20,
      panDy: 10
    });
    // Content X under focalOffsetX=220 was (100 + 220) / 1 = 320.
    // At newScale = 2: 320 * 2 - 220 - 20 = 400.
    expect(next.scrollLeft).toBe(400);
    // Content Y under focalOffsetY=160 was (50 + 160) / 1 = 210.
    // At newScale = 2: 210 * 2 - 160 - 10 = 250.
    expect(next.scrollTop).toBe(250);
  });
});

describe('HitTest with hitScale', () => {
  it('expands handle and object hit tolerance proportionally with hitScale', () => {
    const step: StepObject = {
      id: 's1',
      type: 'step',
      x: 100,
      y: 100,
      num: 1,
      color: '#ef4444',
      style: 'circle',
      size: 32
    };
    // Resize handle is at bottom-right (120, 120)
    // Point at (142, 120) is 22px away: misses at hitScale=1 (radius 14), hits at hitScale=2 (radius 28)
    const missAt1 = hitTestSelectedUI([step], 's1', ['s1'], { x: 142, y: 120 }, 1);
    const hitAt2 = hitTestSelectedUI([step], 's1', ['s1'], { x: 142, y: 120 }, 2);
    expect(missAt1).toBeNull();
    expect(hitAt2?.mode).toBe('resize-step');

    // Object body bounds: [80..120], point at x=132 is 12px outside (misses at hitScale=1 pad 6, hits at hitScale=2 pad 12)
    expect(hitTest([step], { x: 132, y: 100 }, 1)).toBeNull();
    expect(hitTest([step], { x: 132, y: 100 }, 2)?.obj.id).toBe('s1');
  });

  it('ignores pen strokes when ignorePen option is enabled for drawing tools', () => {
    const pen: PenObject = {
      id: 'p1',
      type: 'pen',
      points: [
        { x: 90, y: 90 },
        { x: 110, y: 110 }
      ],
      color: '#111827',
      width: 6,
      isHighlighter: false
    };
    expect(hitTest([pen], { x: 100, y: 100 }, 1)?.obj.id).toBe('p1');
    expect(hitTest([pen], { x: 100, y: 100 }, 1, { ignorePen: true })).toBeNull();
  });
});
