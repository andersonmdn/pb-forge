import type { Column, CalculatorConfig } from '../types';

export const DEFAULT_CONFIG: CalculatorConfig = {
  xStart: 73,
  widthFactor: 47,
  xGap: 0,
};

function calculateWidth(headerText: string, maxChars: number, widthFactor: number): number {
  return Math.max(headerText.length, maxChars) * widthFactor;
}

export function recalculate(columns: Column[], config: CalculatorConfig = DEFAULT_CONFIG): Column[] {
  let currentX = config.xStart;

  return columns.map(col => {
    const headerText = col.header || '';
    const maxCharsNum = parseInt(col.maxChars, 10);
    const isValid =
      headerText.length > 0 && col.maxChars !== '' && !isNaN(maxCharsNum) && maxCharsNum > 0;

    let width: number | null = null;
    if (isValid) {
      if (col.widthMode === 'custom' && col.customWidth !== undefined && col.customWidth > 0) {
        width = col.customWidth;
      } else {
        width = calculateWidth(headerText, maxCharsNum, config.widthFactor);
      }
    }

    const x = isValid ? currentX : null;

    if (isValid && width !== null) {
      currentX = currentX + width + config.xGap;
    }

    return { ...col, width, x };
  });
}
