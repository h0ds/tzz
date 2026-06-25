/**
 * ZZT 3.2 OOP virtual machine — targets full command parity with original ZZT.
 * Reference: ZZT-OOP 101 (Museum of ZZT), Reconstruction of ZZT, Zeta behavior notes.
 */

import { parseOop, type OopLine, type OopProgram } from '../oopParser';

export type OopResult =
  | { status: 'running' }
  | { status: 'end' }
  | { status: 'die' }
  | { status: 'idle' }
  | { status: 'say'; text: string }
  | { status: 'send'; target: string; label: string }
  | { status: 'move'; dx: number; dy: number; mode: 'go' | 'walk' | 'try' }
  | { status: 'shoot'; dx: number; dy: number }
  | { status: 'change'; elementId: number; color?: number }
  | { status: 'put'; elementId: number; color: number }
  | { status: 'become'; elementId: number; color?: number }
  | { status: 'bind'; label: string }
  | { status: 'duplicate' }
  | { status: 'play'; notes: string }
  | { status: 'restart' }
  | { status: 'endgame' }
  | { status: 'unsupported'; command: string };

export type OopContext = {
  flags: Record<string, boolean>;
  flagStrings: string[];
  inventory: {
    health: number;
    ammo: number;
    gems: number;
    torches: number;
    keys: boolean[];
  };
  boardWidth: number;
  boardHeight: number;
  isBlocked: (x: number, y: number) => boolean;
  isWater: (x: number, y: number) => boolean;
  isForest: (x: number, y: number) => boolean;
  getElementAt: (x: number, y: number) => number;
  x: number;
  y: number;
  stepX: number;
  stepY: number;
  p1: number;
  p2: number;
  p3: number;
  cycle: number;
  elementId: number;
  color: number;
  objectName: string;
};

export type OopRuntime = {
  program: OopProgram;
  ip: number;
  locked: boolean;
  bindLabel: string | null;
};

const DIR: Record<string, [number, number]> = {
  north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0],
  up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0],
  n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0],
  i: [0, -1], j: [0, 1], k: [-1, 0], l: [1, 0],
};

const RESERVED = new Set([
  'end', 'die', 'say', 'go', 'walk', 'try', 'shoot', 'give', 'take', 'set', 'clear',
  'if', 'send', 'zap', 'restore', 'change', 'bind', 'lock', 'unlock', 'play', 'char',
  'color', 'cycle', 'direction', 'become', 'put', 'duplicate', 'wait', 'idle', 'restart',
  'endgame', 'throwstar', 'bgplay', 'oneof', 'any', 'count', 'with', 'do', 'repeat',
]);

export function createOopRuntime(source: string, startIp = 0): OopRuntime {
  return { program: parseOop(source), ip: startIp, locked: false, bindLabel: null };
}

export function jumpToLabel(rt: OopRuntime, label: string): boolean {
  const key = label.toLowerCase().replace(/^:/, '');
  if (rt.program.zapped.has(key)) return false;
  const idx = rt.program.labelIndex.get(key);
  if (idx === undefined) return false;
  rt.ip = idx;
  return true;
}

export function runOopUntilBlock(rt: OopRuntime, ctx: OopContext, maxSteps = 512): OopResult {
  let steps = 0;
  while (steps < maxSteps && rt.ip >= 0 && rt.ip < rt.program.lines.length) {
    const line = rt.program.lines[rt.ip];
    if (line.kind === 'label') {
      rt.ip++;
      continue;
    }
    rt.ip++;
    steps++;
    const result = executeCommand(line, rt, ctx);
    if (result.status !== 'running') return result;
  }
  return { status: 'end' };
}

