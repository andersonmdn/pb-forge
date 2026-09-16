import { describe, it, expect } from 'vitest';
import * as ColOps from '../src/domain/operations/column-ops';
import * as GrpOps from '../src/domain/operations/group-ops';
import * as TxtOps from '../src/domain/operations/text-ops';
import * as RowOps from '../src/domain/operations/row-ops';
import { importFromText } from '../src/lib/dw-column-importer';
import { migrateDocument } from '../src/lib/migration';
import { validateDocument } from '../src/lib/document-validator';
import type { CalculatorConfig } from '../src/types';

const config: CalculatorConfig = { xStart: 73, widthFactor: 47, xGap: 0 };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const isUUID = (s: string) => UUID_RE.test(s);

const SRD_SNIPPET = `
column(band=detail name=col_id alignment=0 x=73 y=8 width=470 height=64)
text(band=header name=col_id_t alignment=2 x=73 y=8 width=470 height=64 text="ID")
column(band=detail name=col_nome alignment=0 x=543 y=8 width=940 height=64)
text(band=header name=col_nome_t alignment=2 x=543 y=8 width=940 height=64 text="Nome")
`;

// ─── Criação de objetos ────────────────────────────────────────────────────

describe('ARCH-005 — criação de objetos', () => {
  it('addColumn gera UUID válido', () => {
    const cols = ColOps.addColumn([], 0, config);
    expect(isUUID(cols[0].id)).toBe(true);
  });

  it('addColumn em chamadas independentes gera IDs distintos', () => {
    const a = ColOps.addColumn([], 0, config)[0];
    const b = ColOps.addColumn([], 0, config)[0];
    expect(a.id).not.toBe(b.id);
  });

  it('addColumnNoHeader gera UUID válido', () => {
    const cols = ColOps.addColumnNoHeader([], 0, config);
    expect(isUUID(cols[0].id)).toBe(true);
  });

  it('addRow gera UUID válido', () => {
    const rows = RowOps.addRow([], 'detail');
    expect(isUUID(rows[0].id)).toBe(true);
  });

  it('addRow em chamadas independentes gera IDs distintos', () => {
    const a = RowOps.addRow([], 'detail')[0];
    const b = RowOps.addRow([], 'detail')[0];
    expect(a.id).not.toBe(b.id);
  });

  it('addText gera UUID válido', () => {
    const texts = TxtOps.addText([], [], [], 'header');
    expect(isUUID(texts[0].id)).toBe(true);
  });

  it('createGroup gera UUID válido', () => {
    const groups = GrpOps.createGroup([], 'Grupo', [], 2);
    expect(isUUID(groups[0].id)).toBe(true);
  });
});

// ─── Duplicação ─────────────────────────────────────────────────────────────

