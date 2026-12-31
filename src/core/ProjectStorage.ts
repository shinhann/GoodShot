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
  origImgDataUrl: string;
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
  origBgDataUrl: string | null;
  objects: SerializedAnnotationObject[];
}

function imageToDataUrl(img: HTMLImageElement | null): string | null {
  if (!img) return null;
  if (img.src && img.src.startsWith('data:')) return img.src;
  const off = document.createElement('canvas');
  off.width = img.naturalWidth || img.width;
  off.height = img.naturalHeight || img.height;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0);
  return off.toDataURL('image/png');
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
      const origImgDataUrl = imageToDataUrl(o.origImg) || imgDataUrl;
      return {
        id: o.id,
        type: 'image',
        x: o.x,
        y: o.y,
        w: o.w,
        h: o.h,
        rotation: o.rotation || 0,
        imgDataUrl,
        origImgDataUrl,
        whiteBorder: o.whiteBorder,
        shadow: o.shadow,
        cropMask: o.cropMask
      };
    }
    if (o.type === 'pen') {
      return { ...o, points: o.points.map((p) => ({ ...p })) };
    }
    return { ...o };
  });

  return {
    version: 1,
    savedAt: new Date().toISOString(),
    canvasWidth: params.canvasWidth,
    canvasHeight: params.canvasHeight,
    paperMode: params.paperMode,
    bgDataUrl: imageToDataUrl(params.bgImage),
    origBgDataUrl: imageToDataUrl(params.origBgImage),
    objects: serializedObjects
  };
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
