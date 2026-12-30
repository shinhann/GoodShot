import type { GoodShotProjectFile } from './ProjectStorage';

export type EmbedMeta = Record<string, unknown>;

export interface EmbedLoadMessage {
  type: 'GOODSHOT_LOAD_IMAGE';
  dataUrl?: string;
  project?: GoodShotProjectFile;
  meta?: EmbedMeta;
}

export interface EmbedLoadPayload {
  dataUrl?: string;
  project?: GoodShotProjectFile;
  meta?: EmbedMeta;
}

export interface EmbedReadyMessage {
  type: 'GOODSHOT_READY';
}

export interface EmbedSaveMessage {
  type: 'GOODSHOT_SAVE_IMAGE';
  dataUrl: string;
  thumbnailDataUrl?: string;
  project?: GoodShotProjectFile;
  meta?: EmbedMeta;
}

export interface EmbedAutosaveMessage {
  type: 'GOODSHOT_AUTOSAVE';
  dataUrl: string;
  thumbnailDataUrl?: string;
  project?: GoodShotProjectFile;
  meta?: EmbedMeta;
}

export interface EmbedSaveExtras {
  thumbnailDataUrl?: string;
  project?: GoodShotProjectFile;
  meta?: EmbedMeta;
}

let trustedParentOrigin: string | null = null;

function isSafeImageDataUrl(value: string): boolean {
  return /^data:image\/(png|jpe?g|webp|gif|bmp);base64,/i.test(value);
}

export function isValidProjectPayload(value: unknown): value is GoodShotProjectFile {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<GoodShotProjectFile>;
  return candidate.version === 1 && Array.isArray(candidate.objects);
}

export function isEmbedMode(
  search: string = typeof window !== 'undefined' ? window.location.search : ''
): boolean {
  const params = new URLSearchParams(search);
  return params.get('mode') === 'embed';
}

export function isEmbedAutosaveEnabled(
  search: string = typeof window !== 'undefined' ? window.location.search : ''
): boolean {
  const params = new URLSearchParams(search);
  return params.get('mode') === 'embed' && params.get('autosave') === '1';
}

function getEmbedTarget(): Window | null {
  if (typeof window === 'undefined') return null;
  return window.opener || (window.parent !== window ? window.parent : null);
}

function getTargetOrigin(): string {
  // Lock postMessage target to verified parent origin when available;
  // fall back to '*' only for sandboxed iframes (e.g. Google Apps Script) whose origin is 'null'.
  return trustedParentOrigin || '*';
}

export function resetEmbedOriginForTest(): void {
  trustedParentOrigin = null;
}

export function sendEmbedReady(): boolean {
  const target = getEmbedTarget();
  if (!target) return false;
  const payload: EmbedReadyMessage = { type: 'GOODSHOT_READY' };
  target.postMessage(payload, getTargetOrigin());
  return true;
}

export function createThumbnailDataUrl(
  sourceCanvas: HTMLCanvasElement,
  maxWidth = 480,
  quality = 0.8
): string | undefined {
  try {
    const srcW = sourceCanvas.width || 0;
    const srcH = sourceCanvas.height || 0;
    if (srcW <= 0 || srcH <= 0) return undefined;
    const scale = srcW > maxWidth ? maxWidth / srcW : 1;
    const dstW = Math.max(1, Math.round(srcW * scale));
    const dstH = Math.max(1, Math.round(srcH * scale));
    const off = document.createElement('canvas');
    off.width = dstW;
    off.height = dstH;
    const ctx = off.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(sourceCanvas, 0, 0, dstW, dstH);
    const webp = off.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) return webp;
    return off.toDataURL('image/jpeg', quality);
  } catch {
    return undefined;
  }
}

export function listenEmbedLoad(
  onLoad: (payload: EmbedLoadPayload) => void
): () => void {
  const params = new URLSearchParams(
    typeof window !== 'undefined' ? window.location.search : ''
  );
  const configuredOrigin = params.get('parentOrigin');
  if (configuredOrigin && configuredOrigin !== 'null') {
    trustedParentOrigin = configuredOrigin;
  }

  const handler = (event: MessageEvent) => {
    if (configuredOrigin && configuredOrigin !== 'null' && event.origin !== configuredOrigin) {
      return;
    }
    const data = event.data as Partial<EmbedLoadMessage> | null;
    if (!data || data.type !== 'GOODSHOT_LOAD_IMAGE') return;

    const safeDataUrl =
      typeof data.dataUrl === 'string' && isSafeImageDataUrl(data.dataUrl)
        ? data.dataUrl
        : undefined;
    const validProject = isValidProjectPayload(data.project) ? data.project : undefined;

    if (!safeDataUrl && !validProject) return;

    if (!trustedParentOrigin && event.origin && event.origin !== 'null') {
      trustedParentOrigin = event.origin;
    }

    const meta =
      data.meta && typeof data.meta === 'object' && !Array.isArray(data.meta)
        ? (data.meta as EmbedMeta)
        : undefined;

    onLoad({ dataUrl: safeDataUrl, project: validProject, meta });
  };
  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}

export function sendEmbedSave(dataUrl: string, extras?: EmbedSaveExtras): boolean {
  const target = getEmbedTarget();
  if (!target) return false;
  const payload: EmbedSaveMessage = {
    type: 'GOODSHOT_SAVE_IMAGE',
    dataUrl
  };
  if (extras?.thumbnailDataUrl) {
    payload.thumbnailDataUrl = extras.thumbnailDataUrl;
  }
  if (extras?.project) {
    payload.project = extras.project;
  }
  if (extras?.meta) {
    payload.meta = extras.meta;
  }
  target.postMessage(payload, getTargetOrigin());
  return true;
}

export function sendEmbedAutosave(dataUrl: string, extras?: EmbedSaveExtras): boolean {
  const target = getEmbedTarget();
  if (!target) return false;
  const payload: EmbedAutosaveMessage = {
    type: 'GOODSHOT_AUTOSAVE',
    dataUrl
  };
  if (extras?.thumbnailDataUrl) {
    payload.thumbnailDataUrl = extras.thumbnailDataUrl;
  }
  if (extras?.project) {
    payload.project = extras.project;
  }
  if (extras?.meta) {
    payload.meta = extras.meta;
  }
  target.postMessage(payload, getTargetOrigin());
  return true;
}
