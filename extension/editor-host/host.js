import {
  downloadDriveFileJson,
  ensureTargetFolder,
  renameProjectPair,
  saveProjectPair
} from '../lib/drive-api.js';
import { applyTranslations, createTranslator } from '../lib/i18n.js';
import { compressImageIfNeeded, dataUrlToBlob } from '../lib/image-compress.js';
import { createMdiSvg, hydrateMdiIcons } from '../lib/mdi-icons.js';
import {
  applyTheme,
  buildAutoFilename,
  consumePendingPayload,
  EDITOR_BASE_URL,
  getSettings,
  updateSettings
} from '../lib/storage.js';

let t = (k) => k;
let settings = null;
let editorOrigin = new URL(EDITOR_BASE_URL).origin;
let iframe = null;
let pendingLoad = null;
let editorReady = false;
let toastTimer = null;
let isSaving = false;

const projectState = {
  projectId: null,
  projectFileId: null,
  imageFileId: null,
  baseName: buildAutoFilename('')
};

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function setSyncStatus(mode, textKeyOrMsg, isRaw = false) {
  const wrap = document.getElementById('syncStatus');
  const iconWrap = document.getElementById('syncIcon');
  const textEl = document.getElementById('syncText');
  wrap.className = `sync-status ${mode === 'ok' ? 'ok' : mode === 'syncing' ? 'syncing' : mode === 'err' ? 'err' : ''}`;
  const iconName =
    mode === 'ok'
      ? 'cloudCheck'
      : mode === 'syncing'
        ? 'cloudSync'
        : mode === 'err'
          ? 'cloudOff'
          : 'cloudOff';
  iconWrap.textContent = '';
  iconWrap.appendChild(createMdiSvg(iconName, 16));
  textEl.textContent = isRaw ? textKeyOrMsg : t(textKeyOrMsg);
}

function updateSaveButtonLabel() {
  const btn = document.getElementById('btnSaveDrive');
  const label = document.getElementById('btnSaveLabel');
  // Avoid duplicating the editor's built-in "Save / Send" button when Drive is already connected.
  btn.style.display = settings?.driveEnabled ? 'none' : 'inline-flex';
  label.textContent = t('hostConnectDrive');
}

function postLoadToEditor() {
  if (!editorReady || !pendingLoad || !iframe?.contentWindow) return;
  const payload = {
    type: 'GOODSHOT_LOAD_IMAGE',
    meta: {
      projectId: projectState.projectId,
      projectFileId: projectState.projectFileId,
      imageFileId: projectState.imageFileId,
      title: projectState.baseName
    }
  };
  if (pendingLoad.project) {
    payload.project = pendingLoad.project;
  } else if (pendingLoad.dataUrl) {
    payload.dataUrl = pendingLoad.dataUrl;
  } else {
    document.getElementById('loadingOverlay').classList.add('hidden');
    return;
  }
  iframe.contentWindow.postMessage(payload, editorOrigin);
  document.getElementById('loadingOverlay').classList.add('hidden');
  pendingLoad = null;
}

async function handleSavePayload(data, interactive = false) {
  if (isSaving) return;
  if (!settings.driveEnabled && !interactive) {
    return;
  }
  isSaving = true;
  setSyncStatus('syncing', 'hostSaving');
  try {
    const compressedUrl = await compressImageIfNeeded(
      data.dataUrl,
      settings.imageQuality || 'smart',
      1920
    );
    const imageBlob = await dataUrlToBlob(compressedUrl);
    const baseName = document.getElementById('titleInput').value.trim() || projectState.baseName;
    projectState.baseName = baseName;
    document.title = `${baseName} — GoodShot`;

    const saved = await saveProjectPair({
      baseName,
      imageBlob,
      projectJson: data.project || { version: 1, objects: [] },
      projectId: projectState.projectId,
      projectFileId: projectState.projectFileId,
      imageFileId: projectState.imageFileId,
      interactive
    });

    projectState.projectId = saved.projectId;
    projectState.projectFileId = saved.projectFileId;
    projectState.imageFileId = saved.imageFileId;

    if (!settings.driveEnabled) {
      settings = await updateSettings({ driveEnabled: true });
      updateSaveButtonLabel();
    }
    if (saved.recreated) {
      showToast(t('driveFolderTrashed'));
    }
    setSyncStatus('ok', 'hostSaved');
    if (interactive) {
      showToast(t('hostSaved'));
    }
  } catch (err) {
    console.error('Drive save failed:', err);
    if (err?.message === 'MISSING_OAUTH_CLIENT_ID') {
      setSyncStatus('err', 'hostSaveError');
      showToast(t('driveAuthMissingClient'));
    } else {
      setSyncStatus('err', 'hostSaveError');
      if (interactive) showToast(err?.message || t('hostSaveError'));
    }
  } finally {
    isSaving = false;
  }
}

