import { applyTranslations, createTranslator } from '../lib/i18n.js';
import { blobToDataUrl } from '../lib/image-compress.js';
import { hydrateMdiIcons } from '../lib/mdi-icons.js';
import { shareGoodShot } from '../lib/share.js';
import {
  applyTheme,
  buildAutoFilename,
  EDITOR_BASE_URL,
  getSettings,
  isRestrictedUrl,
  setPendingPayload,
  updateSettings
} from '../lib/storage.js';

let currentLocale = 'zh-Hant';
let t = (k) => k;
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

async function openEditor(payload) {
  const key = await setPendingPayload(payload);
  const url = chrome.runtime.getURL(`editor-host/host.html?key=${encodeURIComponent(key)}`);
  await chrome.tabs.create({ url });
  window.close();
}

async function startRegionCapture() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || isRestrictedUrl(tab.url)) {
    showToast(t('toastRestricted'));
    return;
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content/region-selector.js']
    });
    window.close();
  } catch (err) {
    console.warn('Region select inject failed, falling back to full visible capture:', err);
    await captureVisibleTab();
  }
}

async function captureVisibleTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || isRestrictedUrl(tab.url)) {
    showToast(t('toastRestricted'));
    return;
  }
  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
    await openEditor({
      kind: 'image',
      dataUrl,
      title: buildAutoFilename(tab.title)
    });
  } catch (err) {
    console.error('captureVisibleTab error:', err);
    showToast(t('toastCaptureFailed'));
  }
}

async function openFromClipboard() {
  try {
    if (navigator.clipboard?.read) {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imgType = item.types.find((type) => type.startsWith('image/'));
        if (imgType) {
          const blob = await item.getType(imgType);
          const dataUrl = await blobToDataUrl(blob);
          await openEditor({
            kind: 'image',
            dataUrl,
            title: buildAutoFilename('Clipboard')
          });
          return;
        }
      }
    }
    showToast(t('toastNoClipboardImage'));
  } catch (err) {
    console.warn('Clipboard read failed:', err);
    showToast(t('toastNoClipboardImage'));
  }
}

async function captureOtherWindow() {
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { cursor: 'never' },
      audio: false
    });
    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    await video.play();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stream.getTracks().forEach((track) => track.stop());

    const dataUrl = canvas.toDataURL('image/png');
    await openEditor({
      kind: 'image',
      dataUrl,
      title: buildAutoFilename('Screen')
    });
  } catch (err) {
    if (err && err.name !== 'AbortError' && err.name !== 'NotAllowedError') {
      showToast(t('toastCaptureFailed'));
    }
  }
}

async function renderSettings() {
  const settings = await getSettings();
  applyTheme(settings.theme);
  const translator = createTranslator(settings.locale);
  currentLocale = translator.locale;
  t = translator.t;
  applyTranslations(t);

  const localeSelect = document.getElementById('localeSelect');
  localeSelect.value = settings.locale;

  const statusEl = document.getElementById('driveStatus');
  const statusText = document.getElementById('driveStatusText');
  statusEl.classList.toggle('connected', Boolean(settings.driveEnabled));
  statusText.textContent = t(settings.driveEnabled ? 'statusConnected' : 'statusDisconnected');
}

async function init() {
  hydrateMdiIcons();
  await renderSettings();

  const commands = await chrome.commands.getAll();
  const captureCmd = commands.find((c) => c.name === 'capture-visible-tab');
  const badge = document.getElementById('shortcutBadge');
  if (captureCmd?.shortcut) {
    badge.textContent = captureCmd.shortcut;
  } else {
    badge.style.display = 'none';
  }

  document.getElementById('localeSelect').addEventListener('change', async (e) => {
    await updateSettings({ locale: e.target.value });
    await renderSettings();
  });

  document.getElementById('btnSettings').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
    window.close();
  });

  document.getElementById('btnCaptureRegion').addEventListener('click', startRegionCapture);
  document.getElementById('btnCaptureTab').addEventListener('click', captureVisibleTab);
  document.getElementById('btnClipboard').addEventListener('click', openFromClipboard);
  document.getElementById('btnCaptureWindow').addEventListener('click', captureOtherWindow);
  document.getElementById('btnBlank').addEventListener('click', () =>
    openEditor({ kind: 'blank', title: buildAutoFilename('') })
  );
  document.getElementById('btnOpenWebApp').addEventListener('click', async () => {
    await chrome.tabs.create({ url: EDITOR_BASE_URL });
    window.close();
  });
  document.getElementById('btnGallery').addEventListener('click', async () => {
    await chrome.tabs.create({ url: chrome.runtime.getURL('gallery/gallery.html') });
    window.close();
  });

  document.getElementById('btnShare').addEventListener('click', async () => {
    const result = await shareGoodShot(currentLocale);
    if (result === 'copied') showToast(t('shareCopied'));
    else if (result === 'shared') showToast(t('shareShared'));
    else if (result === 'failed') showToast(t('shareFailed'));
  });
}

init();
