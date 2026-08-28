import type { BandAggregator, PatternEntry, AnalyzerConfig } from './types';

// Resolve a fingerprint string back into a labelled props map
function fingerprintToProps(fp: string, band: 'header' | 'detail'): Record<string, string> {
  const parts = fp.split('|');
  const keys =
    band === 'header'
      ? ['alignment', 'font.face', 'font.height', 'font.weight', 'border', 'background.mode']
      : ['alignment', 'font.face', 'font.height', 'font.weight', 'border', 'background.mode', 'format', 'edit.case'];

  const props: Record<string, string> = {};
  for (let i = 0; i < keys.length; i++) {
    if (parts[i] !== '') props[keys[i]] = parts[i];
  }
  return props;
}

export function detectPatterns(
  agg: BandAggregator,
  band: 'header' | 'detail',
  config: AnalyzerConfig,
): PatternEntry[] {
  const total = agg.count;
  if (total === 0) return [];

  const entries = [...agg.patternKey.entries()]
    .map(([fp, count]) => ({ fp, count, percentage: (count / total) * 100 }))
    .filter(e => e.percentage >= config.minPatternPercentage)
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  return entries.map((e, idx) => ({
    id: `${band}-${idx + 1}`,
    props: fingerprintToProps(e.fp, band),
    count: e.count,
    percentage: parseFloat(e.percentage.toFixed(2)),
    examples: agg.patternExamples.get(e.fp) ?? [],
  }));
}
