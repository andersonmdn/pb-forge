import { useState } from 'react';
import type { CalculatorConfig } from '../types';
import { DEFAULT_CONFIG } from '../lib/calculator';

interface Props {
  open: boolean;
  config: CalculatorConfig;
  onSave: (config: CalculatorConfig) => void;
  onClose: () => void;
}

export default function SettingsModal({ open, config, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<CalculatorConfig>(config);

  if (!open) return null;

  function handleChange(field: keyof CalculatorConfig, raw: string) {
    const value = parseInt(raw, 10);
    if (isNaN(value)) return;
    setDraft(prev => ({ ...prev, [field]: value }));
  }

  function handleReset() {
    setDraft({ ...DEFAULT_CONFIG });
  }

  function handleSave() {
    onSave(draft);
    onClose();
  }

  function handleOverlayClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={handleOverlayClick}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h2 id="settings-title">Configurações de Cálculo</h2>
          <button className="modal-close" onClick={onClose} aria-label="Fechar">✕</button>
        </div>

        <div className="modal-body">
          <p className="hint">
            Constantes usadas para calcular as coordenadas X e larguras das colunas.
          </p>

          <div className="settings-field">
            <label htmlFor="cfg-xstart">
              X inicial — <code>X_START</code>
            </label>
            <div className="settings-input-row">
              <input
                id="cfg-xstart"
                type="number"
                className="input-cfg"
                value={draft.xStart}
                min={0}
                onChange={e => handleChange('xStart', e.target.value)}
              />
              <span className="settings-unit">PBU</span>
            </div>
            <span className="settings-default">Padrão: {DEFAULT_CONFIG.xStart} PBU · Posição X onde a primeira coluna começa</span>
          </div>

          <div className="settings-field">
            <label htmlFor="cfg-widthfactor">
              Fator de largura — <code>WIDTH_FACTOR</code>
            </label>
            <div className="settings-input-row">
              <input
                id="cfg-widthfactor"
                type="number"
                className="input-cfg"
                value={draft.widthFactor}
                min={1}
                onChange={e => handleChange('widthFactor', e.target.value)}
              />
              <span className="settings-unit">PBU/char</span>
            </div>
            <span className="settings-default">Padrão: {DEFAULT_CONFIG.widthFactor} PBU/char · Largura = max(header, maxChars) × fator</span>
          </div>

          <div className="settings-field">
            <label htmlFor="cfg-xgap">
              Espaçamento entre colunas — <code>X_GAP</code>
            </label>
            <div className="settings-input-row">
              <input
                id="cfg-xgap"
                type="number"
                className="input-cfg"
                value={draft.xGap}
                min={0}
                onChange={e => handleChange('xGap', e.target.value)}
              />
              <span className="settings-unit">PBU</span>
            </div>
            <span className="settings-default">Padrão: {DEFAULT_CONFIG.xGap} PBU · Espaço extra entre colunas consecutivas</span>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={handleReset}>
            Restaurar padrões
          </button>
          <div style={{ flex: 1 }} />
          <button className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}
