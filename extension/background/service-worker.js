import { getAuthToken, refreshAuthToken } from '../lib/drive-auth.js';
import { buildAutoFilename, isRestrictedUrl, setPendingPayload, updateSettings } from '../lib/storage.js';

const ALLOWED_EXTERNAL_ORIGINS = new Set(['https://goodshot.shinhann.com']);

const CONTEXT_MENU_ID = 'goodshot-edit-image';

async function setupContextMenu() {
  try {
    await chrome.contextMenus.removeAll();
    chrome.contextMenus.create({
      id: CONTEXT_MENU_ID,
      title: chrome.i18n.getMessage('contextEditImage') || 'Edit image with GoodShot',
      contexts: ['image']
    });
  } catch (err) {
    console.warn('Context menu setup failed:', err);
  }
}

async function openEditorHostWithPayload(payload) {
  const key = await setPendingPayload(payload);
  const url = chrome.runtime.getURL(`editor-host/host.html?key=${encodeURIComponent(key)}`);
  await chrome.tabs.create({ url });
}

async function captureActiveTabAndOpen(tab) {
  if (!tab || isRestrictedUrl(tab.url)) {
    await openEditorHostWithPayload({
      kind: 'blank',
      title: buildAutoFilename(''),
      noticeKey: 'toastRestricted'
    });
    return;
  }
  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
    await openEditorHostWithPayload({
      kind: 'image',
      dataUrl,
      title: buildAutoFilename(tab.title)
    });
  } catch (err) {
    console.error('captureVisibleTab failed:', err);
    await openEditorHostWithPayload({
      kind: 'blank',
      title: buildAutoFilename(tab.title),
      noticeKey: 'toastCaptureFailed'
    });
  }
}

chrome.runtime.onInstalled.addListener(async (details) => {
  await setupContextMenu();
  if (details.reason === 'install') {
    await chrome.tabs.create({ url: chrome.runtime.getURL('onboarding/onboarding.html') });
  }
});

chrome.runtime.onStartup.addListener(async () => {
  await setupContextMenu();
});

async function startRegionSelect(tab) {
  if (!tab || isRestrictedUrl(tab.url)) {
    await openEditorHostWithPayload({
      kind: 'blank',
      title: buildAutoFilename(''),
      noticeKey: 'toastRestricted'
    });
    return;
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content/region-selector.js']
    });
  } catch (err) {
    console.warn('Region selector injection failed, falling back to full visible capture:', err);
    await captureActiveTabAndOpen(tab);
  }
}

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'capture-visible-tab') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await startRegionSelect(tab);
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== CONTEXT_MENU_ID) return;
  const srcUrl = info.srcUrl || '';

  if (srcUrl.startsWith('data:image/')) {
    await openEditorHostWithPayload({
      kind: 'image',
      dataUrl: srcUrl,
      title: buildAutoFilename(tab?.title)
    });
    return;
  }

  // Try fetching original image directly; if CORS/hotlink blocks, fall back to visible tab capture
  try {
    if (srcUrl) {
      const res = await fetch(srcUrl);
      if (res.ok) {
        const blob = await res.blob();
        if (blob.type.startsWith('image/')) {
          const buffer = await blob.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          let binary = '';
          const chunk = 0x8000;
          for (let i = 0; i < bytes.length; i += chunk) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
          }
          const dataUrl = `data:${blob.type};base64,${btoa(binary)}`;
          await openEditorHostWithPayload({
            kind: 'image',
            dataUrl,
            title: buildAutoFilename(tab?.title)
          });
          return;
        }
      }
    }
  } catch (err) {
    console.warn('Direct image fetch blocked, falling back to capture:', err);
  }

  if (tab && !isRestrictedUrl(tab.url)) {
    try {
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
      await openEditorHostWithPayload({
        kind: 'image',
        dataUrl,
        title: buildAutoFilename(tab.title),
        noticeKey: 'toastImageFallback'
      });
      return;
    } catch {
      // fall through
    }
  }

  await openEditorHostWithPayload({
    kind: 'blank',
    title: buildAutoFilename(tab?.title),
    noticeKey: 'toastRestricted'
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'OPEN_EDITOR_HOST') {
    (async () => {
      await openEditorHostWithPayload(message.payload);
      sendResponse({ ok: true });
    })();
    return true;
  }
  if (message?.type === 'REGION_SELECTED' && sender.tab && message.rect) {
    (async () => {
      try {
        const dataUrl = await chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' });
        await openEditorHostWithPayload({
          kind: 'image',
          dataUrl,
          cropRect: message.rect,
          title: buildAutoFilename(sender.tab.title)
        });
        sendResponse({ ok: true });
      } catch (err) {
        console.error('Region capture failed:', err);
        sendResponse({ ok: false, error: err?.message });
      }
    })();
    return true;
  }
  return false;
});

function isAllowedExternalSender(sender) {
  if (!sender) return false;
  if (sender.origin && ALLOWED_EXTERNAL_ORIGINS.has(sender.origin)) return true;
  if (sender.url) {
    try {
      return ALLOWED_EXTERNAL_ORIGINS.has(new URL(sender.url).origin);
    } catch {
      return false;
    }
  }
  return false;
}

chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  if (!isAllowedExternalSender(sender) || !message || typeof message !== 'object') {
    return false;
  }

  if (message.type === 'PING') {
    sendResponse({ ok: true, version: chrome.runtime.getManifest().version });
    return false;
  }

  if (message.type === 'GET_DRIVE_TOKEN') {
    (async () => {
      try {
        const interactive = Boolean(message.interactive);
        const token = await getAuthToken(interactive);
        if (interactive) {
          await updateSettings({ driveEnabled: true }).catch(() => {});
        }
        sendResponse({ ok: true, token });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || 'AUTH_FAILED' });
      }
    })();
    return true;
  }

  if (message.type === 'REFRESH_DRIVE_TOKEN') {
    (async () => {
      try {
        const oldToken = typeof message.oldToken === 'string' ? message.oldToken : '';
        const interactive = Boolean(message.interactive);
        const token = await refreshAuthToken(oldToken, interactive);
        sendResponse({ ok: true, token });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || 'REFRESH_FAILED' });
      }
    })();
    return true;
  }

  return false;
});
