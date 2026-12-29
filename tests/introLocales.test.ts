import { describe, expect, it } from 'vitest';
import { INTRO_TRANSLATIONS } from '../src/intro/locales';
import { TRANSLATIONS, type Locale } from '../src/i18n/locales';

describe('intro page locales', () => {
  const locales: Locale[] = ['zh-Hant', 'en', 'ja', 'ko'];
  const referenceKeys = Object.keys(INTRO_TRANSLATIONS['zh-Hant']) as Array<
    keyof (typeof INTRO_TRANSLATIONS)['zh-Hant']
  >;

  it('provides non-empty strings for all 4 locales in intro.html', () => {
    for (const loc of locales) {
      const dict = INTRO_TRANSLATIONS[loc];
      expect(dict).toBeDefined();
      for (const key of referenceKeys) {
        expect(typeof dict[key]).toBe('string');
        expect(dict[key].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('provides featureTour translation key across all 4 editor locales', () => {
    for (const loc of locales) {
      expect(TRANSLATIONS[loc].featureTour.trim().length).toBeGreaterThan(0);
    }
  });
});
