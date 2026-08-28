import type { Column, ProjectFile } from '../types';
import { recalculate } from './calculator';

export function readProjectFile(file: File): Promise<Column[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      try {
        const raw = JSON.parse(reader.result as string) as unknown;
        const validated = validateProjectFile(raw);
        const columns: Column[] = validated.columns.map(col => ({
          id: crypto.randomUUID(),
          name: col.name,
          header: col.header,
          maxChars: col.maxChars,
          mockValue: col.mockValue,
          widthMode: col.widthMode,
          customWidth: col.customWidth,
          customX: col.customX,
          width: null,
          x: null,
        }));
        resolve(recalculate(columns));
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

  if (obj['version'] !== 1 && obj['version'] !== 2) {
    throw new Error(`Versão do arquivo não suportada (versão ${obj['version']}). Esperado: 1 ou 2.`);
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

  return { version: obj['version'] as 1 | 2, columns };
}
