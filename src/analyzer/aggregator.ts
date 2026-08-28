import type {
  GlobalAggregator,
  BandAggregator,
  GeometryAggregator,
  ParsedObject,
  PatternExample,
  Counter,
} from './types';

function newCounter(): Counter {
  return new Map<string, number>();
}

function inc(counter: Counter, key: string | undefined): void {
  if (key === undefined || key === '') return;
  counter.set(key, (counter.get(key) ?? 0) + 1);
}

function newBandAggregator(): BandAggregator {
  return {
    count: 0,
    alignment: newCounter(),
    fontFace: newCounter(),
    fontHeight: newCounter(),
    fontWeight: newCounter(),
    fontFamily: newCounter(),
    fontPitch: newCounter(),
    fontCharset: newCounter(),
    border: newCounter(),
    bgMode: newCounter(),
    bgColor: newCounter(),
    color: newCounter(),
    widths: [],
    heights: newCounter(),
    xValues: newCounter(),
    format: newCounter(),
    editCase: newCounter(),
    editLimit: newCounter(),
    htmlValueIsHtml: newCounter(),
    patternKey: newCounter(),
    patternExamples: new Map(),
  };
}

export function newGlobalAggregator(): GlobalAggregator {
  return {
    files: 0,
    objects: 0,
    header: newBandAggregator(),
    detail: newBandAggregator(),
    geometry: { gaps: [], _lastEnd: new Map() },
    naming: { prefixes: newCounter(), suffixes: newCounter() },
  };
}

function headerFingerprint(props: Map<string, string>): string {
  return [
    props.get('alignment') ?? '',
    props.get('font.face') ?? '',
    props.get('font.height') ?? '',
    props.get('font.weight') ?? '',
    props.get('border') ?? '',
    props.get('background.mode') ?? '',
  ].join('|');
}

function detailFingerprint(props: Map<string, string>): string {
  return [
    props.get('alignment') ?? '',
    props.get('font.face') ?? '',
    props.get('font.height') ?? '',
    props.get('font.weight') ?? '',
    props.get('border') ?? '',
    props.get('background.mode') ?? '',
    props.get('format') ?? '',
    props.get('edit.case') ?? '',
  ].join('|');
}

function aggregateBand(
  band: BandAggregator,
  props: Map<string, string>,
  fingerprint: string,
  example: PatternExample,
  maxExamples: number,
): void {
  band.count++;

  inc(band.alignment, props.get('alignment'));
  inc(band.fontFace, props.get('font.face'));
  inc(band.fontHeight, props.get('font.height'));
  inc(band.fontWeight, props.get('font.weight'));
  inc(band.fontFamily, props.get('font.family'));
  inc(band.fontPitch, props.get('font.pitch'));
  inc(band.fontCharset, props.get('font.charset'));
  inc(band.border, props.get('border'));
  inc(band.bgMode, props.get('background.mode'));
  inc(band.bgColor, props.get('background.color'));
  inc(band.color, props.get('color'));
  inc(band.heights, props.get('height'));
  inc(band.xValues, props.get('x'));
  inc(band.format, props.get('format'));
  inc(band.editCase, props.get('edit.case'));
  inc(band.editLimit, props.get('edit.limit'));
  inc(band.htmlValueIsHtml, props.get('html.valueishtml'));

  const w = props.get('width');
  if (w !== undefined) {
    const n = parseFloat(w);
    if (!isNaN(n) && n > 0) band.widths.push(n);
  }

  // Pattern fingerprint
  band.patternKey.set(fingerprint, (band.patternKey.get(fingerprint) ?? 0) + 1);
  const examples = band.patternExamples.get(fingerprint) ?? [];
  if (examples.length < maxExamples) {
    examples.push(example);
    band.patternExamples.set(fingerprint, examples);
  }
}

function aggregateGeometry(
  geo: GeometryAggregator,
  props: Map<string, string>,
  fileName: string,
): void {
  const xStr = props.get('x');
  const wStr = props.get('width');
  if (xStr === undefined || wStr === undefined) return;

  const x = parseFloat(xStr);
  const w = parseFloat(wStr);
  if (isNaN(x) || isNaN(w) || w <= 0) return;

  const lastEnd = geo._lastEnd.get(fileName);
  if (lastEnd !== undefined) {
    const gap = x - lastEnd;
    if (gap >= -50 && gap <= 500) {
      geo.gaps.push(gap);
    }
  }
  geo._lastEnd.set(fileName, x + w);
}

function aggregateNaming(
  naming: { prefixes: Counter; suffixes: Counter },
  name: string | undefined,
): void {
  if (!name || name.length < 2) return;

  const underIdx = name.indexOf('_');
  if (underIdx > 1) {
    const prefix = name.slice(0, underIdx);
    if (prefix.length >= 2) inc(naming.prefixes, prefix);
    const suffix = name.slice(underIdx + 1);
    if (suffix.length >= 2) inc(naming.suffixes, suffix);
  } else {
    // No underscore — try prefix by first digit boundary
    const digitMatch = name.match(/^([a-zA-Z]{2,})/);
    if (digitMatch) inc(naming.prefixes, digitMatch[1]);
  }
}

export function aggregate(
  obj: ParsedObject,
  agg: GlobalAggregator,
  maxExamples: number,
): void {
  agg.objects++;

  const example: PatternExample = {
    file: obj.fileName,
    line: obj.lineNumber,
    name: obj.props.get('name'),
  };

  if (obj.band === 'header') {
    const fp = headerFingerprint(obj.props);
    aggregateBand(agg.header, obj.props, fp, example, maxExamples);
  } else if (obj.band === 'detail') {
    const fp = detailFingerprint(obj.props);
    aggregateBand(agg.detail, obj.props, fp, example, maxExamples);
    aggregateGeometry(agg.geometry, obj.props, obj.fileName);
  }

  aggregateNaming(agg.naming, obj.props.get('name'));
}
