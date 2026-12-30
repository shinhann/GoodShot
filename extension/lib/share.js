import { EDITOR_BASE_URL } from './storage.js';

export const SHARE_URL = EDITOR_BASE_URL;

export function getShareText(locale) {
  switch (locale) {
    case 'en':
      return 'I recommend GoodShot — a fast, free, privacy-first screenshot annotator and scratchpad! Arrows, sticky notes, mosaic, spotlight, and optional Google Drive re-editing.';
    case 'ja':
      return 'おすすめの無料スクリーンショット注釈ツール「GoodShot」です。矢印・付箋・モザイク・スポットライトをサッと追加でき、Google ドライブで再編集もできます。';
    case 'ko':
      return '빠르고 무료인 스크린샷 주석 도구 GoodShot을 추천해요! 화살표, 스티커 메모, 모자이크, 스포트라이트와 Google 드라이브 재편집을 지원합니다.';
    default:
      return '推薦你試試 GoodShot！免費、不追蹤、一鍵截圖就能拉箭頭、加便利貼、打馬賽克、聚光燈，還能選填同步到 Google 雲端硬碟隨時重複編輯。';
  }
}

/**
 * Share GoodShot recommendation via native Web Share API, falling back to clipboard copy.
 * Returns: 'shared' | 'copied' | 'cancelled' | 'failed'
 */
export async function shareGoodShot(locale) {
  const text = getShareText(locale);
  const fullText = `${text}\n${SHARE_URL}`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'GoodShot',
        text,
        url: SHARE_URL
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
