/**
 * ZZT 3.2 legacy runtime — stat-order tick loop, under-tiles, full OOP VM.
 */
import type {
  BoardSnapshot,
  RenderableObject,
  RuntimeEvent,
  TzzBoard,
  TzzObject,
  TzzProject,
} from '@/format/types';
import { terrainIndex } from '@/format/types';
import type { PlayerCommand } from '@/engine/Engine';
import {
  createOopRuntime,
  jumpToLabel,
  runOopUntilBlock,
  type OopContext,
  type OopRuntime,
  type OopResult,
} from '@/compat-zzt/zztRuntime/oopVm';
import { ZZT_ELEMENT_MAP } from '@/renderer/Palette';
import { TERRAIN_PALETTE } from '@/renderer/Palette';

export type LegacyEntity = TzzObject & {
  runtimeId: string;
  statIndex: number;
  cycle: number;
  stepX: number;
  stepY: number;
  p1: number;
  p2: number;
  p3: number;
  elementId: number;
  colorByte: number;
  underTile: { elementId: number; color: number };
  oop: OopRuntime | null;
  walkDx: number;
  walkDy: number;
  dead: boolean;
  locked: boolean;
};

export type LegacyEngineState = {
  project: TzzProject;
  boardId: string;
  entities: LegacyEntity[];
  terrain: TzzBoard['terrain'];
  tileElements: Array<{ elementId: number; color: number }>;
  inventory: {
    health: number;
    ammo: number;
    gems: number;
    torches: number;
    score: number;
    keys: boolean[];
  };
  flags: Record<string, boolean>;
  flagStrings: string[];
  events: RuntimeEvent[];
  messageQueue: string[];
  activeMessage: string | null;
  boardTick: number;
  actorIndex: number;
  gameOver: boolean;
  won: boolean;
  warnings: string[];
};

let nextId = 1;
const rid = () => `lg_${nextId++}`;

const SOLID_E = new Set([1, 12, 15, 18, 39, 11, 14]);

function entityFromObject(obj: TzzObject, statIndex: number): LegacyEntity {
  const raw = (obj.compat?.raw ?? {}) as Record<string, number>;
  const elementId = (obj.compat?.sourceElementId as number) ?? 0;
  const startIp = raw.currentInstruction ?? 0;
  const oop = obj.script?.language === 'zzt-oop' && obj.script.source
    ? createOopRuntime(obj.script.source, startIp >= 0 ? startIp : 0)
    : null;

  return {
    ...obj,
    runtimeId: rid(),
    statIndex,
    cycle: Math.max(1, raw.cycle ?? 1),
    stepX: raw.stepX ?? 0,
    stepY: raw.stepY ?? 0,
    p1: raw.p1 ?? 0,
    p2: raw.p2 ?? 0,
    p3: raw.p3 ?? 0,
    elementId,
    colorByte: obj.compat?.sourceColor ?? 0,
    underTile: { elementId: 0, color: 0 },
    oop,
    walkDx: 0,
    walkDy: 0,
    dead: false,
    locked: false,
  };
}

function initGlobals(project: TzzProject) {
  const g = (project.metadata as Record<string, unknown>)?.zztGlobals as {
    playerHealth?: number;
    playerAmmo?: number;
    playerGems?: number;
    playerTorches?: number;
    playerScore?: number;
    playerKeys?: boolean[];
    flags?: string[];
  } | undefined;

  return {
    health: g?.playerHealth ?? 100,
    ammo: g?.playerAmmo ?? 0,
    gems: g?.playerGems ?? 0,
    torches: g?.playerTorches ?? 0,
    score: g?.playerScore ?? 0,
    keys: g?.playerKeys?.length === 7 ? [...g.playerKeys] : Array(7).fill(false),
    flagStrings: g?.flags ?? Array(10).fill(''),
  };
}

