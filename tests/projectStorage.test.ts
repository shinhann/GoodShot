import { describe, expect, it } from 'vitest';
import {
  compressProjectToBlob,
  isGzipBytes,
  parseProjectBlobOrBuffer,
  serializeProject,
  type GoodShotProjectFile
} from '../src/core/ProjectStorage';

function makeFakeImg(src: string, width = 100, height = 100): HTMLImageElement {
  return { src, width, height, naturalWidth: width, naturalHeight: height } as unknown as HTMLImageElement;
}

describe('ProjectStorage slimming and gzip compression', () => {
  it('omits duplicate origBgDataUrl and origImgDataUrl when unchanged', () => {
    const bg = makeFakeImg('data:image/webp;base64,AAAA');
    const sticker = makeFakeImg('data:image/jpeg;base64,BBBB');

    const project = serializeProject({
      canvasWidth: 800,
      canvasHeight: 600,
      paperMode: false,
      bgImage: bg,
      origBgImage: bg,
      objects: [
        {
          id: 'img-1',
          type: 'image',
          x: 10,
          y: 20,
          w: 100,
          h: 100,
          rotation: 0,
          img: sticker,
          origImg: sticker
        }
      ]
    });

    expect(project.bgDataUrl).toBe('data:image/webp;base64,AAAA');
    expect(project.origBgDataUrl).toBeUndefined();
    const first = project.objects[0] as { imgDataUrl: string; origImgDataUrl?: string };
    expect(first.imgDataUrl).toBe('data:image/jpeg;base64,BBBB');
    expect(first.origImgDataUrl).toBeUndefined();
  });

  it('keeps origBgDataUrl and origImgDataUrl when distinct from current image', () => {
    const bg = makeFakeImg('data:image/webp;base64,CROPPED');
    const origBg = makeFakeImg('data:image/webp;base64,ORIGINAL');

    const project = serializeProject({
      canvasWidth: 800,
      canvasHeight: 600,
      paperMode: false,
      bgImage: bg,
      origBgImage: origBg,
      objects: []
    });

    expect(project.bgDataUrl).toBe('data:image/webp;base64,CROPPED');
    expect(project.origBgDataUrl).toBe('data:image/webp;base64,ORIGINAL');
  });

  it('rounds pen point coordinates and pressure values', () => {
    const project = serializeProject({
      canvasWidth: 800,
      canvasHeight: 600,
      paperMode: true,
      bgImage: null,
      origBgImage: null,
      objects: [
        {
          id: 'pen-1',
          type: 'pen',
          color: '#ff0000',
          isHighlighter: false,
          brush: 'pencil',
          width: 4,
          points: [
            { x: 12.3456, y: 78.951, p: 0.5678 },
            { x: 14.04, y: 80.19 }
          ]
        }
      ]
    });

    const pen = project.objects[0] as { points: Array<{ x: number; y: number; p?: number }> };
    expect(pen.points).toEqual([
      { x: 12.3, y: 79, p: 0.57 },
      { x: 14, y: 80.2 }
    ]);
  });

  it('round-trips a project through native gzip compression', async () => {
    const sample: GoodShotProjectFile = {
      version: 1,
      savedAt: '2027-01-01T14:00:00.000Z',
      canvasWidth: 1280,
      canvasHeight: 720,
      paperMode: true,
      bgDataUrl: null,
      objects: [
        {
          id: 'pen-1',
          type: 'pen',
          color: '#111827',
          isHighlighter: false,
          brush: 'normal',
          width: 3,
          points: Array.from({ length: 120 }, (_, i) => ({ x: i * 5, y: i * 2 }))
        }
      ]
    };

    const blob = await compressProjectToBlob(sample);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(isGzipBytes(bytes)).toBe(true);
    expect(bytes.byteLength).toBeLessThan(JSON.stringify(sample).length);

    const parsed = await parseProjectBlobOrBuffer(bytes);
    expect(parsed).toEqual(sample);
  });

  it('remains backward compatible with legacy plain JSON .goodshot files', async () => {
    const legacyJson = JSON.stringify({
      version: 1,
      savedAt: '2026-12-01T00:00:00.000Z',
      canvasWidth: 640,
      canvasHeight: 480,
      paperMode: false,
      bgDataUrl: 'data:image/png;base64,OLD',
      origBgDataUrl: 'data:image/png;base64,OLD',
      objects: []
    });
    const bytes = new TextEncoder().encode(legacyJson);
    expect(isGzipBytes(bytes)).toBe(false);

    const parsed = await parseProjectBlobOrBuffer(bytes);
    expect(parsed.version).toBe(1);
    expect(parsed.bgDataUrl).toBe('data:image/png;base64,OLD');
    expect(parsed.origBgDataUrl).toBe('data:image/png;base64,OLD');
  });

  it('rejects invalid project payloads', async () => {
    const bad = new TextEncoder().encode(JSON.stringify({ version: 99, objects: [] }));
    await expect(parseProjectBlobOrBuffer(bad)).rejects.toThrow('Invalid .goodshot project file');
  });
});
