import type { AnnotationObject, ImageObject } from '../types/editor';

export interface SerializedImageObject {
  id: string;
  type: 'image';
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  imgDataUrl: string;
  origImgDataUrl?: string;
  whiteBorder?: boolean;
  shadow?: boolean;
  cropMask?: ImageObject['cropMask'];
}

export type SerializedAnnotationObject =
  | Exclude<AnnotationObject, ImageObject>
  | SerializedImageObject;

export interface GoodShotProjectFile {
  version: 1;
  savedAt: string;
  canvasWidth: number;
  canvasHeight: number;
  paperMode: boolean;
  bgDataUrl: string | null;
  origBgDataUrl?: string | null;
  objects: SerializedAnnotationObject[];
}

const imageDataUrlCache = new WeakMap<HTMLImageElement, string>();
const PROJECT_WEBP_QUALITY = 0.9;

function roundCoord(value: number): number {
  return Math.round(value * 10) / 10;
}

function roundPressure(value: number): number {
  return Math.round(value * 100) / 100;
}

function imageToDataUrl(img: HTMLImageElement | null): string | null {
  if (!img) return null;
  const cached = imageDataUrlCache.get(img);
  if (cached) return cached;

  // Keep already-compressed WebP/JPEG data URLs as-is without re-encoding
  if (img.src && /^data:image\/(webp|jpe?g);base64,/i.test(img.src)) {
    imageDataUrlCache.set(img, img.src);
    return img.src;
  }

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w > 0 && h > 0 && typeof document !== 'undefined') {
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0);
      const webp = off.toDataURL('image/webp', PROJECT_WEBP_QUALITY);
      const encoded = webp.startsWith('data:image/webp') ? webp : off.toDataURL('image/png');
      imageDataUrlCache.set(img, encoded);
      return encoded;
    }
  }

  if (img.src && img.src.startsWith('data:')) {
    imageDataUrlCache.set(img, img.src);
    return img.src;
  }
  return null;
}

export function isGzipBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

/**
 * 將專案資料以瀏覽器原生 Gzip 壓縮成 .goodshot Blob（若環境不支援 CompressionStream 則退回 JSON）。
 */
export async function compressProjectToBlob(project: GoodShotProjectFile): Promise<Blob> {
  const json = JSON.stringify(project);
  if (typeof CompressionStream !== 'undefined' && typeof Response !== 'undefined') {
    try {
      const input = new Blob([json], { type: 'application/json' });
      const compressedStream = input.stream().pipeThrough(new CompressionStream('gzip'));
      const buf = await new Response(compressedStream).arrayBuffer();
      return new Blob([buf], { type: 'application/gzip' });
    } catch {
      // Fallback to uncompressed JSON if browser stream compression fails
    }
  }
  return new Blob([json], { type: 'application/json' });
}

/**
 * 讀取並解析 .goodshot 專案檔（自動偵測 Gzip 壓縮格式與舊版純文字 JSON）。
 */
export async function parseProjectBlobOrBuffer(
  input: ArrayBuffer | Uint8Array | Blob
): Promise<GoodShotProjectFile> {
  let bytes: Uint8Array;
  if (input instanceof Blob) {
    bytes = new Uint8Array(await input.arrayBuffer());
  } else if (input instanceof Uint8Array) {
    bytes = input;
  } else {
    bytes = new Uint8Array(input);
  }

  let jsonText: string;
  if (isGzipBytes(bytes)) {
    if (typeof DecompressionStream === 'undefined' || typeof Response === 'undefined') {
      throw new Error('Gzip decompression is not supported in this browser');
    }
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('gzip'));
    jsonText = await new Response(stream).text();
  } else {
    jsonText = new TextDecoder().decode(bytes);
  }

  const parsed = JSON.parse(jsonText) as GoodShotProjectFile;
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.objects)) {
    throw new Error('Invalid .goodshot project file');
  }
  return parsed;
}

export function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = dataUrl;
  });
}

