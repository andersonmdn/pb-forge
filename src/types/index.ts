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
}

export interface ProjectFile {
  version: 1;
  columns: { name: string; header: string; maxChars: string; mockValue?: string }[];
}
