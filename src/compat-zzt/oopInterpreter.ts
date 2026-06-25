import { parseOop } from './oopParser';
import type { OopLine, OopProgram } from './oopParser';
import { cloneProgram } from './oopParser';

export type OopResult =
  | { status: 'running' }
  | { status: 'end' }
  | { status: 'die' }
  | { status: 'say'; text: string }
  | { status: 'wait'; cycles: number }
  | { status: 'send'; target: string; label: string }
  | { status: 'move'; dx: number; dy: number; mode: 'go' | 'walk' | 'try' }
  | { status: 'shoot'; dx: number; dy: number }
  | { status: 'change'; elementId: number; color?: number }
  | { status: 'unsupported'; command: string };

export type OopContext = {
  flags: Record<string, boolean>;
  inventory: {
    health: number;
    ammo: number;
    gems: number;
    torches: number;
    keys: number;
  };
  boardWidth: number;
  boardHeight: number;
  isBlocked: (x: number, y: number) => boolean;
  isSolid: (x: number, y: number) => boolean;
  getObjectAt: (x: number, y: number) => string | null;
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
};

export type OopRuntime = {
  program: OopProgram;
  ip: number;
  locked: boolean;
  bindLabel: string | null;
};

export function createOopRuntime(source: string): OopRuntime {
  return {
    program: parseOop(source),
    ip: 0,
    locked: false,
    bindLabel: null,
  };
}

export function createOopRuntimeFromProgram(program: OopProgram): OopRuntime {
  return {
    program: cloneProgram(program),
    ip: 0,
    locked: false,
    bindLabel: null,
  };
}

const DIR_MAP: Record<string, [number, number]> = {
  north: [0, -1],
  south: [0, 1],
  east: [1, 0],
  west: [-1, 0],
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
  'n': [0, -1],
  's': [0, 1],
  'e': [1, 0],
  'w': [-1, 0],
};

function parseDirection(args: string[], ctx: OopContext): [number, number] | null {
  if (args.length === 0) return null;
  const d = args[0].toLowerCase();
  if (d === 'by' && args.length >= 3) {
    const sx = Number(args[1]);
    const sy = Number(args[2]);
    if (!Number.isNaN(sx) && !Number.isNaN(sy)) return [sx, sy];
  }
  if (d === 'seek' || d === 'toward') return [ctx.stepX, ctx.stepY];
  if (d in DIR_MAP) return DIR_MAP[d];
  const nx = Number(args[0]);
  const ny = Number(args[1]);
  if (!Number.isNaN(nx) && !Number.isNaN(ny)) return [nx, ny];
  return DIR_MAP[d] ?? null;
}

function parseItem(args: string[]): { item: string; amount: number; label?: string } | null {
  if (args.length < 2) return null;
  const item = args[0].toLowerCase();
  const amount = Number(args[1]);
  const label = args[2];
  if (Number.isNaN(amount)) return null;
  return { item, amount, label };
}

export function jumpToLabel(rt: OopRuntime, label: string): boolean {
  const key = label.toLowerCase();
  if (rt.program.zapped.has(key)) return false;
  const idx = rt.program.labelIndex.get(key);
  if (idx === undefined) return false;
  rt.ip = idx;
  return true;
}

export function runOopUntilBlock(rt: OopRuntime, ctx: OopContext, maxSteps = 256): OopResult {
  let steps = 0;
  while (steps < maxSteps && rt.ip < rt.program.lines.length) {
    const line = rt.program.lines[rt.ip];
    rt.ip++;
    steps++;

    if (line.kind === 'label') continue;

    const result = executeCommand(line, rt, ctx);
    if (result.status !== 'running') return result;
  }
  return { status: 'end' };
}

