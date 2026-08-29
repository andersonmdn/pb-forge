import type { Column, ColumnGroup, DWText, DesignerRow, ProjectFile, PBAlignment } from '../types';
import { recalculate } from './calculator';

export function readProjectFile(
  file: File,
): Promise<{ columns: Column[]; groups: ColumnGroup[]; texts: DWText[]; rows: DesignerRow[] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      try {
        const raw = JSON.parse(reader.result as string) as unknown;
        const validated = validateProjectFile(raw);

        // Mapeia name → novo UUID para re-associar grupos
        const nameToNewId = new Map<string, string>();
        const columns: Column[] = validated.columns.map(col => {
          const id = crypto.randomUUID();
          nameToNewId.set(col.name, id);
          return {
            id,
            name: col.name,
            header: col.header,
            maxChars: col.maxChars,
            mockValue: col.mockValue,
            widthMode: col.widthMode,
            customWidth: col.customWidth,
            customX: col.customX,
            customY: col.customY,
            customHeight: col.customHeight,
            headerCustomX: col.headerCustomX,
            headerCustomY: col.headerCustomY,
            headerCustomWidth: col.headerCustomWidth,
            headerCustomHeight: col.headerCustomHeight,
            hasHeader: col.hasHeader,
            width: null,
            x: null,
          };
        });

        const groups: ColumnGroup[] = (validated.groups ?? [])
          .map(g => ({
            id: g.id,
            title: g.title,
            // columnIds no arquivo = names; converte para os novos UUIDs
            columnIds: g.columnIds
              .filter(name => nameToNewId.has(name))
              .map(name => nameToNewId.get(name)!),
            alignment: (g.alignment ?? 2) as PBAlignment,
            customX: g.customX,
            customY: g.customY,
            customWidth: g.customWidth,
            customHeight: g.customHeight,
          }))
          .filter(g => g.columnIds.length > 0);

        const texts: DWText[] = (validated.texts ?? []);
        const rows: DesignerRow[] = (validated.rows ?? []);

        resolve({ columns: recalculate(columns), groups, texts, rows });
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Arquivo inválido.'));
      }
    };

    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    reader.readAsText(file, 'utf-8');
  });
}