export function createLegacyEngine(project: TzzProject, startBoardId?: string): LegacyEngineState {
  nextId = 1;
  const boardId = startBoardId ?? project.startBoardId;
  const board = project.boards[boardId];
  if (!board) throw new Error(`Board not found: ${boardId}`);

  const globals = initGlobals(project);
  const entities = board.objects
    .map((o, i) => entityFromObject(o, (o.compat?.sourceStatIndex as number) ?? i))
    .sort((a, b) => a.statIndex - b.statIndex);

  const tileElements = board.terrain.map((_, i) => {
    const cell = board.terrain[i];
    const wall = cell?.type === 'wall';
    return { elementId: wall ? 12 : 0, color: 0x11 };
  });

  return {
    project,
    boardId,
    entities,
    terrain: board.terrain.map((t) => ({ ...t })),
    tileElements,
    inventory: {
      health: globals.health,
      ammo: globals.ammo,
      gems: globals.gems,
      torches: globals.torches,
      score: globals.score,
      keys: globals.keys,
    },
    flags: {},
    flagStrings: globals.flagStrings,
    events: [],
    messageQueue: [],
    activeMessage: null,
    boardTick: 1,
    actorIndex: 0,
    gameOver: false,
    won: false,
    warnings: [],
  };
}

function getBoard(state: LegacyEngineState): TzzBoard {
  const b = state.project.boards[state.boardId];
  if (!b) throw new Error(`Board missing: ${state.boardId}`);
  return b;
}

function findPlayer(state: LegacyEngineState) {
  return state.entities.find((e) => !e.dead && (e.type === 'player' || e.elementId === 2));
}

function entityAt(state: LegacyEngineState, x: number, y: number, exclude?: string) {
  return state.entities.find((e) => !e.dead && e.x === x && e.y === y && e.runtimeId !== exclude);
}

function tileSolid(state: LegacyEngineState, x: number, y: number): boolean {
  const board = getBoard(state);
  if (x < 0 || y < 0 || x >= board.width || y >= board.height) return true;
  const i = terrainIndex(board.width, x, y);
  const te = state.tileElements[i];
  if (te && SOLID_E.has(te.elementId)) return true;
  const cell = state.terrain[i];
  return cell?.type === 'wall' || cell?.type === 'breakable-wall';
}

function isBlocked(state: LegacyEngineState, x: number, y: number, mover?: LegacyEntity): boolean {
  if (tileSolid(state, x, y)) return true;
  const ent = entityAt(state, x, y, mover?.runtimeId);
  if (!ent) return false;
  if (ent.solid || SOLID_E.has(ent.elementId)) return true;
  return false;
}

function makeCtx(state: LegacyEngineState, ent: LegacyEntity): OopContext {
  const board = getBoard(state);
  return {
    flags: state.flags,
    flagStrings: state.flagStrings,
    inventory: {
      health: state.inventory.health,
      ammo: state.inventory.ammo,
      gems: state.inventory.gems,
      torches: state.inventory.torches,
      keys: state.inventory.keys,
    },
    boardWidth: board.width,
    boardHeight: board.height,
    isBlocked: (x, y) => isBlocked(state, x, y, ent),
    isWater: (x, y) => {
      const i = terrainIndex(board.width, x, y);
      return state.tileElements[i]?.elementId === 13;
    },
    isForest: (x, y) => {
      const i = terrainIndex(board.width, x, y);
      return state.tileElements[i]?.elementId === 14;
    },
    getElementAt: (x, y) => {
      const e = entityAt(state, x, y);
      if (e) return e.elementId;
      const i = terrainIndex(board.width, x, y);
      return state.tileElements[i]?.elementId ?? 0;
    },
    x: ent.x,
    y: ent.y,
    stepX: ent.stepX,
    stepY: ent.stepY,
    p1: ent.p1,
    p2: ent.p2,
    p3: ent.p3,
    cycle: ent.cycle,
    elementId: ent.elementId,
    color: ent.colorByte,
    objectName: ent.oop?.program.objectName ?? ent.type,
  };
}

function syncCtx(state: LegacyEngineState, ent: LegacyEntity, ctx: OopContext) {
  ent.x = ctx.x;
  ent.y = ctx.y;
  ent.cycle = ctx.cycle;
  ent.stepX = ctx.stepX;
  ent.stepY = ctx.stepY;
  ent.p1 = ctx.p1;
  ent.p2 = ctx.p2;
  ent.p3 = ctx.p3;
  ent.elementId = ctx.elementId;
  ent.colorByte = ctx.color;
  state.inventory.health = ctx.inventory.health;
  state.inventory.ammo = ctx.inventory.ammo;
  state.inventory.gems = ctx.inventory.gems;
  state.inventory.torches = ctx.inventory.torches;
}

