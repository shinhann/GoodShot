import './styles.css';

// Replace with your Web Application OAuth Client ID from the same "GoodShot Extension" Google Cloud project.
// Authorized JavaScript origin: https://goodshot.shinhann.com
const GOOGLE_WEB_CLIENT_ID = 'REPLACE_WITH_WEB_OAUTH_CLIENT_ID.apps.googleusercontent.com';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';

interface DriveStateParam {
  ids?: string[];
  action?: string;
}

interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  parents?: string[];
}

interface SaveSnapshot {
  dataUrl: string;
  project?: unknown;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
    };
  }
}

const fileNameEl = document.getElementById('fileName') as HTMLElement;
const statusTextEl = document.getElementById('statusText') as HTMLElement;
const btnAuth = document.getElementById('btnAuth') as HTMLButtonElement;
const btnOverwrite = document.getElementById('btnOverwrite') as HTMLButtonElement;
const btnSaveAs = document.getElementById('btnSaveAs') as HTMLButtonElement;
const overlayEl = document.getElementById('overlay') as HTMLDivElement;
const overlayTitleEl = document.getElementById('overlayTitle') as HTMLElement;
const overlayDescEl = document.getElementById('overlayDesc') as HTMLElement;
const btnOverlayAuth = document.getElementById('btnOverlayAuth') as HTMLButtonElement;
const iframeEl = document.getElementById('editorFrame') as HTMLIFrameElement;
const toastEl = document.getElementById('toast') as HTMLDivElement;

let accessToken = '';
let currentFileMeta: DriveFileMeta | null = null;
let editorReady = false;
let pendingPayload: { dataUrl?: string; project?: unknown } | null = null;
let latestSnapshot: SaveSnapshot | null = null;
let toastTimer: number | undefined;

function showToast(msg: string): void {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function setStatus(text: string, mode: 'idle' | 'ok' | 'err' = 'idle'): void {
  statusTextEl.textContent = text;
  statusTextEl.className = `drive-status ${mode === 'ok' ? 'ok' : mode === 'err' ? 'err' : ''}`;
}

function getFileIdFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const directId = params.get('fileId');
  if (directId) return directId;
  const rawState = params.get('state');
  if (!rawState) return null;
  try {
    const parsed = JSON.parse(rawState) as DriveStateParam;
    return parsed.ids && parsed.ids.length > 0 ? parsed.ids[0] : null;
  } catch {
    return null;
  }
}

function loadGisScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('無法載入 Google 授權腳本'));
    document.head.appendChild(s);
  });
}

async function requestToken(): Promise<string> {
  if (!GOOGLE_WEB_CLIENT_ID || GOOGLE_WEB_CLIENT_ID.startsWith('REPLACE_WITH_')) {
    throw new Error('尚未設定網頁版 Google OAuth Client ID（請於 Google Cloud Console 建立並填入 src/drive/main.ts）。');
  }
  await loadGisScript();
  return new Promise((resolve, reject) => {
    const client = window.google?.accounts?.oauth2?.initTokenClient({
      client_id: GOOGLE_WEB_CLIENT_ID,
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.access_token) {
          accessToken = resp.access_token;
          resolve(resp.access_token);
        } else {
          reject(new Error(resp.error || '使用者取消授權'));
        }
      }
    });
    if (!client) {
      reject(new Error('Google OAuth 初始化失敗'));
      return;
    }
    client.requestAccessToken({ prompt: '' });
  });
}

