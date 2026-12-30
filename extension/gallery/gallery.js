import {
  downloadDriveFileBlob,
  ensureTargetFolder,
  listProjects,
  renameProjectPair,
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
let currentFolderId = '';
let viewMode = 'grid';
let sortMode = 'newest';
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

async function copyImageToClipboard(item) {
  if (!item.imageFileId) return;
  try {
    const blob = await downloadDriveFileBlob(item.imageFileId);
    let pngBlob = blob;
    if (blob.type !== 'image/png') {
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    }
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
    showToast(t('galleryCopiedImg'));
  } catch (err) {
    console.warn('Copy image failed:', err);
    showToast(t('galleryCopyFailed'));
  }
}

async function downloadItemImage(item) {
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
}

async function handleRenameItem(item) {
  const next = prompt(t('hostRenamePrompt'), item.baseName);
  if (next === null) return;
  const trimmed = next.trim();
  if (!trimmed || trimmed === item.baseName) return;
  try {
    await renameProjectPair({
      baseName: trimmed,
      projectFileId: item.projectFileId,
      imageFileId: item.imageFileId
    });
    item.baseName = trimmed;
    renderList(document.getElementById('searchInput').value);
    showToast(t('galleryRenamed'));
  } catch (err) {
    showToast(err?.message || t('hostSaveError'));
  }
}

async function handleTrashItem(item) {
  if (!confirm(t('galleryDeleteConfirm'))) return;
  try {
    await trashProjectPair(item.projectFileId, item.imageFileId);
    allProjects = allProjects.filter((p) => p.projectFileId !== item.projectFileId);
    renderList(document.getElementById('searchInput').value);
  } catch (err) {
    showToast(err?.message || t('hostSaveError'));
  }
}

function getFilteredSortedItems(filter = '') {
  const q = filter.trim().toLowerCase();
  const filtered = q
    ? allProjects.filter((p) => p.baseName.toLowerCase().includes(q))
    : [...allProjects];

  filtered.sort((a, b) => {
    if (sortMode === 'oldest') {
      return (a.modifiedTime || '').localeCompare(b.modifiedTime || '');
    }
    if (sortMode === 'nameAsc') {
      return a.baseName.localeCompare(b.baseName);
    }
    if (sortMode === 'nameDesc') {
      return b.baseName.localeCompare(a.baseName);
    }
    // newest (default)
    return (b.modifiedTime || '').localeCompare(a.modifiedTime || '');
  });
  return filtered;
}

function createActionButtons(item, isList) {
  const wrap = document.createElement('div');
  wrap.className = isList ? 'list-actions' : 'item-actions';

  const btnEdit = document.createElement('button');
  if (isList) {
    btnEdit.className = 'btn btn-primary';
    btnEdit.appendChild(createMdiSvg('pencil', 15));
    const editTxt = document.createElement('span');
    editTxt.textContent = t('galleryEditBtn');
    btnEdit.appendChild(editTxt);
  } else {
    btnEdit.className = 'btn btn-icon btn-primary';
    btnEdit.title = t('galleryEditBtn');
    btnEdit.appendChild(createMdiSvg('pencil', 16));
  }
  btnEdit.addEventListener('click', () => openProjectInEditor(item));

  const btnCopy = document.createElement('button');
  btnCopy.className = 'btn btn-icon';
  btnCopy.title = t('galleryCopyImgBtn');
  btnCopy.appendChild(createMdiSvg('copy', 15));
  btnCopy.addEventListener('click', () => copyImageToClipboard(item));

  const btnRename = document.createElement('button');
  btnRename.className = 'btn btn-icon';
  btnRename.title = t('galleryRenameBtn');
  btnRename.appendChild(createMdiSvg('rename', 16));
  btnRename.addEventListener('click', () => handleRenameItem(item));

  const btnDl = document.createElement('button');
  btnDl.className = 'btn btn-icon';
  btnDl.title = t('galleryDownloadBtn');
  btnDl.appendChild(createMdiSvg('download', 16));
  btnDl.addEventListener('click', () => downloadItemImage(item));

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
  btnTrash.addEventListener('click', () => handleTrashItem(item));

  wrap.append(btnEdit, btnCopy, btnRename, btnDl, btnDrive, btnTrash);
  return wrap;
}

function renderList(filter = '') {
  const root = document.getElementById('content');
  const items = getFilteredSortedItems(filter);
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

  if (viewMode === 'list') {
    const list = document.createElement('div');
    list.className = 'list';

    for (const item of items) {
      const row = document.createElement('article');
      row.className = 'list-row';

      const thumb = document.createElement('div');
      thumb.className = 'list-thumb';
      if (item.thumbnailLink) {
        const img = document.createElement('img');
        img.src = item.thumbnailLink;
        img.alt = item.baseName;
        img.loading = 'lazy';
        thumb.appendChild(img);
      } else {
        thumb.appendChild(createMdiSvg('gallery', 22));
      }
      thumb.addEventListener('click', () => openProjectInEditor(item));

      const info = document.createElement('div');
      info.className = 'list-info';
      info.addEventListener('click', () => openProjectInEditor(item));

      const title = document.createElement('div');
      title.className = 'item-title';
      title.textContent = item.baseName;
      title.title = item.baseName;

      const time = document.createElement('div');
      time.className = 'item-time';
      time.textContent = formatDate(item.modifiedTime);

      info.append(title, time);
      row.append(thumb, info, createActionButtons(item, true));
      list.appendChild(row);
    }
    root.appendChild(list);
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

    body.append(title, time, createActionButtons(item, false));
    card.append(thumb, body);
    grid.appendChild(card);
  }

  root.appendChild(grid);
}

function updateViewToggleUI() {
  document.getElementById('btnViewGrid').classList.toggle('active', viewMode === 'grid');
  document.getElementById('btnViewList').classList.toggle('active', viewMode === 'list');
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
  currentFolderId = settings.driveFolderId || '';
  if (!settings.driveEnabled) {
    renderNeedAuth();
    return;
  }
  try {
    const folder = await ensureTargetFolder(false);
    currentFolderId = folder.folderId;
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
  viewMode = settings.galleryView === 'list' ? 'list' : 'grid';
  sortMode = settings.gallerySort || 'newest';
  const translator = createTranslator(settings.locale);
  t = translator.t;
  applyTranslations(t);

  updateViewToggleUI();
  document.getElementById('sortSelect').value = sortMode;

  document.getElementById('searchInput').addEventListener('input', (e) => {
    renderList(e.target.value);
  });
  document.getElementById('sortSelect').addEventListener('change', async (e) => {
    sortMode = e.target.value;
    await updateSettings({ gallerySort: sortMode });
    renderList(document.getElementById('searchInput').value);
  });
  document.getElementById('btnViewGrid').addEventListener('click', async () => {
    viewMode = 'grid';
    updateViewToggleUI();
    await updateSettings({ galleryView: 'grid' });
    renderList(document.getElementById('searchInput').value);
  });
  document.getElementById('btnViewList').addEventListener('click', async () => {
    viewMode = 'list';
    updateViewToggleUI();
    await updateSettings({ galleryView: 'list' });
    renderList(document.getElementById('searchInput').value);
  });
  document.getElementById('btnFolderChip').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
  document.getElementById('btnOpenDriveFolder').addEventListener('click', () => {
    if (currentFolderId) {
      chrome.tabs.create({ url: `https://drive.google.com/drive/folders/${encodeURIComponent(currentFolderId)}` });
    } else {
      chrome.tabs.create({ url: 'https://drive.google.com/drive/my-drive' });
    }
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
