import { getAuthToken, refreshAuthToken } from './drive-auth.js';
import { getSettings, updateSettings } from './storage.js';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';

async function driveFetch(url, options = {}, retryOn401 = true, interactive = false) {
  let token = await getAuthToken(interactive);
  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`
    }
  });
  if (res.status === 401 && retryOn401) {
    token = await refreshAuthToken(token, interactive);
    return fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`
      }
    });
  }
  return res;
}

function buildMultipartBody(metadata, contentBlob, contentType) {
  const boundary = `goodshot_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const metaPart = JSON.stringify(metadata);
  const header =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${metaPart}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${contentType}\r\n\r\n`;
  const footer = `\r\n--${boundary}--`;
  return {
    boundary,
    body: new Blob([header, contentBlob, footer], { type: `multipart/related; boundary=${boundary}` })
  };
}

export async function getFolderInfo(folderId, interactive = false) {
  if (!folderId) return null;
  const res = await driveFetch(
    `${DRIVE_API}/files/${encodeURIComponent(folderId)}?fields=id,name,trashed,mimeType`,
    {},
    true,
    interactive
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Drive folder check failed (${res.status})`);
  return res.json();
}

function escapeDriveQueryValue(value) {
  return String(value || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export async function findFolderByName(name, interactive = false) {
  const safeName = (name || '').trim();
  if (!safeName) return null;
  const q = encodeURIComponent(
    `mimeType = 'application/vnd.google-apps.folder' and trashed = false and name = '${escapeDriveQueryValue(safeName)}'`
  );
  const res = await driveFetch(
    `${DRIVE_API}/files?q=${q}&fields=files(id,name)&orderBy=modifiedTime desc&pageSize=1`,
    {},
    true,
    interactive
  );
  if (!res.ok) return null;
  const data = await res.json();
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

export async function createDriveFolder(name = 'GoodShot', interactive = false) {
  const cleanName = name.trim() || 'GoodShot';
  // Check for an existing visible folder with the same name first to avoid duplicates
  const existing = await findFolderByName(cleanName, interactive);
  if (existing) {
    return { ...existing, reused: true };
  }
  const res = await driveFetch(
    `${DRIVE_API}/files?fields=id,name`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: cleanName,
        mimeType: 'application/vnd.google-apps.folder',
        appProperties: { goodshotType: 'folder' }
      })
    },
    true,
    interactive
  );
  if (!res.ok) throw new Error(`Failed to create folder (${res.status})`);
  const created = await res.json();
  return { ...created, reused: false };
}

export async function ensureTargetFolder(interactive = false) {
  const settings = await getSettings();
  let hadPreviousFolder = false;

  if (settings.driveFolderId) {
    const info = await getFolderInfo(settings.driveFolderId, interactive);
    if (info && !info.trashed && info.mimeType === 'application/vnd.google-apps.folder') {
      if (info.name !== settings.driveFolderName) {
        await updateSettings({ driveFolderName: info.name });
      }
      return { folderId: info.id, folderName: info.name, recreated: false };
    }
    hadPreviousFolder = true;
  }

  // 1) Reuse any existing app-created GoodShot folder before creating a new one
  const q = encodeURIComponent(
    "mimeType = 'application/vnd.google-apps.folder' and trashed = false and appProperties has { key='goodshotType' and value='folder' }"
  );
  const searchRes = await driveFetch(
    `${DRIVE_API}/files?q=${q}&fields=files(id,name)&orderBy=modifiedTime desc&pageSize=1`,
    {},
    true,
    interactive
  );
  if (searchRes.ok) {
    const data = await searchRes.json();
    if (data.files && data.files.length > 0) {
      const f = data.files[0];
      await updateSettings({ driveFolderId: f.id, driveFolderName: f.name });
      return { folderId: f.id, folderName: f.name, recreated: false };
    }
  }

  // 2) Fallback: match by exact name 'GoodShot'
  const byName = await findFolderByName('GoodShot', interactive);
  if (byName) {
    await updateSettings({ driveFolderId: byName.id, driveFolderName: byName.name });
    return { folderId: byName.id, folderName: byName.name, recreated: false };
  }

  // 3) Create only if no matching folder exists
  const created = await createDriveFolder('GoodShot', interactive);
  await updateSettings({ driveFolderId: created.id, driveFolderName: created.name });
  return { folderId: created.id, folderName: created.name, recreated: hadPreviousFolder && !created.reused };
}

async function uploadFile({ fileId, name, mimeType, blob, folderId, appProperties, interactive = false }) {
  const metadata = { name, mimeType, appProperties };
  if (!fileId && folderId) {
    metadata.parents = [folderId];
  }
  const { boundary, body } = buildMultipartBody(metadata, blob, mimeType);
  const url = fileId
    ? `${DRIVE_UPLOAD_API}/files/${encodeURIComponent(fileId)}?uploadType=multipart&fields=id,name,modifiedTime,webViewLink`
    : `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,modifiedTime,webViewLink`;
  const res = await driveFetch(
    url,
    {
      method: fileId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body
    },
    true,
    interactive
  );
  if (!res.ok) {
    throw new Error(`Drive upload failed (${res.status})`);
  }
  return res.json();
}

export async function saveProjectPair({
  baseName,
  imageBlob,
  projectJson,
  projectId,
  projectFileId,
  imageFileId,
  interactive = false
}) {
  const { folderId, folderName, recreated } = await ensureTargetFolder(interactive);
  const safeBase = (baseName || 'GoodShot').trim().replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 80) || 'GoodShot';
  const pid = projectId || `gs_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const imageMeta = await uploadFile({
    fileId: imageFileId || null,
    name: `${safeBase}.png`,
    mimeType: imageBlob.type || 'image/png',
    blob: imageBlob,
    folderId,
    appProperties: {
      goodshotType: 'image',
      projectId: pid
    },
    interactive
  });

  const projectBlob = new Blob([JSON.stringify(projectJson)], { type: 'application/json' });
  const projectMeta = await uploadFile({
    fileId: projectFileId || null,
    name: `${safeBase}.goodshot`,
    mimeType: 'application/json',
    blob: projectBlob,
    folderId,
    appProperties: {
      goodshotType: 'project',
      projectId: pid,
      imageFileId: imageMeta.id
    },
    interactive
  });

  return {
    folderId,
    folderName,
    recreated,
    projectId: pid,
    projectFileId: projectMeta.id,
    imageFileId: imageMeta.id,
    modifiedTime: projectMeta.modifiedTime,
    webViewLink: imageMeta.webViewLink
  };
}

export async function renameProjectPair({ baseName, projectFileId, imageFileId }) {
  const safeBase = (baseName || 'GoodShot').trim().replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 80) || 'GoodShot';
  const tasks = [];
  if (projectFileId) {
    tasks.push(
      driveFetch(`${DRIVE_API}/files/${encodeURIComponent(projectFileId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: `${safeBase}.goodshot` })
      })
    );
  }
  if (imageFileId) {
    tasks.push(
      driveFetch(`${DRIVE_API}/files/${encodeURIComponent(imageFileId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: `${safeBase}.png` })
      })
    );
  }
  await Promise.all(tasks);
}

