import type { Column, ImportResult, ImportSummary, PBAlignment } from '../types';
import { parseText } from '../analyzer/streaming-parser';
import type { ParsedObject } from '../analyzer/types';

export interface ImportOptions {
  maxStrategy: 'empty' | 'calculate';
}

const DEFAULT_OPTIONS: ImportOptions = { maxStrategy: 'empty' };

// Tolerância para associação header↔column por X (1 char = 47 PBU)
const X_TOLERANCE = 47;

// widthFactor padrão — usado apenas na reversão do MAX
const DEFAULT_WIDTH_FACTOR = 47;

interface RawDetail {
  name: string;
  x: number;
  width: number;
  columnAlignment: PBAlignment;
}

interface RawHeader {
  text: string;
  x: number;
  width: number;
  textAlignment: PBAlignment;
}

function parsePBAlignment(value: string | undefined): PBAlignment {
  const n = parseInt(value ?? '0', 10);
  if (n === 1 || n === 2 || n === 3) return n;
  return 0;
}

function parseNumProp(props: Map<string, string>, key: string): number | null {
  const v = props.get(key);
  if (v === undefined) return null;
  const n = parseInt(v, 10);
  return isNaN(n) ? null : n;
}

function buildRawDetail(obj: ParsedObject): RawDetail | null {
  const name = obj.props.get('name');
  if (!name) return null;
  const x = parseNumProp(obj.props, 'x');
  const width = parseNumProp(obj.props, 'width');
  if (x === null || width === null || width <= 0) return null;
  return {
    name: name.toLowerCase(),
    x,
    width,
    columnAlignment: parsePBAlignment(obj.props.get('alignment')),
  };
}

function buildRawHeader(obj: ParsedObject): RawHeader | null {
  const text = obj.props.get('text');
  if (text === undefined) return null;
  const x = parseNumProp(obj.props, 'x');
  const width = parseNumProp(obj.props, 'width');
  if (x === null || width === null) return null;
  return {
    text: text.trim(),
    x,
    width,
    textAlignment: parsePBAlignment(obj.props.get('alignment')),
  };
}

interface AssociationResult {
  pairs: Array<{ detail: RawDetail; header: RawHeader | null }>;
  unmatchedHeaders: RawHeader[];
}

function associate(details: RawDetail[], headers: RawHeader[]): AssociationResult {
  const detailsSorted = [...details].sort((a, b) => a.x - b.x);
  const remaining = [...headers];

  const pairs = detailsSorted.map(detail => {
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const dist = Math.abs(remaining[i].x - detail.x);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    if (bestIdx !== -1 && bestDist <= X_TOLERANCE) {
      const [header] = remaining.splice(bestIdx, 1);
      return { detail, header };
    }
    return { detail, header: null };
  });

  return { pairs, unmatchedHeaders: remaining };
}

function tryReverseMax(width: number, headerText: string): string {
  const candidate = width / DEFAULT_WIDTH_FACTOR;
  if (!Number.isInteger(candidate)) return '';
  // Se candidate > header.length, o maxChars foi o fator dominante e podemos recuperá-lo
  if (candidate > headerText.length) return String(candidate);
  return '';
}

/**
 * Infere o valor de MAX a partir do type= de uma definição de coluna DataWindow.
 * Apenas char(N) e varchar(N) produzem um valor confiável.
 * Tipos numéricos (decimal, number, integer, etc.) retornam '' para evitar valores incorretos.
 */
export function inferMaxFromColumnType(type: string): string {
  const m = /^(?:var)?char\((\d+)\)$/i.exec(type.trim());
  if (m) return m[1];
  return '';
}

/**
 * Constrói um mapa name→maxChars a partir dos objetos column-def do SRD.
 * Apenas entradas com MAX inferível (char/varchar) são incluídas.
 */
function buildColumnDefMap(objects: ParsedObject[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const obj of objects) {
    if (obj.kind !== 'column-def') continue;
    const name = obj.props.get('name');
    const type = obj.props.get('type');
    if (!name || !type) continue;
    const max = inferMaxFromColumnType(type);
    if (max) map.set(name.toLowerCase(), max);
  }
  return map;
}

function buildColumn(
  detail: RawDetail,
  header: RawHeader | null,
  opts: ImportOptions,
  defMap: Map<string, string>,
): Column {
  const headerText = header?.text ?? '';

  // Prioridade: 1) type= da definição  2) cálculo reverso da geometria  3) vazio
  let maxChars: string;
  const typeMax = defMap.get(detail.name);
  if (typeMax !== undefined) {
    maxChars = typeMax;
  } else if (opts.maxStrategy === 'calculate') {
    maxChars = tryReverseMax(detail.width, headerText);
  } else {
    maxChars = '';
  }

  const col: Column = {
    id: crypto.randomUUID(),
    name: detail.name,
    header: headerText,
    maxChars,
    width: null,
    x: null,
    widthMode: 'custom',
    customWidth: detail.width,
    customX: detail.x,
    columnAlignment: detail.columnAlignment,
  };

  if (header !== null) {
    col.textAlignment = header.textAlignment;
  }

  return col;
}

function fromObjects(objects: ParsedObject[], opts: ImportOptions): ImportResult {
  const rawDetails: RawDetail[] = [];
  const rawHeaders: RawHeader[] = [];

  for (const obj of objects) {
    if (obj.kind === 'column' && obj.band === 'detail') {
      const d = buildRawDetail(obj);
      if (d) rawDetails.push(d);
    } else if (obj.kind === 'text' && obj.band === 'header') {
      const h = buildRawHeader(obj);
      if (h) rawHeaders.push(h);
    }
  }

  const defMap = buildColumnDefMap(objects);

  const { pairs, unmatchedHeaders } = associate(rawDetails, rawHeaders);
  const columns = pairs.map(({ detail, header }) => buildColumn(detail, header, opts, defMap));
  const totalAssociated = pairs.filter(p => p.header !== null).length;
  const columnsWithTypeMax = columns.filter(c => defMap.has(c.name)).length;

  const summary: ImportSummary = {
    totalColumns: pairs.length,
    totalHeaders: totalAssociated + unmatchedHeaders.length,
    totalAssociated,
    columnsWithoutHeader: pairs.length - totalAssociated,
    headersWithoutColumn: unmatchedHeaders.length,
    maxStrategy: opts.maxStrategy === 'calculate' ? 'calculated' : 'empty',
    columnsWithTypeMax,
  };

  return { columns, summary };
}

export function importFromText(
  text: string,
  opts: ImportOptions = DEFAULT_OPTIONS,
): ImportResult {
  const objects: ParsedObject[] = [];
  parseText(text, 'paste', obj => objects.push(obj));
  return fromObjects(objects, opts);
}

async function readFileAsText(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  // Detecta BOM UTF-16 LE (FF FE) e UTF-16 BE (FE FF) — comum em arquivos .srd
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(buf);
  return new TextDecoder('utf-8').decode(buf);
}

export async function importFromFile(
  file: File,
  opts: ImportOptions = DEFAULT_OPTIONS,
): Promise<ImportResult> {
  const text = await readFileAsText(file);
  return importFromText(text, opts);
}
