import type { Column } from '../types';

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

export function exportProject(columns: Column[]): void {
  const data = {
    version: 2,
    columns: columns.map(({ name, header, maxChars, mockValue, widthMode, customWidth, customX }) => ({
      name,
      header,
      maxChars,
      ...(mockValue !== undefined ? { mockValue } : {}),
      ...(widthMode !== undefined ? { widthMode } : {}),
      ...(customWidth !== undefined ? { customWidth } : {}),
      ...(customX !== undefined ? { customX } : {}),
    })),
  };
  const json = JSON.stringify(data, null, 2);
  downloadAsText(json, 'projeto.json');
}
