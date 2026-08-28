interface Props {
  fileIndex: number;
  totalFiles: number;
  fileName: string;
  objects: number;
  onCancel: () => void;
}

export function ProgressView({ fileIndex, totalFiles, fileName, objects, onCancel }: Props) {
  const filePct = totalFiles > 0 ? Math.round(((fileIndex) / totalFiles) * 100) : 0;

  return (
    <div className="analyzer-progress">
      <p className="analyzer-progress-label">Analisando...</p>
      <div className="analyzer-progress-file">
        <span className="text-muted">Arquivo {fileIndex + 1} / {totalFiles}</span>
        <span className="analyzer-filename">{fileName}</span>
      </div>
      <div className="progress-bar-track">
        <div className="progress-bar-fill" style={{ width: `${filePct}%` }} />
      </div>
      <p className="analyzer-objects-count">
        {objects.toLocaleString()} objetos encontrados
      </p>
      <button className="btn btn-secondary" onClick={onCancel}>
        Cancelar
      </button>
    </div>
  );
}
