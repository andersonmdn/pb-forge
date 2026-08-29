import type { Column, ColumnGroup, DWText, DesignerRow } from '../types';

export async function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
  } else {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
}

export function downloadAsText(text: string, filename: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportProject(
  columns: Column[],
  groups: ColumnGroup[],
  texts: DWText[] = [],
  rows: DesignerRow[] = [],
): void {
  const data = {
    version: 5,
    columns: columns.map(({
      name, header, maxChars, mockValue, widthMode, customWidth, customX, customY, customHeight,
      headerCustomX, headerCustomY, headerCustomWidth, headerCustomHeight, hasHeader,
    }) => ({
      name,
      header,
      maxChars,
      ...(mockValue !== undefined ? { mockValue } : {}),
      ...(widthMode !== undefined ? { widthMode } : {}),
      ...(customWidth !== undefined ? { customWidth } : {}),
      ...(customX !== undefined ? { customX } : {}),
      ...(customY !== undefined ? { customY } : {}),
      ...(customHeight !== undefined ? { customHeight } : {}),
      ...(headerCustomX !== undefined ? { headerCustomX } : {}),
      ...(headerCustomY !== undefined ? { headerCustomY } : {}),
      ...(headerCustomWidth !== undefined ? { headerCustomWidth } : {}),
      ...(headerCustomHeight !== undefined ? { headerCustomHeight } : {}),
      ...(hasHeader === false ? { hasHeader: false } : {}),
    })),
    groups: groups.map(g => ({
      id: g.id,
      title: g.title,
      // columnIds no export = names das colunas (não UUIDs) para round-trip correto
      columnIds: g.columnIds
        .map(id => columns.find(c => c.id === id)?.name)
        .filter((n): n is string => !!n),
      alignment: g.alignment,
      ...(g.customX !== undefined ? { customX: g.customX } : {}),
      ...(g.customY !== undefined ? { customY: g.customY } : {}),
      ...(g.customWidth !== undefined ? { customWidth: g.customWidth } : {}),
      ...(g.customHeight !== undefined ? { customHeight: g.customHeight } : {}),
    })),
    texts,
    rows,
  };
  const json = JSON.stringify(data, null, 2);
  downloadAsText(json, 'projeto.json');
}
