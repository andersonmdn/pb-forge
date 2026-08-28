import type {
  GlobalAggregator,
  BandAggregator,
  BandReport,
  CompanyProfile,
  FreqEntry,
  OutlierEntry,
  AnalyzerConfig,
  Counter,
} from './types';
import { buildDistribution, buildGeometryReport, WIDTH_BUCKETS } from './geometry-analyzer';
import { buildNamingReport } from './naming-analyzer';
import { detectPatterns } from './pattern-detector';

const ALIGNMENT_LABELS: Record<string, string> = {
  '0': 'Left', '1': 'Right', '2': 'Center', '3': 'Justify',
};

function counterToFreq(
  counter: Counter,
  total: number,
  topN: number,
  labelMap?: Record<string, string>,
): FreqEntry[] {
  if (total === 0) return [];
  return [...counter.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([value, count]) => ({
      value,
      label: labelMap?.[value],
      count,
      percentage: parseFloat(((count / total) * 100).toFixed(2)),
    }));
}

function buildBandReport(
  agg: BandAggregator,
  band: 'header' | 'detail',
  config: AnalyzerConfig,
): BandReport {
  const { topN } = config;
  const total = agg.count;

  const report: BandReport = {
    count: total,
    alignment: counterToFreq(agg.alignment, total, topN, ALIGNMENT_LABELS),
    font: {
      face: counterToFreq(agg.fontFace, total, topN),
      height: counterToFreq(agg.fontHeight, total, topN),
      weight: counterToFreq(agg.fontWeight, total, topN),
    },
    border: counterToFreq(agg.border, total, topN),
    background: {
      mode: counterToFreq(agg.bgMode, total, topN),
      color: counterToFreq(agg.bgColor, total, topN),
    },
    color: counterToFreq(agg.color, total, topN),
    width: buildDistribution(agg.widths, WIDTH_BUCKETS, topN),
    height: counterToFreq(agg.heights, total, topN),
    patterns: detectPatterns(agg, band, config),
  };

  if (band === 'detail') {
    report.format = counterToFreq(agg.format, total, topN);
    report.edit = {
      case: counterToFreq(agg.editCase, total, topN),
      limit: counterToFreq(agg.editLimit, total, topN),
    };
  }

  return report;
}

function collectOutliers(
  agg: BandAggregator,
  band: 'header' | 'detail',
  threshold: number,
): OutlierEntry[] {
  const total = agg.count;
  if (total === 0) return [];

  const outliers: OutlierEntry[] = [];
  const checks: Array<{ property: string; counter: Counter }> = [
    { property: 'font.face', counter: agg.fontFace },
    { property: 'font.height', counter: agg.fontHeight },
    { property: 'font.weight', counter: agg.fontWeight },
    { property: 'border', counter: agg.border },
    { property: 'alignment', counter: agg.alignment },
  ];

  for (const { property, counter } of checks) {
    for (const [value, count] of counter.entries()) {
      const pct = (count / total) * 100;
      if (pct < threshold) {
        outliers.push({ band, property, value, count, percentage: parseFloat(pct.toFixed(3)) });
      }
    }
  }

  return outliers.sort((a, b) => b.count - a.count);
}

export function buildProfile(
  agg: GlobalAggregator,
  config: AnalyzerConfig,
): CompanyProfile {
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: { files: agg.files, objects: agg.objects },
    header: buildBandReport(agg.header, 'header', config),
    detail: buildBandReport(agg.detail, 'detail', config),
    geometry: buildGeometryReport(agg.geometry),
    naming: buildNamingReport(agg.naming, config),
    outliers: [
      ...collectOutliers(agg.header, 'header', 1.0),
      ...collectOutliers(agg.detail, 'detail', 1.0),
    ].slice(0, 50),
  };
}

// ── Human-readable text report ────────────────────────────────────────────────

function bar(pct: number, width = 20): string {
  const filled = Math.round((pct / 100) * width);
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}

function pctStr(n: number): string {
  return n.toFixed(1).padStart(5) + '%';
}

function freqSection(title: string, entries: FreqEntry[]): string {
  if (entries.length === 0) return '';
  const lines = [`  ${title}`];
  for (const e of entries.slice(0, 5)) {
    const label = e.label ? `${e.value} (${e.label})` : e.value;
    lines.push(`    ${label.padEnd(20)} ${pctStr(e.percentage)}  ${bar(e.percentage, 16)}`);
  }
  return lines.join('\n');
}

function bandSection(label: string, band: BandReport): string {
  const sections = [
    `── ${label.toUpperCase()} (${band.count.toLocaleString()} objetos)`,
    freqSection('Alignment', band.alignment),
    freqSection('Font Face', band.font.face),
    freqSection('Font Height', band.font.height),
    freqSection('Font Weight', band.font.weight),
    freqSection('Border', band.border),
    freqSection('Background Mode', band.background.mode),
    freqSection('Color', band.color),
    band.format && band.format.length > 0 ? freqSection('Format', band.format) : '',
    band.edit ? freqSection('Edit Case', band.edit.case) : '',
  ].filter(Boolean);

  const distReport = band.width;
  if (distReport.top.length > 0) {
    sections.push(`  Width  (avg ${distReport.avg} | p50 ${distReport.p50} | p90 ${distReport.p90})`);
    for (const b of distReport.buckets) {
      if (b.count > 0) {
        sections.push(`    ${b.label.padEnd(12)} ${pctStr(b.percentage)}  ${bar(b.percentage, 16)}`);
      }
    }
  }

  if (band.patterns.length > 0) {
    sections.push('  Top Patterns');
    for (const p of band.patterns.slice(0, 5)) {
      const props = Object.entries(p.props).map(([k, v]) => `${k}=${v}`).join(', ');
      sections.push(`    #${p.id.split('-')[1]} ${pctStr(p.percentage)}  ${props}`);
    }
  }

  return sections.join('\n');
}

export function buildTextReport(profile: CompanyProfile): string {
  const lines: string[] = [
    '═══════════════════════════════════════════════════',
    '  COMPANY DATAWINDOW PATTERN ANALYSIS',
    '═══════════════════════════════════════════════════',
    '',
    `  Arquivos analisados : ${profile.source.files.toLocaleString()}`,
    `  Objetos encontrados : ${profile.source.objects.toLocaleString()}`,
    `  Gerado em          : ${profile.generatedAt}`,
    '',
    bandSection('Header', profile.header),
    '',
    bandSection('Detail', profile.detail),
    '',
    '── GEOMETRY',
    `  Gap entre colunas  avg ${profile.geometry.gaps.avg} | p50 ${profile.geometry.gaps.p50} | p90 ${profile.geometry.gaps.p90}`,
    ...profile.geometry.gaps.buckets
      .filter(b => b.count > 0)
      .map(b => `    ${b.label.padEnd(12)} ${pctStr(b.percentage)}`),
    '',
    '── NAMING',
    freqSection('Prefixos', profile.naming.prefixes),
    freqSection('Sufixos', profile.naming.suffixes),
    '',
    '── OUTLIERS',
    ...(profile.outliers.length === 0
      ? ['  Nenhum outlier significativo detectado.']
      : profile.outliers.slice(0, 10).map(o =>
          `  [${o.band}] ${o.property}=${o.value}  ${pctStr(o.percentage)}  (${o.count}x)`,
        )),
    '',
    '═══════════════════════════════════════════════════',
  ];

  return lines.join('\n');
}
