export interface Column {
  id: string;
  name: string;
  header: string;
  maxChars: string;
  width: number | null;
  x: number | null;
}

export interface ProjectFile {
  version: 1;
  columns: { name: string; header: string; maxChars: string }[];
}
