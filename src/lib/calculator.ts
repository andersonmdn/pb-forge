import type { Column } from '../types';

const X_START = 73;
const X_GAP = 19;
const WIDTH_FACTOR = 47;

function calculateWidth(headerText: string, maxChars: number): number {
  return Math.max(headerText.length, maxChars) * WIDTH_FACTOR;
}

export function recalculate(columns: Column[]): Column[] {
  let currentX = X_START;

  return columns.map(col => {
    const headerText = col.header || '';
    const maxCharsNum = parseInt(col.maxChars, 10);
    const isValid =
      headerText.length > 0 && col.maxChars !== '' && !isNaN(maxCharsNum) && maxCharsNum > 0;

    const width = isValid ? calculateWidth(headerText, maxCharsNum) : null;
    const x = isValid ? currentX : null;

    if (isValid && width !== null) {
      currentX = currentX + width + X_GAP;
    }

    return { ...col, width, x };
  });
}
