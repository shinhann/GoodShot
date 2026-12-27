import { describe, expect, it } from 'vitest';
import { getContrastStroke, getContrastText, isLightColor } from '../src/core/colors';
import { fitBgCropBoxToRatio, hitTestBgCrop, parseCropRatio } from '../src/core/CropManager';
import { computeExportBounds } from '../src/core/Exporter';
import { HistoryManager } from '../src/core/HistoryManager';
import { getDeleteBtnCenter, getImageHandles, getObjectBounds, hitTest, hitTestSelectedUI, pointInPolygon } from '../src/core/HitTest';
import type { AnnotationObject, ImageObject } from '../src/types/editor';

describe('colors utilities', () => {
  it('detects light vs dark colors and returns high-contrast text/stroke', () => {
    expect(isLightColor('#ffffff')).toBe(true);
    expect(isLightColor('#facc15')).toBe(true);
    expect(isLightColor('#111827')).toBe(false);
    expect(isLightColor('#ef4444')).toBe(false);
    expect(getContrastText('#ffffff')).toBe('#111827');
    expect(getContrastText('#ef4444')).toBe('#ffffff');
    expect(getContrastStroke('#ffffff')).toContain('17, 24, 39');
    expect(getContrastStroke('#ef4444')).toContain('255, 255, 255');
  });
});

describe('HitTest & rotated image bounds', () => {
  it('computes accurate axis-aligned bounds for a 90-degree rotated image', () => {
    const imgObj = {
      id: 'img1',
      type: 'image',
      x: 100,
      y: 100,
      w: 200,
      h: 100,
      rotation: Math.PI / 2,
      img: {} as HTMLImageElement,
      origImg: {} as HTMLImageElement
    } satisfies ImageObject;

    const b = getObjectBounds(imgObj);
    // Center is (200, 150); rotated 90 deg makes width=100, height=200 => [150..250, 50..250]
    expect(Math.round(b.x)).toBe(150);
    expect(Math.round(b.y)).toBe(50);
    expect(Math.round(b.w)).toBe(100);
    expect(Math.round(b.h)).toBe(200);

    // Hit inside rotated vertical extent (200, 70) should hit, while unrotated corner (110, 110) should miss
    expect(hitTest([imgObj], { x: 200, y: 70 })?.obj.id).toBe('img1');
    expect(hitTest([imgObj], { x: 110, y: 110 })).toBeNull();

    // Rotated OBB handles should rotate around image center (200, 150)
    const handles = getImageHandles(imgObj);
    expect(hitTestSelectedUI([imgObj], 'img1', ['img1'], handles.rotate)?.mode).toBe('rotate-image');
    expect(hitTestSelectedUI([imgObj], 'img1', ['img1'], handles.resize)?.mode).toBe('resize-image');
    const delCenter = getDeleteBtnCenter(imgObj);
    expect(hitTestSelectedUI([imgObj], 'img1', ['img1'], delCenter)?.mode).toBe('delete');
    expect(hitTestSelectedUI([imgObj], 'img1', ['img1'], delCenter, 1, false)).toBeNull();
  });

  it('detects arrow segment hits and polygon containment', () => {
    const arrow: AnnotationObject = {
      id: 'a1',
      type: 'arrow',
      x1: 0,
      y1: 0,
      x2: 100,
      y2: 0,
      color: '#ef4444',
      style: 'tapered',
      width: 8
    };
    expect(hitTest([arrow], { x: 50, y: 5 })?.obj.id).toBe('a1');
    expect(hitTest([arrow], { x: 50, y: 30 })).toBeNull();

    const square = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 }
    ];
    expect(pointInPolygon({ x: 50, y: 50 }, square)).toBe(true);
    expect(pointInPolygon({ x: 150, y: 50 }, square)).toBe(false);
  });

  it('detects bottom-right resize handle on StepObject', () => {
    const step: AnnotationObject = {
      id: 'st1',
      type: 'step',
      x: 100,
      y: 100,
      num: 1,
      color: '#ef4444',
      size: 32,
      style: 'circle'
    };
    const b = getObjectBounds(step);
    const ui = hitTestSelectedUI([step], 'st1', ['st1'], { x: b.x + b.w, y: b.y + b.h });
    expect(ui?.mode).toBe('resize-step');
  });
});

