export interface Column {
  id: string;
  name: string;
  header: string;
  maxChars: string;
  width: number | null;
  x: number | null;
  /** Valor exibido no Preview. Não é exportado para o markup PB. */
  mockValue?: string;
}

export interface ProjectFile {
  version: 1;
  columns: { name: string; header: string; maxChars: string; mockValue?: string }[];
}