function cropDataUrl(dataUrl, rect) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const vw = rect.viewportWidth || img.naturalWidth;
      const vh = rect.viewportHeight || img.naturalHeight;
      const scaleX = vw > 0 ? img.naturalWidth / vw : (rect.dpr || 1);
      const scaleY = vh > 0 ? img.naturalHeight / vh : (rect.dpr || 1);
      const sx = Math.max(0, Math.round(rect.x * scaleX));
      const sy = Math.max(0, Math.round(rect.y * scaleY));
      const sw = Math.max(1, Math.min(img.naturalWidth - sx, Math.round(rect.width * scaleX)));
      const sh = Math.max(1, Math.min(img.naturalHeight - sy, Math.round(rect.height * scaleY)));
      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function init() {
  hydrateMdiIcons();
  settings = await getSettings();
  applyTheme(settings.theme);
  const translator = createTranslator(settings.locale);
  t = translator.t;
  applyTranslations(t);
  updateSaveButtonLabel();

  const params = new URLSearchParams(window.location.search);
  const payloadKey = params.get('key');
  const projectFileId = params.get('projectFileId');
  const imageFileId = params.get('imageFileId');
  const projectId = params.get('projectId');
  const titleParam = params.get('title');

  const titleInput = document.getElementById('titleInput');

  if (projectFileId) {
    projectState.projectFileId = projectFileId;
    projectState.imageFileId = imageFileId || null;
    projectState.projectId = projectId || null;
    projectState.baseName = titleParam || buildAutoFilename('');
    titleInput.value = projectState.baseName;
    document.title = `${projectState.baseName} — GoodShot`;
    try {
      const projectJson = await downloadDriveFileJson(projectFileId);
      pendingLoad = { project: projectJson };
      setSyncStatus('ok', 'hostSaved');
    } catch (err) {
      console.error('Failed to open Drive project:', err);
      showToast(err?.message || t('hostSaveError'));
      setSyncStatus('err', 'hostSaveError');
    }
  } else {
    const incoming = await consumePendingPayload(payloadKey);
    projectState.baseName = incoming?.title || buildAutoFilename('');
    titleInput.value = projectState.baseName;
    document.title = `${projectState.baseName} — GoodShot`;

    if (incoming?.noticeKey) {
      setTimeout(() => showToast(t(incoming.noticeKey)), 500);
    }
    if (incoming?.kind === 'image' && incoming.dataUrl) {
      const finalUrl = incoming.cropRect
        ? await cropDataUrl(incoming.dataUrl, incoming.cropRect)
        : incoming.dataUrl;
      pendingLoad = { dataUrl: finalUrl };
    }
    setSyncStatus(settings.driveEnabled ? 'ok' : 'idle', settings.driveEnabled ? 'hostUnsaved' : 'hostLocalOnly');
  }

  titleInput.addEventListener('change', async () => {
    const nextName = titleInput.value.trim() || buildAutoFilename('');
    titleInput.value = nextName;
    projectState.baseName = nextName;
    document.title = `${nextName} — GoodShot`;
    if (settings.driveEnabled && (projectState.projectFileId || projectState.imageFileId)) {
      try {
        setSyncStatus('syncing', 'hostSaving');
        await renameProjectPair({
          baseName: nextName,
          projectFileId: projectState.projectFileId,
          imageFileId: projectState.imageFileId
        });
        setSyncStatus('ok', 'hostSaved');
      } catch (err) {
        console.warn('Rename failed:', err);
        setSyncStatus('err', 'hostSaveError');
      }
    }
  });

  document.getElementById('btnSaveDrive').addEventListener('click', async () => {
    if (!settings.driveEnabled) {
      try {
        await ensureTargetFolder(true);
        settings = await updateSettings({ driveEnabled: true });
        updateSaveButtonLabel();
        setSyncStatus('ok', 'hostSaved');
        showToast(t('statusConnected'));
      } catch (err) {
        if (err?.message === 'MISSING_OAUTH_CLIENT_ID') {
          showToast(t('driveAuthMissingClient'));
        } else {
          showToast(err?.message || t('hostSaveError'));
        }
      }
      return;
    }
    // Ask the user to tap Save inside GoodShot or trigger autosave message flow;
    // since GoodShot's embed save button emits GOODSHOT_SAVE_IMAGE, focus the iframe and show guidance.
    if (lastAutosaveSnapshot) {
      await handleSavePayload(lastAutosaveSnapshot, true);
    } else {
      showToast(t('hostUnsaved'));
    }
  });

  document.getElementById('btnOpenGallery').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('gallery/gallery.html') });
  });

  document.getElementById('btnOpenSettings').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  let lastAutosaveSnapshot = null;

  window.addEventListener('message', async (event) => {
    if (event.origin !== editorOrigin) return;
    const data = event.data;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'GOODSHOT_READY') {
      editorReady = true;
      if (pendingLoad) {
        postLoadToEditor();
      } else {
        document.getElementById('loadingOverlay').classList.add('hidden');
      }
      return;
    }

    if (data.type === 'GOODSHOT_SAVE_IMAGE') {
      lastAutosaveSnapshot = data;
      await handleSavePayload(data, true);
      return;
    }

    if (data.type === 'GOODSHOT_AUTOSAVE') {
      lastAutosaveSnapshot = data;
      if (settings.driveEnabled && settings.autoSaveEnabled) {
        await handleSavePayload(data, false);
      } else if (settings.driveEnabled) {
        setSyncStatus('idle', 'hostUnsaved');
      }
    }
  });

  iframe = document.getElementById('editorFrame');
  const parentOrigin = chrome.runtime.getURL('').replace(/\/$/, '');
  const autosaveFlag = settings.driveEnabled && settings.autoSaveEnabled ? '&autosave=1' : '&autosave=1';
  iframe.src = `${EDITOR_BASE_URL}/?mode=embed&parentOrigin=${encodeURIComponent(parentOrigin)}${autosaveFlag}`;
}

init();
