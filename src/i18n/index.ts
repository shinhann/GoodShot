import { TRANSLATIONS, type Locale, type TranslationKey } from './locales';

const STORAGE_KEY = 'goodshot_locale';

export function detectLocale(navLang?: string): Locale {
  const lang = (navLang ?? (typeof navigator !== 'undefined' ? navigator.language : 'zh-Hant')).toLowerCase();
  if (lang.startsWith('ja')) return 'ja';
  if (lang.startsWith('ko')) return 'ko';
  if (
    lang.startsWith('zh-hant') ||
    lang.startsWith('zh-tw') ||
    lang.startsWith('zh-hk') ||
    lang.startsWith('zh-mo')
  ) {
    return 'zh-Hant';
  }
  // Simplified Chinese (zh-CN / zh-SG / zh-Hans / bare zh) and all other languages default to English
  return 'en';
}

export function getSavedLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (saved && saved in TRANSLATIONS) return saved;
  } catch {
    // Ignore storage errors
  }
  return detectLocale();
}

export function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Ignore storage errors
  }
}

export function createTranslator(locale: Locale) {
  return (key: TranslationKey): string => TRANSLATIONS[locale][key] ?? TRANSLATIONS['zh-Hant'][key];
}
