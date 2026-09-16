import { describe, it, expect } from 'vitest';
import { resolveEffective, COLUMN_SYSTEM_DEFAULTS, TEXT_SYSTEM_DEFAULTS } from '../src/domain/effective-properties';
import type { DWObject, StandardRegistry } from '../src/domain/effective-properties';
import type { StandardDefinition } from '../src/types';

// ─── Registry stub ────────────────────────────────────────────────────────────

const CURRENCY_STD: StandardDefinition = {
  id: 'currency-brl',
  version: 1,
  name: 'Valor monetário (BRL)',
  category: 'column',
  enabled: true,
  defaults: {
    'detail.alignment': 1,
    'header.alignment': 1,
    maxChars: 15,
  },
};

const TEXT_STD: StandardDefinition = {
  id: 'text-label',
  version: 1,
  name: 'Rótulo de texto',
  category: 'text',
  enabled: true,
  defaults: { alignment: 2 },
};

const STUB_REGISTRY: StandardRegistry = {
  resolve(id, version) {
    if (id === 'currency-brl' && version === 1) return CURRENCY_STD;
    if (id === 'text-label' && version === 1) return TEXT_STD;
    return undefined;
  },
};

const EMPTY_REGISTRY: StandardRegistry = { resolve: () => undefined };

// ─── resolveEffective — nível override ───────────────────────────────────────

describe('resolveEffective — source: override', () => {
  it('retorna o valor do override com source=override', () => {
    const obj: DWObject = { overrides: { 'detail.alignment': 3 } };
    const result = resolveEffective<number>(obj, 'detail.alignment', EMPTY_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(result).toEqual({ value: 3, source: 'override' });
  });

  it('override prevalece sobre standard e system', () => {
    const obj: DWObject = {
      standard: { standardId: 'currency-brl', standardVersion: 1 },
      overrides: { 'detail.alignment': 0 },
    };
    const result = resolveEffective<number>(obj, 'detail.alignment', STUB_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(result.source).toBe('override');
    expect(result.value).toBe(0);
  });

  it('override com valor falsy (0) não é ignorado', () => {
    const obj: DWObject = { overrides: { 'detail.alignment': 0 } };
    const result = resolveEffective<number>(obj, 'detail.alignment', EMPTY_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(result.source).toBe('override');
    expect(result.value).toBe(0);
  });

  it('não inclui standardId/standardVersion quando source=override', () => {
    const obj: DWObject = { overrides: { 'detail.alignment': 1 } };
    const result = resolveEffective<number>(obj, 'detail.alignment', EMPTY_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(result.standardId).toBeUndefined();
    expect(result.standardVersion).toBeUndefined();
  });
});

// ─── resolveEffective — nível standard ───────────────────────────────────────

describe('resolveEffective — source: standard', () => {
  it('retorna valor do standard com standardId e standardVersion', () => {
    const obj: DWObject = { standard: { standardId: 'currency-brl', standardVersion: 1 } };
    const result = resolveEffective<number>(obj, 'detail.alignment', STUB_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(result).toEqual({
      value: 1,
      source: 'standard',
      standardId: 'currency-brl',
      standardVersion: 1,
    });
  });

  it('usa standard para texto quando chave existe no defaults', () => {
    const obj: DWObject = { standard: { standardId: 'text-label', standardVersion: 1 } };
    const result = resolveEffective<number>(obj, 'alignment', STUB_REGISTRY, TEXT_SYSTEM_DEFAULTS);
    expect(result.source).toBe('standard');
    expect(result.value).toBe(2);
    expect(result.standardId).toBe('text-label');
  });

  it('cai para system quando a chave não existe no defaults do standard', () => {
    const obj: DWObject = { standard: { standardId: 'currency-brl', standardVersion: 1 } };
    // 'widthMode' não existe nos defaults do stub CURRENCY_STD
    const result = resolveEffective<string>(obj, 'widthMode', STUB_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(result.source).toBe('system');
    expect(result.value).toBe('auto');
  });

  it('cai para system quando o registry não encontra o standard', () => {
    const obj: DWObject = { standard: { standardId: 'inexistente', standardVersion: 1 } };
    const result = resolveEffective<number>(obj, 'detail.alignment', EMPTY_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(result.source).toBe('system');
  });
});

// ─── resolveEffective — nível system ─────────────────────────────────────────

describe('resolveEffective — source: system', () => {
  it('retorna systemDefault quando não há overrides nem standard', () => {
    const obj: DWObject = {};
    const result = resolveEffective<number>(obj, 'detail.alignment', EMPTY_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(result).toEqual({ value: 0, source: 'system' });
  });

  it('retorna systemDefault para header.alignment (2=Center)', () => {
    const obj: DWObject = {};
    const result = resolveEffective<number>(obj, 'header.alignment', EMPTY_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(result).toEqual({ value: 2, source: 'system' });
  });

  it('não inclui standardId/standardVersion quando source=system', () => {
    const obj: DWObject = {};
    const result = resolveEffective<number>(obj, 'detail.alignment', EMPTY_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(result.standardId).toBeUndefined();
    expect(result.standardVersion).toBeUndefined();
  });

  it('retorna undefined para chave ausente nos systemDefaults', () => {
    const obj: DWObject = {};
    const result = resolveEffective<unknown>(obj, 'chave-inexistente', EMPTY_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(result.source).toBe('system');
    expect(result.value).toBeUndefined();
  });
});

// ─── padrão de "restaurar ao padrão" ─────────────────────────────────────────

describe('restaurar ao padrão', () => {
  it('remover o override e chamar resolveEffective retorna o nível seguinte', () => {
    const withOverride: DWObject = {
      standard: { standardId: 'currency-brl', standardVersion: 1 },
      overrides: { 'detail.alignment': 0 },
    };

    const effBefore = resolveEffective<number>(withOverride, 'detail.alignment', STUB_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(effBefore.source).toBe('override');

    // Simula remoção do override
    const afterRestore: DWObject = {
      standard: { standardId: 'currency-brl', standardVersion: 1 },
      overrides: undefined,
    };
    const effAfter = resolveEffective<number>(afterRestore, 'detail.alignment', STUB_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(effAfter.source).toBe('standard');
    expect(effAfter.value).toBe(1);
  });

  it('sem standard, restaurar ao padrão retorna system', () => {
    const withOverride: DWObject = { overrides: { 'detail.alignment': 3 } };
    const afterRestore: DWObject = {};
    const eff = resolveEffective<number>(afterRestore, 'detail.alignment', EMPTY_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(eff.source).toBe('system');
    expect(eff.value).toBe(0);

    // overrides antes
    const effBefore = resolveEffective<number>(withOverride, 'detail.alignment', EMPTY_REGISTRY, COLUMN_SYSTEM_DEFAULTS);
    expect(effBefore.source).toBe('override');
  });
});
