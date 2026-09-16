/** 0=Left 1=Right 2=Center 3=Justify — mapeamento exato do PowerBuilder */
export type PBAlignment = 0 | 1 | 2 | 3;

/** Tipo de seleção no Designer Canvas. */
export type SelectionType = 'column' | 'group' | 'text' | 'row';

export interface CalculatorConfig {
  xStart: number;
  widthFactor: number;
  xGap: number;
}

/** Grupo de header: gera um text(band=header) adicional acima dos headers normais. */
export interface ColumnGroup {
  id: string;
  title: string;
  /** IDs das Column abrangidas. Geometria (x, width) é sempre derivada quando não explicitada. */
  columnIds: string[];
  /** alignment= do text(band=header) do grupo. Padrão: 2 (Center). */
  alignment: PBAlignment;
  /** X explícito (PBU). Se ausente, deriva dos membros via computeGroupGeometry. */
  customX?: number;
  /** Y no band header (PBU). Padrão: DW_OBJ_Y (8). */
  customY?: number;
  /** Width explícito (PBU). Se ausente, deriva dos membros. */
  customWidth?: number;
  /** Height (PBU). Padrão: DW_OBJ_HEIGHT (64). */
  customHeight?: number;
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
  /** Y no band detail (PBU). Padrão: DW_OBJ_Y (8). */
  customY?: number;
  /** Height do objeto detail (PBU). Padrão: DW_OBJ_HEIGHT (64). */
  customHeight?: number;
  /** X independente do text(band=header) desta coluna (PBU). Se ausente, herda do detail X. */
  headerCustomX?: number;
  /** Y independente do text(band=header) desta coluna (PBU). Se ausente, usa Y padrão da band. */
  headerCustomY?: number;
  /** Width independente do text(band=header) (PBU). Se ausente, herda da largura da coluna. */
  headerCustomWidth?: number;
  /** Height independente do text(band=header) (PBU). Se ausente, usa DW_OBJ_HEIGHT. */
  headerCustomHeight?: number;
  /** Se false, a column não possui text(band=header). undefined = tem header (retrocompatível). */
  hasHeader?: boolean;
  /** ID da DesignerRow que rege Y/Height do objeto detail. undefined = posicionamento livre. */
  detailRowId?: string;
  /** ID da DesignerRow que rege Y/Height do text(band=header). undefined = posicionamento livre. */
  headerRowId?: string;
}

/** Text autônomo — não vinculado a nenhuma Column. Gera text(band=header|detail ...). */
export interface DWText {
  id: string;
  /** Nome do objeto PB (ex: "st_titulo_t"). */
  name: string;
  /** Texto exibido. */
  text: string;
  band: 'header' | 'detail';
  x: number;     // PBU
  y: number;     // PBU
  width: number; // PBU
  height: number; // PBU
  alignment?: PBAlignment;
  /** ID da DesignerRow que rege Y/Height deste texto. undefined = posicionamento livre. */
  rowId?: string;
}

/** Região visual horizontal numa band — nunca gera código PB. Só existe no Designer. */
export interface DesignerRow {
  id: string;
  band: 'header' | 'detail';
  y: number;      // PBU — borda superior
  height: number; // PBU — altura da região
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
  /** Texts autônomos extraídos: text(band=detail) e text(band=header) sem column correspondente. */
  texts: DWText[];
  summary: ImportSummary;
}

/**
 * Rastreamento de remapeamento de ID usado durante importação/migração.
 * sourceId ausente indica que a fonte não tinha identificador; targetId é sempre um UUID novo.
 */
export type IdRemap = {
  sourceId?: string;
  targetId: string;
};

