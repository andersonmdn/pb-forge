import type { Column, ColumnGroup, DWText, DesignerRow } from '../types';
import { recalculate } from './calculator';
import { migrateDocument } from './migration';

export function readProjectFile(
  file: File,
): Promise<{ columns: Column[]; groups: ColumnGroup[]; texts: DWText[]; rows: DesignerRow[] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      try {
        const raw = JSON.parse(reader.result as string) as unknown;
        const doc = migrateDocument(raw);

        resolve({
          columns: recalculate(doc.columns),
          groups: doc.groups,
          texts: doc.texts,
          rows: doc.rows,
        });
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Arquivo inválido.'));
      }
    };

    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    reader.readAsText(file, 'utf-8');
  });
}
