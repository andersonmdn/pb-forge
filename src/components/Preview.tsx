import type { Column } from '../types';

interface Props {
  columns: Column[];
}

function placeholder(col: Column): string {
  const n = col.name.toLowerCase();
  const maxLen = Math.min(parseInt(col.maxChars, 10) || 8, 12);
  if (/num|id|cod|seq|matricula|mat/.test(n)) return '12345'.slice(0, maxLen);
  if (/data|dt/.test(n)) return '01/01/2025';
  if (/nome|desc|razao|fantasia/.test(n)) return 'Exemplo';
  if (/cpf/.test(n)) return '000.000.000-00';
  if (/cnpj/.test(n)) return '00.000.000/0001-00';
  if (/cep/.test(n)) return '00000-000';
  return col.name.slice(0, maxLen);
}

export default function Preview({ columns }: Props) {
  const valid = columns.filter(col => col.width !== null && col.x !== null);

  if (valid.length === 0) {
    return (
      <div className="card preview-card">
        <h2>Preview</h2>
        <p className="hint">Preencha os campos para ver o preview.</p>
      </div>
    );
  }

  return (
    <div className="card preview-card">
      <h2>Preview</h2>
      <p className="hint">Larguras proporcionais aos valores calculados. Scroll horizontal disponível.</p>
      <div className="preview-scroll">
        <table className="preview-table">
          <thead>
            <tr>
              {valid.map(col => (
                <th
                  key={col.id}
                  style={{ width: col.width! + 'px', minWidth: col.width! + 'px', maxWidth: col.width! + 'px' }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {valid.map(col => (
                <td
                  key={col.id}
                  style={{ width: col.width! + 'px', minWidth: col.width! + 'px', maxWidth: col.width! + 'px' }}
                >
                  {placeholder(col)}
                </td>
              ))}
            </tr>
            <tr className="preview-row-alt">
              {valid.map(col => (
                <td
                  key={col.id}
                  style={{ width: col.width! + 'px', minWidth: col.width! + 'px', maxWidth: col.width! + 'px' }}
                >
                  {placeholder(col)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
