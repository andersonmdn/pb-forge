import { describe, it, expect } from 'vitest';
import { migrateDocument, CURRENT_SCHEMA_VERSION } from '../src/lib/migration';
import v1 from './fixtures/v1.json';
import v2 from './fixtures/v2.json';
import v3 from './fixtures/v3.json';
import v4 from './fixtures/v4.json';
import v5 from './fixtures/v5.json';

describe('CURRENT_SCHEMA_VERSION', () => {
  it('é 6', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(6);
  });
});

describe('migrateDocument — versão ausente assume v1', () => {
  it('objeto sem campo version é tratado como v1', () => {
    const doc = { columns: [{ name: 'col_x', header: 'X', maxChars: '5' }] };
    const result = migrateDocument(doc);
    expect(result.schemaVersion).toBe(6);
  });
});

describe('migrateDocument — v1 → v6', () => {
  it('migra sem lançar erro', () => {
    expect(() => migrateDocument(v1)).not.toThrow();
  });

  it('schemaVersion é 6', () => {
    expect(migrateDocument(v1).schemaVersion).toBe(6);
  });

  it('preserva todas as colunas', () => {
    const result = migrateDocument(v1);
    expect(result.columns).toHaveLength(2);
  });

  it('preserva name e header de cada coluna', () => {
    const result = migrateDocument(v1);
    expect(result.columns[0].name).toBe('col_id');
    expect(result.columns[0].header).toBe('ID');
    expect(result.columns[1].name).toBe('col_nome');
    expect(result.columns[1].mockValue).toBe('João Silva');
  });

  it('colunas recebem id string não vazio', () => {
    const result = migrateDocument(v1);
    result.columns.forEach(c => {
      expect(typeof c.id).toBe('string');
      expect(c.id.length).toBeGreaterThan(0);
    });
  });

  it('width e x são null (para recalculate posterior)', () => {
    const result = migrateDocument(v1);
    result.columns.forEach(c => {
      expect(c.width).toBeNull();
      expect(c.x).toBeNull();
    });
  });

  it('groups começa vazio', () => {
    expect(migrateDocument(v1).groups).toEqual([]);
  });

  it('texts começa vazio', () => {
    expect(migrateDocument(v1).texts).toEqual([]);
  });

  it('rows começa vazio', () => {
    expect(migrateDocument(v1).rows).toEqual([]);
  });

  it('metadata e canvas existem', () => {
    const result = migrateDocument(v1);
    expect(result.metadata).toBeDefined();
    expect(result.canvas).toBeDefined();
  });
});

describe('migrateDocument — v2 → v6', () => {
  it('migra sem lançar erro', () => {
    expect(() => migrateDocument(v2)).not.toThrow();
  });

  it('preserva customY e customHeight', () => {
    const result = migrateDocument(v2);
    const col = result.columns.find(c => c.name === 'col_id');
    expect(col?.customY).toBe(8);
    expect(col?.customHeight).toBe(64);
  });

  it('preserva hasHeader false', () => {
    const result = migrateDocument(v2);
    const col = result.columns.find(c => c.name === 'col_nome');
    expect(col?.hasHeader).toBe(false);
  });

  it('preserva headerCustomX e headerCustomWidth', () => {
    const result = migrateDocument(v2);
    const col = result.columns.find(c => c.name === 'col_cpf');
    expect(col?.headerCustomX).toBe(150);
    expect(col?.headerCustomWidth).toBe(200);
  });
});

describe('migrateDocument — v3 → v6', () => {
  it('migra sem lançar erro', () => {
    expect(() => migrateDocument(v3)).not.toThrow();
  });

  it('preserva o grupo', () => {
    const result = migrateDocument(v3);
    expect(result.groups).toHaveLength(1);
    expect(result.groups[0].title).toBe('Dados Pessoais');
  });

  it('columnIds do grupo são UUIDs dos membros', () => {
    const result = migrateDocument(v3);
    const colIds = result.columns.map(c => c.id);
    result.groups[0].columnIds.forEach(id => {
      expect(colIds).toContain(id);
    });
  });

  it('grupo referencia exatamente as duas colunas corretas', () => {
    const result = migrateDocument(v3);
    const grp = result.groups[0];
    expect(grp.columnIds).toHaveLength(2);
    const names = grp.columnIds.map(id => result.columns.find(c => c.id === id)?.name);
    expect(names).toContain('col_nome');
    expect(names).toContain('col_cpf');
  });
});

describe('migrateDocument — v4 → v6', () => {
  it('migra sem lançar erro', () => {
    expect(() => migrateDocument(v4)).not.toThrow();
  });

  it('preserva geometria explícita do grupo', () => {
    const result = migrateDocument(v4);
    const grp = result.groups[0];
    expect(grp.customX).toBe(120);
    expect(grp.customWidth).toBe(658);
  });

  it('alignment do grupo preservado', () => {
    expect(migrateDocument(v4).groups[0].alignment).toBe(2);
  });
});

describe('migrateDocument — v5 → v6', () => {
  it('migra sem lançar erro', () => {
    expect(() => migrateDocument(v5)).not.toThrow();
  });

  it('preserva texts', () => {
    const result = migrateDocument(v5);
    expect(result.texts).toHaveLength(1);
    expect(result.texts[0].text).toBe('Relatório de Clientes');
    expect(result.texts[0].band).toBe('header');
  });

  it('preserva rows', () => {
    const result = migrateDocument(v5);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].band).toBe('header');
    expect(result.rows[1].band).toBe('detail');
  });

  it('preserva widthMode e customX da coluna', () => {
    const result = migrateDocument(v5);
    const col = result.columns.find(c => c.name === 'col_id');
    expect(col?.widthMode).toBe('custom');
    expect(col?.customX).toBe(73);
  });

  it('IDs de colunas são únicos', () => {
    const result = migrateDocument(v5);
    const ids = result.columns.map(c => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('migrateDocument — idempotência (v6)', () => {
  it('documento já em v6 não é re-migrado', () => {
    const v6doc = {
      schemaVersion: 6,
      metadata: {},
      canvas: {},
      columns: [{ id: 'stable-uuid-001', name: 'col_id', header: 'ID', maxChars: '10', width: null, x: null }],
      groups: [],
      texts: [],
      rows: [],
    };
    const result = migrateDocument(v6doc);
    expect(result.schemaVersion).toBe(6);
    expect(result.columns[0].id).toBe('stable-uuid-001');
  });

  it('resultado de migração de v5 é re-carregável como v6 sem re-migração', () => {
    const first = migrateDocument(v5);
    const second = migrateDocument(first);
    expect(second.schemaVersion).toBe(6);
    expect(second.columns.map(c => c.id)).toEqual(first.columns.map(c => c.id));
  });
});

describe('migrateDocument — casos de erro', () => {
  it('rejeita versão superior à suportada', () => {
    expect(() => migrateDocument({ schemaVersion: 99, columns: [], groups: [], texts: [], rows: [], metadata: {}, canvas: {} }))
      .toThrow(/não suportada/);
  });

  it('rejeita null', () => {
    expect(() => migrateDocument(null)).toThrow();
  });

  it('rejeita string', () => {
    expect(() => migrateDocument('not-an-object')).toThrow();
  });

  it('rejeita coluna sem name', () => {
    const doc = { version: 1, columns: [{ header: 'X', maxChars: '5' }] };
    expect(() => migrateDocument(doc)).toThrow(/name/);
  });

  it('rejeita coluna sem header', () => {
    const doc = { version: 1, columns: [{ name: 'col_x', maxChars: '5' }] };
    expect(() => migrateDocument(doc)).toThrow(/header/);
  });
});
