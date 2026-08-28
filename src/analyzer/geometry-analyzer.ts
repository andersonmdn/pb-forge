import type { DistributionReport, FreqEntry, GeometryAggregator, GeometryReport } from './types';

const WIDTH_BUCKETS: Array<{ label: string; min: number; max: number }> = [
  { label: '0–100', min: 0, max: 100 },
  { label: '101–250', min: 101, max: 250 },
  { label: '251–500', min: 251, max: 500 },
  { label: '501–1000', min: 501, max: 1000 },
  { label: '1001+', min: 1001, max: Infinity },
];

const GAP_BUCKETS: Array<{ label: string; min: number; max: number }> = [
  { label: '< 0', min: -Infinity, max: -1 },
  { label: '0', min: 0, max: 0 },
  { label: '1–5', min: 1, max: 5 },
  { label: '6–20', min: 6, max: 20 },
  { label: '21+', min: 21, max: Infinity },
];

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.floor((p / 100) * (sorted.length - 1));
  return sorted[Math.max(0, Math.min(idx, sorted.length - 1))];
}

export function buildDistribution(
  values: number[],
  buckets: Array<{ label: string; min: number; max: number }>,
  topN = 10,
): DistributionReport {
  if (values.length === 0) {
    return { min: 0, max: 0, avg: 0, p50: 0, p90: 0, buckets: [], top: [] };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const total = sorted.length;
  const sum = sorted.reduce((s, v) => s + v, 0);

  const bucketCounts = buckets.map(b => {
    const count = sorted.filter(v => v >= b.min && v <= b.max).length;
    return {
      label: b.label,
      count,
      percentage: parseFloat(((count / total) * 100).toFixed(2)),
    };
  });

  // Top-N by frequency
  const freq = new Map<number, number>();
  for (const v of sorted) freq.set(v, (freq.get(v) ?? 0) + 1);
  const top: FreqEntry[] = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([value, count]) => ({
      value: String(value),
      count,
      percentage: parseFloat(((count / total) * 100).toFixed(2)),
    }));

  return {
    min: sorted[0],
    max: sorted[sorted.length - 1],
    avg: parseFloat((sum / total).toFixed(1)),
    p50: percentile(sorted, 50),
    p90: percentile(sorted, 90),
    buckets: bucketCounts,
    top,
  };
}

export function buildGeometryReport(agg: GeometryAggregator): GeometryReport {
  return {
    gaps: buildDistribution(agg.gaps, GAP_BUCKETS),
  };
}

export { WIDTH_BUCKETS, GAP_BUCKETS };
