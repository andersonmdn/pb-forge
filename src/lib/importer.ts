import type { Column, ColumnGroup, ProjectFile, PBAlignment } from '../types';
import { recalculate } from './calculator';

export function readProjectFile(file: File): Promise<{ columns: Column[]; groups: ColumnGroup[] }> {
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
          }))
          .filter(g => g.columnIds.length > 0);

        resolve({ columns: recalculate(columns), groups });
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

  if (obj['version'] !== 1 && obj['version'] !== 2 && obj['version'] !== 3) {
    throw new Error(`Versão do arquivo não suportada (versão ${obj['version']}). Esperado: 1, 2 ou 3.`);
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
      ? (c['customWidth'] as number)
      : undefined;
    const customX = typeof c['customX'] === 'number' && c['customX'] >= 0
      ? (c['customX'] as number)
      : undefined;
    return {
      name: c['name'] as string,
      header: c['header'] as string,
      maxChars: c['maxChars'] as string,
      mockValue: typeof c['mockValue'] === 'string' ? c['mockValue'] : undefined,
      widthMode,
      customWidth,
      customX,
    };
  });

  // Valida e extrai grupos (apenas em version 3)
  let groups: ProjectFile['groups'];
  if (obj['version'] === 3 && Array.isArray(obj['groups'])) {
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
      };
    });
  }

  return { version: obj['version'] as 1 | 2 | 3, columns, groups };
}
