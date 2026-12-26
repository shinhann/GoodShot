import { describe, expect, it } from 'vitest';
import { getArrowCurveMidpoint, getObjectBounds, hitTest, hitTestSelectedUI } from '../src/core/HitTest';
import type { ArrowObject } from '../src/types/editor';

describe('Curved Bezier Arrow & Marquee', () => {
  it('computes midpoint, expanded bounds, and curve handle hit for curved arrow', () => {
    const arrow: ArrowObject = {
      id: 'a1',
      type: 'arrow',
      x1: 100,
      y1: 200,
      x2: 300,
      y2: 200,
      cx: 200,
      cy: 80, // Pulled upward, so t=0.5 midpoint y = 0.25*200 + 0.5*80 + 0.25*200 = 140
      color: '#ef4444',
      style: 'tapered',
      width: 8
    };

    const mid = getArrowCurveMidpoint(arrow);
    expect(mid.x).toBe(200);
    expect(mid.y).toBe(140);

    const bounds = getObjectBounds(arrow);
    expect(bounds.y).toBeLessThanOrEqual(130);

    // Hitting the curved path near (200, 140) succeeds even though straight line is at y=200
    expect(hitTest([arrow], { x: 200, y: 140 }, 1)?.obj.id).toBe('a1');

    // Green midpoint handle returns 'curve' mode, and old 'resize-arrow' handle is gone
    const curveHit = hitTestSelectedUI([arrow], 'a1', ['a1'], { x: 200, y: 140 }, 1);
    expect(curveHit?.mode).toBe('curve');

    const oldCorner = hitTestSelectedUI(
      [arrow],
      'a1',
      ['a1'],
      { x: bounds.x + bounds.w + 6, y: bounds.y + bounds.h + 6 },
      1
    );
    expect(oldCorner).toBeNull();
  });

  it('defaults straight arrow green handle to exact chord midpoint', () => {
    const straight: ArrowObject = {
      id: 'a2',
      type: 'arrow',
      x1: 50,
      y1: 100,
      x2: 150,
      y2: 200,
      color: '#3b82f6',
      style: 'rounded',
      width: 8
    };
    const mid = getArrowCurveMidpoint(straight);
    expect(mid).toEqual({ x: 100, y: 150 });
  });
});
