/** Version 3: design tokens. */
import { describe, expect, it } from '@jest/globals';

import { Colors, Radius, Spacing } from '@/constants/theme';

describe('theme tokens', () => {
  it('defines every colour for both schemes', () => {
    expect(Object.keys(Colors.dark).sort()).toEqual(Object.keys(Colors.light).sort());
  });

  it('has the status colours in both schemes', () => {
    for (const scheme of [Colors.light, Colors.dark]) {
      for (const k of ['success', 'warning', 'danger', 'rare', 'legendary', 'tagWarm', 'tagCool'] as const) {
        expect(scheme[k]).toMatch(/^#[0-9A-F]{6}$/i);
      }
    }
  });

  it('nests radii: a card holds tiles at its radius minus the compact padding', () => {
    expect(Radius.lg - Spacing.cardCompact).toBe(Radius.sm);
    expect(Radius.xs).toBeLessThan(Radius.sm);
    expect(Radius.xl).toBeGreaterThan(Radius.lg);
  });
});