describe('ARCH-005 — duplicação', () => {
  it('clone recebe UUID novo; ID do original permanece intacto', () => {
    const cols = ColOps.addColumn([], 0, config);
    const originalId = cols[0].id;
    const dup = ColOps.duplicateColumn(cols, 0, config);
    expect(dup[0].id).toBe(originalId);
    expect(dup[1].id).not.toBe(originalId);
    expect(isUUID(dup[1].id)).toBe(true);
  });

  it('após duplicação todos os IDs são únicos', () => {
    const cols = ColOps.addColumn([], 0, config);
    const dup = ColOps.duplicateColumn(cols, 0, config);
    const ids = dup.map(c => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('duplicar duas vezes: três IDs distintos', () => {
    const cols = ColOps.addColumn([], 0, config);
    const dup1 = ColOps.duplicateColumn(cols, 0, config);
    const dup2 = ColOps.duplicateColumn(dup1, 1, config);
    const ids = dup2.map(c => c.id);
    expect(new Set(ids).size).toBe(3);
  });
});

// ─── Edição não altera IDs (base para undo/redo) ─────────────────────────────

describe('ARCH-005 — edição preserva IDs (invariante de undo/redo)', () => {
  it('changeColumn: ID preservado', () => {
    const cols = ColOps.addColumn([], 0, config);
    const id = cols[0].id;
    const edited = ColOps.changeColumn(cols, 0, 'header', 'Novo Header', config);
    expect(edited[0].id).toBe(id);
  });

  it('moveColumn: ID preservado', () => {
    const cols = ColOps.addColumn([], 0, config);
    const id = cols[0].id;
    const moved = ColOps.moveColumn(cols, cols[0].id, 200, 50, config);
    expect(moved[0].id).toBe(id);
  });

  it('lockAutoColumns: IDs preservados', () => {
    const cols = ColOps.addColumn([], 0, config);
    const id = cols[0].id;
    const locked = ColOps.lockAutoColumns(cols);
    const found = locked.find(c => c.id === id);
    expect(found).toBeDefined();
  });

  it('snapshot (undo) restaura IDs originais sem gerar novos', () => {
    const initial = ColOps.addColumn([], 0, config);
    const snapshotIds = initial.map(c => c.id);

    // Edição — IDs não mudam
    const edited = ColOps.changeColumn(initial, 0, 'header', 'X', config);
    expect(edited.map(c => c.id)).toEqual(snapshotIds);

    // Undo = restaurar snapshot — IDs são exatamente os mesmos
    expect(initial.map(c => c.id)).toEqual(snapshotIds);
  });

  it('import → edição → snapshot mantém IDs do import', () => {
    const { columns } = importFromText(SRD_SNIPPET);
    const importedIds = columns.map(c => c.id);

    const edited = ColOps.changeColumn(columns, 0, 'header', 'Modificado', config);
    expect(edited.map(c => c.id)).toEqual(importedIds);

    // Restaurar snapshot original → IDs inalterados
    expect(columns.map(c => c.id)).toEqual(importedIds);
  });
});

// ─── Import de SRD/PB ────────────────────────────────────────────────────────

describe('ARCH-005 — import de SRD/PB', () => {
  it('colunas importadas recebem UUIDs válidos', () => {
    const { columns } = importFromText(SRD_SNIPPET);
    columns.forEach(c => expect(isUUID(c.id)).toBe(true));
  });

  it('texts importados recebem UUIDs válidos', () => {
    const srdOrphan = `text(band=header name=titulo_t alignment=2 x=73 y=8 width=400 height=64 text="Título")`;
    const { texts } = importFromText(srdOrphan);
    texts.forEach(t => expect(isUUID(t.id)).toBe(true));
  });

  it('IDs não derivados do name do objeto', () => {
    const { columns } = importFromText(SRD_SNIPPET);
    columns.forEach(c => {
      expect(c.id).not.toContain(c.name);
    });
  });

  it('sem colisão de IDs num único import', () => {
    const { columns, texts } = importFromText(SRD_SNIPPET);
    const ids = [...columns.map(c => c.id), ...texts.map(t => t.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('dois imports do mesmo SRD produzem IDs distintos', () => {
    const r1 = importFromText(SRD_SNIPPET);
    const r2 = importFromText(SRD_SNIPPET);
    const ids1 = new Set(r1.columns.map(c => c.id));
    r2.columns.forEach(c => expect(ids1.has(c.id)).toBe(false));
  });
});

// ─── Import de projeto JSON (migrateDocument) ────────────────────────────────

describe('ARCH-005 — import de projeto (migrateDocument)', () => {
  it('v6 com IDs existentes: todos os IDs preservados exatamente', () => {
    const v6doc = {
      schemaVersion: 6,
      metadata: {},
      canvas: {},
      columns: [
        { id: 'col-uuid-001', name: 'col_id', header: 'ID', maxChars: '10', width: null, x: null },
        { id: 'col-uuid-002', name: 'col_nome', header: 'Nome', maxChars: '30', width: null, x: null },
      ],
      groups: [{ id: 'grp-uuid-001', title: 'Dados', columnIds: ['col-uuid-001', 'col-uuid-002'], alignment: 2 as const }],
      texts: [{ id: 'txt-uuid-001', name: 'st_titulo_t', text: 'Título', band: 'header' as const, x: 73, y: 8, width: 400, height: 64 }],
      rows: [{ id: 'row-uuid-001', band: 'detail' as const, y: 8, height: 64 }],
    };
    const result = migrateDocument(v6doc);
    expect(result.columns[0].id).toBe('col-uuid-001');
    expect(result.columns[1].id).toBe('col-uuid-002');
    expect(result.groups[0].id).toBe('grp-uuid-001');
    expect(result.texts[0].id).toBe('txt-uuid-001');
    expect(result.rows[0].id).toBe('row-uuid-001');
  });

  it('v5 sem IDs em colunas: gera UUIDs e remapeia group.columnIds', () => {
    const v5doc = {
      version: 5,
      columns: [
        { name: 'col_a', header: 'A', maxChars: '5' },
        { name: 'col_b', header: 'B', maxChars: '10' },
      ],
      groups: [{ id: 'grp-1', title: 'G', columnIds: ['col_a', 'col_b'], alignment: 2 }],
      texts: [],
      rows: [],
    };
    const result = migrateDocument(v5doc);
    result.columns.forEach(c => expect(isUUID(c.id)).toBe(true));
    const colIds = result.columns.map(c => c.id);
    result.groups[0].columnIds.forEach(id => expect(colIds).toContain(id));
    expect(result.groups[0].columnIds).toHaveLength(2);
  });

  it('v5 → v6 → re-carregado como v6: IDs inalterados (idempotência)', () => {
    const v5doc = {
      version: 5,
      columns: [{ name: 'col_x', header: 'X', maxChars: '5' }],
      groups: [],
      texts: [],
      rows: [],
    };
    const first = migrateDocument(v5doc);
    const second = migrateDocument(first);
    expect(second.columns[0].id).toBe(first.columns[0].id);
  });

  it('migration não gera ID duplicado entre columns, texts, groups e rows', () => {
    const v5doc = {
      version: 5,
      columns: [
        { name: 'col_a', header: 'A', maxChars: '5' },
        { name: 'col_b', header: 'B', maxChars: '10' },
      ],
      groups: [{ id: 'grp-shared', title: 'G', columnIds: ['col_a'], alignment: 2 }],
      texts: [{ id: 'txt-shared', name: 'st_t', text: 'T', band: 'header', x: 73, y: 8, width: 300, height: 64 }],
      rows: [{ id: 'row-shared', band: 'detail', y: 8, height: 64 }],
    };
    const result = migrateDocument(v5doc);
    const issues = validateDocument(result);
    const dupIssues = issues.filter(i => i.code === 'DUPLICATE_ID');
    expect(dupIssues).toHaveLength(0);
  });
});
