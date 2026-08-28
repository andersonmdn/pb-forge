import type { PatternEntry } from '../../analyzer/types';

const ALIGNMENT_LABELS: Record<string, string> = {
  '0': 'Left', '1': 'Right', '2': 'Center', '3': 'Justify',
};

const PROP_LABELS: Record<string, string> = {
  'alignment': 'Align',
  'font.face': 'Font',
  'font.height': 'Height',
  'font.weight': 'Weight',
  'border': 'Border',
  'background.mode': 'BG Mode',
  'format': 'Format',
  'edit.case': 'Edit Case',
};

interface Props {
  pattern: PatternEntry;
  rank: number;
}

export function PatternCard({ pattern, rank }: Props) {
  return (
    <div className="pattern-card">
      <div className="pattern-card-header">
        <span className="pattern-rank">#{rank}</span>
        <span className="pattern-pct">{pattern.percentage.toFixed(1)}%</span>
        <span className="pattern-count">{pattern.count.toLocaleString()} ocorrências</span>
      </div>
      <div className="pattern-props">
        {Object.entries(pattern.props).map(([key, value]) => {
          const displayValue = key === 'alignment' ? (ALIGNMENT_LABELS[value] ?? value) : value;
          return (
            <span key={key} className="pattern-prop-chip">
              <em>{PROP_LABELS[key] ?? key}</em> {displayValue}
            </span>
          );
        })}
      </div>
      {pattern.examples.length > 0 && (
        <div className="pattern-examples">
          {pattern.examples.slice(0, 2).map((ex, i) => (
            <span key={i} className="pattern-example">
              {ex.name ? `${ex.name} ` : ''}{ex.file}:{ex.line}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
