import { createDriveFolder, ensureTargetFolder } from '../lib/drive-api.js';
import { getAuthToken, signOutDrive } from '../lib/drive-auth.js';
import { applyTranslations, createTranslator } from '../lib/i18n.js';
import { hydrateMdiIcons } from '../lib/mdi-icons.js';
import { shareGoodShot } from '../lib/share.js';
import {
  applyTheme,
  getSettings,
  INTRO_URL,
  PICKER_URL,
  PRIVACY_URL,
  updateSettings
} from '../lib/storage.js';

let t = (k) => k;
let currentLocale = 'zh-Hant';
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function bindTabs() {
  const buttons = document.querySelectorAll('.nav-btn');
  const panels = document.querySelectorAll('.panel');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      panels.forEach((p) => p.classList.toggle('active', p.getAttribute('data-panel') === target));
    });
  });
}

async function render() {
  const settings = await getSettings();
  applyTheme(settings.theme);
  const translator = createTranslator(settings.locale);
  currentLocale = translator.locale;
  t = translator.t;
  applyTranslations(t);

  document.getElementById('localeSelect').value = settings.locale;
  document.getElementById('chkAutoSave').checked = Boolean(settings.autoSaveEnabled);
  document.getElementById('currentFolderName').textContent = settings.driveFolderName || 'GoodShot';
  document.getElementById('pickerApiKey').value = settings.pickerApiKey || '';
  document.getElementById('pickerAppId').value = settings.pickerAppId || '';

  const themeRadio = document.querySelector(`input[name="theme"][value="${settings.theme}"]`);
  if (themeRadio) themeRadio.checked = true;
  const qualityRadio = document.querySelector(`input[name="quality"][value="${settings.imageQuality}"]`);
  if (qualityRadio) qualityRadio.checked = true;

  document.getElementById('driveAccountDesc').textContent = t(
    settings.driveEnabled ? 'driveConnectedDesc' : 'driveDisconnectedDesc'
  );
  document.getElementById('btnDriveConnect').style.display = settings.driveEnabled ? 'none' : 'inline-flex';
  document.getElementById('btnDriveDisconnect').style.display = settings.driveEnabled ? 'inline-flex' : 'none';

  document.getElementById('linkIntro').href = INTRO_URL;
  document.getElementById('linkPrivacy').href = PRIVACY_URL;
}

async function openGooglePicker() {
  const settings = await getSettings();
  if (!settings.pickerApiKey) {
    showToast(t('pickerMissingKey'));
    return;
  }
  let token;
  try {
    token = await getAuthToken(true);
  } catch (err) {
    showToast(err?.message === 'MISSING_OAUTH_CLIENT_ID' ? t('driveAuthMissingClient') : err?.message);
    return;
  }

  const parentOrigin = chrome.runtime.getURL('').replace(/\/$/, '');
  const pickerOrigin = new URL(PICKER_URL).origin;
  const url =
    `${PICKER_URL}?apiKey=${encodeURIComponent(settings.pickerApiKey)}` +
    `&appId=${encodeURIComponent(settings.pickerAppId || '')}` +
    `&parentOrigin=${encodeURIComponent(parentOrigin)}`;

  const popup = window.open(url, 'goodshot-picker', 'width=860,height=600');
  const handler = async (event) => {
    if (event.origin !== pickerOrigin) return;
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'GOODSHOT_PICKER_READY' && popup) {
      popup.postMessage({ type: 'GOODSHOT_PICKER_INIT', token }, pickerOrigin);
    } else if (data.type === 'GOODSHOT_PICKER_RESULT' && data.folderId) {
      window.removeEventListener('message', handler);
      await updateSettings({
        driveEnabled: true,
        driveFolderId: data.folderId,
        driveFolderName: data.folderName || 'GoodShot'
      });
      await render();
      showToast(t('folderPicked'));
    } else if (data.type === 'GOODSHOT_PICKER_CANCEL' || data.type === 'GOODSHOT_PICKER_ERROR') {
      window.removeEventListener('message', handler);
    }
  };
  window.addEventListener('message', handler);
}

async function init() {
  hydrateMdiIcons();
  bindTabs();
  await render();

  const commands = await chrome.commands.getAll();
  const cmd = commands.find((c) => c.name === 'capture-visible-tab');
  if (cmd?.shortcut) {
    document.getElementById('currentShortcut').textContent = cmd.shortcut;
  }

  document.querySelectorAll('input[name="theme"]').forEach((el) => {
    el.addEventListener('change', async () => {
      await updateSettings({ theme: el.value });
      await render();
      showToast(t('savedNotice'));
    });
  });

  document.querySelectorAll('input[name="quality"]').forEach((el) => {
    el.addEventListener('change', async () => {
      await updateSettings({ imageQuality: el.value });
      showToast(t('savedNotice'));
    });
  });

  document.getElementById('localeSelect').addEventListener('change', async (e) => {
    await updateSettings({ locale: e.target.value });
    await render();
    showToast(t('savedNotice'));
  });

  document.getElementById('chkAutoSave').addEventListener('change', async (e) => {
    await updateSettings({ autoSaveEnabled: e.target.checked });
    showToast(t('savedNotice'));
  });

  document.getElementById('btnDriveConnect').addEventListener('click', async () => {
    try {
      await ensureTargetFolder(true);
      await updateSettings({ driveEnabled: true });
      await render();
      showToast(t('statusConnected'));
    } catch (err) {
      showToast(err?.message === 'MISSING_OAUTH_CLIENT_ID' ? t('driveAuthMissingClient') : err?.message);
    }
  });

  document.getElementById('btnDriveDisconnect').addEventListener('click', async () => {
    await signOutDrive();
    await updateSettings({ driveEnabled: false });
    await render();
    showToast(t('savedNotice'));
  });

  document.getElementById('btnCreateFolder').addEventListener('click', async () => {
    const name = document.getElementById('newFolderInput').value.trim();
    if (!name) return;
    try {
      const folder = await createDriveFolder(name, true);
      await updateSettings({
        driveEnabled: true,
        driveFolderId: folder.id,
        driveFolderName: folder.name
      });
      document.getElementById('newFolderInput').value = '';
      await render();
      showToast(t(folder.reused ? 'folderReused' : 'folderCreated'));
    } catch (err) {
      showToast(err?.message === 'MISSING_OAUTH_CLIENT_ID' ? t('driveAuthMissingClient') : err?.message);
    }
  });

  document.getElementById('btnOpenPicker').addEventListener('click', openGooglePicker);

  document.getElementById('btnSavePicker').addEventListener('click', async () => {
    await updateSettings({
      pickerApiKey: document.getElementById('pickerApiKey').value.trim(),
      pickerAppId: document.getElementById('pickerAppId').value.trim()
    });
    showToast(t('savedNotice'));
  });

  document.getElementById('btnOpenChromeShortcuts').addEventListener('click', () => {
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  });

  document.getElementById('btnShare').addEventListener('click', async () => {
    const result = await shareGoodShot(currentLocale);
    if (result === 'copied') showToast(t('shareCopied'));
    else if (result === 'shared') showToast(t('shareShared'));
    else if (result === 'failed') showToast(t('shareFailed'));
  });
}

init();