function pushMessage(state: LegacyEngineState, text: string) {
  state.events.push({ type: 'message', text });
  state.messageQueue.push(text);
  if (!state.activeMessage) state.activeMessage = state.messageQueue.shift() ?? null;
}

function sendLabel(state: LegacyEngineState, label: string, sender?: LegacyEntity, target?: string) {
  const lower = label.replace(/^:/, '').toLowerCase();
  const t = target?.toLowerCase() ?? 'self';

  if (t === 'all') {
    for (const e of state.entities) {
      if (!e.dead && !e.locked && e.oop) {
        jumpToLabel(e.oop, lower);
        runEntity(state, e);
      }
    }
    return;
  }
  if (t === 'others' && sender) {
    for (const e of state.entities) {
      if (!e.dead && e.runtimeId !== sender.runtimeId && !e.locked && e.oop) {
        jumpToLabel(e.oop, lower);
        runEntity(state, e);
      }
    }
    return;
  }
  if (t === 'self' && sender?.oop) {
    jumpToLabel(sender.oop, lower);
    runEntity(state, sender);
    return;
  }
  const name = t === 'self' ? sender?.oop?.program.objectName.toLowerCase() : t;
  for (const e of state.entities) {
    if (e.dead || e.locked || !e.oop) continue;
    if (e.oop.program.objectName.toLowerCase() === name) {
      jumpToLabel(e.oop, lower);
      runEntity(state, e);
    }
  }
}

function applyResult(state: LegacyEngineState, ent: LegacyEntity, result: OopResult, ctx: OopContext): boolean {
  syncCtx(state, ent, ctx);
  switch (result.status) {
    case 'running':
    case 'end':
    case 'idle':
      return result.status !== 'end';
    case 'die':
      ent.dead = true;
      return false;
    case 'say':
      pushMessage(state, result.text);
      return false;
    case 'send':
      sendLabel(state, result.label, ent, result.target);
      return true;
    case 'move': {
      const nx = ent.x + result.dx;
      const ny = ent.y + result.dy;
      if (!isBlocked(state, nx, ny, ent)) {
        const bumped = entityAt(state, nx, ny, ent.runtimeId);
        if (bumped) sendLabel(state, 'touch', ent, bumped.oop?.program.objectName);
        restoreUnder(state, ent);
        ent.x = nx;
        ent.y = ny;
        ctx.x = nx;
        ctx.y = ny;
        if (result.mode === 'walk') {
          ent.walkDx = result.dx;
          ent.walkDy = result.dy;
        }
      } else if (result.mode !== 'try') {
        return false;
      }
      return true;
    }
    case 'shoot':
      return true;
    case 'change':
    case 'become':
      applyElement(ent, result.elementId, result.color);
      return true;
    case 'put':
      return true;
    case 'bind':
      if (ent.oop) jumpToLabel(ent.oop, result.label);
      return true;
    case 'duplicate':
      return true;
    case 'play':
      return true;
    case 'restart':
      state.boardId = state.project.startBoardId;
      reloadBoard(state);
      return false;
    case 'endgame':
      state.gameOver = true;
      pushMessage(state, 'Game Over');
      return false;
    case 'unsupported':
      if (!state.warnings.includes(result.command)) state.warnings.push(`#${result.command}`);
      return false;
  }
}

function applyElement(ent: LegacyEntity, elementId: number, color?: number) {
  const m = ZZT_ELEMENT_MAP[elementId];
  ent.elementId = elementId;
  if (m) {
    ent.type = m.type;
    ent.glyph = m.glyph;
    if (m.solid) ent.solid = true;
  }
  if (color !== undefined) ent.colorByte = color;
}

function restoreUnder(state: LegacyEngineState, ent: LegacyEntity) {
  const board = getBoard(state);
  const i = terrainIndex(board.width, ent.x, ent.y);
  state.tileElements[i] = { ...ent.underTile };
}

function runEntity(state: LegacyEngineState, ent: LegacyEntity) {
  if (!ent.oop || ent.dead) return;
  const ctx = makeCtx(state, ent);
  let guard = 0;
  while (guard++ < 256) {
    const result = runOopUntilBlock(ent.oop, ctx);
    const cont = applyResult(state, ent, result, ctx);
    if (!cont) break;
  }
}

