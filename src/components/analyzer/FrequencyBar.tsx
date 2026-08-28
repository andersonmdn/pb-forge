import type { FreqEntry } from '../../analyzer/types';

interface Props {
  entries: FreqEntry[];
  title: string;
  maxBars?: number;
}

export function FrequencyBar({ entries, title, maxBars = 8 }: Props) {
  const visible = entries.slice(0, maxBars);
  if (visible.length === 0) return null;

  const max = visible[0].percentage;

  return (
    <div className="freq-group">
      <h4 className="freq-title">{title}</h4>
      {visible.map((e) => (
        <div key={e.value} className="freq-row">
          <span className="freq-label">{e.label ? `${e.value} (${e.label})` : e.value}</span>
          <div className="freq-bar-wrap">
            <div
              className="freq-bar-fill"
              style={{ width: `${(e.percentage / max) * 100}%` }}
            />
          </div>
          <span className="freq-pct">{e.percentage.toFixed(1)}%</span>
        </div>
      ))}
    </div>
  );
}