function parseDir(args: string[], ctx: OopContext): [number, number] | null {
  if (!args.length) return null;
  const d = args[0].toLowerCase();
  if (d === 'by' && args.length >= 3) {
    const sx = Number(args[1]);
    const sy = Number(args[2]);
    if (!Number.isNaN(sx) && !Number.isNaN(sy)) return [sx, sy];
  }
  if (d === 'seek' || d === 'toward' || d === 'rld') {
    if (ctx.stepX !== 0 || ctx.stepY !== 0) return [Math.sign(ctx.stepX), Math.sign(ctx.stepY)];
    return null;
  }
  if (d === 'opp' || d === 'oppdir') {
    if (ctx.stepX !== 0) return [-Math.sign(ctx.stepX), 0];
    if (ctx.stepY !== 0) return [0, -Math.sign(ctx.stepY)];
    return null;
  }
  if (d === 'cw' || d === 'clockwise') return rotateDir(ctx.stepX, ctx.stepY, true);
  if (d === 'ccw' || d === 'counter') return rotateDir(ctx.stepX, ctx.stepY, false);
  if (d === 'rnd' || d === 'random') {
    const keys = Object.keys(DIR).filter((k) => ['north', 'south', 'east', 'west'].includes(k));
    const pick = keys[Math.floor(Math.random() * keys.length)];
    return DIR[pick] ?? null;
  }
  if (d in DIR) return DIR[d];
  const nx = Number(args[0]);
  const ny = Number(args[1]);
  if (!Number.isNaN(nx) && !Number.isNaN(ny)) return [nx, ny];
  return null;
}

function rotateDir(sx: number, sy: number, cw: boolean): [number, number] | null {
  if (sx === 0 && sy === -1) return cw ? [1, 0] : [-1, 0];
  if (sx === 1 && sy === 0) return cw ? [0, 1] : [0, -1];
  if (sx === 0 && sy === 1) return cw ? [-1, 0] : [1, 0];
  if (sx === -1 && sy === 0) return cw ? [0, -1] : [0, 1];
  return null;
}

