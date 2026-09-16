import type { PropertyOverrides } from '../../types';

export function resolveEffectiveProperty<T>(
  key: string,
  overrides: PropertyOverrides | undefined,
  standardDefault: T | undefined,
  systemDefault: T,
): T {
  if (overrides !== undefined && key in overrides) {
    return overrides[key] as T;
  }
  if (standardDefault !== undefined) {
    return standardDefault;
  }
  return systemDefault;
}

export type { EffectiveProperty, DWObject, SystemDefaults, StandardRegistry } from './resolver';
export { resolveEffective, COLUMN_SYSTEM_DEFAULTS, TEXT_SYSTEM_DEFAULTS } from './resolver';
