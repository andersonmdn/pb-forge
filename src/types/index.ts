/** 0=Left 1=Right 2=Center 3=Justify — mapeamento exato do PowerBuilder */
export type PBAlignment = 0 | 1 | 2 | 3;

export interface CalculatorConfig {
  xStart: number;
  widthFactor: number;
  xGap: number;
}

export interface Column {
  id: string;
  name: string;
  header: string;
  maxChars: string;
  width: number | null;
  x: number | null;
  /** Valor exibido no Preview. Não é exportado para o markup PB. */
  mockValue?: string;
  /** alignment= do text(band=header). Padrão PB: 2 (Center). */
  textAlignment?: PBAlignment;
  /** alignment= do column(band=detail). Padrão PB: 0 (Left). */
  columnAlignment?: PBAlignment;
  /** Modo de largura. undefined tratado como 'auto' para compatibilidade retroativa. */
  widthMode?: 'auto' | 'custom';
  /** Largura em PBU definida manualmente. Relevante somente quando widthMode === 'custom'. */
  customWidth?: number;
  /** Posição X em PBU definida manualmente. Relevante somente quando widthMode === 'custom'. */
  customX?: number;
}

export interface ImportSummary {
  totalColumns: number;
  totalHeaders: number;
  totalAssociated: number;
  columnsWithoutHeader: number;
  headersWithoutColumn: number;
  maxStrategy: 'empty' | 'calculated';
  /** Colunas cujo MAX foi preenchido a partir do type= da definição da DataWindow. */
  columnsWithTypeMax: number;
}

export interface ImportResult {
  columns: Column[];
  summary: ImportSummary;
}

export interface ProjectFile {
  version: 1 | 2;
  columns: {
    name: string;
    header: string;
    maxChars: string;
    mockValue?: string;
    widthMode?: 'auto' | 'custom';
    customWidth?: number;
    customX?: number;
  }[];
}
