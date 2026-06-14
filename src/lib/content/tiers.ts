// Content tier definitions for the free public launch.
// All published modules are available without a paid tier.

export const FREE_MODULES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16] as const;
export const PREMIUM_MODULES = [] as const;

export function isFreeTier(moduleNumber: number): boolean {
  return moduleNumber >= 1 && moduleNumber <= 16;
}

export function isPremiumTier(moduleNumber?: number): boolean {
  void moduleNumber;
  return false;
}

export function canAccessModule(moduleNumber: number): boolean {
  return isFreeTier(moduleNumber);
}
