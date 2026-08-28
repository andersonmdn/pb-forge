import type { NamingAggregator, NamingReport, FreqEntry } from './types';
import type { AnalyzerConfig } from './types';

function toFreqEntries(
  counter: Map<string, number>,
  total: number,
  topN: number,
  minCount = 3,
): FreqEntry[] {
  return [...counter.entries()]
    .filter(([, count]) => count >= minCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([value, count]) => ({
      value,
      count,
      percentage: parseFloat(((count / total) * 100).toFixed(2)),
    }));
}

export function buildNamingReport(
  agg: NamingAggregator,
  config: AnalyzerConfig,
): NamingReport {
  const totalPrefixes = [...agg.prefixes.values()].reduce((s, v) => s + v, 0);
  const totalSuffixes = [...agg.suffixes.values()].reduce((s, v) => s + v, 0);

  return {
    prefixes: toFreqEntries(agg.prefixes, totalPrefixes || 1, config.topN),
    suffixes: toFreqEntries(agg.suffixes, totalSuffixes || 1, config.topN),
  };
}
