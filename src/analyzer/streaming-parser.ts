import type { ParsedObject } from './types';

const PROP_REGEX = /(\w[\w.]*)\s*=\s*(?:"([^"]*)"|([\S]+))/g;

function parseProps(content: string): Map<string, string> {
  const props = new Map<string, string>();
  PROP_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = PROP_REGEX.exec(content)) !== null) {
    const key = match[1];
    const value = match[2] !== undefined ? match[2] : match[3];
    props.set(key, value);
  }
  return props;
}

function detectBand(props: Map<string, string>): 'header' | 'detail' | 'unknown' {
  const band = props.get('band');
  if (band === 'header') return 'header';
  if (band === 'detail') return 'detail';
  return 'unknown';
}

type State = 'SCANNING' | 'IN_OBJECT';

interface ParserState {
  state: State;
  kind: 'text' | 'column' | 'column-def' | null;
  objectStart: number;
  objectContent: string;
  depth: number;
  inString: boolean;
  lineNumber: number;
  objectLineNumber: number;
}

function newParserState(): ParserState {
  return {
    state: 'SCANNING',
    kind: null,
    objectStart: 0,
    objectContent: '',
    depth: 0,
    inString: false,
    lineNumber: 1,
    objectLineNumber: 1,
  };
}

// Process a chunk of text and emit complete ParsedObjects via the callback.
// Returns the unconsumed remainder of the buffer.
function processChunk(
  chunk: string,
  st: ParserState,
  fileName: string,
  onObject: (obj: ParsedObject) => void,
): void {
  let i = 0;

  while (i < chunk.length) {
    const ch = chunk[i];

    if (st.state === 'SCANNING') {
      // Count newlines to track line numbers
      if (ch === '\n') { st.lineNumber++; i++; continue; }

      // Look for 'text(' or 'column(' at any position in the line
      if (ch === 't' && chunk.startsWith('text(', i)) {
        st.state = 'IN_OBJECT';
        st.kind = 'text';
        st.objectLineNumber = st.lineNumber;
        st.objectContent = '';
        st.depth = 1;
        st.inString = false;
        i += 5; // skip 'text('
        continue;
      }
      if (ch === 'c' && chunk.startsWith('column=(', i)) {
        st.state = 'IN_OBJECT';
        st.kind = 'column-def';
        st.objectLineNumber = st.lineNumber;
        st.objectContent = '';
        st.depth = 1;
        st.inString = false;
        i += 8; // skip 'column=('
        continue;
      }
      if (ch === 'c' && chunk.startsWith('column(', i)) {
        st.state = 'IN_OBJECT';
        st.kind = 'column';
        st.objectLineNumber = st.lineNumber;
        st.objectContent = '';
        st.depth = 1;
        st.inString = false;
        i += 7; // skip 'column('
        continue;
      }
      i++;
      continue;
    }

    // IN_OBJECT: accumulate until matching ')'
    if (ch === '\n') { st.lineNumber++; st.objectContent += ' '; i++; continue; }

    if (st.inString) {
      if (ch === '"') st.inString = false;
      else if (ch === '\\') { st.objectContent += ch; i++; if (i < chunk.length) { st.objectContent += chunk[i]; i++; } continue; }
      st.objectContent += ch;
      i++;
      continue;
    }

    if (ch === '"') { st.inString = true; st.objectContent += ch; i++; continue; }
    if (ch === '(') { st.depth++; st.objectContent += ch; i++; continue; }
    if (ch === ')') {
      st.depth--;
      if (st.depth === 0) {
        // Object complete — parse and emit
        const props = parseProps(st.objectContent);
        const band = detectBand(props);
        onObject({
          kind: st.kind!,
          band,
          props,
          lineNumber: st.objectLineNumber,
          fileName,
        });
        st.state = 'SCANNING';
        st.kind = null;
        st.objectContent = '';
        i++;
        continue;
      }
      st.objectContent += ch;
      i++;
      continue;
    }

    st.objectContent += ch;
    i++;
  }
}

export function parseText(
  text: string,
  fileName: string,
  onObject: (obj: ParsedObject) => void,
): void {
  const st = newParserState();
  processChunk(text, st, fileName, onObject);
}

export async function parseFile(
  file: File,
  onObject: (obj: ParsedObject) => void,
  signal?: { cancelled: boolean },
): Promise<void> {
  const stream = file.stream().pipeThrough(new TextDecoderStream());
  const reader = stream.getReader();
  const st = newParserState();

  try {
    while (true) {
      if (signal?.cancelled) break;
      const { done, value } = await reader.read();
      if (done) break;
      processChunk(value, st, file.name, onObject);
    }
  } finally {
    reader.releaseLock();
  }
}