function reloadBoard(state: LegacyEngineState) {
  const board = getBoard(state);
  const player = findPlayer(state);
  state.entities = board.objects
    .map((o, i) => entityFromObject(o, (o.compat?.sourceStatIndex as number) ?? i))
    .sort((a, b) => a.statIndex - b.statIndex);
  if (player) {
    const np = findPlayer(state);
    if (np) { np.x = player.x; np.y = player.y; }
  }
  state.actorIndex = 0;
}

function tryPickup(state: LegacyEngineState, player: LegacyEntity, ent: LegacyEntity): boolean {
  switch (ent.type) {
    case 'gem':
      state.inventory.gems++;
      state.inventory.health = Math.min(100, state.inventory.health + 1);
      state.inventory.score += 10;
      ent.dead = true;
      break;
    case 'ammo':
      state.inventory.ammo += ent.p1 || 5;
      ent.dead = true;
      break;
    case 'torch':
      state.inventory.torches++;
      ent.dead = true;
      break;
    case 'health':
      state.inventory.health = Math.min(100, state.inventory.health + 20);
      ent.dead = true;
      break;
    case 'key': {
      const c = ent.colorByte & 0x07;
      if (c > 0 && c <= 7 && !state.inventory.keys[c - 1]) {
        state.inventory.keys[c - 1] = true;
        pushMessage(state, 'You now have the key.');
        ent.dead = true;
      } else pushMessage(state, 'You already have this key.');
      break;
    }
    case 'door': {
      const c = ((ent.colorByte & 0x70) >> 4) || 1;
      if (c > 0 && c <= 7 && state.inventory.keys[c - 1]) {
        state.inventory.keys[c - 1] = false;
        ent.dead = true;
        pushMessage(state, 'The door opens!');
      } else {
        pushMessage(state, 'The door is locked.');
        return false;
      }
      break;
    }
    default:
      if (ent.oop) sendLabel(state, 'touch', player, ent.oop.program.objectName);
      return false;
  }
  state.events.push({ type: 'inventory-changed' });
  return true;
}

function transitionBoard(state: LegacyEngineState, toId: string, px?: number, py?: number) {
  if (!state.project.boards[toId]) return;
  const player = findPlayer(state);
  state.boardId = toId;
  reloadBoard(state);
  const msg = getBoard(state).metadata?.zztMessage as string | undefined;
  if (msg) pushMessage(state, msg);
  const np = findPlayer(state);
  if (np && player) {
    np.x = px ?? np.x;
    np.y = py ?? np.y;
  }
  state.events.push({ type: 'board-transition', toBoardId: toId, x: px ?? 0, y: py ?? 0 });
}

function checkEdge(state: LegacyEngineState, player: LegacyEntity) {
  const board = getBoard(state);
  const ex = board.exits;
  if (player.x <= 0 && ex.west) { transitionBoard(state, ex.west, board.width - 2, player.y); return true; }
  if (player.x >= board.width - 1 && ex.east) { transitionBoard(state, ex.east, 1, player.y); return true; }
  if (player.y <= 0 && ex.north) { transitionBoard(state, ex.north, player.x, board.height - 2); return true; }
  if (player.y >= board.height - 1 && ex.south) { transitionBoard(state, ex.south, player.x, 1); return true; }
  return false;
}

function tryMovePlayer(state: LegacyEngineState, dx: number, dy: number) {
  const player = findPlayer(state);
  if (!player) return;
  const board = getBoard(state);
  const nx = player.x + dx;
  const ny = player.y + dy;

  if (nx < 0 || ny < 0 || nx >= board.width || ny >= board.height) {
    checkEdge(state, player);
    return;
  }
  if (isBlocked(state, nx, ny, player)) {
    const t = entityAt(state, nx, ny, player.runtimeId);
    if (t?.oop) sendLabel(state, 'touch', player, t.oop.program.objectName);
    return;
  }
  const target = entityAt(state, nx, ny, player.runtimeId);
  if (target && !tryPickup(state, player, target)) return;
  player.x = nx;
  player.y = ny;
}

