import type { AnnotationObject, Bounds } from '../types/editor';
import { getObjectBounds } from './HitTest';
import { renderScene, type RenderState } from './Renderer';

export type ExportImageFormat = 'png' | 'jpeg' | 'webp';

export function computeExportBounds(
  objects: AnnotationObject[],
  canvasWidth: number,
  canvasHeight: number,
  padding = 16
): Bounds {
  let minX = 0;
  let minY = 0;
  let maxX = canvasWidth;
  let maxY = canvasHeight;
  for (const o of objects) {
    const b = getObjectBounds(o);
    minX = Math.min(minX, b.x - padding);
    minY = Math.min(minY, b.y - padding);
    maxX = Math.max(maxX, b.x + b.w + padding);
    maxY = Math.max(maxY, b.y + b.h + padding);
  }
  return {
    x: minX,
    y: minY,
    w: Math.ceil(maxX - minX),
    h: Math.ceil(maxY - minY)
  };
}

export function buildExportCanvas(
  canvasWidth: number,
  canvasHeight: number,
  state: RenderState,
  transparentBg = false
): HTMLCanvasElement {
  const eb = computeExportBounds(state.objects, canvasWidth, canvasHeight);
  const out = document.createElement('canvas');
  out.width = eb.w;
  out.height = eb.h;
  const octx = out.getContext('2d');
  if (!octx) return out;

  if (!transparentBg && (eb.x < 0 || eb.y < 0 || eb.x + eb.w > canvasWidth || eb.y + eb.h > canvasHeight)) {
    octx.fillStyle = '#ffffff';
    octx.fillRect(0, 0, out.width, out.height);
  }
  octx.translate(-eb.x, -eb.y);
  renderScene(octx, { ...state, bgWidth: canvasWidth, bgHeight: canvasHeight }, false);
  return out;
}

export function exportCanvasDataUrl(
  canvas: HTMLCanvasElement,
  format: ExportImageFormat,
  quality = 0.92
): string {
  if (format === 'jpeg') {
    const jpgCanvas = document.createElement('canvas');
    jpgCanvas.width = canvas.width;
    jpgCanvas.height = canvas.height;
    const ctx = jpgCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, jpgCanvas.width, jpgCanvas.height);
      ctx.drawImage(canvas, 0, 0);
      return jpgCanvas.toDataURL('image/jpeg', quality);
    }
  }
  const mime = format === 'webp' ? 'image/webp' : 'image/png';
  return canvas.toDataURL(mime, quality);
}

export async function exportCanvasAsPdf(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const orientation = canvas.width >= canvas.height ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [canvas.width, canvas.height]
  });
  const imgData = canvas.toDataURL('image/png');
  pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
  pdf.save(filename);
}
