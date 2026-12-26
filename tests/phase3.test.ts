import { describe, expect, it } from 'vitest';
import { isScreenCaptureSupported } from '../src/core/ScreenCapture';
import { TRANSLATIONS } from '../src/i18n/locales';

describe('Phase 3 ScreenCapture & i18n', () => {
  it('detects screen capture availability safely in non-browser environment', () => {
    expect(typeof isScreenCaptureSupported()).toBe('boolean');
  });

  it('includes all Phase 3 keys across all 4 locales', () => {
    const requiredKeys = [
      'screenCaptureTitle',
      'sizeSmall',
      'sizeMedium',
      'sizeLarge',
      'startUpload',
      'startCapture',
      'mobShare',
      'mobToolHint'
    ] as const;
    for (const locale of ['zh-Hant', 'en', 'ja', 'ko'] as const) {
      for (const key of requiredKeys) {
        expect(TRANSLATIONS[locale][key]).toBeTruthy();
      }
    }
  });
});
