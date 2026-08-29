// -----------------------------------------------------------------------------
// DW Coordinate System
//
// Converts PowerBuilder DataWindow units (PBU / pixels at target DPI) to CSS px.
//
// The generator targets DataWindows with units=1 (pixels at the authoring DPI,
// typically 96 DPI). Spatial values (x, y, width, height) therefore represent
// screen pixels in PB's own rendering context. For the browser Preview we apply
// a uniform zoom so the layout fits the screen without scrolling.
//
// HORIZONTAL and VERTICAL are kept as separate constants because:
//   - PowerBuilder documents XUnitsToPixels! and YUnitsToPixels! as distinct
//   - When units=0 (PBU) the two axes have different conversion factors
//   - Units=1 (pixels) gives scaleX == scaleY, but the code stays correct either way
//
// Calibration: adjust SCALE_X / SCALE_Y so the preview matches the visual
// proportions seen in the PowerBuilder DataWindow designer at 1:1 zoom.
// -----------------------------------------------------------------------------

// --- Spatial scale factors (PBU → CSS px) ------------------------------------
// Values chosen so that a 64-PBU tall row maps to ≈ 20 px (comfortable preview)
// and a WIDTH_FACTOR=47 column maps to ≈ 15 px per char.
export const DW_SCALE_X = 0.207; // horizontal: x, width  (calibrado: ~35% menor que 0.32)
export const DW_SCALE_Y = 0.32;  // vertical:   y, height

// --- PB generator constants (single source of truth) -------------------------
// These mirror the hardcoded values emitted by generator.ts so dw-coords is
// the only place they need to change if the generator changes.
export const DW_X_START        = 73;  // x of first column (PBU)
export const DW_X_GAP          = 0;   // gap between columns (PBU) — adjacent in PB
export const DW_WIDTH_FACTOR   = 47;  // width per character (PBU)
export const DW_OBJ_Y          = 8;   // y offset within band (PBU)
export const DW_OBJ_HEIGHT     = 64;  // control height (PBU)
export const DW_FONT_LF_HEIGHT = -10; // Windows LOGFONT lfHeight (negative = face height)

// --- Group header vertical offset -------------------------------------------
// Quando existem grupos, os headers normais são deslocados para abaixo do grupo.
// Group text: y=DW_OBJ_Y (8). Header text com grupo: y=DW_OBJ_Y+DW_OBJ_HEIGHT (72).
export const DW_HEADER_Y_WITH_GROUP: number = DW_OBJ_Y + DW_OBJ_HEIGHT; // 72

// --- Derived CSS constants ---------------------------------------------------
// CSS row height derived from PBU constants — never hardcoded separately.
export const CSS_ROW_HEIGHT: number = DW_OBJ_HEIGHT * DW_SCALE_Y;  // ≈ 20.5 px
export const CSS_OBJ_Y: number      = DW_OBJ_Y      * DW_SCALE_Y;  // ≈ 2.6  px

// --- Minimum column width (1 char × widthFactor) ----------------------------
export const DW_MIN_COLUMN_WIDTH = 47;

// --- Spatial conversion (no Math.round — CSS supports sub-pixel values) ------
export function toCssX(pbX: number): number      { return pbX * DW_SCALE_X; }
export function toCssY(pbY: number): number      { return pbY * DW_SCALE_Y; }
export function toCssWidth(pbW: number): number  { return pbW * DW_SCALE_X; }
export function toCssHeight(pbH: number): number { return pbH * DW_SCALE_Y; }

// --- Inverse conversion (CSS px → PBU, for resize interaction) ---------------
export function fromCssX(cssX: number): number     { return cssX / DW_SCALE_X; }
export function fromCssWidth(cssW: number): number { return cssW / DW_SCALE_X; }

// --- Font size conversion ----------------------------------------------------
// Windows LOGFONT lfHeight < 0 means character face height in logical pixels.
// At 96 DPI (units=1), |lfHeight| is already CSS px. We do NOT apply SCALE_Y
// here because font sizes are absolute (not spatial), and the resulting pixel
// size must remain legible at the preview zoom level.
// At CSS_ROW_HEIGHT ≈ 20 px a 10 px font fits comfortably with natural padding.
export function toCssFontSize(lfHeight: number): number {
  return Math.abs(lfHeight); // 10 px — readable at any preview scale
}

// --- Zoom helper (for future zoom control) -----------------------------------
// Apply zoom AFTER PBU → CSS conversion so the original CSS values are
// preserved and zoom is always a pure multiplier on rendered output.
export function applyZoom(cssValue: number, zoom: number): number {
  return cssValue * zoom;
}

// --- Group geometry ----------------------------------------------------------
// Shared by Preview, generator, and Designer so the bounding-box logic lives
// in exactly one place.
import type { Column, ColumnGroup } from '../types';

export function computeGroupGeometry(
  group: ColumnGroup,
  columns: Column[],
): { x: number; width: number } | null {
  const members = group.columnIds
    .map(id => columns.find(c => c.id === id))
    .filter((c): c is Column => !!c && c.x !== null && c.width !== null);
  if (members.length === 0) return null;
  const sorted = [...members].sort((a, b) => a.x! - b.x!);
  return {
    x: sorted[0].x!,
    width: sorted[sorted.length - 1].x! + sorted[sorted.length - 1].width! - sorted[0].x!,
  };
}
