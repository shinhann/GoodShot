import './styles.css';
import { parseProjectBlobOrBuffer } from '../core/ProjectStorage';
import {
  authorizeInteractive,
  clearCachedWebToken,
  detectExtension,
  EXTENSION_STORE_URL,
  getSilentAuth,
  refreshActiveToken,
  type AuthTokenResult
} from './auth';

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

type DriveLocale = 'zh-Hant' | 'en';

const DRIVE_TEXT = {
  'zh-Hant': {
    initializing: '正在初始化…',
    btnAuth: '授權並開啟檔案',
    btnReauth: '重新授權',
    btnSaveAs: '另存新檔',
    btnOverwrite: '覆蓋原檔',
    btnClose: '關閉',
    btnCloseDone: '完成並關閉',
    closeFallbackToast: '已儲存完成，可直接按分頁 ✕ 關閉返回雲端硬碟',
    overlayTitle: '連結 Google 雲端硬碟檔案',
    overlayDesc: 'GoodShot 僅存取你從雲端硬碟挑選開啟的這一個檔案，全程在瀏覽器本機處理，不會上傳至其他伺服器。',
    accountMismatchDesc: '目前 Google 雲端硬碟檔案與 Chrome 擴充功能登入的帳號不同，請點下方按鈕選擇此檔案所屬帳號授權開啟。',
    accountMismatchStatus: '帳號不同，請重新選擇帳號授權',
    btnOverlayAuth: '授權並開啟編輯',
    extHint: '安裝 GoodShot Chrome 擴充功能，以後免重複授權直接開啟 →',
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
    overwriteDone: '已覆蓋原檔（可按右上角「完成並關閉」返回）',
    overwriteToast: '已成功儲存回原檔案！可按「完成並關閉」返回',
    copyErr: (s: number) => `另存新檔失敗 (${s})`,
    copyDone: '已另存新檔（可按右上角「完成並關閉」返回）',
    copyToast: (name: string) => `已另存為「${name}」`,
    sessionExpiredSave: '登入授權已過期，請點右上角「重新授權」後再按儲存（畫布內容不會遺失）',
    reauthDoneToast: '已重新授權，現在可以儲存了！',
    saveErrFallback: '儲存失敗',
    authorizing: '授權中…',
    loadingFile: '讀取檔案中…',
    downloadErr: (s: number) => `無法下載檔案 (${s})`,
    loadedStatus: '已載入，編輯完請按「覆蓋原檔」或「另存新檔」',
    loadedExtStatus: '已載入，編輯完請按「覆蓋原檔」或「另存新檔」',
    openErrFallback: '開啟失敗',
    noFileTitle: '請從 Google 雲端硬碟開啟檔案',
    noFileDesc: '在 Google 雲端硬碟對圖片或 .goodshot 按右鍵 →\u00A0「選擇開啟工具」\u00A0→ GoodShot，即可直接編輯並存回原檔。',
    waitingDrive: '等待雲端硬碟檔案…',
    waitingAuth: '等待授權開啟檔案',
    needSnapshotToast: '請先在編輯器內進行編輯或點右上角「完成」取得最新畫面'
  },
  en: {
    initializing: 'Initializing…',
    btnAuth: 'Authorize & Open',
    btnReauth: 'Re-authorize',
    btnSaveAs: 'Save as Copy',
    btnOverwrite: 'Overwrite Original',
    btnClose: 'Close',
    btnCloseDone: 'Done & Close',
    closeFallbackToast: 'Saved! You can close this tab (✕) to return to Google Drive.',
    overlayTitle: 'Connect Google Drive File',
    overlayDesc: 'GoodShot only accesses the single file you open from Google Drive. Everything runs locally in your browser with zero external server uploads.',
    accountMismatchDesc: 'This Drive file belongs to a different Google account than your Chrome extension profile. Click below to authorize with the file’s account.',
    accountMismatchStatus: 'Different account — please choose the file’s account',
    btnOverlayAuth: 'Authorize & Edit',
    extHint: 'Install the GoodShot Chrome Extension for seamless auto sign-in →',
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
    overwriteDone: 'Original updated (click "Done & Close" to return)',
    overwriteToast: 'Saved back to the original file!',
    copyErr: (s: number) => `Failed to save copy (${s})`,
    copyDone: 'Copy saved (click "Done & Close" to return)',
    copyToast: (name: string) => `Saved as "${name}"`,
    sessionExpiredSave: 'Session expired. Click "Re-authorize" in the top bar and save again (your canvas is preserved).',
    reauthDoneToast: 'Re-authorized! You can save now.',
    saveErrFallback: 'Save failed',
    authorizing: 'Authorizing…',
    loadingFile: 'Loading file…',
    downloadErr: (s: number) => `Failed to download file (${s})`,
    loadedStatus: 'Loaded — click "Overwrite Original" or "Save as Copy" when done',
    loadedExtStatus: 'Loaded — click "Overwrite Original" or "Save as Copy" when done',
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
const authMessages = {
  gisLoadErr: t.gisLoadErr,
  missingClientId: t.missingClientId,
  authCancelled: t.authCancelled,
  authInitErr: t.authInitErr
};

const fileNameEl = document.getElementById('fileName') as HTMLElement;
const statusTextEl = document.getElementById('statusText') as HTMLElement;
const btnAuth = document.getElementById('btnAuth') as HTMLButtonElement;
const btnOverwrite = document.getElementById('btnOverwrite') as HTMLButtonElement;
const btnSaveAs = document.getElementById('btnSaveAs') as HTMLButtonElement;
const btnClose = document.getElementById('btnClose') as HTMLButtonElement | null;
const overlayEl = document.getElementById('overlay') as HTMLDivElement;
const overlayTitleEl = document.getElementById('overlayTitle') as HTMLElement;
const overlayDescEl = document.getElementById('overlayDesc') as HTMLElement;
const btnOverlayAuth = document.getElementById('btnOverlayAuth') as HTMLButtonElement;
const overlayExtHint = document.getElementById('overlayExtHint') as HTMLAnchorElement | null;
const overlayBackLink = document.getElementById('overlayBackLink') as HTMLAnchorElement | null;
const iframeEl = document.getElementById('editorFrame') as HTMLIFrameElement;
const toastEl = document.getElementById('toast') as HTMLDivElement;

// Apply localized initial UI copy
document.documentElement.lang = locale;
statusTextEl.textContent = t.initializing;
btnAuth.textContent = t.btnAuth;
btnSaveAs.textContent = t.btnSaveAs;
btnOverwrite.textContent = t.btnOverwrite;
if (btnClose) btnClose.textContent = t.btnClose;
overlayTitleEl.textContent = t.overlayTitle;
overlayDescEl.textContent = t.overlayDesc;
btnOverlayAuth.textContent = t.btnOverlayAuth;
if (overlayExtHint) {
  overlayExtHint.textContent = t.extHint;
  overlayExtHint.href = EXTENSION_STORE_URL;
}
if (overlayBackLink) overlayBackLink.textContent = t.backLink;

let currentAuth: AuthTokenResult | null = null;
let extensionAvailable = false;
let extensionAccountMismatch = false;
let currentFileMeta: DriveFileMeta | null = null;
let editorReady = false;
let pendingPayload: { dataUrl?: string; project?: unknown } | null = null;
let latestSnapshot: SaveSnapshot | null = null;
let toastTimer: number | undefined;

function isMobileBrowser(): boolean {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}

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

async function driveFetch(url: string, init: RequestInit = {}): Promise<Response> {
  if (!currentAuth) {
    return new Response(null, { status: 401 });
  }
  const makeRequest = (token: string) => {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    return fetch(url, { ...init, headers });
  };

  let res = await makeRequest(currentAuth.token);
  if (res.status === 401) {
    const refreshed = await refreshActiveToken(currentAuth);
    if (refreshed) {
      currentAuth = refreshed;
      res = await makeRequest(refreshed.token);
    } else {
      if (currentAuth.source === 'web') clearCachedWebToken();
      currentAuth = null;
    }
  }
  return res;
}

class HttpStatusError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function fetchFileMeta(fileId: string): Promise<DriveFileMeta> {
  const res = await driveFetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,parents`);
  if (!res.ok) throw new HttpStatusError(t.metaErr(res.status), res.status);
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
  if (!currentFileMeta) return;
  if (!currentAuth) {
    btnAuth.textContent = t.btnReauth;
    btnAuth.classList.remove('hidden');
    setStatus(t.sessionExpiredSave, 'err');
    showToast(t.sessionExpiredSave);
    return;
  }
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
      const res = await driveFetch(`${DRIVE_UPLOAD_API}/files/${encodeURIComponent(currentFileMeta.id)}?uploadType=multipart&fields=id,name`, {
        method: 'PATCH',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body
      });
      if (res.status === 401) {
        btnAuth.textContent = t.btnReauth;
        btnAuth.classList.remove('hidden');
        throw new Error(t.sessionExpiredSave);
      }
      if (!res.ok) throw new Error(t.overwriteErr(res.status));
      setStatus(t.overwriteDone, 'ok');
      if (btnClose) {
        btnClose.textContent = t.btnCloseDone;
        btnClose.classList.add('done');
      }
      showToast(t.overwriteToast);
    } else {
      const nextName = buildCopyFileName(currentFileMeta, mimeType, projectMode);
      const meta: Record<string, unknown> = { name: nextName, mimeType };
      if (currentFileMeta.parents && currentFileMeta.parents.length > 0) {
        meta.parents = currentFileMeta.parents;
      }
      const { boundary, body } = buildMultipart(meta, blob, mimeType);
      const res = await driveFetch(`${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name`, {
        method: 'POST',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body
      });
      if (res.status === 401) {
        btnAuth.textContent = t.btnReauth;
        btnAuth.classList.remove('hidden');
        throw new Error(t.sessionExpiredSave);
      }
      if (!res.ok) throw new Error(t.copyErr(res.status));
      setStatus(t.copyDone, 'ok');
      if (btnClose) {
        btnClose.textContent = t.btnCloseDone;
        btnClose.classList.add('done');
      }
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

async function openFileFlow(fileId: string, silentOnly = false): Promise<void> {
  try {
    if (silentOnly) {
      const silentAuth = await getSilentAuth();
      if (!silentAuth) return;
      currentAuth = silentAuth;
    } else {
      const silentAuth = extensionAccountMismatch ? null : await getSilentAuth();
      if (silentAuth) {
        currentAuth = silentAuth;
      } else {
        setStatus(t.authorizing);
        btnOverlayAuth.disabled = true;
        currentAuth = await authorizeInteractive({
          preferExtension: extensionAvailable && !extensionAccountMismatch,
          forceAccountPicker: extensionAccountMismatch,
          messages: authMessages
        });
      }
    }

    setStatus(t.loadingFile);
    btnOverlayAuth.disabled = true;
    currentFileMeta = await fetchFileMeta(fileId);
    fileNameEl.textContent = currentFileMeta.name;
    document.title = `${currentFileMeta.name} — GoodShot`;

    const res = await driveFetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`);
    if (!res.ok) throw new HttpStatusError(t.downloadErr(res.status), res.status);

    if (isProjectFile(currentFileMeta)) {
      const project = await parseProjectBlobOrBuffer(await res.arrayBuffer());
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
    btnClose?.classList.remove('hidden');
    setStatus(currentAuth?.source === 'extension' ? t.loadedExtStatus : t.loadedStatus, 'ok');
    postLoadToEditor();
  } catch (err) {
    // Cross-account fallback: Chrome extension profile (Account A) cannot read a Drive file from Account B.
    if (
      err instanceof HttpStatusError &&
      (err.status === 404 || err.status === 403) &&
      currentAuth?.source === 'extension'
    ) {
      extensionAccountMismatch = true;
      currentAuth = null;
      overlayDescEl.textContent = t.accountMismatchDesc;
      setStatus(t.accountMismatchStatus);
      btnOverlayAuth.disabled = false;
      return;
    }

    if (silentOnly) {
      // Cached/silent token expired or revoked; fall back quietly to the auth prompt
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

async function reauthorizeInPlace(): Promise<void> {
  try {
    setStatus(t.authorizing);
    btnAuth.disabled = true;
    currentAuth = await authorizeInteractive({
      preferExtension: extensionAvailable && !extensionAccountMismatch,
      forceAccountPicker: extensionAccountMismatch,
      messages: authMessages
    });
    btnAuth.classList.add('hidden');
    setStatus(currentAuth.source === 'extension' ? t.loadedExtStatus : t.loadedStatus, 'ok');
    showToast(t.reauthDoneToast);
  } catch (err) {
    const message = err instanceof Error ? err.message : t.openErrFallback;
    setStatus(message, 'err');
    showToast(message);
  } finally {
    btnAuth.disabled = false;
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
  btnOverlayAuth.addEventListener('click', () => void openFileFlow(fileId, false));
  btnAuth.addEventListener('click', () => {
    if (currentFileMeta) {
      void reauthorizeInPlace();
    } else {
      void openFileFlow(fileId, false);
    }
  });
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
  btnClose?.addEventListener('click', () => {
    window.close();
    // Some browsers disallow closing tabs that were not script-opened; guide the user cleanly
    window.setTimeout(() => {
      if (!window.closed) {
        showToast(t.closeFallbackToast);
      }
    }, 250);
  });

  void (async () => {
    extensionAvailable = await detectExtension();
    if (!extensionAvailable && !isMobileBrowser() && overlayExtHint) {
      overlayExtHint.classList.remove('hidden');
    }
    await openFileFlow(fileId, true);
  })();
}
