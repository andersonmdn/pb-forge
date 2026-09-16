import type { StandardBinding, PropertyOverrides, StandardDefinition } from '../../types';

export type EffectiveProperty<T> = {
  value: T;
  source: 'override' | 'standard' | 'system';
  standardId?: string;
  standardVersion?: number;
};

export type DWObject = {
  standard?: StandardBinding;
  overrides?: PropertyOverrides;
};

export type SystemDefaults = Record<string, unknown>;

export interface StandardRegistry {
  resolve(id: string, version: number): StandardDefinition | undefined;
}

export const COLUMN_SYSTEM_DEFAULTS: SystemDefaults = {
  'detail.alignment': 0,
  'header.alignment': 2,
  'widthMode': 'auto',
};

export const TEXT_SYSTEM_DEFAULTS: SystemDefaults = {
  'alignment': 0,
};

/**
 * Resolve o valor efetivo de uma propriedade seguindo a cadeia:
 *   override ?? standardDefault ?? systemDefault
 *
 * Função pura — sem efeitos colaterais e sem acesso ao browser.
 */
export function resolveEffective<T>(
  object: DWObject,
  key: string,
  registry: StandardRegistry,
  systemDefaults: SystemDefaults,
): EffectiveProperty<T> {
  if (object.overrides !== undefined && key in object.overrides) {
    return {
      value: object.overrides[key] as T,
      source: 'override',
    };
  }

  if (object.standard !== undefined) {
    const std = registry.resolve(object.standard.standardId, object.standard.standardVersion);
    if (std !== undefined && key in std.defaults) {
      return {
        value: std.defaults[key] as T,
        source: 'standard',
        standardId: std.id,
        standardVersion: std.version,
      };
    }
  }

  return {
    value: systemDefaults[key] as T,
    source: 'system',
  };
}
