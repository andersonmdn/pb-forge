import type { CalculatorConfig } from '../types';
import { DEFAULT_CONFIG } from './calculator';

const CONFIG_KEY = 'pb-forge-config';

interface SavedConfig {
  version: 1;
  xStart: number;
  widthFactor: number;
  xGap: number;
}

export function saveConfig(config: CalculatorConfig): void {
  const saved: SavedConfig = { version: 1, ...config };
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(saved));
  } catch {
    // localStorage pode estar bloqueado; ignora silenciosamente
  }
}

export function loadConfig(): CalculatorConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw) as unknown;
    if (!isValidSavedConfig(parsed)) return { ...DEFAULT_CONFIG };
    return {
      xStart: parsed.xStart,
      widthFactor: parsed.widthFactor,
      xGap: parsed.xGap,
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

function isValidSavedConfig(value: unknown): value is SavedConfig {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    obj['version'] === 1 &&
    typeof obj['xStart'] === 'number' &&
    typeof obj['widthFactor'] === 'number' &&
    typeof obj['xGap'] === 'number'
  );
}