export function legacyApplyCommand(state: LegacyEngineState, command: PlayerCommand): LegacyEngineState {
  if (state.gameOver || state.won) return state;
  if (state.activeMessage) {
    if (command.type === 'confirm' || command.type === 'move' || command.type === 'wait') {
      state.activeMessage = state.messageQueue.shift() ?? null;
    }
    return state;
  }
  if (command.type === 'move') tryMovePlayer(state, command.dx, command.dy);
  else if (command.type === 'confirm') {
    const player = findPlayer(state);
    if (!player) return state;
    for (const e of state.entities) {
      if (e.dead || e.runtimeId === player.runtimeId) continue;
      if (Math.abs(e.x - player.x) + Math.abs(e.y - player.y) === 1 && e.oop) {
        sendLabel(state, 'touch', player, e.oop.program.objectName);
      }
    }
  }
  return state;
}

export function legacyTick(state: LegacyEngineState): LegacyEngineState {
  if (state.activeMessage || state.gameOver || state.won) return state;

  const sorted = [...state.entities].filter((e) => !e.dead).sort((a, b) => a.statIndex - b.statIndex);
  if (state.actorIndex >= sorted.length) {
    state.boardTick++;
    if (state.boardTick > 420) state.boardTick = 1;
    state.actorIndex = 0;
    return state;
  }

  const ent = sorted[state.actorIndex];
  state.actorIndex++;

  if (ent.type === 'player') return state;

  if (ent.cycle > 0 && state.boardTick % ent.cycle === 0) {
    if (ent.walkDx || ent.walkDy) {
      const nx = ent.x + ent.walkDx;
      const ny = ent.y + ent.walkDy;
      if (!isBlocked(state, nx, ny, ent)) {
        restoreUnder(state, ent);
        ent.x = nx;
        ent.y = ny;
      } else {
        ent.walkDx = 0;
        ent.walkDy = 0;
      }
    }
    if (ent.oop) runEntity(state, ent);
    else runBuiltin(state, ent);
  }

  return state;
}

function runBuiltin(state: LegacyEngineState, ent: LegacyEntity) {
  if (ent.type === 'lion' || ent.type === 'tiger') {
    const player = findPlayer(state);
    if (!player) return;
    const dx = Math.sign(player.x - ent.x);
    const dy = Math.sign(player.y - ent.y);
    const mx = Math.abs(dx) >= Math.abs(dy) ? dx : 0;
    const my = Math.abs(dy) > Math.abs(dx) ? dy : 0;
    const nx = ent.x + mx;
    const ny = ent.y + my;
    if (!isBlocked(state, nx, ny, ent)) {
      restoreUnder(state, ent);
      ent.x = nx;
      ent.y = ny;
    }
  }
}

export function legacyCreateSnapshot(state: LegacyEngineState): BoardSnapshot {
  const board = getBoard(state);
  const terrainObjects: RenderableObject[] = [];
  for (let y = 0; y < board.height; y++) {
    for (let x = 0; x < board.width; x++) {
      const cell = state.terrain[terrainIndex(board.width, x, y)];
      const pal = TERRAIN_PALETTE[cell?.type ?? 'floor'] ?? TERRAIN_PALETTE.floor;
      terrainObjects.push({
        id: `t_${x}_${y}`, type: cell?.type ?? 'floor', x, y,
        glyph: cell?.glyph ?? pal.glyph, fg: cell?.fg ?? pal.fg, bg: cell?.bg ?? pal.bg,
      });
    }
  }
  const objectLayer: RenderableObject[] = state.entities.filter((e) => !e.dead).map((e) => ({
    id: e.runtimeId, type: e.type, x: e.x, y: e.y, glyph: e.glyph, fg: e.fg, bg: e.bg,
  }));

  return {
    boardId: state.boardId,
    width: board.width,
    height: board.height,
    terrain: state.terrain,
    objects: [...terrainObjects, ...objectLayer],
    ui: {
      health: state.inventory.health,
      ammo: state.inventory.ammo,
      gems: state.inventory.gems,
      keys: state.inventory.keys.map((k, i) => (k ? `key${i}` : '')).filter(Boolean),
      score: state.inventory.score,
      message: state.activeMessage ?? undefined,
    },
  };
}

export function legacyDrainEvents(state: LegacyEngineState): RuntimeEvent[] {
  const ev = [...state.events];
  state.events = [];
  return ev;
}