export async function listProjects(folderId) {
  const parts = ["trashed = false", "appProperties has { key='goodshotType' and value='project' }"];
  if (folderId) {
    parts.push(`'${folderId}' in parents`);
  }
  const q = encodeURIComponent(parts.join(' and '));
  const res = await driveFetch(
    `${DRIVE_API}/files?q=${q}&fields=files(id,name,modifiedTime,webViewLink,appProperties)&orderBy=modifiedTime desc&pageSize=60`
  );
  if (!res.ok) throw new Error(`Failed to list projects (${res.status})`);
  const data = await res.json();
  const projectFiles = data.files || [];

  // Fetch matching image metadata (thumbnailLink / webViewLink)
  const imgParts = ["trashed = false", "appProperties has { key='goodshotType' and value='image' }"];
  if (folderId) {
    imgParts.push(`'${folderId}' in parents`);
  }
  const imgQ = encodeURIComponent(imgParts.join(' and '));
  const imgRes = await driveFetch(
    `${DRIVE_API}/files?q=${imgQ}&fields=files(id,name,thumbnailLink,webViewLink,appProperties)&pageSize=100`
  );
  const imageMap = new Map();
  if (imgRes.ok) {
    const imgData = await imgRes.json();
    for (const img of imgData.files || []) {
      imageMap.set(img.id, img);
    }
  }

  return projectFiles.map((p) => {
    const imageFileId = p.appProperties?.imageFileId || '';
    const img = imageMap.get(imageFileId);
    const baseName = p.name.replace(/\.goodshot$/i, '');
    return {
      projectId: p.appProperties?.projectId || p.id,
      projectFileId: p.id,
      imageFileId,
      baseName,
      modifiedTime: p.modifiedTime,
      thumbnailLink: img?.thumbnailLink || '',
      webViewLink: img?.webViewLink || p.webViewLink || ''
    };
  });
}

export async function downloadDriveFileJson(fileId) {
  const res = await driveFetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`);
  if (!res.ok) throw new Error(`Failed to download project (${res.status})`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  // Auto-detect Gzip-compressed .goodshot files (magic header 0x1f 0x8b)
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b && typeof DecompressionStream !== 'undefined') {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const text = await new Response(stream).text();
    return JSON.parse(text);
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function downloadDriveFileBlob(fileId) {
  const res = await driveFetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`);
  if (!res.ok) throw new Error(`Failed to download file (${res.status})`);
  return res.blob();
}

export async function trashProjectPair(projectFileId, imageFileId) {
  const ids = [projectFileId, imageFileId].filter(Boolean);
  await Promise.all(
    ids.map((id) =>
      driveFetch(`${DRIVE_API}/files/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trashed: true })
      })
    )
  );
}
