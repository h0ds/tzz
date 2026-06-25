/** ZZT-OOP program representation */

export type OopLine =
  | { kind: 'label'; name: string }
  | { kind: 'command'; name: string; args: string[] };

export type OopProgram = {
  objectName: string;
  lines: OopLine[];
  labelIndex: Map<string, number>;
  zapped: Set<string>;
};

const RESERVED_COMMANDS = new Set([
  'end', 'die', 'say', 'go', 'walk', 'try', 'shoot', 'give', 'take',
  'set', 'clear', 'if', 'send', 'zap', 'restore', 'change', 'bind',
  'lock', 'unlock', 'play', 'char', 'color', 'cycle', 'direction',
  'become', 'run', 'idle', 'put', 'duplicate', 'wait', 'throwstar',
  'bgplay', 'oneof', 'any', 'count', 'with', 'do', 'repeat', 'while',
]);

function normalizeLines(source: string): string[] {
  const raw = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const merged: string[] = [];
  let buf = '';

  for (const line of raw.split('\n')) {
    const trimmed = line.trimEnd();
    if (trimmed.endsWith('$')) {
      buf += trimmed.slice(0, -1);
      continue;
    }
    buf += trimmed;
    if (buf.length > 0) merged.push(buf);
    buf = '';
  }
  if (buf.length > 0) merged.push(buf);
  return merged;
}

function tokenizeLine(line: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < line.length) {
    while (i < line.length && line[i] === ' ') i++;
    if (i >= line.length) break;

    if (line[i] === '"' || line[i] === "'") {
      const q = line[i];
      i++;
      let s = '';
      while (i < line.length && line[i] !== q) {
        s += line[i];
        i++;
      }
      if (i < line.length) i++;
      tokens.push(s);
      continue;
    }

    let s = '';
    while (i < line.length && line[i] !== ' ') {
      s += line[i];
      i++;
    }
    tokens.push(s);
  }
  return tokens;
}

export function parseOop(source: string): OopProgram {
  const lines: OopLine[] = [];
  const labelIndex = new Map<string, number>();
  let objectName = '';

  for (const raw of normalizeLines(source)) {
    const line = raw.trim();
    if (!line || line.startsWith("'")) continue;

    if (line.startsWith('@')) {
      objectName = line.slice(1).trim().split(/\s+/)[0] ?? '';
      continue;
    }

    if (line.startsWith(':')) {
      const name = line.slice(1).trim().split(/\s+/)[0]?.toLowerCase() ?? '';
      if (name) {
        labelIndex.set(name, lines.length);
        lines.push({ kind: 'label', name });
      }
      continue;
    }

    // Split chained commands on a single line (ZZT allows #try x #try y etc.)
    const segments = splitChainedCommands(line);
    for (const seg of segments) {
      const parsed = parseSegment(seg);
      if (parsed) lines.push(parsed);
    }
  }

  return { objectName, lines, labelIndex, zapped: new Set() };
}

function splitChainedCommands(line: string): string[] {
  const segments: string[] = [];
  let current = '';
  let i = 0;
  while (i < line.length) {
    if (line[i] === '#' || (line[i] === '?' && (i === 0 || line[i - 1] === ' '))) {
      if (current.trim()) segments.push(current.trim());
      current = line[i] === '?' ? '?' : '#';
      i++;
      while (i < line.length && line[i] !== '#' && line[i] !== '?') {
        current += line[i];
        i++;
      }
      segments.push(current.trim());
      current = '';
      continue;
    }
    current += line[i];
    i++;
  }
  if (current.trim()) segments.push(current.trim());
  return segments.length ? segments : [line];
}

function parseSegment(seg: string): OopLine | null {
  const s = seg.trim();
  if (!s) return null;

  if (s.startsWith('?')) {
    const rest = s.slice(1).trim();
    const parts = tokenizeLine(rest);
    return { kind: 'command', name: 'try', args: parts };
  }

  if (s.startsWith('#')) {
    const body = s.slice(1).trim();
    const tokens = tokenizeLine(body);
    if (tokens.length === 0) return null;
    const name = tokens[0].toLowerCase();
    return { kind: 'command', name, args: tokens.slice(1) };
  }

  // Shorthand: bare label = #send self:label
  const tokens = tokenizeLine(s);
  if (tokens.length === 1 && !RESERVED_COMMANDS.has(tokens[0].toLowerCase())) {
    return { kind: 'command', name: 'send', args: ['self', tokens[0]] };
  }

  // name:label shorthand
  if (tokens.length === 1 && tokens[0].includes(':')) {
    const [who, label] = tokens[0].split(':');
    return { kind: 'command', name: 'send', args: [who, label] };
  }

  return { kind: 'command', name: 'send', args: ['self', tokens[0]] };
}

export function cloneProgram(prog: OopProgram): OopProgram {
  return {
    objectName: prog.objectName,
    lines: [...prog.lines],
    labelIndex: new Map(prog.labelIndex),
    zapped: new Set(prog.zapped),
  };
}
