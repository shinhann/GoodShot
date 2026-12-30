import {
  downloadDriveFileBlob,
  ensureTargetFolder,
  listProjects,
  trashProjectPair
} from '../lib/drive-api.js';
import { applyTranslations, createTranslator } from '../lib/i18n.js';
import { createMdiSvg, hydrateMdiIcons } from '../lib/mdi-icons.js';
import {
  applyTheme,
  buildAutoFilename,
  getSettings,
  setPendingPayload,
  updateSettings
} from '../lib/storage.js';

let t = (k) => k;
let allProjects = [];
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function openProjectInEditor(item) {
  const params = new URLSearchParams({
    projectFileId: item.projectFileId,
    imageFileId: item.imageFileId || '',
    projectId: item.projectId || '',
    title: item.baseName || 'GoodShot'
  });
  chrome.tabs.create({ url: chrome.runtime.getURL(`editor-host/host.html?${params.toString()}`) });
}

function renderList(filter = '') {
  const root = document.getElementById('content');
  const q = filter.trim().toLowerCase();
  const items = q
    ? allProjects.filter((p) => p.baseName.toLowerCase().includes(q))
    : allProjects;

  root.textContent = '';

  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.appendChild(createMdiSvg('gallery', 36));
    const p = document.createElement('p');
    p.textContent = t('galleryEmpty');
    empty.appendChild(p);
    root.appendChild(empty);
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'grid';

  for (const item of items) {
    const card = document.createElement('article');
    card.className = 'item-card';

    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    if (item.thumbnailLink) {
      const img = document.createElement('img');
      img.src = item.thumbnailLink;
      img.alt = item.baseName;
      img.loading = 'lazy';
      thumb.appendChild(img);
    } else {
      thumb.appendChild(createMdiSvg('gallery', 32));
    }
    thumb.addEventListener('click', () => openProjectInEditor(item));

    const body = document.createElement('div');
    body.className = 'item-body';

    const title = document.createElement('div');
    title.className = 'item-title';
    title.textContent = item.baseName;
    title.title = item.baseName;

    const time = document.createElement('div');
    time.className = 'item-time';
    time.textContent = formatDate(item.modifiedTime);

    const actions = document.createElement('div');
    actions.className = 'item-actions';

    const btnEdit = document.createElement('button');
    btnEdit.className = 'btn btn-primary';
    btnEdit.appendChild(createMdiSvg('pencil', 15));
    const editTxt = document.createElement('span');
    editTxt.textContent = t('galleryEditBtn');
    btnEdit.appendChild(editTxt);
    btnEdit.addEventListener('click', () => openProjectInEditor(item));

    const btnDl = document.createElement('button');
    btnDl.className = 'btn btn-icon';
    btnDl.title = t('galleryDownloadBtn');
    btnDl.appendChild(createMdiSvg('download', 16));
    btnDl.addEventListener('click', async () => {
      if (!item.imageFileId) return;
      try {
        const blob = await downloadDriveFileBlob(item.imageFileId);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${item.baseName}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } catch (err) {
        showToast(err?.message || t('hostSaveError'));
      }
    });

    const btnDrive = document.createElement('button');
    btnDrive.className = 'btn btn-icon';
    btnDrive.title = t('galleryOpenDriveBtn');
    btnDrive.appendChild(createMdiSvg('openInNew', 16));
    btnDrive.addEventListener('click', () => {
      if (item.webViewLink) {
        chrome.tabs.create({ url: item.webViewLink });
      }
    });

    const btnTrash = document.createElement('button');
    btnTrash.className = 'btn btn-icon btn-danger';
    btnTrash.title = t('galleryDeleteBtn');
    btnTrash.appendChild(createMdiSvg('delete', 16));
    btnTrash.addEventListener('click', async () => {
      if (!confirm(t('galleryDeleteConfirm'))) return;
      try {
        await trashProjectPair(item.projectFileId, item.imageFileId);
        allProjects = allProjects.filter((p) => p.projectFileId !== item.projectFileId);
        renderList(document.getElementById('searchInput').value);
      } catch (err) {
        showToast(err?.message || t('hostSaveError'));
      }
    });

    actions.append(btnEdit, btnDl, btnDrive, btnTrash);
    body.append(title, time, actions);
    card.append(thumb, body);
    grid.appendChild(card);
  }

  root.appendChild(grid);
}

function renderNeedAuth() {
  const root = document.getElementById('content');
  root.textContent = '';
  const box = document.createElement('div');
  box.className = 'empty-state';
  box.appendChild(createMdiSvg('drive', 40));
  const p = document.createElement('p');
  p.textContent = t('galleryNeedAuth');
  const btn = document.createElement('button');
  btn.className = 'btn btn-primary';
  btn.appendChild(createMdiSvg('login', 17));
  const span = document.createElement('span');
  span.textContent = t('btnConnectDrive');
  btn.appendChild(span);
  btn.addEventListener('click', async () => {
    try {
      await ensureTargetFolder(true);
      await updateSettings({ driveEnabled: true });
      await loadProjects();
    } catch (err) {
      if (err?.message === 'MISSING_OAUTH_CLIENT_ID') {
        showToast(t('driveAuthMissingClient'));
      } else {
        showToast(err?.message || t('hostSaveError'));
      }
    }
  });
  box.append(p, btn);
  root.appendChild(box);
}

async function loadProjects() {
  const settings = await getSettings();
  document.getElementById('folderName').textContent = settings.driveFolderName || 'GoodShot';
  if (!settings.driveEnabled) {
    renderNeedAuth();
    return;
  }
  try {
    const folder = await ensureTargetFolder(false);
    document.getElementById('folderName').textContent = folder.folderName;
    if (folder.recreated) showToast(t('driveFolderTrashed'));
    allProjects = await listProjects(folder.folderId);
    renderList(document.getElementById('searchInput').value);
  } catch (err) {
    console.error('Failed to load gallery:', err);
    renderNeedAuth();
  }
}

async function init() {
  hydrateMdiIcons();
  const settings = await getSettings();
  applyTheme(settings.theme);
  const translator = createTranslator(settings.locale);
  t = translator.t;
  applyTranslations(t);

  document.getElementById('searchInput').addEventListener('input', (e) => {
    renderList(e.target.value);
  });
  document.getElementById('btnRefresh').addEventListener('click', loadProjects);
  document.getElementById('btnNewBlank').addEventListener('click', async () => {
    const key = await setPendingPayload({ kind: 'blank', title: buildAutoFilename('') });
    chrome.tabs.create({ url: chrome.runtime.getURL(`editor-host/host.html?key=${encodeURIComponent(key)}`) });
  });
  document.getElementById('btnSettings').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  await loadProjects();
}

init();
