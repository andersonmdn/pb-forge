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

    const width = isValid ? calculateWidth(headerText, maxCharsNum, config.widthFactor) : null;
    const x = isValid ? currentX : null;

    if (isValid && width !== null) {
      currentX = currentX + width + config.xGap;
    }

    return { ...col, width, x };
  });
}
