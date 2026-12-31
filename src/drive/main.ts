import './styles.css';

// Web Application OAuth Client ID from the "GoodShot Extension" Google Cloud project.
// Authorized JavaScript origin: https://goodshot.shinhann.com
const GOOGLE_WEB_CLIENT_ID = '685342957985-063sv6rdkuos3im9ocm581qpkre3egr5.apps.googleusercontent.com';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const TOKEN_CACHE_KEY = 'goodshot_drive_token_v1';

function loadCachedToken(): string {
  try {
    const raw = localStorage.getItem(TOKEN_CACHE_KEY);
    if (!raw) return '';
    const parsed = JSON.parse(raw) as { token?: string; expiresAt?: number };
    if (parsed.token && typeof parsed.expiresAt === 'number' && parsed.expiresAt > Date.now()) {
      return parsed.token;
    }
    localStorage.removeItem(TOKEN_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
  return '';
}

function saveCachedToken(token: string, expiresIn?: number | string): void {
  const sec = Number(expiresIn);
  const ttlSec = Number.isFinite(sec) && sec > 120 ? sec - 60 : 3300;
  try {
    localStorage.setItem(TOKEN_CACHE_KEY, JSON.stringify({ token, expiresAt: Date.now() + ttlSec * 1000 }));
  } catch {
    // Ignore storage errors
  }
}

function clearCachedToken(): void {
  accessToken = '';
  try {
    localStorage.removeItem(TOKEN_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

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

type DriveLocale = 'zh-Hant' | 'en';

const DRIVE_TEXT = {
  'zh-Hant': {
    initializing: '正在初始化…',
    btnAuth: '授權並開啟檔案',
    btnSaveAs: '另存新檔',
    btnOverwrite: '覆蓋原檔',
    overlayTitle: '連結 Google 雲端硬碟檔案',
    overlayDesc: 'GoodShot 僅存取你從雲端硬碟挑選開啟的這一個檔案，全程在瀏覽器本機處理，不會上傳至其他伺服器。',
    btnOverlayAuth: '授權並開啟編輯',
    backLink: '返回 GoodShot 單機版 →',
    gisLoadErr: '無法載入 Google 授權腳本',
    missingClientId: '尚未設定網頁版 Google OAuth Client ID。',
    authCancelled: '使用者取消授權',
    authInitErr: 'Google OAuth 初始化失敗',
    metaErr: (s: number) => `無法讀取檔案資訊 (${s})`,
    readErr: '讀取檔案失敗',
    savingOverwrite: '正在覆蓋原檔…',
    savingCopy: '正在另存新檔…',
    missingProjectErr: '找不到可儲存的專案資料，已取消以避免覆蓋原檔。',
    overwriteErr: (s: number) => `覆蓋原檔失敗 (${s})`,
    overwriteDone: '已覆蓋原檔',
    overwriteToast: '已成功儲存回原檔案！',
    copyErr: (s: number) => `另存新檔失敗 (${s})`,
    copyDone: '已另存新檔',
    copyToast: (name: string) => `已另存為「${name}」`,
    saveErrFallback: '儲存失敗',
    authorizing: '授權中…',
    loadingFile: '讀取檔案中…',
    downloadErr: (s: number) => `無法下載檔案 (${s})`,
    loadedStatus: '已載入（編輯完請按「覆蓋原檔」或「另存新檔」）',
    openErrFallback: '開啟失敗',
    noFileTitle: '請從 Google 雲端硬碟開啟檔案',
    noFileDesc: '在 Google 雲端硬碟對圖片或 .goodshot 按右鍵 →「選擇開啟工具」→ GoodShot，即可直接編輯並存回原檔。',
    waitingDrive: '等待雲端硬碟檔案…',
    waitingAuth: '等待授權開啟檔案',
    needSnapshotToast: '請先在編輯器內進行編輯或點右上角「完成」取得最新畫面'
  },
  en: {
    initializing: 'Initializing…',
    btnAuth: 'Authorize & Open',
    btnSaveAs: 'Save as Copy',
    btnOverwrite: 'Overwrite Original',
    overlayTitle: 'Connect Google Drive File',
    overlayDesc: 'GoodShot only accesses the single file you open from Google Drive. Everything runs locally in your browser with zero external server uploads.',
    btnOverlayAuth: 'Authorize & Edit',
    backLink: 'Back to GoodShot Standalone →',
    gisLoadErr: 'Failed to load Google Identity script',
    missingClientId: 'Google Web OAuth Client ID is not configured.',
    authCancelled: 'Authorization cancelled by user',
    authInitErr: 'Google OAuth initialization failed',
    metaErr: (s: number) => `Failed to read file metadata (${s})`,
    readErr: 'Failed to read file',
    savingOverwrite: 'Overwriting original…',
    savingCopy: 'Saving a copy…',
    missingProjectErr: 'No project data available; save cancelled to avoid overwriting the original .goodshot file.',
    overwriteErr: (s: number) => `Failed to overwrite file (${s})`,
    overwriteDone: 'Original updated',
    overwriteToast: 'Saved back to the original file!',
    copyErr: (s: number) => `Failed to save copy (${s})`,
    copyDone: 'Copy saved',
    copyToast: (name: string) => `Saved as "${name}"`,
    saveErrFallback: 'Save failed',
    authorizing: 'Authorizing…',
    loadingFile: 'Loading file…',
    downloadErr: (s: number) => `Failed to download file (${s})`,
    loadedStatus: 'Loaded (click "Overwrite Original" or "Save as Copy" when done)',
    openErrFallback: 'Failed to open file',
    noFileTitle: 'Open a file from Google Drive',
    noFileDesc: 'Right-click an image or .goodshot file in Google Drive → "Open with" → GoodShot to edit and save it right back.',
    waitingDrive: 'Waiting for Google Drive file…',
    waitingAuth: 'Waiting for authorization',
    needSnapshotToast: 'Please make an edit or click "Done" in the editor first'
  }
} as const;

function detectLocale(): DriveLocale {
  try {
    const saved = localStorage.getItem('goodshot_locale');
    if (saved) return saved.toLowerCase().startsWith('zh') ? 'zh-Hant' : 'en';
  } catch {
    // Ignore storage access errors
  }
  const nav = (typeof navigator !== 'undefined' ? navigator.language : 'en').toLowerCase();
  return nav.startsWith('zh') ? 'zh-Hant' : 'en';
}

const locale: DriveLocale = detectLocale();
const t = DRIVE_TEXT[locale];

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; expires_in?: number | string; error?: string }) => void;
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
const overlayBackLink = document.getElementById('overlayBackLink') as HTMLAnchorElement | null;
const iframeEl = document.getElementById('editorFrame') as HTMLIFrameElement;
const toastEl = document.getElementById('toast') as HTMLDivElement;

// Apply localized initial UI copy
document.documentElement.lang = locale;
statusTextEl.textContent = t.initializing;
btnAuth.textContent = t.btnAuth;
btnSaveAs.textContent = t.btnSaveAs;
btnOverwrite.textContent = t.btnOverwrite;
overlayTitleEl.textContent = t.overlayTitle;
overlayDescEl.textContent = t.overlayDesc;
btnOverlayAuth.textContent = t.btnOverlayAuth;
if (overlayBackLink) overlayBackLink.textContent = t.backLink;

let accessToken = '';
let currentFileMeta: DriveFileMeta | null = null;
let editorReady = false;
let pendingPayload: { dataUrl?: string; project?: unknown } | null = null;
let latestSnapshot: SaveSnapshot | null = null;
let toastTimer: number | undefined;

function isProjectFile(meta: DriveFileMeta): boolean {
  return /\.goodshot$/i.test(meta.name) || meta.mimeType === 'application/json';
}

function getTargetImageMime(meta: DriveFileMeta): 'image/png' | 'image/jpeg' | 'image/webp' {
  const lowerMime = (meta.mimeType || '').toLowerCase();
  if (lowerMime === 'image/jpeg' || /\.jpe?g$/i.test(meta.name)) return 'image/jpeg';
  if (lowerMime === 'image/webp' || /\.webp$/i.test(meta.name)) return 'image/webp';
  return 'image/png';
}

function getExtensionForMime(mime: 'image/png' | 'image/jpeg' | 'image/webp'): string {
  if (mime === 'image/jpeg') return '.jpg';
  if (mime === 'image/webp') return '.webp';
  return '.png';
}

function buildCopyFileName(meta: DriveFileMeta, targetMime: string, isProject: boolean): string {
  const dot = meta.name.lastIndexOf('.');
  if (dot > 0) {
    return `${meta.name.slice(0, dot)}_edited${meta.name.slice(dot)}`;
  }
  const fallbackExt = isProject ? '.goodshot' : getExtensionForMime(targetMime as 'image/png' | 'image/jpeg' | 'image/webp');
  return `${meta.name}_edited${fallbackExt}`;
}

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
    s.onerror = () => reject(new Error(t.gisLoadErr));
    document.head.appendChild(s);
  });
}

