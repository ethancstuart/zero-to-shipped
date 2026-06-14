import { describe, it, expect } from 'vitest';
import { canAccessModule, isFreeTier, isPremiumTier } from '@/lib/content/tiers';

describe('canAccessModule', () => {
  it('free users can access all published modules during public launch', () => {
    for (let i = 1; i <= 16; i++) {
      expect(canAccessModule(i)).toBe(true);
    }
  });

  it('module 17 is outside the published launch curriculum', () => {
    expect(canAccessModule(17)).toBe(false);
  });

  it('edge case: module 0 is not accessible', () => {
    expect(canAccessModule(0)).toBe(false);
  });

  it('edge case: module 17 is not a launch tier', () => {
    expect(isFreeTier(17)).toBe(false);
    expect(isPremiumTier(17)).toBe(false);
  });
});
