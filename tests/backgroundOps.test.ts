import { describe, expect, it } from 'vitest';
import {
  computeFreeCropRect,
  computeWhiteBorderPad,
  rotateObjects90,
  shiftObjects
} from '../src/core/BackgroundOps';
import type { AnnotationObject } from '../src/types/editor';

describe('BackgroundOps', () => {
  it('computes white border padding clamped between 60 and 120', () => {
    expect(computeWhiteBorderPad(200, 200)).toBe(60);
    expect(computeWhiteBorderPad(900, 800)).toBe(80);
    expect(computeWhiteBorderPad(2000, 1500)).toBe(120);
  });

  it('shifts arrows (including curve control point), pen points, and box objects', () => {
    const objs: AnnotationObject[] = [
      {
        id: 'a1',
        type: 'arrow',
        x1: 10,
        y1: 20,
        x2: 50,
        y2: 60,
        cx: 30,
        cy: 35,
        color: '#ef4444',
        width: 8,
        style: 'tapered',
        shadow: true
      },
      {
        id: 'p1',
        type: 'pen',
        isHighlighter: false,
        points: [{ x: 5, y: 5 }, { x: 15, y: 25 }],
        color: '#ef4444',
        width: 4
      },
      {
        id: 's1',
        type: 'shape',
        shape: 'rect',
        x: 100,
        y: 120,
        w: 40,
        h: 30,
        color: '#ef4444',
        strokeWidth: 4,
        dashed: false,
        shadow: true,
        spotlight: false,
        spotlightOpacity: 0.55,
        borderRadius: 16
      }
    ];
    shiftObjects(objs, 80, -10);
    expect(objs[0]).toMatchObject({ x1: 90, y1: 10, x2: 130, y2: 50, cx: 110, cy: 25 });
    expect(objs[1]).toMatchObject({ points: [{ x: 85, y: -5 }, { x: 95, y: 15 }] });
    expect(objs[2]).toMatchObject({ x: 180, y: 110 });
  });

  it('rotates objects 90 degrees clockwise and counter-clockwise back to original', () => {
    const objs: AnnotationObject[] = [
      {
        id: 'a1',
        type: 'arrow',
        x1: 10,
        y1: 20,
        x2: 60,
        y2: 30,
        cx: 35,
        cy: 15,
        color: '#ef4444',
        width: 8,
        style: 'tapered',
        shadow: true
      },
      {
        id: 'r1',
        type: 'shape',
        shape: 'rect',
        x: 10,
        y: 20,
        w: 40,
        h: 30,
        color: '#ef4444',
        strokeWidth: 4,
        dashed: false,
        shadow: true,
        spotlight: false,
        spotlightOpacity: 0.55,
        borderRadius: 16
      }
    ];
    rotateObjects90(objs, 200, 100, 1);
    expect(objs[0]).toMatchObject({ x1: 80, y1: 10, x2: 70, y2: 60, cx: 85, cy: 35 });
    expect(objs[1]).toMatchObject({ x: 50, y: 10, w: 30, h: 40 });

    rotateObjects90(objs, 100, 200, -1);
    expect(objs[0]).toMatchObject({ x1: 10, y1: 20, x2: 60, y2: 30, cx: 35, cy: 15 });
    expect(objs[1]).toMatchObject({ x: 10, y: 20, w: 40, h: 30 });
  });

  it('computes freehand crop bounding box clamped to canvas bounds', () => {
    expect(computeFreeCropRect([{ x: 10, y: 10 }, { x: 20, y: 20 }], 100, 100)).toBeNull();
    const rect = computeFreeCropRect(
      [{ x: -5, y: 12.2 }, { x: 50.6, y: 18 }, { x: 25, y: 120 }],
      100,
      100
    );
    expect(rect).toEqual({ cx: 0, cy: 12, cw: 51, ch: 88 });
  });
});
