import { EDITOR_BASE_URL } from './storage.js';

export const SHARE_URL = EDITOR_BASE_URL;
// Fill in after Chrome Web Store approval to automatically include the extension install link.
export const EXTENSION_STORE_URL = 'https://chrome.google.com/webstore/detail/eddpokffhnalhenhckmnkljcnnokmflo';

export function getShareText(locale) {
  const extLine = EXTENSION_STORE_URL ? `\n` : '';
  switch (locale) {
    case 'en':
      return (
        'Hello! Sharing a super handy screenshot annotation tool I love — GoodShot!\n' +
        `🌐 Web App: ${SHARE_URL}` +
        (EXTENSION_STORE_URL ? `\n🧩 Chrome Extension: ${EXTENSION_STORE_URL}` : '')
      );
    case 'ja':
      return (
        'こんにちは！とても使いやすい注釈ツール「GoodShot」をシェアします。\n' +
        `🌐 Webアプリ：${SHARE_URL}` +
        (EXTENSION_STORE_URL ? `\n🧩 拡張機能：${EXTENSION_STORE_URL}` : '')
      );
    case 'ko':
      return (
        '안녕하세요! 정말 쓰기 편한 스크린샷 주석 도구 GoodShot을 공유해요.\n' +
        `🌐 웹사이트: ${SHARE_URL}` +
        (EXTENSION_STORE_URL ? `\n🧩 확장 프로그램: ${EXTENSION_STORE_URL}` : '')
      );
    default:
      return (
        'Hello，跟你分享一個很好用的標註畫記工具 GoodShot，超好用的！\n' +
        `🌐 網站連結：${SHARE_URL}` +
        (EXTENSION_STORE_URL ? `\n🧩 擴充功能連結：${EXTENSION_STORE_URL}` : extLine)
      );
  }
}

/**
 * Share GoodShot recommendation via native Web Share API, falling back to clipboard copy.
 * Returns: 'shared' | 'copied' | 'cancelled' | 'failed'
 */
export async function shareGoodShot(locale) {
  const fullText = getShareText(locale);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'GoodShot',
        text: fullText
      });
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard copy if share fails on desktop
    }
  }

  try {
    await navigator.clipboard.writeText(fullText);
    return 'copied';
  } catch {
    return 'failed';
  }
}