describe('HistoryManager (Undo / Redo with background dimensions)', () => {
  it('restores both objects and background dimensions on undo and redo', () => {
    const hm = new HistoryManager(10);
    const arrow: AnnotationObject = {
      id: 'a1',
      type: 'arrow',
      x1: 10,
      y1: 10,
      x2: 50,
      y2: 50,
      color: '#ef4444',
      style: 'tapered',
      width: 8
    };

    hm.push({ objects: [], bgImage: null, canvasWidth: 920, canvasHeight: 520, paperMode: false });
    expect(hm.canUndo).toBe(true);
    expect(hm.canRedo).toBe(false);

    const undone = hm.undo({ objects: [arrow], bgImage: null, canvasWidth: 520, canvasHeight: 920, paperMode: false });
    expect(undone).not.toBeNull();
    expect(undone!.objects).toHaveLength(0);
    expect(undone!.canvasWidth).toBe(920);
    expect(undone!.canvasHeight).toBe(520);
    expect(hm.canRedo).toBe(true);

    const redone = hm.redo(undone!);
    expect(redone).not.toBeNull();
    expect(redone!.objects).toHaveLength(1);
    expect(redone!.canvasWidth).toBe(520);
    expect(redone!.canvasHeight).toBe(920);
  });
});

describe('CropManager & Exporter bounds', () => {
  it('fits crop box to aspect ratio and expands export bounds when objects overflow', () => {
    expect(parseCropRatio('16:9')).toBeCloseTo(16 / 9);
    const box = fitBgCropBoxToRatio('1:1', 800, 600);
    expect(box.w).toBe(600);
    expect(box.h).toBe(600);
    expect(box.x).toBe(100);
    expect(box.y).toBe(0);

    const outArrow: AnnotationObject = {
      id: 'a2',
      type: 'arrow',
      x1: -20,
      y1: 10,
      x2: 950,
      y2: 540,
      color: '#3b82f6',
      style: 'rounded',
      width: 8
    };
    const eb = computeExportBounds([outArrow], 920, 520, 16);
    expect(eb.x).toBeLessThan(0);
    expect(eb.w).toBeGreaterThan(920);
    expect(eb.h).toBeGreaterThan(520);
  });

  it('scales bg crop hit zones with hitScale and supports full-edge dragging', () => {
    const cropBox = { x: 100, y: 100, w: 400, h: 300 };
    // Corner priority: (130, 105) is ~30px from (100, 100) — hits edge at scale 1, hits corner 'tl' at scale 2
    expect(hitTestBgCrop(cropBox, { x: 130, y: 105 }, 1)?.id).toBe('t');
    expect(hitTestBgCrop(cropBox, { x: 130, y: 105 }, 2)?.id).toBe('tl');

    // Full edge hit away from center midpoint
    expect(hitTestBgCrop(cropBox, { x: 420, y: 102 }, 1)?.id).toBe('t');
    expect(hitTestBgCrop(cropBox, { x: 102, y: 340 }, 1)?.id).toBe('l');
    expect(hitTestBgCrop(cropBox, { x: 498, y: 200 }, 1)?.id).toBe('r');
    expect(hitTestBgCrop(cropBox, { x: 250, y: 398 }, 1)?.id).toBe('b');

    // Outside far away misses at scale 1, hits 't' at scale 3 (edgeT = 54)
    expect(hitTestBgCrop(cropBox, { x: 300, y: 60 }, 1)).toBeNull();
    expect(hitTestBgCrop(cropBox, { x: 300, y: 60 }, 3)?.id).toBe('t');

    // Inside moves
    expect(hitTestBgCrop(cropBox, { x: 300, y: 250 }, 1)?.id).toBe('move');
  });
});
