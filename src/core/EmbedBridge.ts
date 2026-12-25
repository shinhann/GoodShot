export interface EmbedLoadMessage {
  type: 'GOODSHOT_LOAD_IMAGE';
  dataUrl: string;
}

export interface EmbedSaveMessage {
  type: 'GOODSHOT_SAVE_IMAGE';
  dataUrl: string;
}

export function isEmbedMode(search: string = typeof window !== 'undefined' ? window.location.search : ''): boolean {
  const params = new URLSearchParams(search);
  return params.get('mode') === 'embed';
}

export function listenEmbedLoad(onLoadImage: (dataUrl: string) => void): () => void {
  const handler = (event: MessageEvent) => {
    const data = event.data as Partial<EmbedLoadMessage> | null;
    if (data && data.type === 'GOODSHOT_LOAD_IMAGE' && typeof data.dataUrl === 'string') {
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
  target.postMessage(payload, '*');
  return true;
}
