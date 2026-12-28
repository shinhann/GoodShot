export interface EmbedLoadMessage {
  type: 'GOODSHOT_LOAD_IMAGE';
  dataUrl: string;
}

export interface EmbedSaveMessage {
  type: 'GOODSHOT_SAVE_IMAGE';
  dataUrl: string;
}

let trustedParentOrigin: string | null = null;

function isSafeImageDataUrl(value: string): boolean {
  return /^data:image\/(png|jpe?g|webp|gif|bmp);base64,/i.test(value);
}

export function isEmbedMode(search: string = typeof window !== 'undefined' ? window.location.search : ''): boolean {
  const params = new URLSearchParams(search);
  return params.get('mode') === 'embed';
}

export function listenEmbedLoad(onLoadImage: (dataUrl: string) => void): () => void {
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const configuredOrigin = params.get('parentOrigin');
  if (configuredOrigin && configuredOrigin !== 'null') {
    trustedParentOrigin = configuredOrigin;
  }

  const handler = (event: MessageEvent) => {
    if (configuredOrigin && configuredOrigin !== 'null' && event.origin !== configuredOrigin) {
      return;
    }
    const data = event.data as Partial<EmbedLoadMessage> | null;
    if (data && data.type === 'GOODSHOT_LOAD_IMAGE' && typeof data.dataUrl === 'string') {
      if (!isSafeImageDataUrl(data.dataUrl)) return;
      if (!trustedParentOrigin && event.origin && event.origin !== 'null') {
        trustedParentOrigin = event.origin;
      }
      onLoadImage(data.dataUrl);
    }
  };
  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}

export function sendEmbedSave(dataUrl: string): boolean {
  const target = window.opener || (window.parent !== window ? window.parent : null);
  if (!target) return false;
  const payload: EmbedSaveMessage = {
    type: 'GOODSHOT_SAVE_IMAGE',
    dataUrl
  };
  // Lock postMessage target to verified parent origin when available;
  // fall back to '*' only for sandboxed iframes (e.g. Google Apps Script) whose origin is 'null'.
  target.postMessage(payload, trustedParentOrigin || '*');
  return true;
}
