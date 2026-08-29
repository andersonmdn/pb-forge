import type { Column, ColumnGroup, DWText } from '../types';
import { DW_OBJ_Y, DW_OBJ_HEIGHT, DW_HEADER_Y_WITH_GROUP, computeGroupGeometry } from './dw-coords';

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

function generateGroupText(group: ColumnGroup, columns: Column[]): string {
  const geo = computeGroupGeometry(group, columns);
  const gx = group.customX ?? geo?.x;
  const gw = group.customWidth ?? geo?.width;
  if (gx === undefined || gw === undefined) return '';
  const text = group.title.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const alignment = group.alignment ?? 2;
  const name = toGroupName(group.title);
  const gy = group.customY ?? DW_OBJ_Y;
  const gh = group.customHeight ?? DW_OBJ_HEIGHT;
  return [
    'text(band=header',
    `alignment="${alignment}"`,
    `text="${text}"`,
    'border="6"',
    'color="33554432"',
    `x="${gx}"`,
    `y="${gy}"`,
    `height="${gh}"`,
    `width="${gw}"`,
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

function generateAutonomousText(t: DWText): string {
  const escaped = t.text.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const alignment = t.alignment ?? 0;
  return [
    `text(band=${t.band}`,
    `alignment="${alignment}"`,
    `text="${escaped}"`,
    'border="6"',
    'color="33554432"',
    `x="${t.x}"`,
    `y="${t.y}"`,
    `height="${t.height}"`,
    `width="${t.width}"`,
    'html.valueishtml="0"',
    `name=${t.name}`,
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

function generateHeader(col: Column, defaultY: number): string {
  const text = col.header.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const alignment = col.textAlignment ?? 2;
  const x = col.headerCustomX ?? col.x;
  const y = col.headerCustomY ?? defaultY;
  const w = col.headerCustomWidth ?? col.width;
  const h = col.headerCustomHeight ?? DW_OBJ_HEIGHT;
  return [
    'text(band=header',
    `alignment="${alignment}"`,
    `text="${text}"`,
    'border="6"',
    'color="33554432"',
    `x="${x}"`,
    `y="${y}"`,
    `height="${h}"`,
    `width="${w}"`,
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
    `y="${col.customY ?? DW_OBJ_Y}"`,
    `height="${col.customHeight ?? DW_OBJ_HEIGHT}"`,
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
    if (col.hasHeader === false) continue;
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

export function generate(columns: Column[], groups: ColumnGroup[] = [], texts: DWText[] = []): string {
  if (columns.length > 0) validateForGeneration(columns);
  const hasGroups = groups.length > 0;
  const headerY = hasGroups ? DW_HEADER_Y_WITH_GROUP : DW_OBJ_Y;

  const groupTexts = hasGroups
    ? groups.map(g => generateGroupText(g, columns)).filter(s => s !== '')
    : [];
  const autonomousHeader = texts.filter(t => t.band === 'header').map(generateAutonomousText);
  const headers = columns
    .filter(col => col.hasHeader !== false)
    .map(col => generateHeader(col, headerY));
  const autonomousDetail = texts.filter(t => t.band === 'detail').map(generateAutonomousText);
  const details = columns.map((col, i) => generateDetail(col, i + 1));

  return [...groupTexts, ...autonomousHeader, ...headers, ...autonomousDetail, ...details]
    .filter(s => s !== '')
    .join('\n');
}
