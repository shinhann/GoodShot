import type { Locale } from './locales';

export interface FontOption {
  label: string;
  value: string;
}

export const LOCALE_FONT_URLS: Record<Locale, string> = {
  'zh-Hant':
    'https://fonts.googleapis.com/css2?family=Bpmf+Iansui&family=Huninn&family=Iansui&family=Noto+Sans+TC:wght@400;700&family=Noto+Serif+TC:wght@400;700&display=swap',
  en: 'https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Fredoka:wght@600;700&family=Inter:wght@400;700&family=Merriweather:wght@700&display=swap',
  ja: 'https://fonts.googleapis.com/css2?family=Klee+One:wght@600&family=Noto+Sans+JP:wght@400;700&family=Noto+Serif+JP:wght@400;700&family=Zen+Maru+Gothic:wght@700&display=swap',
  ko: 'https://fonts.googleapis.com/css2?family=Jua&family=Nanum+Pen+Script&family=Noto+Sans+KR:wght@400;700&family=Noto+Serif+KR:wght@400;700&display=swap'
};

export const LOCALE_FONTS: Record<Locale, FontOption[]> = {
  'zh-Hant': [
    { label: '思源黑體 (Noto Sans TC)', value: '"Noto Sans TC", sans-serif' },
    { label: '芫荽體 (Iansui)', value: '"Iansui", cursive' },
    { label: '注音芫荽 (Bpmf Iansui)', value: '"Bpmf Iansui", cursive' },
    { label: '粉圓體 (Huninn)', value: '"Huninn", sans-serif' },
    { label: '思源宋體 (Noto Serif TC)', value: '"Noto Serif TC", serif' }
  ],
  en: [
    { label: 'Sans (Inter)', value: '"Inter", sans-serif' },
    { label: 'Handwriting (Caveat)', value: '"Caveat", cursive' },
    { label: 'Rounded (Fredoka)', value: '"Fredoka", sans-serif' },
    { label: 'Serif (Merriweather)', value: '"Merriweather", serif' }
  ],
  ja: [
    { label: 'ゴシック (Noto Sans JP)', value: '"Noto Sans JP", sans-serif' },
    { label: '手書き楷書 (Klee One)', value: '"Klee One", cursive' },
    { label: '丸ゴシック (Zen Maru Gothic)', value: '"Zen Maru Gothic", sans-serif' },
    { label: '明朝 (Noto Serif JP)', value: '"Noto Serif JP", serif' }
  ],
  ko: [
    { label: '고딕 (Noto Sans KR)', value: '"Noto Sans KR", sans-serif' },
    { label: '손글씨 (Nanum Pen Script)', value: '"Nanum Pen Script", cursive' },
    { label: '둥근체 (Jua)', value: '"Jua", sans-serif' },
    { label: '명조 (Noto Serif KR)', value: '"Noto Serif KR", serif' }
  ]
};

export function getLocaleFonts(locale: Locale): FontOption[] {
  return LOCALE_FONTS[locale] ?? LOCALE_FONTS['zh-Hant'];
}

export function ensureLocaleFontsLoaded(locale: Locale, onReady: () => void): void {
  if (typeof document === 'undefined') return;
  const selector = `link[data-goodshot-font-locale="${locale}"]`;
  if (!document.head.querySelector(selector)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = LOCALE_FONT_URLS[locale];
    link.dataset.goodshotFontLocale = locale;
    link.addEventListener('load', () => {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(onReady).catch(() => {});
      } else {
        onReady();
      }
    });
    document.head.appendChild(link);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(onReady).catch(() => {});
  }
}

export function loadCanvasFont(fontFamily: string, fontSize: number, onLoaded: () => void): void {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return;
  const weight = fontFamily.includes('Bpmf Iansui') ? 400 : 700;
  document.fonts
    .load(`${weight} ${Math.max(16, fontSize)}px ${fontFamily}`)
    .then(onLoaded)
    .catch(() => {});
}