export function serializeProject(params: {
  canvasWidth: number;
  canvasHeight: number;
  paperMode: boolean;
  bgImage: HTMLImageElement | null;
  origBgImage: HTMLImageElement | null;
  objects: AnnotationObject[];
}): GoodShotProjectFile {
  const serializedObjects: SerializedAnnotationObject[] = params.objects.map((o) => {
    if (o.type === 'image') {
      const imgDataUrl = imageToDataUrl(o.img) || '';
      const rawOrig = o.origImg && o.origImg !== o.img ? imageToDataUrl(o.origImg) : null;
      const serialized: SerializedImageObject = {
        id: o.id,
        type: 'image',
        x: o.x,
        y: o.y,
        w: o.w,
        h: o.h,
        rotation: o.rotation || 0,
        imgDataUrl,
        whiteBorder: o.whiteBorder,
        shadow: o.shadow,
        cropMask: o.cropMask
      };
      if (rawOrig && rawOrig !== imgDataUrl) {
        serialized.origImgDataUrl = rawOrig;
      }
      return serialized;
    }
    if (o.type === 'pen') {
      return {
        ...o,
        points: o.points.map((p) => {
          const next: typeof p = { x: roundCoord(p.x), y: roundCoord(p.y) };
          if (typeof p.p === 'number') next.p = roundPressure(p.p);
          return next;
        })
      };
    }
    return { ...o };
  });

  const bgDataUrl = imageToDataUrl(params.bgImage);
  const rawOrigBg =
    params.origBgImage && params.origBgImage !== params.bgImage
      ? imageToDataUrl(params.origBgImage)
      : null;

  const project: GoodShotProjectFile = {
    version: 1,
    savedAt: new Date().toISOString(),
    canvasWidth: params.canvasWidth,
    canvasHeight: params.canvasHeight,
    paperMode: params.paperMode,
    bgDataUrl,
    objects: serializedObjects
  };
  if (rawOrigBg && rawOrigBg !== bgDataUrl) {
    project.origBgDataUrl = rawOrigBg;
  }
  return project;
}

export async function deserializeProject(project: GoodShotProjectFile): Promise<{
  canvasWidth: number;
  canvasHeight: number;
  paperMode: boolean;
  bgImage: HTMLImageElement | null;
  origBgImage: HTMLImageElement | null;
  objects: AnnotationObject[];
}> {
  if (!project || project.version !== 1 || !Array.isArray(project.objects)) {
    throw new Error('Invalid .goodshot project file');
  }
  const bgImage = project.bgDataUrl ? await loadImageFromDataUrl(project.bgDataUrl) : null;
  const origBgImage = project.origBgDataUrl
    ? await loadImageFromDataUrl(project.origBgDataUrl)
    : bgImage;

  const objects: AnnotationObject[] = [];
  for (const item of project.objects) {
    if (item.type === 'image') {
      const img = await loadImageFromDataUrl(item.imgDataUrl);
      const origImg = item.origImgDataUrl ? await loadImageFromDataUrl(item.origImgDataUrl) : img;
      objects.push({
        id: item.id,
        type: 'image',
        x: item.x,
        y: item.y,
        w: item.w,
        h: item.h,
        rotation: item.rotation || 0,
        img,
        origImg,
        whiteBorder: item.whiteBorder,
        shadow: item.shadow,
        cropMask: item.cropMask
      });
    } else {
      objects.push(item as AnnotationObject);
    }
  }

  return {
    canvasWidth: project.canvasWidth,
    canvasHeight: project.canvasHeight,
    paperMode: Boolean(project.paperMode),
    bgImage,
    origBgImage,
    objects
  };
}

// IndexedDB Auto-Draft Storage
const DB_NAME = 'goodshot_db';
const STORE_NAME = 'drafts';
const DRAFT_KEY = 'latest';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveAutoDraft(project: GoodShotProjectFile): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(project, DRAFT_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAutoDraft(): Promise<GoodShotProjectFile | null> {
  if (typeof indexedDB === 'undefined') return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(DRAFT_KEY);
    req.onsuccess = () => resolve((req.result as GoodShotProjectFile) || null);
    req.onerror = () => reject(req.error);
  });
}

export async function clearAutoDraft(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(DRAFT_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
