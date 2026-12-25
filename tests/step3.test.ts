import { describe, expect, it } from 'vitest';
import { getObjectBounds, hitTest } from '../src/core/HitTest';
import {
  bringForward,
  bringToFront,
  duplicateAnnotation,
  sendBackward,
  sendToBack
} from '../src/core/LayerManager';
import { createPaperImage } from '../src/core/PaperGenerator';
import { serializeProject } from '../src/core/ProjectStorage';
import type { AnnotationObject, ShapeObject } from '../src/types/editor';

describe('ShapeObject bounds & hollow frame hit-testing', () => {
  const rectShape: ShapeObject = {
    id: 's1',
    type: 'shape',
    shape: 'rect',
    x: 100,
    y: 100,
    w: 200,
    h: 120,
    color: '#ef4444',
    strokeWidth: 4,
    dashed: false,
    borderRadius: 12,
    shadow: true,
    spotlight: false,
    spotlightOpacity: 0.55
  };

  it('hits border of hollow shape while allowing clicks inside center to pass through', () => {
    const b = getObjectBounds(rectShape);
    expect(b).toEqual({ x: 100, y: 100, w: 200, h: 120 });

    // Border hit
    expect(hitTest([rectShape], { x: 100, y: 150 })?.obj.id).toBe('s1');
    // Hollow center should not block clicks
    expect(hitTest([rectShape], { x: 200, y: 160 })).toBeNull();
  });

  it('hits anywhere inside spotlight shape and hits line segment', () => {
    const spotlightShape: ShapeObject = { ...rectShape, id: 's2', spotlight: true };
    expect(hitTest([spotlightShape], { x: 200, y: 160 })?.obj.id).toBe('s2');

    const lineShape: ShapeObject = {
      ...rectShape,
      id: 'l1',
      shape: 'line',
      x: 10,
      y: 10,
      w: 100,
      h: 0
    };
    expect(hitTest([lineShape], { x: 60, y: 14 })?.obj.id).toBe('l1');
    expect(hitTest([lineShape], { x: 60, y: 40 })).toBeNull();
  });
});

describe('LayerManager & duplicateAnnotation', () => {
  const items: AnnotationObject[] = [
    { id: '1', type: 'emoji', x: 10, y: 10, emoji: '✅', size: 32 },
    { id: '2', type: 'emoji', x: 20, y: 20, emoji: '❌', size: 32 },
    { id: '3', type: 'emoji', x: 30, y: 30, emoji: '⭐', size: 32 }
  ];

  it('reorders layers properly', () => {
    expect(bringToFront(items, '1').map((i) => i.id)).toEqual(['2', '3', '1']);
    expect(sendToBack(items, '3').map((i) => i.id)).toEqual(['3', '1', '2']);
    expect(bringForward(items, '1').map((i) => i.id)).toEqual(['2', '1', '3']);
    expect(sendBackward(items, '3').map((i) => i.id)).toEqual(['1', '3', '2']);
  });

  it('duplicates an object with new id and offset', () => {
    const dup = duplicateAnnotation(items[0], 24);
    expect(dup.id).not.toBe('1');
    expect(dup.type).toBe('emoji');
    if (dup.type === 'emoji') {
      expect(dup.x).toBe(34);
      expect(dup.y).toBe(34);
    }
  });
});

describe('ProjectStorage serialization', () => {
  it('serializes project metadata and objects into version 1 .goodshot format', () => {
    const shape: ShapeObject = {
      id: 's1',
      type: 'shape',
      shape: 'roundRect',
      x: 50,
      y: 60,
      w: 120,
      h: 80,
      color: '#3b82f6',
      strokeWidth: 4,
      dashed: true,
      borderRadius: 18,
      shadow: true,
      spotlight: true,
      spotlightOpacity: 0.6
    };
    const file = serializeProject({
      canvasWidth: 794,
      canvasHeight: 1123,
      paperMode: true,
      bgImage: null,
      origBgImage: null,
      objects: [shape]
    });

    expect(file.version).toBe(1);
    expect(file.paperMode).toBe(true);
    expect(file.canvasWidth).toBe(794);
    expect(file.canvasHeight).toBe(1123);
    expect(file.objects).toHaveLength(1);
    expect(file.objects[0].id).toBe('s1');
  });

  it('returns null image for transparent signature paper', async () => {
    const img = await createPaperImage({
      pattern: 'transparent',
      bgColor: '#ffffff',
      spacing: 28,
      width: 600,
      height: 260
    });
    expect(img).toBeNull();
  });
});
