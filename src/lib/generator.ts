import type { Column } from '../types';

function generateHeader(col: Column): string {
  const text = col.header.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const alignment = col.textAlignment ?? 2;
  return [
    'text(band=header',
    ` alignment="${alignment}"`,
    ` text="${text}"`,
    ` border="6"`,
    ` color="33554432"`,
    ` x="${col.x}"`,
    ` y="8"`,
    ` height="64"`,
    ` width="${col.width}"`,
    ` html.valueishtml="0"`,
    `  name=${col.name.toLowerCase()}_t`,
    ` visible="1"`,
    `  font.face="Tahoma"`,
    ` font.height="-10"`,
    ` font.weight="400"`,
    `  font.family="2"`,
    ` font.pitch="2"`,
    ` font.charset="0"`,
    ` background.mode="2"`,
    ` background.color="67108864"`,
    ` background.transparency="0"`,
    ` background.gradient.color="8421504"`,
    ` background.gradient.transparency="0"`,
    ` background.gradient.angle="0"`,
    ` background.brushmode="0"`,
    ` background.gradient.repetition.mode="0"`,
    ` background.gradient.repetition.count="0"`,
    ` background.gradient.repetition.length="100"`,
    ` background.gradient.focus="0"`,
    ` background.gradient.scale="100"`,
    ` background.gradient.spread="100"`,
    ` tooltip.backcolor="134217752"`,
    ` tooltip.delay.initial="0"`,
    ` tooltip.delay.visible="32000"`,
    ` tooltip.enabled="0"`,
    ` tooltip.hasclosebutton="0"`,
    ` tooltip.icon="0"`,
    ` tooltip.isbubble="0"`,
    ` tooltip.maxwidth="0"`,
    ` tooltip.textcolor="134217751"`,
    ` tooltip.transparency="0"`,
    ` transparency="0"`,
    ` )`,
  ].join('\n');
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
    if (col.maxChars === '' || col.maxChars === null || col.maxChars === undefined) {
      throw new Error(`Informe o máximo de caracteres de '${col.name}'.`);
    }
    const n = parseInt(col.maxChars, 10);
    if (isNaN(n)) {
      throw new Error(`O máximo de caracteres de '${col.name}' deve ser um número inteiro.`);
    }
    if (n <= 0) {
      throw new Error(`O máximo de caracteres de '${col.name}' deve ser maior que zero.`);
    }
  }
}

export function generate(columns: Column[]): string {
  validateForGeneration(columns);
  const headers = columns.map(col => generateHeader(col));
  const details = columns.map((col, i) => generateDetail(col, i + 1));
  return [...headers, ...details].join('\n');
}