async function fetchFileMeta(fileId: string): Promise<DriveFileMeta> {
  const res = await fetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,parents`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) throw new Error(`無法讀取檔案資訊 (${res.status})`);
  return res.json();
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(r.error || new Error('讀取檔案失敗'));
    r.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

function postLoadToEditor(): void {
  if (!editorReady || !pendingPayload || !iframeEl.contentWindow) return;
  iframeEl.contentWindow.postMessage(
    {
      type: 'GOODSHOT_LOAD_IMAGE',
      dataUrl: pendingPayload.dataUrl,
      project: pendingPayload.project,
      meta: { fileId: currentFileMeta?.id, fileName: currentFileMeta?.name }
    },
    window.location.origin
  );
  pendingPayload = null;
}

function buildMultipart(metadata: Record<string, unknown>, contentBlob: Blob, contentType: string): { boundary: string; body: Blob } {
  const boundary = `goodshot_drv_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const header =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`;
  return {
    boundary,
    body: new Blob([header, contentBlob, `\r\n--${boundary}--`], { type: `multipart/related; boundary=${boundary}` })
  };
}

async function saveToDrive(mode: 'overwrite' | 'copy', snapshot: SaveSnapshot): Promise<void> {
  if (!currentFileMeta || !accessToken) return;
  btnOverwrite.disabled = true;
  btnSaveAs.disabled = true;
  setStatus(mode === 'overwrite' ? '正在覆蓋原檔…' : '正在另存新檔…');
  try {
    const isProject = /\.goodshot$/i.test(currentFileMeta.name) || currentFileMeta.mimeType === 'application/json';
    const blob = isProject
      ? new Blob([JSON.stringify(snapshot.project || { version: 1, objects: [] })], { type: 'application/json' })
      : await dataUrlToBlob(snapshot.dataUrl);
    const mimeType = isProject ? 'application/json' : (blob.type || 'image/png');

    if (mode === 'overwrite') {
      const { boundary, body } = buildMultipart({ name: currentFileMeta.name, mimeType }, blob, mimeType);
      const res = await fetch(`${DRIVE_UPLOAD_API}/files/${encodeURIComponent(currentFileMeta.id)}?uploadType=multipart&fields=id,name`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body
      });
      if (!res.ok) throw new Error(`覆蓋原檔失敗 (${res.status})`);
      setStatus('已覆蓋原檔', 'ok');
      showToast('已成功儲存回原檔案！');
    } else {
      const dot = currentFileMeta.name.lastIndexOf('.');
      const nextName = dot > 0
        ? `${currentFileMeta.name.slice(0, dot)}_edited${currentFileMeta.name.slice(dot)}`
        : `${currentFileMeta.name}_edited.png`;
      const meta: Record<string, unknown> = { name: nextName, mimeType };
      if (currentFileMeta.parents && currentFileMeta.parents.length > 0) {
        meta.parents = currentFileMeta.parents;
      }
      const { boundary, body } = buildMultipart(meta, blob, mimeType);
      const res = await fetch(`${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body
      });
      if (!res.ok) throw new Error(`另存新檔失敗 (${res.status})`);
      setStatus('已另存新檔', 'ok');
      showToast(`已另存為「${nextName}」`);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : '儲存失敗';
    setStatus(message, 'err');
    showToast(message);
  } finally {
    btnOverwrite.disabled = false;
    btnSaveAs.disabled = false;
  }
}

async function openFileFlow(fileId: string): Promise<void> {
  try {
    setStatus('授權中…');
    btnOverlayAuth.disabled = true;
    await requestToken();
    setStatus('讀取檔案中…');
    currentFileMeta = await fetchFileMeta(fileId);
    fileNameEl.textContent = currentFileMeta.name;
    document.title = `${currentFileMeta.name} — GoodShot`;

    const res = await fetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw new Error(`無法下載檔案 (${res.status})`);

    if (/\.goodshot$/i.test(currentFileMeta.name) || currentFileMeta.mimeType === 'application/json') {
      const project = await res.json();
      pendingPayload = { project };
    } else {
      const blob = await res.blob();
      const dataUrl = await blobToDataUrl(blob);
      pendingPayload = { dataUrl };
    }

    overlayEl.classList.add('hidden');
    btnAuth.classList.add('hidden');
    btnOverwrite.classList.remove('hidden');
    btnSaveAs.classList.remove('hidden');
    setStatus('已載入（編輯完請按「覆蓋原檔」或「另存新檔」）', 'ok');
    postLoadToEditor();
  } catch (err) {
    const message = err instanceof Error ? err.message : '開啟失敗';
    setStatus(message, 'err');
    overlayDescEl.textContent = message;
    btnOverlayAuth.disabled = false;
  }
}

window.addEventListener('message', (event) => {
  if (event.origin !== window.location.origin) return;
  const data = event.data as { type?: string; dataUrl?: string; project?: unknown } | null;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'GOODSHOT_READY') {
    editorReady = true;
    postLoadToEditor();
    return;
  }
  if (data.type === 'GOODSHOT_SAVE_IMAGE' && data.dataUrl) {
    latestSnapshot = { dataUrl: data.dataUrl, project: data.project };
    void saveToDrive('overwrite', latestSnapshot);
    return;
  }
  if (data.type === 'GOODSHOT_AUTOSAVE' && data.dataUrl) {
    latestSnapshot = { dataUrl: data.dataUrl, project: data.project };
  }
});

const fileId = getFileIdFromUrl();
iframeEl.src = `./?mode=embed&parentOrigin=${encodeURIComponent(window.location.origin)}&autosave=1`;

if (!fileId) {
  overlayTitleEl.textContent = '請從 Google 雲端硬碟開啟檔案';
  overlayDescEl.textContent = '設定完成後，在 Google 雲端硬碟對圖片或 .goodshot 按右鍵 →「選擇開啟工具」→ GoodShot 即可直接編輯並存回原檔。';
  btnOverlayAuth.classList.add('hidden');
  setStatus('等待雲端硬碟檔案…');
} else {
  setStatus('等待授權開啟檔案');
  const trigger = () => void openFileFlow(fileId);
  btnOverlayAuth.addEventListener('click', trigger);
  btnAuth.addEventListener('click', trigger);
  btnOverwrite.addEventListener('click', () => {
    if (!latestSnapshot) {
      showToast('請先點編輯器右上角「完成」取得最新畫面');
      return;
    }
    void saveToDrive('overwrite', latestSnapshot);
  });
  btnSaveAs.addEventListener('click', () => {
    if (!latestSnapshot) {
      showToast('請先點編輯器右上角「完成」取得最新畫面');
      return;
    }
    void saveToDrive('copy', latestSnapshot);
  });
}
