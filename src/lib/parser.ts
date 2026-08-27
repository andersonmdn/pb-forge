import type { Column } from '../types';

export function parseColumns(text: string): Column[] {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

  if (lines.length === 0) {
    throw new Error('Cole pelo menos uma coluna.');
  }

  const names: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const name = lines[i];
    if (names.includes(name)) {
      throw new Error(`Nome duplicado: '${name}'.`);
    }
    names.push(name);
  }

  return names.map(name => ({
    id: crypto.randomUUID(),
    name,
    header: '',
    maxChars: '',
    width: null,
    x: null,
  }));
}
