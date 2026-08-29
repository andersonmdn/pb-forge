import type { Column, CalculatorConfig } from '../types';

export function recalculateXPositions(columns: Column[], gap: number = 0): Column[] {
  let currentX: number | null = null;

  return columns.map(col => {
    if (col.width === null) return col;

    if (currentX === null) {
      currentX = col.x ?? 0;
    }

    const newX = currentX;
    currentX = newX + col.width + gap;

    if (col.widthMode !== 'custom') return col;

    return { ...col, customX: newX };
  });
}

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
    const isCustomMode = col.widthMode === 'custom';
    const hasCustomGeometry = isCustomMode && col.customWidth !== undefined && col.customWidth > 0;
    const isNoHeader = col.hasHeader === false;
    const hasMaxChars = !isNaN(maxCharsNum) && maxCharsNum > 0;

    const isValid = hasCustomGeometry || (isNoHeader ? hasMaxChars : headerText.length > 0);

    let width: number | null = null;
    if (isValid) {
      if (hasCustomGeometry) {
        width = col.customWidth!;
      } else if (isNoHeader) {
        width = maxCharsNum * config.widthFactor;
      } else {
        const effectiveMax = hasMaxChars ? maxCharsNum : 0;
        width = calculateWidth(headerText, effectiveMax, config.widthFactor);
      }
    }

    const hasCustomX = isCustomMode && col.customX !== undefined && col.customX >= 0;
    const x = isValid ? (hasCustomX ? col.customX! : currentX) : null;

    if (isValid && width !== null) {
      currentX = hasCustomX ? col.customX! + width + config.xGap : currentX + width + config.xGap;
    }

    return { ...col, width, x };
  });
}
