import type { DistributionReport } from '../../analyzer/types';

interface Props {
  title: string;
  report: DistributionReport;
}

export function DistributionCard({ title, report }: Props) {
  const { min, max, avg, p50, p90, buckets, top } = report;
  const hasBuckets = buckets.some(b => b.count > 0);
  const maxPct = Math.max(...buckets.map(b => b.percentage), 1);

  return (
    <div className="dist-card">
      <h4 className="freq-title">{title}</h4>
      <div className="dist-stats">
        <span>min <strong>{min}</strong></span>
        <span>max <strong>{max}</strong></span>
        <span>avg <strong>{avg}</strong></span>
        <span>p50 <strong>{p50}</strong></span>
        <span>p90 <strong>{p90}</strong></span>
      </div>
      {hasBuckets && (
        <div className="dist-buckets">
          {buckets.filter(b => b.count > 0).map(b => (
            <div key={b.label} className="freq-row">
              <span className="freq-label">{b.label}</span>
              <div className="freq-bar-wrap">
                <div
                  className="freq-bar-fill"
                  style={{ width: `${(b.percentage / maxPct) * 100}%` }}
                />
              </div>
              <span className="freq-pct">{b.percentage.toFixed(1)}%</span>
            </div>
          ))}
        </div>
      )}
      {top.length > 0 && (
        <div className="dist-top">
          <span className="dist-top-label">Top valores:</span>
          {top.slice(0, 5).map(e => (
            <span key={e.value} className="dist-top-chip">
              {e.value} <em>{e.percentage.toFixed(1)}%</em>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