function executeCommand(line: OopLine & { kind: 'command' }, rt: OopRuntime, ctx: OopContext): OopResult {
  const { name, args } = line;

  switch (name) {
    case 'end':
      rt.ip = -1;
      return { status: 'end' };
    case 'die':
      return { status: 'die' };
    case 'idle':
      return { status: 'idle' };
    case 'restart':
      return { status: 'restart' };
    case 'endgame':
      return { status: 'endgame' };
    case 'lock':
      rt.locked = true;
      return { status: 'running' };
    case 'unlock':
      rt.locked = false;
      return { status: 'running' };
    case 'bind':
      if (args[0]) return { status: 'bind', label: args[0].replace(/^:/, '').toLowerCase() };
      return { status: 'running' };
    case 'zap':
      if (args[0]) rt.program.zapped.add(args[0].replace(/^:/, '').toLowerCase());
      return { status: 'running' };
    case 'restore':
      if (args[0]) rt.program.zapped.delete(args[0].replace(/^:/, '').toLowerCase());
      return { status: 'running' };
    case 'set': {
      const f = args[0]?.toLowerCase();
      if (f) ctx.flags[f] = true;
      return { status: 'running' };
    }
    case 'clear': {
      const f = args[0]?.toLowerCase();
      if (f) ctx.flags[f] = false;
      return { status: 'running' };
    }
    case 'cycle': {
      const c = Number(args[0]);
      if (!Number.isNaN(c)) ctx.cycle = Math.max(1, Math.min(255, c));
      return { status: 'running' };
    }
    case 'say': {
      const text = args.join(' ').replace(/\/n/gi, '\n').replace(/;\s*/g, '\n');
      return { status: 'say', text };
    }
    case 'go':
    case 'walk': {
      const dir = parseDir(args, ctx);
      if (!dir) return { status: 'running' };
      return { status: 'move', dx: dir[0], dy: dir[1], mode: name as 'go' | 'walk' };
    }
    case 'try': {
      const dir = parseDir(args, ctx);
      if (!dir) return { status: 'running' };
      const nx = ctx.x + dir[0];
      const ny = ctx.y + dir[1];
      if (!ctx.isBlocked(nx, ny)) {
        return { status: 'move', dx: dir[0], dy: dir[1], mode: 'try' };
      }
      if (args.length > 1) {
        const fail = args.slice(1).join(' ').replace(/^#/, '');
        if (jumpToLabel(rt, fail) || jumpToLabel(rt, fail.split(' ')[0])) {
          return { status: 'running' };
        }
      }
      return { status: 'running' };
    }
    case 'shoot': {
      const dir = parseDir(args, ctx);
      if (!dir) return { status: 'running' };
      return { status: 'shoot', dx: dir[0], dy: dir[1] };
    }
    case 'give':
      applyGive(ctx, args);
      return { status: 'running' };
    case 'take':
      if (!applyTake(ctx, args)) {
        const label = args.find((a) => !['health', 'ammo', 'gem', 'gems', 'torch', 'torches', 'key', 'keys'].includes(a.toLowerCase()) && Number.isNaN(Number(a)));
        if (label) jumpToLabel(rt, label.replace(/^#/, ''));
      }
      return { status: 'running' };
    case 'if':
      handleIf(args, rt, ctx);
      return { status: 'running' };
    case 'send': {
      let target = args[0]?.toLowerCase() ?? 'self';
      let label = (args[1] ?? '')?.replace(/^:/, '').toLowerCase() ?? '';
      if (!label && target.includes(':')) {
        const parts = target.split(':');
        target = parts[0];
        label = parts.slice(1).join(':');
      }
      if (!label) label = target;
      if (target === 'self' || target === ctx.objectName.toLowerCase()) {
        jumpToLabel(rt, label);
        return { status: 'running' };
      }
      return { status: 'send', target, label };
    }
    case 'change': {
      const e = Number(args[0]);
      const c = args[1] !== undefined ? Number(args[1]) : undefined;
      if (!Number.isNaN(e)) return { status: 'change', elementId: e, color: c !== undefined && !Number.isNaN(c) ? c : undefined };
      return { status: 'running' };
    }
    case 'put': {
      const e = Number(args[0]);
      const c = Number(args[1] ?? 0);
      if (!Number.isNaN(e)) return { status: 'put', elementId: e, color: c };
      return { status: 'running' };
    }
    case 'become': {
      const e = Number(args[0]);
      const c = args[1] !== undefined ? Number(args[1]) : undefined;
      if (!Number.isNaN(e)) return { status: 'become', elementId: e, color: c };
      return { status: 'running' };
    }
    case 'char': {
      const c = Number(args[0]);
      if (!Number.isNaN(c)) ctx.elementId = c;
      return { status: 'running' };
    }
    case 'color': {
      const fg = Number(args[0]);
      const bg = args[1] !== undefined ? Number(args[1]) : undefined;
      if (!Number.isNaN(fg)) {
        ctx.color = bg !== undefined && !Number.isNaN(bg) ? (fg & 0x0f) | ((bg & 0x0f) << 4) : fg;
      }
      return { status: 'running' };
    }
    case 'play':
      return { status: 'play', notes: args.join(' ') };
    case 'duplicate':
      return { status: 'duplicate' };
    case 'throwstar':
      return { status: 'shoot', dx: ctx.stepX || 0, dy: ctx.stepY || -1 };
    case 'wait':
      return { status: 'idle' };
    default:
      if (jumpToLabel(rt, name)) return { status: 'running' };
      return { status: 'unsupported', command: name };
  }
}

function handleIf(args: string[], rt: OopRuntime, ctx: OopContext) {
  if (args.length < 2) return;
  let i = 0;
  let neg = false;
  if (args[i]?.toLowerCase() === 'not') { neg = true; i++; }

  const kw = args[i]?.toLowerCase() ?? '';
  i++;
  let ok = false;

  if (kw === 'flag' || kw === 'aligned') {
    ok = !!ctx.flags[args[i]?.toLowerCase() ?? ''];
    i++;
  } else if (kw === 'blocked') {
    const d = parseDir(args.slice(i), ctx);
    if (d) ok = ctx.isBlocked(ctx.x + d[0], ctx.y + d[1]);
    i += 2;
  } else if (kw === 'any') {
    ok = true;
  } else if (kw.startsWith('$') || (args[i] && isNaN(Number(args[i])) && !['health', 'ammo', 'gem', 'gems', 'torch', 'torches', 'key', 'keys'].includes(kw))) {
    const needle = kw.startsWith('$') ? kw.slice(1) : kw;
    ok = ctx.flagStrings.some((f) => f.toLowerCase().includes(needle.toLowerCase()));
  } else {
    const item = kw;
    const amt = Number(args[i]);
    i++;
    ok = checkInv(ctx, item, amt);
  }

  if (neg) ok = !ok;
  if (ok && i < args.length) {
    jumpToLabel(rt, args[i].replace(/^#/, '').toLowerCase());
  }
}

function checkInv(ctx: OopContext, item: string, amount: number): boolean {
  switch (item) {
    case 'health': return ctx.inventory.health >= amount;
    case 'ammo': return ctx.inventory.ammo >= amount;
    case 'gem':
    case 'gems': return ctx.inventory.gems >= amount;
    case 'torch':
    case 'torches': return ctx.inventory.torches >= amount;
    case 'key':
    case 'keys': return ctx.inventory.keys.filter(Boolean).length >= amount;
    default: return !!ctx.flags[item];
  }
}

function applyGive(ctx: OopContext, args: string[]) {
  if (args.length < 2) return;
  const item = args[0].toLowerCase();
  const amt = Number(args[1]);
  if (Number.isNaN(amt)) return;
  switch (item) {
    case 'health': ctx.inventory.health = Math.min(100, ctx.inventory.health + amt); break;
    case 'ammo': ctx.inventory.ammo += amt; break;
    case 'gem':
    case 'gems': ctx.inventory.gems += amt; break;
    case 'torch':
    case 'torches': ctx.inventory.torches += amt; break;
    case 'key':
    case 'keys': {
      const idx = ctx.inventory.keys.findIndex((k) => !k);
      if (idx >= 0) ctx.inventory.keys[idx] = true;
      break;
    }
    default: ctx.flags[item] = true;
  }
}

function applyTake(ctx: OopContext, args: string[]): boolean {
  if (args.length < 2) return false;
  const item = args[0].toLowerCase();
  const amt = Number(args[1]);
  if (Number.isNaN(amt)) return false;
  switch (item) {
    case 'health':
      if (ctx.inventory.health < amt) return false;
      ctx.inventory.health -= amt;
      return true;
    case 'ammo':
      if (ctx.inventory.ammo < amt) return false;
      ctx.inventory.ammo -= amt;
      return true;
    case 'gem':
    case 'gems':
      if (ctx.inventory.gems < amt) return false;
      ctx.inventory.gems -= amt;
      return true;
    case 'torch':
    case 'torches':
      if (ctx.inventory.torches < amt) return false;
      ctx.inventory.torches -= amt;
      return true;
    case 'key':
    case 'keys': {
      const used = ctx.inventory.keys.lastIndexOf(true);
      if (used < 0) return false;
      ctx.inventory.keys[used] = false;
      return true;
    }
    default:
      if (!ctx.flags[item]) return false;
      ctx.flags[item] = false;
      return true;
  }
}

export function extractOopCommands(source: string): Set<string> {
  const cmds = new Set<string>();
  const merged = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\$/gm, '');
  for (const line of merged.split('\n')) {
    const parts = line.split(/[;\s]+/);
    for (const p of parts) {
      if (p.startsWith('#')) cmds.add(p.slice(1).split(/[/\s]/)[0].toLowerCase());
      if (p.startsWith('?')) cmds.add('try');
      if (p.startsWith(':')) cmds.add('label');
    }
  }
  return cmds;
}

export { RESERVED };
