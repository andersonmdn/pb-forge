import { describe, it, expect, beforeEach } from 'vitest';
import {
  resolveStandard,
  listStandards,
  createStandard,
  updateStandard,
  duplicateStandard,
  setStandardEnabled,
  deleteStandard,
  resetRegistry,
  loadRegistry,
} from '../src/domain/standards-registry';
import type { StandardDefinition } from '../src/types';

beforeEach(() => {
  resetRegistry();
});

// ─── resolveStandard ──────────────────────────────────────────────────────────

describe('resolveStandard', () => {
  it('retorna o padrão ativo pelo id', () => {
    const s = resolveStandard('currency-brl');
    expect(s.id).toBe('currency-brl');
    expect(s.enabled).toBe(true);
  });

  it('retorna o padrão quando version é especificada', () => {
    const s = resolveStandard('currency-brl', 1);
    expect(s.version).toBe(1);
  });

  it('lança erro descritivo quando id não existe', () => {
    expect(() => resolveStandard('nao-existe')).toThrow('"nao-existe"');
  });

  it('lança erro descritivo quando version não existe', () => {
    expect(() => resolveStandard('currency-brl', 99)).toThrow('v99');
  });

  it('lança erro quando padrão está desativado', () => {
    setStandardEnabled('currency-brl', false);
    expect(() => resolveStandard('currency-brl')).toThrow('desativado');
  });
});

// ─── listStandards ────────────────────────────────────────────────────────────

describe('listStandards', () => {
  it('sem filtro retorna todos os padrões do catálogo', () => {
    const all = listStandards();
    expect(all.length).toBeGreaterThanOrEqual(3);
  });

  it('filtra por category', () => {
    const columns = listStandards({ category: 'column' });
    expect(columns.every(s => s.category === 'column')).toBe(true);
  });

  it('filtra por enabled=false', () => {
    setStandardEnabled('currency-brl', false);
    const disabled = listStandards({ enabled: false });
    expect(disabled.some(s => s.id === 'currency-brl')).toBe(true);
  });
});

// ─── createStandard ───────────────────────────────────────────────────────────

describe('createStandard', () => {
  it('cria padrão sem alterar código do editor (id gerado automaticamente)', () => {
    const s = createStandard({
      name: 'CPF',
      category: 'column',
      enabled: true,
      defaults: { maxChars: 14 },
      namingRules: { prefix: 'cpf_' },
    });
    expect(s.id).toBeTruthy();
    expect(s.version).toBe(1);
    expect(s.name).toBe('CPF');
    expect(resolveStandard(s.id).id).toBe(s.id);
  });

  it('cria com id explícito e versão 1 se ainda não existia', () => {
    const s = createStandard({ id: 'meu-padrao', name: 'Meu', category: 'text', enabled: true, defaults: {} });
    expect(s.id).toBe('meu-padrao');
    expect(s.version).toBe(1);
  });

  it('incrementa version quando id já existe', () => {
    createStandard({ id: 'x', name: 'X v1', category: 'text', enabled: true, defaults: {} });
    const s2 = createStandard({ id: 'x', name: 'X v2', category: 'text', enabled: true, defaults: {} });
    expect(s2.version).toBe(2);
  });
});

// ─── updateStandard ───────────────────────────────────────────────────────────

describe('updateStandard', () => {
  it('atualiza o campo name da versão mais recente', () => {
    const updated = updateStandard('currency-brl', { name: 'BRL Atualizado' });
    expect(updated.name).toBe('BRL Atualizado');
    expect(resolveStandard('currency-brl').name).toBe('BRL Atualizado');
  });

  it('lança erro quando id não existe', () => {
    expect(() => updateStandard('inexistente', { name: 'X' })).toThrow('"inexistente"');
  });
});

// ─── duplicateStandard ────────────────────────────────────────────────────────

describe('duplicateStandard', () => {
  it('cria novo padrão com id diferente e nome "(cópia)"', () => {
    const copy = duplicateStandard('currency-brl');
    expect(copy.id).not.toBe('currency-brl');
    expect(copy.name).toContain('(cópia)');
    expect(copy.version).toBe(1);
    expect(copy.defaults).toEqual(resolveStandard('currency-brl').defaults);
  });

  it('lança erro quando id de origem não existe', () => {
    expect(() => duplicateStandard('inexistente')).toThrow('"inexistente"');
  });
});

// ─── setStandardEnabled ───────────────────────────────────────────────────────

describe('setStandardEnabled', () => {
  it('desativa um padrão', () => {
    setStandardEnabled('currency-brl', false);
    expect(listStandards({ enabled: false }).some(s => s.id === 'currency-brl')).toBe(true);
  });

  it('reativa um padrão desativado', () => {
    setStandardEnabled('currency-brl', false);
    setStandardEnabled('currency-brl', true);
    expect(() => resolveStandard('currency-brl')).not.toThrow();
  });
});

// ─── deleteStandard ───────────────────────────────────────────────────────────

describe('deleteStandard — strategy: block', () => {
  it('lança erro quando padrão está em uso', () => {
    expect(() => deleteStandard('currency-brl', ['currency-brl'], 'block')).toThrow('em uso');
  });

  it('remove quando padrão não está em uso', () => {
    deleteStandard('currency-brl', [], 'block');
    expect(() => resolveStandard('currency-brl')).toThrow('"currency-brl"');
  });
});

describe('deleteStandard — strategy: deactivate', () => {
  it('desativa em vez de remover quando em uso', () => {
    deleteStandard('currency-brl', ['currency-brl'], 'deactivate');
    expect(() => resolveStandard('currency-brl')).toThrow('desativado');
    expect(listStandards().some(s => s.id === 'currency-brl')).toBe(true);
  });

  it('remove normalmente quando não está em uso', () => {
    deleteStandard('currency-brl', [], 'deactivate');
    expect(() => resolveStandard('currency-brl')).toThrow('"currency-brl"');
  });
});

describe('deleteStandard — strategy: migrate', () => {
  it('remove mesmo quando padrão está em uso', () => {
    deleteStandard('currency-brl', ['currency-brl'], 'migrate');
    expect(() => resolveStandard('currency-brl')).toThrow('"currency-brl"');
  });
});

// ─── resetRegistry / loadRegistry ────────────────────────────────────────────

describe('resetRegistry', () => {
  it('restaura o catálogo após mutações', () => {
    deleteStandard('currency-brl', [], 'block');
    resetRegistry();
    expect(() => resolveStandard('currency-brl')).not.toThrow();
  });
});

describe('loadRegistry', () => {
  it('substitui o registry com lista arbitrária', () => {
    const custom: StandardDefinition = {
      id: 'custom-a',
      version: 1,
      name: 'Custom A',
      category: 'style',
      enabled: true,
      defaults: {},
    };
    loadRegistry([custom]);
    expect(resolveStandard('custom-a').name).toBe('Custom A');
    expect(listStandards()).toHaveLength(1);
  });
});
