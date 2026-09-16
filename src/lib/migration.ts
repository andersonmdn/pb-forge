import type { DataWindowDocument, IdRemap } from '../types';

export const CURRENT_SCHEMA_VERSION = 6;

type Migration = {
  from: number;
  to: number;
  migrate(doc: unknown): unknown;
};

function getVersion(doc: unknown): number {
  if (typeof doc !== 'object' || doc === null) return 1;
  const o = doc as Record<string, unknown>;
  if (typeof o['schemaVersion'] === 'number') return o['schemaVersion'];
  if (typeof o['version'] === 'number') return o['version'];
  return 1;
}

// v1 → v2: campos opcionais de geometria de coluna adicionados; sem mudança estrutural obrigatória
function migrateV1toV2(doc: unknown): unknown {
  return { ...(doc as Record<string, unknown>), version: 2 };
}

// v2 → v3: array groups adicionado
function migrateV2toV3(doc: unknown): unknown {
  const d = doc as Record<string, unknown>;
  return { ...d, version: 3, groups: d['groups'] ?? [] };
}

// v3 → v4: campos opcionais de geometria de grupo adicionados; sem mudança estrutural obrigatória
function migrateV3toV4(doc: unknown): unknown {
  return { ...(doc as Record<string, unknown>), version: 4 };
}

// v4 → v5: arrays texts e rows adicionados
function migrateV4toV5(doc: unknown): unknown {
  const d = doc as Record<string, unknown>;
  return { ...d, version: 5, texts: d['texts'] ?? [], rows: d['rows'] ?? [] };
}

// v5 → v6: converte ProjectFile legado para DataWindowDocument
// - Atribui UUIDs às colunas (v5 identificava colunas por name, não por id)
// - Mapeia groups.columnIds de names para os novos UUIDs via IdRemap[]
// - Renomeia version → schemaVersion; adiciona envelopes metadata e canvas
function resolveId(remaps: IdRemap[], sourceId: string): string | undefined {
  return remaps.find(r => r.sourceId === sourceId)?.targetId;
}

function migrateV5toV6(doc: unknown): unknown {
  const d = doc as Record<string, unknown>;
  const rawCols = Array.isArray(d['columns']) ? (d['columns'] as Record<string, unknown>[]) : [];

  const columnRemaps: IdRemap[] = [];
  const columns = rawCols.map(c => {
    const targetId = crypto.randomUUID();
    columnRemaps.push({ sourceId: typeof c['name'] === 'string' ? c['name'] : undefined, targetId });
    return { ...c, id: targetId, width: null, x: null };
  });

  const rawGroups = Array.isArray(d['groups']) ? (d['groups'] as Record<string, unknown>[]) : [];
  const groups = rawGroups
    .map(g => ({
      ...g,
      alignment: typeof g['alignment'] === 'number' ? g['alignment'] : 2,
      columnIds: (Array.isArray(g['columnIds']) ? (g['columnIds'] as unknown[]) : [])
        .map(n => (typeof n === 'string' ? resolveId(columnRemaps, n) : undefined))
        .filter((id): id is string => id !== undefined),
    }))
    .filter(g => (g.columnIds as string[]).length > 0);

  return {
    schemaVersion: 6,
    metadata: {},
    canvas: {},
    columns,
    groups,
    texts: Array.isArray(d['texts']) ? d['texts'] : [],
    rows: Array.isArray(d['rows']) ? d['rows'] : [],
  };
}

const migrations: Migration[] = [
  { from: 1, to: 2, migrate: migrateV1toV2 },
  { from: 2, to: 3, migrate: migrateV2toV3 },
  { from: 3, to: 4, migrate: migrateV3toV4 },
  { from: 4, to: 5, migrate: migrateV4toV5 },
  { from: 5, to: 6, migrate: migrateV5toV6 },
];

function assertValidDocument(doc: unknown): asserts doc is DataWindowDocument {
  if (typeof doc !== 'object' || doc === null) {
    throw new Error('Documento inválido: formato inesperado após migração.');
  }
  const d = doc as Record<string, unknown>;
  if (!Array.isArray(d['columns'])) {
    throw new Error('Documento inválido: campo "columns" ausente.');
  }
  (d['columns'] as unknown[]).forEach((c, i) => {
    if (typeof c !== 'object' || c === null) throw new Error(`Coluna ${i + 1}: formato inválido.`);
    const col = c as Record<string, unknown>;
    if (typeof col['name'] !== 'string' || col['name'].trim() === '') {
      throw new Error(`Coluna ${i + 1}: campo "name" ausente ou vazio.`);
    }
    if (typeof col['header'] !== 'string') throw new Error(`Coluna ${i + 1}: campo "header" ausente.`);
    if (typeof col['maxChars'] !== 'string') throw new Error(`Coluna ${i + 1}: campo "maxChars" ausente.`);
  });
}

/**
 * Migra um documento JSON bruto para a versão atual (DataWindowDocument v6).
 * Versão ausente → assume v1. Versão já em v6 → retorna sem re-migrar (idempotente).
 */
export function migrateDocument(raw: unknown): DataWindowDocument {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Documento inválido: formato JSON inesperado.');
  }

  const version = getVersion(raw);
  if (version > CURRENT_SCHEMA_VERSION) {
    throw new Error(`Versão ${version} não suportada. Versão máxima: ${CURRENT_SCHEMA_VERSION}.`);
  }

  let doc: unknown = raw;
  let v = version;
  while (v < CURRENT_SCHEMA_VERSION) {
    const step = migrations.find(m => m.from === v);
    if (!step) throw new Error(`Sem migration definida de v${v} para versão posterior.`);
    doc = step.migrate(doc);
    v = step.to;
  }

  assertValidDocument(doc);
  return doc;
}
