import type { Column } from '../types';
import {
  toCssX,
  toCssWidth,
  CSS_ROW_HEIGHT,
  DW_FONT_LF_HEIGHT,
  toCssFontSize,
} from '../lib/dw-coords';

interface Props {
  columns: Column[];
  zoom?: number; // reserved for future zoom control; default 1
}

// Returns the mock value for the column: user-defined mockValue takes priority.
function placeholder(col: Column): string {
  if (col.mockValue?.trim()) return col.mockValue;
  const n = col.name.toLowerCase();
  const max = Math.min(parseInt(col.maxChars, 10) || 8, 22);
  if (/num|id|cod|seq|matricula|mat/.test(n)) return '12345'.slice(0, max);
  if (/data|dt/.test(n)) return '01/01/2025';
  if (/nome|desc|razao|fantasia/.test(n)) return 'Exemplo de Texto';
  if (/cpf/.test(n)) return '000.000.000-00';
  if (/cnpj/.test(n)) return '00.000.000/0001-00';
  if (/cep/.test(n)) return '00000-000';
  return col.name.slice(0, max);
}

export default function Preview({ columns, zoom = 1 }: Props) {
  const valid = columns.filter(col => col.width !== null && col.x !== null);

  if (valid.length === 0) {
    return (
      <div className="card preview-card">
        <h2>Preview</h2>
        <p className="hint">Preencha os campos para ver o preview.</p>
      </div>
    );
  }

  // Canvas width = right edge of last column (no Math.round — CSS handles sub-px).
  const last = valid[valid.length - 1];
  const canvasWidth = toCssX(last.x! + last.width!) * zoom;
  const rowH = CSS_ROW_HEIGHT * zoom;
  const fontSize = toCssFontSize(DW_FONT_LF_HEIGHT); // absolute, not zoomed

  // Renders one horizontal band (header or detail).
  function Band({ type, rowIndex }: { type: 'header' | 'detail'; rowIndex?: number }) {
    const isHeader = type === 'header';
    return (
      <div className="pb-band" style={{ width: canvasWidth, height: rowH }}>
        {valid.map(col => {
          const left  = toCssX(col.x!) * zoom;
          const width = toCssWidth(col.width!) * zoom;
          return (
            <div
              key={col.id + (rowIndex ?? '')}
              className={isHeader ? 'pb-cell pb-cell-hdr' : 'pb-cell pb-cell-det'}
              style={{ left, width, height: rowH, fontSize }}
              title={isHeader ? col.header : placeholder(col)}
            >
              {isHeader ? col.header : placeholder(col)}
            </div>
          );
        })}
      </div>
    );
  }

  const bands: { type: 'header' | 'detail'; label: string }[] = [
    { type: 'header', label: 'Header' },
    { type: 'detail', label: 'Detail' },
    { type: 'detail', label: '' },
  ];

  return (
    <div className="card preview-card">
      <h2>Preview</h2>
      <p className="hint">
        Simulação visual do DataWindow. Posições e larguras proporcionais às coordenadas
        calculadas (escala {(100 * 0.32 * zoom).toFixed(0)}%).
      </p>

      <div className="pb-frame">
        {/* Band label sidebar — estilo PB DataWindow painter */}
        <div className="pb-labels">
          {bands.map(({ label }, i) => (
            <div key={i} className="pb-label" style={{ height: rowH }}>
              {label}
            </div>
          ))}
        </div>

        {/* Scrollable DataWindow canvas */}
        <div className="pb-scroll">
          {bands.map(({ type }, i) => (
            <Band key={i} type={type} rowIndex={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
