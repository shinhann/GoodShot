import { describe, expect, it } from 'vitest';
import { getAvailableIcons, renderIcon } from '../src/ui/icons';

describe('GoodShot Step 1 smoke tests', () => {
  it('provides all local Material Design SVG icons for offline rendering', () => {
    const names = getAvailableIcons();
    expect(names.length).toBeGreaterThanOrEqual(20);
    for (const name of names) {
      const svg = renderIcon(name);
      expect(svg).toContain('<svg viewBox="0 0 24 24">');
      expect(svg).toContain('<path d="');
    }
  });
});
