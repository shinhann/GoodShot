// Drive OAuth provider: prefers the installed GoodShot Chrome Extension
// (auto-refreshable chrome.identity token via externally_connectable) and
// falls back seamlessly to Web GIS OAuth with a 1-hour localStorage cache.

export const EXTENSION_ID = 'eddpokffhnalhenhckmnkljcnnokmflo';
export const EXTENSION_STORE_URL = `https://chrome.google.com/webstore/detail/${EXTENSION_ID}`;

// Web Application OAuth Client ID from the "GoodShot Extension" Google Cloud project.
// Authorized JavaScript origin: https://goodshot.shinhann.com
const GOOGLE_WEB_CLIENT_ID = '685342957985-063sv6rdkuos3im9ocm581qpkre3egr5.apps.googleusercontent.com';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const TOKEN_CACHE_KEY = 'goodshot_drive_token_v1';

export type AuthSource = 'extension' | 'web';

export interface AuthTokenResult {
  token: string;
  source: AuthSource;
}

export interface DriveAuthErrorMessages {
  gisLoadErr: string;
  missingClientId: string;
  authCancelled: string;
  authInitErr: string;
}

interface ExtensionResponse {
  ok?: boolean;
  token?: string;
  version?: string;
  error?: string;
}

interface ChromeRuntimeLike {
  lastError?: { message?: string };
  sendMessage?: (
    extensionId: string,
    message: Record<string, unknown>,
    callback: (response?: ExtensionResponse) => void
  ) => void;
}

declare global {
  interface Window {
    chrome?: {
      runtime?: ChromeRuntimeLike;
    };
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

function sendExtensionMessage(
  payload: Record<string, unknown>,
  timeoutMs = 800
): Promise<ExtensionResponse | null> {
  const runtime = window.chrome?.runtime;
  if (!runtime || typeof runtime.sendMessage !== 'function') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (resp: ExtensionResponse | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(resp);
    };
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    try {
      runtime.sendMessage!(EXTENSION_ID, payload, (response) => {
        if (runtime.lastError || !response) {
          finish(null);
          return;
        }
        finish(response);
      });
    } catch {
      finish(null);
    }
  });
}

function isUserCancelledError(message?: string): boolean {
  if (!message) return false;
  return /cancel|denied|did not approve|rejected/i.test(message);
}

export async function detectExtension(): Promise<boolean> {
  const resp = await sendExtensionMessage({ type: 'PING' }, 800);
  return Boolean(resp?.ok);
}

export function loadCachedWebToken(): string {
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

function saveCachedWebToken(token: string, expiresIn?: number | string): void {
  const sec = Number(expiresIn);
  const ttlSec = Number.isFinite(sec) && sec > 120 ? sec - 60 : 3300;
  try {
    localStorage.setItem(TOKEN_CACHE_KEY, JSON.stringify({ token, expiresAt: Date.now() + ttlSec * 1000 }));
  } catch {
    // Ignore storage errors
  }
}

export function clearCachedWebToken(): void {
  try {
    localStorage.removeItem(TOKEN_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function loadGisScript(gisLoadErr: string): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(gisLoadErr));
    document.head.appendChild(s);
  });
}

async function requestWebToken(
  messages: DriveAuthErrorMessages,
  promptMode: '' | 'select_account' = ''
): Promise<string> {
  if (!GOOGLE_WEB_CLIENT_ID || GOOGLE_WEB_CLIENT_ID.startsWith('REPLACE_WITH_')) {
    throw new Error(messages.missingClientId);
  }
  await loadGisScript(messages.gisLoadErr);
  return new Promise((resolve, reject) => {
    const client = window.google?.accounts?.oauth2?.initTokenClient({
      client_id: GOOGLE_WEB_CLIENT_ID,
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.access_token) {
          saveCachedWebToken(resp.access_token, resp.expires_in);
          resolve(resp.access_token);
        } else {
          reject(new Error(resp.error || messages.authCancelled));
        }
      }
    });
    if (!client) {
      reject(new Error(messages.authInitErr));
      return;
    }
    client.requestAccessToken({ prompt: promptMode });
  });
}

export async function getSilentAuth(): Promise<AuthTokenResult | null> {
  const extResp = await sendExtensionMessage({ type: 'GET_DRIVE_TOKEN', interactive: false }, 4000);
  if (extResp?.ok && extResp.token) {
    return { token: extResp.token, source: 'extension' };
  }
  const cachedWeb = loadCachedWebToken();
  if (cachedWeb) {
    return { token: cachedWeb, source: 'web' };
  }
  return null;
}

export async function authorizeInteractive(options: {
  preferExtension: boolean;
  forceAccountPicker?: boolean;
  messages: DriveAuthErrorMessages;
}): Promise<AuthTokenResult> {
  if (options.preferExtension) {
    const extResp = await sendExtensionMessage({ type: 'GET_DRIVE_TOKEN', interactive: true }, 120_000);
    if (extResp?.ok && extResp.token) {
      return { token: extResp.token, source: 'extension' };
    }
    if (extResp && isUserCancelledError(extResp.error)) {
      throw new Error(options.messages.authCancelled);
    }
    // Fall through to Web OAuth if extension auth is unavailable (e.g. Chrome not signed in / unsupported browser)
  }

  const token = await requestWebToken(
    options.messages,
    options.forceAccountPicker ? 'select_account' : ''
  );
  return { token, source: 'web' };
}

export async function refreshActiveToken(current: AuthTokenResult): Promise<AuthTokenResult | null> {
  if (current.source === 'extension') {
    const resp = await sendExtensionMessage(
      { type: 'REFRESH_DRIVE_TOKEN', oldToken: current.token, interactive: false },
      6000
    );
    if (resp?.ok && resp.token) {
      return { token: resp.token, source: 'extension' };
    }
    return null;
  }
  clearCachedWebToken();
  return null;
}