function executeCommand(line: OopLine & { kind: 'command' }, rt: OopRuntime, ctx: OopContext): OopResult {
  const { name, args } = line;

  switch (name) {
    case 'end':
      return { status: 'end' };

    case 'die':
      return { status: 'die' };

    case 'lock':
      rt.locked = true;
      return { status: 'running' };

    case 'unlock':
      rt.locked = false;
      return { status: 'running' };

    case 'bind': {
      const label = args[0]?.toLowerCase();
      if (label) rt.bindLabel = label;
      return { status: 'running' };
    }

    case 'zap': {
      const label = args[0]?.toLowerCase();
      if (label) rt.program.zapped.add(label);
      return { status: 'running' };
    }

    case 'restore': {
      const label = args[0]?.toLowerCase();
      if (label) rt.program.zapped.delete(label);
      return { status: 'running' };
    }

    case 'set': {
      const flag = args[0]?.toLowerCase();
      if (flag) ctx.flags[flag] = true;
      return { status: 'running' };
    }

    case 'clear': {
      const flag = args[0]?.toLowerCase();
      if (flag) ctx.flags[flag] = false;
      return { status: 'running' };
    }

    case 'cycle': {
      const c = Number(args[0]);
      if (!Number.isNaN(c)) ctx.cycle = Math.max(1, Math.min(255, c));
      return { status: 'running' };
    }

    case 'say': {
      const text = args.join(' ').replace(/\/n/gi, '\n');
      return { status: 'say', text };
    }

    case 'go':
    case 'walk': {
      const dir = parseDirection(args, ctx);
      if (!dir) return { status: 'running' };
      return { status: 'move', dx: dir[0], dy: dir[1], mode: name as 'go' | 'walk' };
    }

    case 'try': {
      const dir = parseDirection(args, ctx);
      if (!dir) return { status: 'running' };
      const nx = ctx.x + dir[0];
      const ny = ctx.y + dir[1];
      if (!ctx.isBlocked(nx, ny)) {
        return { status: 'move', dx: dir[0], dy: dir[1], mode: 'try' };
      }
      if (args.length > 1) {
        const failLabel = args[args.length - 1].replace(/^#/, '').toLowerCase();
        if (DIR_MAP[args[1]?.toLowerCase()] || args.length === 2) {
          jumpToLabel(rt, failLabel);
        } else {
          jumpToLabel(rt, args.slice(1).join(' ').replace(/^#/, '').toLowerCase());
        }
      }
      return { status: 'running' };
    }

    case 'shoot': {
      const dir = parseDirection(args, ctx);
      if (!dir) return { status: 'running' };
      return { status: 'shoot', dx: dir[0], dy: dir[1] };
    }

    case 'give': {
      const parsed = parseItem(args);
      if (!parsed) return { status: 'running' };
      applyGive(ctx, parsed.item, parsed.amount);
      return { status: 'running' };
    }

    case 'take': {
      const parsed = parseItem(args);
      if (!parsed) return { status: 'running' };
      if (!applyTake(ctx, parsed.item, parsed.amount)) {
        if (parsed.label) {
          jumpToLabel(rt, parsed.label);
        }
      }
      return { status: 'running' };
    }

    case 'if': {
      return handleIf(args, rt, ctx);
    }

    case 'send': {
      const target = args[0]?.toLowerCase() ?? 'self';
      const label = args[1]?.toLowerCase() ?? args[0]?.toLowerCase() ?? '';
      if (target === 'self' || target === rt.program.objectName.toLowerCase()) {
        jumpToLabel(rt, label);
        return { status: 'running' };
      }
      return { status: 'send', target, label };
    }

    case 'change': {
      const elementId = Number(args[0]);
      const color = args[1] !== undefined ? Number(args[1]) : undefined;
      if (!Number.isNaN(elementId)) {
        return { status: 'change', elementId, color: color !== undefined && !Number.isNaN(color) ? color : undefined };
      }
      return { status: 'running' };
    }

    case 'wait': {
      const cycles = Number(args[0]) || 1;
      return { status: 'wait', cycles };
    }

    case 'char': {
      const c = Number(args[0]);
      if (!Number.isNaN(c)) ctx.elementId = c;
      return { status: 'running' };
    }

    case 'color': {
      const fg = Number(args[0]);
      const bg = args[1] !== undefined ? Number(args[1]) : undefined;
      if (!Number.isNaN(fg)) ctx.color = bg !== undefined ? (fg & 0x0f) | ((bg & 0x0f) << 4) : fg;
      return { status: 'running' };
    }

    default:
      // Unknown commands try as send self:command
      if (jumpToLabel(rt, name)) return { status: 'running' };
      return { status: 'unsupported', command: name };
  }
}

function handleIf(args: string[], rt: OopRuntime, ctx: OopContext): OopResult {
  if (args.length < 2) return { status: 'running' };

  let i = 0;
  const cond = args[i]?.toLowerCase();
  let neg = false;
  if (cond === 'not') {
    neg = true;
    i++;
  }

  const keyword = args[i]?.toLowerCase();
  i++;

  let result = false;

  if (keyword === 'flag' || keyword === 'aligned' || ctx.flags[keyword ?? '']) {
    const flagName = args[i]?.toLowerCase();
    result = flagName ? !!ctx.flags[flagName] : false;
    i++;
  } else if (keyword === 'blocked') {
    const dir = parseDirection(args.slice(i), ctx);
    if (dir) {
      result = ctx.isBlocked(ctx.x + dir[0], ctx.y + dir[1]);
      i += args.slice(i).length > 1 && args[i + 1] !== undefined ? 2 : 1;
    }
  } else if (keyword === 'any') {
    result = true;
  } else {
    // item check: #if ammo 5 label
    const item = keyword ?? '';
    const amount = Number(args[i]);
    i++;
    result = checkInventory(ctx, item, amount);
  }

  if (neg) result = !result;

  if (result && i < args.length) {
    const label = args[i].replace(/^#/, '').toLowerCase();
    jumpToLabel(rt, label);
  }

  return { status: 'running' };
}

function checkInventory(ctx: OopContext, item: string, amount: number): boolean {
  switch (item) {
    case 'health': return ctx.inventory.health >= amount;
    case 'ammo': return ctx.inventory.ammo >= amount;
    case 'gem':
    case 'gems': return ctx.inventory.gems >= amount;
    case 'torch':
    case 'torches': return ctx.inventory.torches >= amount;
    case 'key':
    case 'keys': return ctx.inventory.keys >= amount;
    default:
      return !!ctx.flags[item];
  }
}

function applyGive(ctx: OopContext, item: string, amount: number) {
  switch (item) {
    case 'health': ctx.inventory.health = Math.min(100, ctx.inventory.health + amount); break;
    case 'ammo': ctx.inventory.ammo += amount; break;
    case 'gem':
    case 'gems': ctx.inventory.gems += amount; break;
    case 'torch':
    case 'torches': ctx.inventory.torches += amount; break;
    case 'key':
    case 'keys': ctx.inventory.keys += amount; break;
    default: ctx.flags[item] = true;
  }
}

function applyTake(ctx: OopContext, item: string, amount: number): boolean {
  switch (item) {
    case 'health':
      if (ctx.inventory.health < amount) return false;
      ctx.inventory.health -= amount;
      return true;
    case 'ammo':
      if (ctx.inventory.ammo < amount) return false;
      ctx.inventory.ammo -= amount;
      return true;
    case 'gem':
    case 'gems':
      if (ctx.inventory.gems < amount) return false;
      ctx.inventory.gems -= amount;
      return true;
    case 'torch':
    case 'torches':
      if (ctx.inventory.torches < amount) return false;
      ctx.inventory.torches -= amount;
      return true;
    case 'key':
    case 'keys':
      if (ctx.inventory.keys < amount) return false;
      ctx.inventory.keys -= amount;
      return true;
    default:
      if (!ctx.flags[item]) return false;
      ctx.flags[item] = false;
      return true;
  }
}