export interface ProjectFile {
  version: 1 | 2 | 3 | 4 | 5;
  columns: {
    name: string;
    header: string;
    maxChars: string;
    mockValue?: string;
    widthMode?: 'auto' | 'custom';
    customWidth?: number;
    customX?: number;
    customY?: number;
    customHeight?: number;
    headerCustomX?: number;
    headerCustomY?: number;
    headerCustomWidth?: number;
    headerCustomHeight?: number;
    hasHeader?: boolean;
  }[];
  /** Presente apenas em version 3+. columnIds contém os names das colunas (não UUIDs). */
  groups?: {
    id: string;
    title: string;
    columnIds: string[];
    alignment?: PBAlignment;
    customX?: number;
    customY?: number;
    customWidth?: number;
    customHeight?: number;
  }[];
  /** Texts autônomos. Presente apenas em version 5+. */
  texts?: {
    id: string;
    name: string;
    text: string;
    band: 'header' | 'detail';
    x: number;
    y: number;
    width: number;
    height: number;
    alignment?: PBAlignment;
  }[];
  /** Regiões visuais do Designer. Presente apenas em version 5+. Não gera código PB. */
  rows?: {
    id: string;
    band: 'header' | 'detail';
    y: number;
    height: number;
  }[];
}

// ─── Document Model v1 (schemaVersion = 6) ────────────────────────────────

/** Vínculo slim ao padrão. Ambos os campos obrigatórios quando o binding existe. */
export type StandardBinding = {
  standardId: string;
  standardVersion: number;
};

/** Overrides por propriedade. Genérico agora; evolui para mapeamento tipado. */
export type PropertyOverrides = Record<string, unknown>;

/** Proveniência do documento. Não afeta geração de código PB. */
export type DocumentMetadata = {
  createdAt?: string;
  source?: 'designer' | 'import';
  sourceFormat?: 'srd' | 'pb';
  sourceVersion?: string;
};

/** Propriedades globais do canvas da DataWindow (PBU). */
export type CanvasConfig = {
  width?: number;
  height?: number;
};

/** Column com suporte a standard/overrides. Superset retrocompatível de Column. */
export type ColumnObject = Column & {
  band?: 'detail';
  standard?: StandardBinding;
  overrides?: PropertyOverrides;
};

/** DWText com suporte a standard/overrides. Superset retrocompatível de DWText. */
export type TextObject = DWText & {
  standard?: StandardBinding;
  overrides?: PropertyOverrides;
};

/** ColumnGroup com suporte a standard/overrides. Superset retrocompatível de ColumnGroup. */
export type GroupObject = ColumnGroup & {
  standard?: StandardBinding;
  overrides?: PropertyOverrides;
};

/** Definição de estilo reutilizável. */
export type StyleDefinition = {
  id: string;
  version: number;
  properties: Record<string, unknown>;
};

/** Fonte configurável de padrões (defaults, constraints, naming rules). */
export type StandardDefinition = {
  id: string;
  version: number;
  name: string;
  category: 'column' | 'text' | 'style' | 'group' | 'row';
  enabled: boolean;
  defaults: Record<string, unknown>;
  constraints?: Record<string, unknown>;
  namingRules?: { prefix?: string; suffix?: string; regex?: string };
  mock?: { fixedValue?: string; generator?: string };
};

/** Conjunto pré-configurado de objetos para reuso em escala. */
export type TemplateDefinition = {
  id: string;
  version: number;
  items: Array<Partial<ColumnObject> | Partial<TextObject> | Partial<GroupObject>>;
  layoutRules?: Record<string, unknown>;
};

export type ValidationIssueSeverity = 'error' | 'warning' | 'info';

/** Resultado do motor de validação para um objeto específico. */
export type ValidationIssue = {
  id: string;
  severity: ValidationIssueSeverity;
  code: string;
  objectId?: string;
  message: string;
  fixHint?: string;
};

/**
 * Documento canônico de uma DataWindow. schemaVersion começa em 6 —
 * continuação da sequência de project-io.ts (versões 1–5).
 * Standards pertencem a cada objeto, nunca a um array global no documento.
 *
 * effectiveProperty = override ?? standardDefault ?? systemDefault
 */
export type DataWindowDocument = {
  schemaVersion: number;
  metadata: DocumentMetadata;
  canvas: CanvasConfig;
  rows: DesignerRow[];
  columns: ColumnObject[];
  texts: TextObject[];
  groups: GroupObject[];
};
