export const EDITOR_BASE_URL = 'https://goodshot.shinhann.com';
export const INTRO_URL = `${EDITOR_BASE_URL}/intro.html`;
export const PRIVACY_URL = `${EDITOR_BASE_URL}/privacy.html`;
export const PICKER_URL = `${EDITOR_BASE_URL}/picker.html`;

// Developer-configured Google Picker credentials (never ask end users to type API keys).
// Restrict PICKER_API_KEY in Google Cloud Console to https://goodshot.shinhann.com/* + Google Picker API only.
export const PICKER_API_KEY = 'AIzaSyAayelwBtfrySJqDRtic_Ai5HvdAS0KsH4';
export const PICKER_APP_ID = '685342957985';

export const DEFAULT_SETTINGS = {
  locale: 'auto', // 'auto' | 'zh-Hant' | 'en' | 'ja' | 'ko'
  theme: 'system', // 'system' | 'light' | 'dark'
  driveEnabled: false,
  autoSaveEnabled: false,
  imageQuality: 'smart', // 'smart' (max 1920px) | 'original'
  driveFolderId: '',
  driveFolderName: 'GoodShot',
  galleryView: 'grid', // 'grid' | 'list'
  gallerySort: 'newest', // 'newest' | 'oldest' | 'nameAsc' | 'nameDesc'
  onboardingDone: false
};

export async function getSettings() {
  const result = await chrome.storage.local.get('settings');
  return { ...DEFAULT_SETTINGS, ...(result.settings || {}) };
}

export async function updateSettings(patch) {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await chrome.storage.local.set({ settings: next });
  return next;
}

export async function setPendingPayload(payload) {
  const key = `pending_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  await chrome.storage.session.set({ [key]: payload });
  return key;
}

export async function consumePendingPayload(key) {
  if (!key) return null;
  const result = await chrome.storage.session.get(key);
  const payload = result[key] || null;
  if (payload) {
    await chrome.storage.session.remove(key);
  }
  return payload;
}

export function buildAutoFilename(sourceTitle, prefix = 'GoodShot') {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
  const cleaned = String(sourceTitle || '')
    .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  return cleaned ? `${stamp}_${cleaned}` : `${stamp}_${prefix}`;
}

export function isRestrictedUrl(url) {
  if (!url) return false;
  return (
    url.startsWith('chrome://') ||
    url.startsWith('chrome-extension://') ||
    url.startsWith('edge://') ||
    url.startsWith('about:') ||
    url.startsWith('https://chrome.google.com/webstore') ||
    url.startsWith('https://chromewebstore.google.com')
  );
}

export function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'light' || theme === 'dark') {
    root.setAttribute('data-theme', theme);
  } else {
    root.removeAttribute('data-theme');
  }
}
