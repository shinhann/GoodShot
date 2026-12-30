export function isOAuthConfigured() {
  const manifest = chrome.runtime.getManifest();
  const clientId = manifest?.oauth2?.client_id || '';
  return Boolean(clientId && !clientId.startsWith('REPLACE_WITH_'));
}

export async function getAuthToken(interactive = false) {
  if (!isOAuthConfigured()) {
    throw new Error('MISSING_OAUTH_CLIENT_ID');
  }
  const result = await chrome.identity.getAuthToken({ interactive });
  const token = typeof result === 'string' ? result : result?.token;
  if (!token) {
    throw new Error('NO_TOKEN');
  }
  return token;
}

export async function clearCachedToken(token) {
  if (!token) return;
  await chrome.identity.removeCachedAuthToken({ token });
}

export async function refreshAuthToken(oldToken, interactive = true) {
  await clearCachedToken(oldToken);
  return getAuthToken(interactive);
}

export async function signOutDrive() {
  try {
    const token = await getAuthToken(false);
    await clearCachedToken(token);
    await fetch(`https://accounts.google.com/o/oauth2/revoke?token=${encodeURIComponent(token)}`).catch(() => {});
  } catch {
    // Already signed out or unconfigured
  }
}
