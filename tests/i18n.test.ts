import { describe, expect, it } from 'vitest';
import { createTranslator, detectLocale } from '../src/i18n';
import { getLocaleFonts, LOCALE_FONT_URLS } from '../src/i18n/fonts';
import { TRANSLATIONS, type Locale } from '../src/i18n/locales';

describe('i18n completeness & locale detection', () => {
  const locales: Locale[] = ['zh-Hant', 'en', 'ja', 'ko'];
  const baseKeys = Object.keys(TRANSLATIONS['zh-Hant']).sort();

  it('ensures all 4 locales have identical keys and non-empty translations', () => {
    for (const loc of locales) {
      const keys = Object.keys(TRANSLATIONS[loc]).sort();
      expect(keys).toEqual(baseKeys);
      for (const k of keys) {
        const val = TRANSLATIONS[loc][k as keyof typeof TRANSLATIONS['zh-Hant']];
        expect(val.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('detects browser locales accurately', () => {
    expect(detectLocale('zh-TW')).toBe('zh-Hant');
    expect(detectLocale('zh-HK')).toBe('zh-Hant');
    expect(detectLocale('zh-MO')).toBe('zh-Hant');
    expect(detectLocale('zh-Hant')).toBe('zh-Hant');
    expect(detectLocale('zh-CN')).toBe('en');
    expect(detectLocale('zh-SG')).toBe('en');
    expect(detectLocale('zh-Hans')).toBe('en');
    expect(detectLocale('zh')).toBe('en');
    expect(detectLocale('ja-JP')).toBe('ja');
    expect(detectLocale('ko-KR')).toBe('ko');
    expect(detectLocale('en-US')).toBe('en');
    expect(detectLocale('fr-FR')).toBe('en');
  });

  it('translates keys via createTranslator', () => {
    const tJa = createTranslator('ja');
    const tKo = createTranslator('ko');
    expect(tJa('paperGrid')).toBe('方眼紙');
    expect(tKo('paperGrid')).toBe('모눈종이');
  });

  it('provides cross-platform Google Fonts options and URLs for every locale', () => {
    for (const loc of locales) {
      const fonts = getLocaleFonts(loc);
      expect(fonts.length).toBeGreaterThanOrEqual(4);
      expect(LOCALE_FONT_URLS[loc]).toContain('https://fonts.googleapis.com/css2?');
      for (const f of fonts) {
        expect(f.label.length).toBeGreaterThan(0);
        expect(f.value.length).toBeGreaterThan(0);
      }
    }
    const zhFonts = getLocaleFonts('zh-Hant');
    expect(zhFonts.some((f) => f.value.includes('Bpmf Iansui'))).toBe(true);
    expect(LOCALE_FONT_URLS['zh-Hant']).toContain('Bpmf+Iansui');
  });
});
