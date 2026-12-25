import type { PaperConfig } from '../types/editor';

export function renderPaperToCanvas(config: PaperConfig): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = config.width;
  off.height = config.height;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  if (config.pattern === 'transparent') {
    ctx.clearRect(0, 0, config.width, config.height);
    return off;
  }

  ctx.fillStyle = config.bgColor;
  ctx.fillRect(0, 0, config.width, config.height);

  const step = Math.max(12, config.spacing);
  if (config.pattern === 'grid') {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < config.width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, config.height);
    }
    for (let y = step; y < config.height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(config.width, y + 0.5);
    }
    ctx.stroke();
  } else if (config.pattern === 'dot') {
    ctx.fillStyle = 'rgba(100, 116, 139, 0.55)';
    for (let x = step; x < config.width; x += step) {
      for (let y = step; y < config.height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return off;
}

export function createPaperImage(config: PaperConfig): Promise<HTMLImageElement | null> {
  if (config.pattern === 'transparent') {
    return Promise.resolve(null);
  }
  return new Promise((resolve, reject) => {
    const off = renderPaperToCanvas(config);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = off.toDataURL('image/png');
  });
}
