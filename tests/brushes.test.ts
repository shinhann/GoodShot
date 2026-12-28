import { describe, expect, it, vi } from 'vitest';
import {
  drawPenStroke,
  getObjectPenMode,
  penModeToBrush,
  smoothStrokePoints
} from '../src/core/Brushes';
import type { PenObject } from '../src/types/editor';

function createMockCtx() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    createPattern: vi.fn(() => null),
    lineCap: 'round',
    lineJoin: 'round',
    lineWidth: 1,
    strokeStyle: '#000',
    fillStyle: '#000',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over'
  } as unknown as CanvasRenderingContext2D;
}

describe('Brushes helpers and rendering', () => {
  it('maps PenMode <-> PenObject brush with full legacy backward compatibility', () => {
    expect(penModeToBrush('pen')).toBe('normal');
    expect(penModeToBrush('fountain')).toBe('fountain');
    expect(penModeToBrush('pencil')).toBe('pencil');
    expect(penModeToBrush('highlighter')).toBe('normal');

    // Legacy .goodshot object without brush field falls back to 'pen'
    expect(getObjectPenMode({ isHighlighter: false })).toBe('pen');
    expect(getObjectPenMode({ isHighlighter: true })).toBe('highlighter');
    expect(getObjectPenMode({ isHighlighter: false, brush: 'fountain' })).toBe('fountain');
    expect(getObjectPenMode({ isHighlighter: false, brush: 'pencil' })).toBe('pencil');
  });

  it('subdivides multi-point polylines smoothly while preserving endpoints', () => {
    const raw = [
      { x: 10, y: 20, p: 0.4 },
      { x: 50, y: 30, p: 0.7 },
      { x: 90, y: 80, p: 0.2 }
    ];
    const smoothed = smoothStrokePoints(raw);
    expect(smoothed.length).toBeGreaterThan(raw.length);
    expect(smoothed[0]).toEqual(raw[0]);
    expect(smoothed[smoothed.length - 1]).toEqual(raw[raw.length - 1]);
  });

  it('renders fountain pen as single closed filled ribbon and pencil as dual-layer textured stroke', () => {
    const pts = [
      { x: 10, y: 10, p: 0.4 },
      { x: 40, y: 22, p: 0.8 },
      { x: 80, y: 48, p: 0.3 },
      { x: 120, y: 60, p: 0.15 }
    ];

    const fountainCtx = createMockCtx();
    const fountainObj: PenObject = {
      id: 'f1',
      type: 'pen',
      color: '#111827',
      isHighlighter: false,
      brush: 'fountain',
      width: 8,
      points: pts
    };
    drawPenStroke(fountainCtx, fountainObj);
    expect(fountainCtx.fill).toHaveBeenCalledTimes(1);
    expect(fountainCtx.stroke).not.toHaveBeenCalled();

    const pencilCtx = createMockCtx();
    const pencilObj: PenObject = {
      id: 'p1',
      type: 'pen',
      color: '#111827',
      isHighlighter: false,
      brush: 'pencil',
      width: 6,
      points: pts
    };
    drawPenStroke(pencilCtx, pencilObj);
    expect((pencilCtx.stroke as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(pts.length);

    // Light vs heavy stroke should differ in both width and opacity (graphite depth)
    const lightWidths: number[] = [];
    const lightAlphas: number[] = [];
    const heavyWidths: number[] = [];
    const heavyAlphas: number[] = [];

    const lightCtx = createMockCtx();
    lightCtx.stroke = vi.fn(() => {
      lightWidths.push(lightCtx.lineWidth);
      lightAlphas.push(lightCtx.globalAlpha);
    });
    drawPenStroke(lightCtx, {
      ...pencilObj,
      points: [
        { x: 0, y: 0, p: 0.15 },
        { x: 40, y: 0, p: 0.15 }
      ]
    });

    const heavyCtx = createMockCtx();
    heavyCtx.stroke = vi.fn(() => {
      heavyWidths.push(heavyCtx.lineWidth);
      heavyAlphas.push(heavyCtx.globalAlpha);
    });
    drawPenStroke(heavyCtx, {
      ...pencilObj,
      points: [
        { x: 0, y: 0, p: 0.95 },
        { x: 40, y: 0, p: 0.95 }
      ]
    });

    expect(Math.max(...heavyWidths)).toBeGreaterThan(Math.max(...lightWidths) * 1.8);
    expect(Math.max(...heavyAlphas)).toBeGreaterThan(Math.max(...lightAlphas) * 1.8);
  });

  it('renders highlighter with 35-degree chisel ribbon filled once using multiply & nonzero rule', () => {
    const hlCtx = createMockCtx();
    const hlObj: PenObject = {
      id: 'h1',
      type: 'pen',
      color: '#facc15',
      isHighlighter: true,
      width: 24,
      points: [
        { x: 10, y: 50, p: 0.3 },
        { x: 120, y: 50, p: 0.85 }
      ]
    };
    drawPenStroke(hlCtx, hlObj);
    expect(hlCtx.globalCompositeOperation).toBe('multiply');
    expect(hlCtx.globalAlpha).toBeCloseTo(0.42, 2);
    expect(hlCtx.fill).toHaveBeenCalledTimes(1);
    expect(hlCtx.fill).toHaveBeenCalledWith('nonzero');
    expect(hlCtx.stroke).not.toHaveBeenCalled();
  });
});
