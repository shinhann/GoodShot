import { describe, expect, it } from 'vitest';
import { densifyPoints, erasePenStrokesAt } from '../src/core/StrokeEraser';
import type { AnnotationObject, PenObject } from '../src/types/editor';

describe('StrokeEraser partial pen erasing', () => {
  it('densifies long 2-point straight lines so they can be erased in the middle', () => {
    const dense = densifyPoints(
      [
        { x: 0, y: 0, p: 0.4 },
        { x: 100, y: 0, p: 0.8 }
      ],
      10
    );
    expect(dense.length).toBeGreaterThanOrEqual(11);
    expect(dense[0].x).toBe(0);
    expect(dense[dense.length - 1].x).toBe(100);
    expect(dense[Math.floor(dense.length / 2)].p).toBeCloseTo(0.6, 1);
  });

  it('splits a pen stroke into two pieces while preserving brush, color, and width', () => {
    const stroke: PenObject = {
      id: 'p1',
      type: 'pen',
      color: '#111827',
      isHighlighter: false,
      brush: 'fountain',
      width: 6,
      points: [
        { x: 0, y: 50, p: 0.4 },
        { x: 120, y: 50, p: 0.8 }
      ]
    };
    const res = erasePenStrokesAt([stroke], 60, 50, 14);
    expect(res.changed).toBe(true);
    expect(res.objects.length).toBe(2);
    for (const o of res.objects) {
      expect(o.type).toBe('pen');
      if (o.type === 'pen') {
        expect(o.brush).toBe('fountain');
        expect(o.color).toBe('#111827');
        expect(o.width).toBe(6);
      }
    }
    const left = res.objects[0] as PenObject;
    const right = res.objects[1] as PenObject;
    expect(left.id).toBe('p1');
    expect(right.id).not.toBe('p1');
    expect(left.points[left.points.length - 1].x).toBeLessThan(46);
    expect(right.points[0].x).toBeGreaterThan(74);
  });

  it('leaves non-pen objects untouched and reports changed=false when nothing is hit', () => {
    const objs: AnnotationObject[] = [
      {
        id: 't1',
        type: 'text',
        x: 50,
        y: 50,
        text: 'Hello',
        color: '#ef4444',
        fontSize: 24,
        style: 'capsule',
        fontFamily: 'sans-serif'
      },
      {
        id: 'p2',
        type: 'pen',
        color: '#3b82f6',
        isHighlighter: false,
        brush: 'pencil',
        width: 4,
        points: [
          { x: 200, y: 200, p: 0.5 },
          { x: 260, y: 200, p: 0.5 }
        ]
      }
    ];
    const res = erasePenStrokesAt(objs, 55, 55, 20);
    expect(res.changed).toBe(false);
    expect(res.objects).toBe(objs);
  });
});
