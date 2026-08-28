export interface AnalyzerConfig {
  topN: number;
  minPatternPercentage: number;
  maxExamplesPerPattern: number;
}

export const DEFAULT_ANALYZER_CONFIG: AnalyzerConfig = {
  topN: 10,
  minPatternPercentage: 1.0,
  maxExamplesPerPattern: 3,
};

export type Counter = Map<string, number>;

export interface PatternExample {
  file: string;
  line: number;
  name?: string;
}

export interface BandAggregator {
  count: number;
  alignment: Counter;
  fontFace: Counter;
  fontHeight: Counter;
  fontWeight: Counter;
  fontFamily: Counter;
  fontPitch: Counter;
  fontCharset: Counter;
  border: Counter;
  bgMode: Counter;
  bgColor: Counter;
  color: Counter;
  widths: number[];
  heights: Counter;
  xValues: Counter;
  format: Counter;
  editCase: Counter;
  editLimit: Counter;
  htmlValueIsHtml: Counter;
  patternKey: Counter;
  patternExamples: Map<string, PatternExample[]>;
}

export interface GeometryAggregator {
  gaps: number[];
  _lastEnd: Map<string, number>;
}

export interface NamingAggregator {
  prefixes: Counter;
  suffixes: Counter;
}

export interface GlobalAggregator {
  files: number;
  objects: number;
  header: BandAggregator;
  detail: BandAggregator;
  geometry: GeometryAggregator;
  naming: NamingAggregator;
}

export interface ParsedObject {
  kind: 'text' | 'column' | 'column-def';
  band: 'header' | 'detail' | 'unknown';
  props: Map<string, string>;
  lineNumber: number;
  fileName: string;
}

// ── Report types ──────────────────────────────────────────────────────────────

export interface FreqEntry {
  value: string;
  label?: string;
  count: number;
  percentage: number;
}

export interface DistributionReport {
  min: number;
  max: number;
  avg: number;
  p50: number;
  p90: number;
  buckets: Array<{ label: string; count: number; percentage: number }>;
  top: FreqEntry[];
}

export interface PatternEntry {
  id: string;
  props: Record<string, string>;
  count: number;
  percentage: number;
  examples: PatternExample[];
}

export interface BandReport {
  count: number;
  alignment: FreqEntry[];
  font: { face: FreqEntry[]; height: FreqEntry[]; weight: FreqEntry[] };
  border: FreqEntry[];
  background: { mode: FreqEntry[]; color: FreqEntry[] };
  color: FreqEntry[];
  width: DistributionReport;
  height: FreqEntry[];
  format?: FreqEntry[];
  edit?: { case: FreqEntry[]; limit: FreqEntry[] };
  patterns: PatternEntry[];
}

export interface GeometryReport {
  gaps: DistributionReport;
}

export interface NamingReport {
  prefixes: FreqEntry[];
  suffixes: FreqEntry[];
}

export interface OutlierEntry {
  band: 'header' | 'detail';
  property: string;
  value: string;
  count: number;
  percentage: number;
}

export interface CompanyProfile {
  version: 1;
  generatedAt: string;
  source: { files: number; objects: number };
  header: BandReport;
  detail: BandReport;
  geometry: GeometryReport;
  naming: NamingReport;
  outliers: OutlierEntry[];
}
