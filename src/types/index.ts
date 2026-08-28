/** 0=Left 1=Right 2=Center 3=Justify — mapeamento exato do PowerBuilder */
export type PBAlignment = 0 | 1 | 2 | 3;

export interface CalculatorConfig {
  xStart: number;
  widthFactor: number;
  xGap: number;
}

/** Grupo de header: gera um text(band=header) adicional acima dos headers normais. */
export interface ColumnGroup {
  id: string;
  title: string;
  /** IDs das Column abrangidas. Geometria (x, width) é sempre derivada. */
  columnIds: string[];
  /** alignment= do text(band=header) do grupo. Padrão: 2 (Center). */
  alignment: PBAlignment;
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
  version: 1 | 2 | 3;
  columns: {
    name: string;
    header: string;
    maxChars: string;
    mockValue?: string;
    widthMode?: 'auto' | 'custom';
    customWidth?: number;
    customX?: number;
  }[];
  /** Presente apenas em version 3. columnIds contém os names das colunas (não UUIDs). */
  groups?: {
    id: string;
    title: string;
    columnIds: string[];
    alignment?: PBAlignment;
  }[];
}