function validateProjectFile(value: unknown): ProjectFile {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Arquivo inválido: formato JSON inesperado.');
  }
  const obj = value as Record<string, unknown>;

  const v = obj['version'];
  if (v !== 1 && v !== 2 && v !== 3 && v !== 4 && v !== 5) {
    throw new Error(`Versão do arquivo não suportada (versão ${v}). Esperado: 1, 2, 3, 4 ou 5.`);
  }

  if (!Array.isArray(obj['columns'])) {
    throw new Error('Arquivo inválido: campo "columns" ausente ou inválido.');
  }

  const columns = (obj['columns'] as unknown[]).map((col, i) => {
    if (typeof col !== 'object' || col === null) {
      throw new Error(`Arquivo inválido: coluna ${i + 1} com formato inesperado.`);
    }
    const c = col as Record<string, unknown>;
    if (typeof c['name'] !== 'string' || c['name'].trim() === '') {
      throw new Error(`Arquivo inválido: coluna ${i + 1} sem nome.`);
    }
    if (typeof c['header'] !== 'string') {
      throw new Error(`Arquivo inválido: coluna ${i + 1} sem header.`);
    }
    if (typeof c['maxChars'] !== 'string') {
      throw new Error(`Arquivo inválido: coluna ${i + 1} sem maxChars.`);
    }
    const widthMode = c['widthMode'] === 'auto' || c['widthMode'] === 'custom'
      ? (c['widthMode'] as 'auto' | 'custom')
      : undefined;
    const customWidth = typeof c['customWidth'] === 'number' && c['customWidth'] > 0
      ? (c['customWidth'] as number) : undefined;
    const customX = typeof c['customX'] === 'number' && c['customX'] >= 0
      ? (c['customX'] as number) : undefined;
    const customY = typeof c['customY'] === 'number' && c['customY'] >= 0
      ? (c['customY'] as number) : undefined;
    const customHeight = typeof c['customHeight'] === 'number' && c['customHeight'] > 0
      ? (c['customHeight'] as number) : undefined;
    const headerCustomX = typeof c['headerCustomX'] === 'number' && c['headerCustomX'] >= 0
      ? (c['headerCustomX'] as number) : undefined;
    const headerCustomY = typeof c['headerCustomY'] === 'number' && c['headerCustomY'] >= 0
      ? (c['headerCustomY'] as number) : undefined;
    const headerCustomWidth = typeof c['headerCustomWidth'] === 'number' && c['headerCustomWidth'] > 0
      ? (c['headerCustomWidth'] as number) : undefined;
    const headerCustomHeight = typeof c['headerCustomHeight'] === 'number' && c['headerCustomHeight'] > 0
      ? (c['headerCustomHeight'] as number) : undefined;
    const hasHeader = c['hasHeader'] === false ? false : undefined;
    return {
      name: c['name'] as string,
      header: c['header'] as string,
      maxChars: c['maxChars'] as string,
      mockValue: typeof c['mockValue'] === 'string' ? c['mockValue'] : undefined,
      widthMode,
      customWidth,
      customX,
      customY,
      customHeight,
      headerCustomX,
      headerCustomY,
      headerCustomWidth,
      headerCustomHeight,
      hasHeader,
    };
  });

  // Valida e extrai grupos (version 3+)
  let groups: ProjectFile['groups'];
  if ((v === 3 || v === 4 || v === 5) && Array.isArray(obj['groups'])) {
    groups = (obj['groups'] as unknown[]).map((g, i) => {
      if (typeof g !== 'object' || g === null) {
        throw new Error(`Arquivo inválido: grupo ${i + 1} com formato inesperado.`);
      }
      const gr = g as Record<string, unknown>;
      if (typeof gr['id'] !== 'string') throw new Error(`Arquivo inválido: grupo ${i + 1} sem id.`);
      if (typeof gr['title'] !== 'string') throw new Error(`Arquivo inválido: grupo ${i + 1} sem title.`);
      if (!Array.isArray(gr['columnIds'])) throw new Error(`Arquivo inválido: grupo ${i + 1} sem columnIds.`);
      const alignment = typeof gr['alignment'] === 'number' ? (gr['alignment'] as PBAlignment) : undefined;
      return {
        id: gr['id'] as string,
        title: gr['title'] as string,
        columnIds: (gr['columnIds'] as unknown[]).filter(id => typeof id === 'string') as string[],
        alignment,
        customX: typeof gr['customX'] === 'number' ? gr['customX'] as number : undefined,
        customY: typeof gr['customY'] === 'number' ? gr['customY'] as number : undefined,
        customWidth: typeof gr['customWidth'] === 'number' ? gr['customWidth'] as number : undefined,
        customHeight: typeof gr['customHeight'] === 'number' ? gr['customHeight'] as number : undefined,
      };
    });
  }

  // Valida e extrai texts (version 5+)
  let texts: ProjectFile['texts'];
  if (v === 5 && Array.isArray(obj['texts'])) {
    texts = (obj['texts'] as unknown[]).filter((t): t is DWText => {
      if (typeof t !== 'object' || t === null) return false;
      const tx = t as Record<string, unknown>;
      return (
        typeof tx['id'] === 'string' &&
        typeof tx['name'] === 'string' &&
        typeof tx['text'] === 'string' &&
        (tx['band'] === 'header' || tx['band'] === 'detail') &&
        typeof tx['x'] === 'number' &&
        typeof tx['y'] === 'number' &&
        typeof tx['width'] === 'number' &&
        typeof tx['height'] === 'number'
      );
    }) as ProjectFile['texts'];
  }

  // Valida e extrai rows (version 5+)
  let rows: ProjectFile['rows'];
  if (v === 5 && Array.isArray(obj['rows'])) {
    rows = (obj['rows'] as unknown[]).filter((r): r is DesignerRow => {
      if (typeof r !== 'object' || r === null) return false;
      const rw = r as Record<string, unknown>;
      return (
        typeof rw['id'] === 'string' &&
        (rw['band'] === 'header' || rw['band'] === 'detail') &&
        typeof rw['y'] === 'number' &&
        typeof rw['height'] === 'number'
      );
    }) as ProjectFile['rows'];
  }

  return { version: v as 1 | 2 | 3 | 4 | 5, columns, groups, texts, rows };
}
