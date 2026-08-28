import type { Column, ColumnGroup } from '../types';
import { DW_OBJ_Y, DW_HEADER_Y_WITH_GROUP } from './dw-coords';

// Normaliza título do grupo para nome PB válido: lowercase, sem acentos, alfanum+underscore, sufixo _t
function toGroupName(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    + '_t';
}

function computeGroupGeometry(group: ColumnGroup, columns: Column[]): { x: number; width: number } | null {
  const members = group.columnIds
    .map(id => columns.find(c => c.id === id))
    .filter((c): c is Column => !!c && c.x !== null && c.width !== null);
  if (members.length === 0) return null;
  const sorted = [...members].sort((a, b) => a.x! - b.x!);
  const firstX = sorted[0].x!;
  const lastRight = sorted[sorted.length - 1].x! + sorted[sorted.length - 1].width!;
  return { x: firstX, width: lastRight - firstX };
}

function generateGroupText(group: ColumnGroup, columns: Column[]): string {
  const geo = computeGroupGeometry(group, columns);
  if (!geo) return '';
  const text = group.title.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const alignment = group.alignment ?? 2;
  const name = toGroupName(group.title);
  return [
    'text(band=header',
    `alignment="${alignment}"`,
    `text="${text}"`,
    'border="6"',
    'color="33554432"',
    `x="${geo.x}"`,
    `y="${DW_OBJ_Y}"`,
    'height="64"',
    `width="${geo.width}"`,
    'html.valueishtml="0"',
    `name=${name}`,
    'visible="1"',
    'font.face="Tahoma"',
    'font.height="-10"',
    'font.weight="700"',
    'font.family="2"',
    'font.pitch="2"',
    'font.charset="0"',
    'background.mode="2"',
    'background.color="67108864"',
    'background.transparency="0"',
    'background.gradient.color="8421504"',
    'background.gradient.transparency="0"',
    'background.gradient.angle="0"',
    'background.brushmode="0"',
    'background.gradient.repetition.mode="0"',
    'background.gradient.repetition.count="0"',
    'background.gradient.repetition.length="100"',
    'background.gradient.focus="0"',
    'background.gradient.scale="100"',
    'background.gradient.spread="100"',
    'tooltip.backcolor="134217752"',
    'tooltip.delay.initial="0"',
    'tooltip.delay.visible="32000"',
    'tooltip.enabled="0"',
    'tooltip.hasclosebutton="0"',
    'tooltip.icon="0"',
    'tooltip.isbubble="0"',
    'tooltip.maxwidth="0"',
    'tooltip.textcolor="134217751"',
    'tooltip.transparency="0"',
    'transparency="0"',
    ')',
  ].join(' ');
}

function generateHeader(col: Column, yOffset: number): string {
  const text = col.header.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const alignment = col.textAlignment ?? 2;
  return [
    'text(band=header',
    `alignment="${alignment}"`,
    `text="${text}"`,
    'border="6"',
    'color="33554432"',
    `x="${col.x}"`,
    `y="${yOffset}"`,
    'height="64"',
    `width="${col.width}"`,
    'html.valueishtml="0"',
    `name=${col.name.toLowerCase()}_t`,
    'visible="1"',
    'font.face="Tahoma"',
    'font.height="-10"',
    'font.weight="400"',
    'font.family="2"',
    'font.pitch="2"',
    'font.charset="0"',
    'background.mode="2"',
    'background.color="67108864"',
    'background.transparency="0"',
    'background.gradient.color="8421504"',
    'background.gradient.transparency="0"',
    'background.gradient.angle="0"',
    'background.brushmode="0"',
    'background.gradient.repetition.mode="0"',
    'background.gradient.repetition.count="0"',
    'background.gradient.repetition.length="100"',
    'background.gradient.focus="0"',
    'background.gradient.scale="100"',
    'background.gradient.spread="100"',
    'tooltip.backcolor="134217752"',
    'tooltip.delay.initial="0"',
    'tooltip.delay.visible="32000"',
    'tooltip.enabled="0"',
    'tooltip.hasclosebutton="0"',
    'tooltip.icon="0"',
    'tooltip.isbubble="0"',
    'tooltip.maxwidth="0"',
    'tooltip.textcolor="134217751"',
    'tooltip.transparency="0"',
    'transparency="0"',
    ')',
  ].join(' ');
}

function generateDetail(col: Column, id: number): string {
  const alignment = col.columnAlignment ?? 0;
  return [
    'column(band=detail',
    `id=${id}`,
    `alignment="${alignment}"`,
    'tabsequence=32766',
    'border="5"',
    'color="33554432"',
    `x="${col.x}"`,
    'y="8"',
    'height="64"',
    `width="${col.width}"`,
    'format="[general]"',
    'html.valueishtml="0"',
    `name=${col.name.toLowerCase()}`,
    'visible="1"',
    'edit.limit=0',
    'edit.case=any',
    'edit.focusrectangle=no',
    'edit.autoselect=no',
    'font.face="Tahoma"',
    'font.height="-10"',
    'font.weight="400"',
    'font.family="2"',
    'font.pitch="2"',
    'font.charset="0"',
    'background.mode="2"',
    'background.color="67108864"',
    'background.transparency="0"',
    'background.gradient.color="8421504"',
    'background.gradient.transparency="0"',
    'background.gradient.angle="0"',
    'background.brushmode="0"',
    'background.gradient.repetition.mode="0"',
    'background.gradient.repetition.count="0"',
    'background.gradient.repetition.length="100"',
    'background.gradient.focus="0"',
    'background.gradient.scale="100"',
    'background.gradient.spread="100"',
    'tooltip.backcolor="134217752"',
    'tooltip.delay.initial="0"',
    'tooltip.delay.visible="32000"',
    'tooltip.enabled="0"',
    'tooltip.hasclosebutton="0"',
    'tooltip.icon="0"',
    'tooltip.isbubble="0"',
    'tooltip.maxwidth="0"',
    'tooltip.textcolor="134217751"',
    'tooltip.transparency="0"',
    'transparency="0"',
    ')',
  ].join(' ');
}

function validateForGeneration(columns: Column[]): void {
  for (const col of columns) {
    if (!col.header || col.header.trim() === '') {
      throw new Error(`Informe o header da coluna '${col.name}'.`);
    }
    if (col.width === null || col.x === null) {
      throw new Error(`Coluna '${col.name}' sem dimensões calculadas.`);
    }
    if (col.maxChars !== '' && col.maxChars !== null && col.maxChars !== undefined) {
      const n = parseInt(col.maxChars, 10);
      if (isNaN(n) || n <= 0) {
        throw new Error(`O máximo de caracteres de '${col.name}' deve ser um número inteiro maior que zero.`);
      }
    }
  }
}

export function generate(columns: Column[], groups: ColumnGroup[] = []): string {
  validateForGeneration(columns);
  const hasGroups = groups.length > 0;
  const headerY = hasGroups ? DW_HEADER_Y_WITH_GROUP : DW_OBJ_Y;

  const groupTexts = hasGroups
    ? groups.map(g => generateGroupText(g, columns)).filter(s => s !== '')
    : [];
  const headers = columns.map(col => generateHeader(col, headerY));
  const details = columns.map((col, i) => generateDetail(col, i + 1));

  return [...groupTexts, ...headers, ...details].join('\n');
}