async function requestToken(): Promise<string> {
  if (!GOOGLE_WEB_CLIENT_ID || GOOGLE_WEB_CLIENT_ID.startsWith('REPLACE_WITH_')) {
    throw new Error(t.missingClientId);
  }
  await loadGisScript();
  return new Promise((resolve, reject) => {
    const client = window.google?.accounts?.oauth2?.initTokenClient({
      client_id: GOOGLE_WEB_CLIENT_ID,
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.access_token) {
          accessToken = resp.access_token;
          saveCachedToken(resp.access_token, resp.expires_in);
          resolve(resp.access_token);
        } else {
          reject(new Error(resp.error || t.authCancelled));
        }
      }
    });
    if (!client) {
      reject(new Error(t.authInitErr));
      return;
    }
    client.requestAccessToken({ prompt: '' });
  });
}

async function fetchFileMeta(fileId: string): Promise<DriveFileMeta> {
  const res = await fetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,parents`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (res.status === 401) {
    clearCachedToken();
    const err = new Error(t.metaErr(res.status)) as Error & { status?: number };
    err.status = 401;
    throw err;
  }
  if (!res.ok) throw new Error(t.metaErr(res.status));
  return res.json();
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(r.error || new Error(t.readErr));
    r.readAsDataURL(blob);
  });
}

async function dataUrlToTypedBlob(dataUrl: string, targetMime: 'image/png' | 'image/jpeg' | 'image/webp'): Promise<Blob> {
  const res = await fetch(dataUrl);
  const rawBlob = await res.blob();
  if (rawBlob.type === targetMime) return rawBlob;

  const img = new Image();
  const objectUrl = URL.createObjectURL(rawBlob);
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(t.readErr));
      img.src = objectUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return rawBlob;
    if (targetMime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);
    const converted = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, targetMime, targetMime === 'image/png' ? undefined : 0.92)
    );
    return converted || rawBlob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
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
  setStatus(mode === 'overwrite' ? t.savingOverwrite : t.savingCopy);
  try {
    const projectMode = isProjectFile(currentFileMeta);
    let blob: Blob;
    let mimeType: string;

    if (projectMode) {
      if (!snapshot.project) {
        throw new Error(t.missingProjectErr);
      }
      mimeType = 'application/json';
      blob = new Blob([JSON.stringify(snapshot.project)], { type: mimeType });
    } else {
      const targetMime = getTargetImageMime(currentFileMeta);
      blob = await dataUrlToTypedBlob(snapshot.dataUrl, targetMime);
      mimeType = blob.type || targetMime;
    }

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
      if (res.status === 401) clearCachedToken();
      if (!res.ok) throw new Error(t.overwriteErr(res.status));
      setStatus(t.overwriteDone, 'ok');
      showToast(t.overwriteToast);
    } else {
      const nextName = buildCopyFileName(currentFileMeta, mimeType, projectMode);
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
      if (res.status === 401) clearCachedToken();
      if (!res.ok) throw new Error(t.copyErr(res.status));
      setStatus(t.copyDone, 'ok');
      showToast(t.copyToast(nextName));
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : t.saveErrFallback;
    setStatus(message, 'err');
    showToast(message);
  } finally {
    btnOverwrite.disabled = false;
    btnSaveAs.disabled = false;
  }
}

async function openFileFlow(fileId: string, useCacheOnly = false): Promise<void> {
  try {
    const cached = loadCachedToken();
    if (cached) {
      accessToken = cached;
    } else if (useCacheOnly) {
      return;
    } else {
      setStatus(t.authorizing);
      btnOverlayAuth.disabled = true;
      await requestToken();
    }
    setStatus(t.loadingFile);
    btnOverlayAuth.disabled = true;
    currentFileMeta = await fetchFileMeta(fileId);
    fileNameEl.textContent = currentFileMeta.name;
    document.title = `${currentFileMeta.name} — GoodShot`;

    const res = await fetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (res.status === 401) {
      clearCachedToken();
      throw new Error(t.downloadErr(res.status));
    }
    if (!res.ok) throw new Error(t.downloadErr(res.status));

    if (isProjectFile(currentFileMeta)) {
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
    setStatus(t.loadedStatus, 'ok');
    postLoadToEditor();
  } catch (err) {
    if (useCacheOnly) {
      // Cached token expired or revoked; fall back quietly to the auth prompt
      setStatus(t.waitingAuth);
      btnOverlayAuth.disabled = false;
      return;
    }
    const message = err instanceof Error ? err.message : t.openErrFallback;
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
  overlayTitleEl.textContent = t.noFileTitle;
  overlayDescEl.textContent = t.noFileDesc;
  btnOverlayAuth.classList.add('hidden');
  setStatus(t.waitingDrive);
} else {
  setStatus(t.waitingAuth);
  const trigger = () => void openFileFlow(fileId, false);
  btnOverlayAuth.addEventListener('click', trigger);
  btnAuth.addEventListener('click', trigger);
  if (loadCachedToken()) {
    void openFileFlow(fileId, true);
  }
  btnOverwrite.addEventListener('click', () => {
    if (!latestSnapshot) {
      showToast(t.needSnapshotToast);
      return;
    }
    void saveToDrive('overwrite', latestSnapshot);
  });
  btnSaveAs.addEventListener('click', () => {
    if (!latestSnapshot) {
      showToast(t.needSnapshotToast);
      return;
    }
    void saveToDrive('copy', latestSnapshot);
  });
}
