/**
 * ZZT 3.2 board runtime — plays directly from parsed ZztWorld (no lossy TZZ mapping).
 */
import type { BoardSnapshot, RenderableObject, RuntimeEvent } from '@/format/types';
import type { PlayerCommand } from '@/engine/Engine';
import type { ZztBoard, ZztGlobals, ZztStatElement, ZztTile, ZztWorld } from '../parserTypes';
import { BOARD_HEIGHT, BOARD_WIDTH } from '../parserTypes';
import { ZZT_ELEMENT_MAP, TERRAIN_PALETTE, zztColorToFgBg } from '@/renderer/Palette';
import {
  jumpToLabel,
  runOopUntilBlock,
  type OopContext,
  type OopResult,
  type OopRuntime,
} from './oopVm';
import {
  E_DUPLICATOR,
  E_EDGE,
  E_EMPTY,
  E_GEM,
  E_KEY,
  E_PASSAGE,
  E_PLAYER,
  E_PUSHER,
  E_TRANSPORTER,
  isSolidElement,
  tileIndex,
} from './elements';
import {
  blocksPlayer,
  isDoorElement,
  isPickupElement,
  isScrollElement,
  shouldSpawnTileActor,
  isHuntingCreature,
} from './elementBehavior';
import {
  findPassageDestination,
  isLit,
  runDuplicator,
  runPusher,
  runTransporter,
  spawnBullet,
  statElementForBoard,
  tickBullets,
  tickDarkness,
  tryUseTorch,
  type Bullet,
} from './builtinElements';
import {
  buildWorldScriptBank,
  resolveBindCode,
  statCodeToOop,
  type WorldScriptBank,
} from './worldScripts';

export type ZztActor = ZztStatElement & {
  runtimeId: string;
  elementId: number;
  color: number;
  oop: OopRuntime | null;
  dead: boolean;
  locked: boolean;
  walkDx: number;
  walkDy: number;
  fromTile: boolean;
};

export type ZztEngineState = {
  world: ZztWorld;
  boardIndex: number;
  baseTiles: ZztTile[];
  tiles: ZztTile[];
  actors: ZztActor[];
  bullets: Bullet[];
  scriptBank: WorldScriptBank;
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
  isDark: boolean;
  torchCycles: number;
  energyCycles: number;
  maxShots: number;
  lastPlayerDx: number;
  lastPlayerDy: number;
};

let nextId = 1;
const rid = () => `zz_${nextId++}`;

function initInventory(globals?: ZztGlobals) {
  return {
    health: globals?.playerHealth ?? 100,
    ammo: globals?.playerAmmo ?? 0,
    gems: globals?.playerGems ?? 0,
    torches: globals?.playerTorches ?? 0,
    score: globals?.playerScore ?? 0,
    keys: globals?.playerKeys?.length === 7 ? [...globals.playerKeys] : Array(7).fill(false),
  };
}

function actorFromStat(stat: ZztStatElement, board: ZztBoard): ZztActor {
  const idx = tileIndex(stat.x, stat.y);
  const surface = board.tiles[idx] ?? { elementId: 0, color: 0 };
  const isPlayer = stat.index === 0;
  const elementId = statElementForBoard(stat, surface, isPlayer);
  const color = isPlayer ? 0x1f : (surface.elementId ? surface.color : stat.underTile.color);
  const startIp = stat.currentInstruction ?? 0;
  const oop = statCodeToOop(stat.code, startIp > 0 ? startIp : 0);

  return {
    ...stat,
    runtimeId: rid(),
    elementId,
    color,
    oop,
    dead: false,
    locked: false,
    walkDx: 0,
    walkDy: 0,
    fromTile: false,
  };
}

let tileActorIndex = 1000;

function spawnTileActors(state: ZztEngineState, board: ZztBoard) {
  for (let y = 0; y < board.height; y++) {
    for (let x = 0; x < board.width; x++) {
      if (actorAt(state, x, y)) continue;
      const i = tileIndex(x, y);
      const t = state.baseTiles[i];
      if (!shouldSpawnTileActor(t.elementId)) continue;
      state.actors.push({
        index: tileActorIndex++,
        x,
        y,
        stepX: 0,
        stepY: 0,
        cycle: 3,
        p1: 0,
        p2: 0,
        p3: 0,
        follower: 0,
        leader: 0,
        underTile: { elementId: E_EMPTY, color: 0x11 },
        runtimeId: rid(),
        elementId: t.elementId,
        color: t.color,
        oop: null,
        dead: false,
        locked: false,
        walkDx: 0,
        walkDy: 0,
        fromTile: true,
      });
    }
  }
}

function loadBoard(state: ZztEngineState, boardIndex: number) {
  const board = state.world.boards[boardIndex];
  if (!board) throw new Error(`Board ${boardIndex} missing`);
  state.boardIndex = boardIndex;
  state.isDark = !!board.isDark;
  state.maxShots = board.maxShots ?? 0;
  state.bullets = [];
  tileActorIndex = 1000;
  state.baseTiles = board.tiles.map((t) => ({ ...t }));
  state.tiles = board.tiles.map((t) => ({ ...t }));
  state.actors = board.stats
    .map((s) => actorFromStat(s, board))
    .sort((a, b) => a.index - b.index);
  spawnTileActors(state, board);
  initActorTiles(state);
  state.actorIndex = 0;
  state.boardTick = 1;
  if (board.message) pushMessage(state, board.message);
}

function initActorTiles(state: ZztEngineState) {
  for (const actor of state.actors) {
    const i = tileIndex(actor.x, actor.y);
    if (actor.fromTile) {
      actor.underTile = { elementId: E_EMPTY, color: 0x11 };
    } else if (actor.underTile.elementId === 0 && actor.underTile.color === 0) {
      actor.underTile = { ...state.baseTiles[i] };
    }
    state.tiles[i] = { elementId: actor.elementId, color: actor.color };
  }
}

export function createZztEngine(world: ZztWorld, startBoard?: number): ZztEngineState {
  nextId = 1;
  const boardIndex = Math.min(startBoard ?? world.globals?.playerBoard ?? 0, world.boardCount - 1);
  const state: ZztEngineState = {
    world,
    boardIndex,
    baseTiles: [],
    tiles: [],
    actors: [],
    bullets: [],
    scriptBank: buildWorldScriptBank(world),
    inventory: initInventory(world.globals),
    flags: {},
    flagStrings: world.globals?.flags ?? Array(10).fill(''),
    events: [],
    messageQueue: [],
    activeMessage: null,
    boardTick: 1,
    actorIndex: 0,
    gameOver: false,
    won: false,
    warnings: [],
    isDark: false,
    torchCycles: world.globals?.torchCycles ?? 0,
    energyCycles: world.globals?.energyCycles ?? 0,
    maxShots: 0,
    lastPlayerDx: 0,
    lastPlayerDy: -1,
  };
  loadBoard(state, boardIndex);
  return state;
}

function board(state: ZztEngineState): ZztBoard {
  return state.world.boards[state.boardIndex];
}

function findPlayer(state: ZztEngineState) {
  return state.actors.find((a) => !a.dead && a.index === 0);
}

function actorAt(state: ZztEngineState, x: number, y: number, exclude?: string) {
  return state.actors.find((a) => !a.dead && a.x === x && a.y === y && a.runtimeId !== exclude);
}

function tileAt(state: ZztEngineState, x: number, y: number): ZztTile {
  if (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT) {
    return { elementId: E_EDGE, color: 0 };
  }
  return state.tiles[tileIndex(x, y)];
}

function elementAt(state: ZztEngineState, x: number, y: number, exclude?: string): number {
  const actor = actorAt(state, x, y, exclude);
  if (actor) return actor.elementId;
  return tileAt(state, x, y).elementId;
}

function isBlocked(state: ZztEngineState, x: number, y: number, mover?: ZztActor): boolean {
  const el = elementAt(state, x, y, mover?.runtimeId);
  if (el === E_EDGE) return true;
  if (isSolidElement(el)) return true;
  if (blocksPlayer(el)) return true;
  return false;
}

function restoreUnder(state: ZztEngineState, actor: ZztActor) {
  const i = tileIndex(actor.x, actor.y);
  state.tiles[i] = { elementId: actor.underTile.elementId, color: actor.underTile.color };
}

function captureUnder(state: ZztEngineState, actor: ZztActor, x: number, y: number) {
  const t = tileAt(state, x, y);
  actor.underTile = { elementId: t.elementId, color: t.color };
  const i = tileIndex(x, y);
  state.tiles[i] = { elementId: actor.elementId, color: actor.color };
}

function moveActor(state: ZztEngineState, actor: ZztActor, nx: number, ny: number) {
  restoreUnder(state, actor);
  actor.x = nx;
  actor.y = ny;
  captureUnder(state, actor, nx, ny);
}

function makeCtx(state: ZztEngineState, actor: ZztActor): OopContext {
  const b = board(state);
  return {
    flags: state.flags,
    flagStrings: state.flagStrings,
    inventory: { ...state.inventory, keys: [...state.inventory.keys] },
    boardWidth: b.width,
    boardHeight: b.height,
    isBlocked: (x, y) => isBlocked(state, x, y, actor),
    isWater: (x, y) => tileAt(state, x, y).elementId === 13,
    isForest: (x, y) => tileAt(state, x, y).elementId === 14,
    getElementAt: (x, y) => actorAt(state, x, y)?.elementId ?? tileAt(state, x, y).elementId,
    x: actor.x,
    y: actor.y,
    stepX: actor.stepX,
    stepY: actor.stepY,
    p1: actor.p1,
    p2: actor.p2,
    p3: actor.p3,
    cycle: actor.cycle,
    elementId: actor.elementId,
    color: actor.color,
    objectName: actor.oop?.program.objectName ?? 'obj',
  };
}

function syncCtx(state: ZztEngineState, actor: ZztActor, ctx: OopContext) {
  actor.x = ctx.x;
  actor.y = ctx.y;
  actor.cycle = ctx.cycle;
  actor.stepX = ctx.stepX;
  actor.stepY = ctx.stepY;
  actor.p1 = ctx.p1;
  actor.p2 = ctx.p2;
  actor.p3 = ctx.p3;
  actor.elementId = ctx.elementId;
  actor.color = ctx.color;
  state.inventory.health = ctx.inventory.health;
  state.inventory.ammo = ctx.inventory.ammo;
  state.inventory.gems = ctx.inventory.gems;
  state.inventory.torches = ctx.inventory.torches;
}

function pushMessage(state: ZztEngineState, text: string) {
  if (state.activeMessage === text) return;
  state.events.push({ type: 'message', text });
  state.messageQueue.push(text);
  if (!state.activeMessage) state.activeMessage = state.messageQueue.shift() ?? null;
}

function sendLabel(state: ZztEngineState, label: string, sender?: ZztActor, target?: string) {
  let lower = label.replace(/^:/, '').toLowerCase();
  let t = target?.toLowerCase();
  if (!t && lower.includes(':')) {
    const parts = lower.split(':');
    t = parts[0];
    lower = parts.slice(1).join(':');
  }
  t = t ?? 'self';

  const targets: ZztActor[] = [];
  if (t === 'all') targets.push(...state.actors.filter((a) => !a.dead && !a.locked && a.oop));
  else if (t === 'others' && sender) {
    targets.push(...state.actors.filter((a) => !a.dead && a.runtimeId !== sender.runtimeId && !a.locked && a.oop));
  } else if (t === 'self' && sender?.oop) targets.push(sender);
  else {
    const name = t === 'self' ? sender?.oop?.program.objectName.toLowerCase() : t;
    for (const a of state.actors) {
      if (!a.dead && !a.locked && a.oop && a.oop.program.objectName.toLowerCase() === name) {
        targets.push(a);
      }
    }
  }
  for (const a of targets) {
    if (a.oop) {
      jumpToLabel(a.oop, lower);
      runActor(state, a);
    }
  }
}

function bulletBlocked(state: ZztEngineState, x: number, y: number): boolean {
  const el = elementAt(state, x, y);
  if (el === E_EMPTY || el === 0 || el === 13 || el === 14 || el === 16) return false;
  return true;
}

function bulletHit(state: ZztEngineState, x: number, y: number, fromPlayer: boolean) {
  const hit = actorAt(state, x, y);
  if (hit) {
    if (hit.index === 0) {
      state.inventory.health = Math.max(0, state.inventory.health - 10);
      state.events.push({ type: 'inventory-changed' });
      if (state.inventory.health <= 0) {
        state.gameOver = true;
        pushMessage(state, 'Game Over');
      }
    } else {
      restoreUnder(state, hit);
      hit.dead = true;
    }
    return;
  }
  if (!fromPlayer) return;
  const t = tileAt(state, x, y);
  if (t.elementId === 11 || t.elementId === 39) {
    state.tiles[tileIndex(x, y)] = { elementId: E_EMPTY, color: 0x11 };
  }
}

function handlePassage(state: ZztEngineState, actor: ZztActor) {
  if (actor.index !== 0) return;
  const t = tileAt(state, actor.x, actor.y);
  if (t.elementId !== E_PASSAGE) return;
  const dest = findPassageDestination(state.world, state.boardIndex, t.color);
  if (dest) transitionBoard(state, dest.boardIndex, dest.x, dest.y);
}

function applyResult(state: ZztEngineState, actor: ZztActor, result: OopResult, ctx: OopContext): boolean {
  syncCtx(state, actor, ctx);
  switch (result.status) {
    case 'running':
    case 'idle':
      return true;
    case 'end':
      return false;
    case 'die':
      restoreUnder(state, actor);
      actor.dead = true;
      return false;
    case 'say':
      pushMessage(state, result.text);
      return false;
    case 'send':
      sendLabel(state, result.label, actor, result.target);
      return true;
    case 'move': {
      const nx = actor.x + result.dx;
      const ny = actor.y + result.dy;
      if (!isBlocked(state, nx, ny, actor)) {
        const bumped = actorAt(state, nx, ny, actor.runtimeId);
        if (bumped?.oop) sendLabel(state, 'touch', actor, bumped.oop.program.objectName);
        moveActor(state, actor, nx, ny);
        ctx.x = nx;
        ctx.y = ny;
        handlePassage(state, actor);
        if (result.mode === 'walk') {
          actor.walkDx = result.dx;
          actor.walkDy = result.dy;
        }
      } else if (result.mode === 'try') {
        return true;
      } else {
        return false;
      }
      return true;
    }
    case 'shoot': {
      if (actor.index === 0 && state.inventory.ammo <= 0) return true;
      if (actor.index === 0) {
        state.inventory.ammo--;
        state.events.push({ type: 'inventory-changed' });
      }
      spawnBullet(state, actor.x, actor.y, result.dx, result.dy, actor.index === 0, actor.color);
      return true;
    }
    case 'change':
    case 'become': {
      actor.elementId = result.elementId;
      if (result.color !== undefined) actor.color = result.color;
      const i = tileIndex(actor.x, actor.y);
      state.tiles[i] = { elementId: actor.elementId, color: actor.color };
      return true;
    }
    case 'put': {
      const dx = actor.stepX || 0;
      const dy = actor.stepY || -1;
      const nx = actor.x + dx;
      const ny = actor.y + dy;
      if (nx >= 0 && ny >= 0 && nx < 60 && ny < 25) {
        const t = tileAt(state, nx, ny);
        if (t.elementId === E_EMPTY || t.elementId === 0) {
          state.tiles[tileIndex(nx, ny)] = { elementId: result.elementId, color: result.color };
        }
      }
      return true;
    }
    case 'duplicate':
      runDuplicator(state, actor);
      return true;
    case 'bind': {
      const code = resolveBindCode(state.scriptBank, result.label);
      if (code) {
        actor.oop = statCodeToOop(code);
        if (actor.oop) jumpToLabel(actor.oop, result.label);
      } else if (actor.oop) {
        jumpToLabel(actor.oop, result.label);
      }
      return true;
    }
    case 'play':
      return true;
    case 'restart':
      loadBoard(state, 0);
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

function runActor(state: ZztEngineState, actor: ZztActor) {
  if (!actor.oop || actor.dead || actor.locked) return;
  const ctx = makeCtx(state, actor);
  let guard = 0;
  while (guard++ < 256) {
    const result = runOopUntilBlock(actor.oop, ctx);
    if (!applyResult(state, actor, result, ctx)) break;
  }
}

function applyPickupFromElement(
  state: ZztEngineState,
  elementId: number,
  color: number,
  p1 = 0,
): boolean {
  switch (elementId) {
    case E_GEM:
      state.inventory.gems++;
      state.inventory.health = Math.min(100, state.inventory.health + 1);
      state.inventory.score += 10;
      break;
    case 3:
      state.inventory.ammo += p1 || 5;
      break;
    case 4:
      state.inventory.torches++;
      break;
    case 37:
      state.inventory.health = Math.min(100, state.inventory.health + 20);
      break;
    case E_KEY: {
      const c = color & 0x07;
      if (c > 0 && c <= 7 && !state.inventory.keys[c - 1]) {
        state.inventory.keys[c - 1] = true;
        pushMessage(state, 'You now have the key.');
      } else {
        pushMessage(state, 'You already have this key.');
        return false;
      }
      break;
    }
    default:
      return false;
  }
  state.events.push({ type: 'inventory-changed' });
  return true;
}

function tryOpenDoor(state: ZztEngineState, color: number): boolean {
  const c = ((color & 0x70) >> 4) || 1;
  if (c > 0 && c <= 7 && state.inventory.keys[c - 1]) {
    state.inventory.keys[c - 1] = false;
    pushMessage(state, 'The door opens!');
    return true;
  }
  pushMessage(state, 'The door is locked.');
  return false;
}

function tryPickup(state: ZztEngineState, player: ZztActor, item: ZztActor): boolean {
  if (isDoorElement(item.elementId)) {
    if (!tryOpenDoor(state, item.color)) return false;
    restoreUnder(state, item);
    item.dead = true;
    return true;
  }
  if (isScrollElement(item.elementId)) {
    if (item.code) pushMessage(state, item.code.trim());
    restoreUnder(state, item);
    item.dead = true;
    return true;
  }
  if (isPickupElement(item.elementId)) {
    if (!applyPickupFromElement(state, item.elementId, item.color, item.p1)) return false;
    restoreUnder(state, item);
    item.dead = true;
    return true;
  }
  if (item.oop) {
    sendLabel(state, 'touch', player, item.oop.program.objectName);
    return false;
  }
  return false;
}

function tryBumpAt(state: ZztEngineState, player: ZztActor, x: number, y: number) {
  const target = actorAt(state, x, y, player.runtimeId);
  if (target) {
    if (isDoorElement(target.elementId)) {
      if (tryOpenDoor(state, target.color)) {
        restoreUnder(state, target);
        target.dead = true;
        moveActor(state, player, x, y);
      }
      return;
    }
    if (target.oop) sendLabel(state, 'touch', player, target.oop.program.objectName);
    else if (isPickupElement(target.elementId) || isScrollElement(target.elementId)) {
      tryPickup(state, player, target);
    }
    return;
  }
  const t = tileAt(state, x, y);
  if (isDoorElement(t.elementId)) {
    if (tryOpenDoor(state, t.color)) {
      state.tiles[tileIndex(x, y)] = { elementId: 0, color: 0x11 };
      moveActor(state, player, x, y);
    }
    return;
  }
  if (isScrollElement(t.elementId) && t.color) {
    pushMessage(state, 'The scroll reads...');
  }
}

function transitionBoard(state: ZztEngineState, toIndex: number, px?: number, py?: number) {
  if (toIndex < 0 || toIndex >= state.world.boardCount) return;
  const player = findPlayer(state);
  const oldX = player?.x;
  const oldY = player?.y;
  loadBoard(state, toIndex);
  const np = findPlayer(state);
  if (np && player) {
    np.x = px ?? oldX ?? np.x;
    np.y = py ?? oldY ?? np.y;
    captureUnder(state, np, np.x, np.y);
  }
  state.events.push({ type: 'board-transition', toBoardId: `zzt_board_${toIndex}`, x: px ?? 0, y: py ?? 0 });
}

function checkEdge(state: ZztEngineState, player: ZztActor) {
  const b = board(state);
  if (player.x <= 0 && b.exitWest > 0) {
    transitionBoard(state, b.exitWest, b.width - 2, player.y);
    return true;
  }
  if (player.x >= b.width - 1 && b.exitEast > 0) {
    transitionBoard(state, b.exitEast, 1, player.y);
    return true;
  }
  if (player.y <= 0 && b.exitNorth > 0) {
    transitionBoard(state, b.exitNorth, player.x, b.height - 2);
    return true;
  }
  if (player.y >= b.height - 1 && b.exitSouth > 0) {
    transitionBoard(state, b.exitSouth, player.x, 1);
    return true;
  }
  return false;
}

function tryMovePlayer(state: ZztEngineState, dx: number, dy: number) {
  const player = findPlayer(state);
  if (!player) return;
  const b = board(state);
  const nx = player.x + dx;
  const ny = player.y + dy;

  if (nx < 0 || ny < 0 || nx >= b.width || ny >= b.height) {
    checkEdge(state, player);
    return;
  }

  const destEl = elementAt(state, nx, ny, player.runtimeId);

  if (isBlocked(state, nx, ny, player)) {
    tryBumpAt(state, player, nx, ny);
    return;
  }

  if (isPickupElement(destEl)) {
    const t = tileAt(state, nx, ny);
    if (applyPickupFromElement(state, destEl, t.color)) {
      state.tiles[tileIndex(nx, ny)] = { elementId: 0, color: 0x11 };
      moveActor(state, player, nx, ny);
    }
    return;
  }

  const target = actorAt(state, nx, ny, player.runtimeId);
  if (target) {
    if (isPickupElement(target.elementId) || isDoorElement(target.elementId) || isScrollElement(target.elementId)) {
      if (!tryPickup(state, player, target)) return;
    } else if (target.oop) {
      sendLabel(state, 'touch', player, target.oop.program.objectName);
      return;
    } else {
      return;
    }
  }

  moveActor(state, player, nx, ny);
  handlePassage(state, player);
}

export function zztApplyCommand(state: ZztEngineState, command: PlayerCommand): ZztEngineState {
  if (state.gameOver || state.won) return state;
  if (state.activeMessage) {
    if (command.type === 'confirm' || command.type === 'move' || command.type === 'wait') {
      state.activeMessage = state.messageQueue.shift() ?? null;
    }
    return state;
  }
  if (command.type === 'move') {
    state.lastPlayerDx = command.dx;
    state.lastPlayerDy = command.dy;
    tryMovePlayer(state, command.dx, command.dy);
  } else if (command.type === 'shoot') {
    const player = findPlayer(state);
    if (player && state.inventory.ammo > 0) {
      state.lastPlayerDx = command.dx;
      state.lastPlayerDy = command.dy;
      state.inventory.ammo--;
      spawnBullet(state, player.x, player.y, command.dx, command.dy, true, 0x1f);
      state.events.push({ type: 'inventory-changed' });
    }
  } else if (command.type === 'use-torch') {
    if (tryUseTorch(state)) pushMessage(state, 'You light a torch.');
    else if (state.isDark) pushMessage(state, 'You have no torches.');
  } else if (command.type === 'confirm') {
    const player = findPlayer(state);
    if (!player) return state;
    for (const a of state.actors) {
      if (a.dead || a.runtimeId === player.runtimeId) continue;
      if (Math.abs(a.x - player.x) + Math.abs(a.y - player.y) === 1 && a.oop) {
        sendLabel(state, 'touch', player, a.oop.program.objectName);
      }
    }
  }
  return state;
}

export function zztTick(state: ZztEngineState): ZztEngineState {
  if (state.activeMessage || state.gameOver || state.won) return state;

  const sorted = [...state.actors].filter((a) => !a.dead).sort((a, b) => a.index - b.index);
  if (state.actorIndex >= sorted.length) {
    tickBullets(state, (x, y) => bulletBlocked(state, x, y), (x, y, fp) => bulletHit(state, x, y, fp));
    tickDarkness(state);
    state.boardTick++;
    if (state.boardTick > 420) state.boardTick = 1;
    state.actorIndex = 0;
    return state;
  }

  const actor = sorted[state.actorIndex];
  state.actorIndex++;

  if (actor.elementId === E_PLAYER || actor.index === 0) return state;

  const cycle = Math.max(1, actor.cycle);
  if (state.boardTick % cycle !== 0) return state;

  if (actor.walkDx || actor.walkDy) {
    const nx = actor.x + actor.walkDx;
    const ny = actor.y + actor.walkDy;
    if (!isBlocked(state, nx, ny, actor)) moveActor(state, actor, nx, ny);
    else { actor.walkDx = 0; actor.walkDy = 0; }
  }

  if (actor.oop) runActor(state, actor);
  else runBuiltin(state, actor);

  return state;
}

function runBuiltin(state: ZztEngineState, actor: ZztActor) {
  if (actor.elementId === E_DUPLICATOR) {
    runDuplicator(state, actor);
    return;
  }
  if (actor.elementId === E_PUSHER) {
    runPusher(state, actor, (a, nx, ny) => moveActor(state, a, nx, ny), (x, y, m) => isBlocked(state, x, y, m), (x, y, ex) => actorAt(state, x, y, ex));
    return;
  }
  if (actor.elementId === E_TRANSPORTER) {
    runTransporter(state, actor, (a, nx, ny) => moveActor(state, a, nx, ny), (x, y, m) => isBlocked(state, x, y, m));
    return;
  }
  if (!isHuntingCreature(actor.elementId)) return;
  const player = findPlayer(state);
  if (!player) return;
  const dx = Math.sign(player.x - actor.x);
  const dy = Math.sign(player.y - actor.y);
  const mx = Math.abs(dx) >= Math.abs(dy) ? dx : 0;
  const my = Math.abs(dy) > Math.abs(dx) ? dy : 0;
  if (mx === 0 && my === 0) return;
  const nx = actor.x + mx;
  const ny = actor.y + my;
  if (!isBlocked(state, nx, ny, actor)) {
    const bumped = actorAt(state, nx, ny, actor.runtimeId);
    if (bumped?.index === 0) {
      state.inventory.health = Math.max(0, state.inventory.health - 10);
      state.events.push({ type: 'inventory-changed' });
      if (state.inventory.health <= 0) {
        state.gameOver = true;
        pushMessage(state, 'Game Over');
      }
      return;
    }
    moveActor(state, actor, nx, ny);
  }
}

export function zztCreateSnapshot(state: ZztEngineState): BoardSnapshot {
  const b = board(state);
  const objects: RenderableObject[] = [];

  for (let y = 0; y < b.height; y++) {
    for (let x = 0; x < b.width; x++) {
      const t = tileAt(state, x, y);
      const dark = state.isDark && !isLit(state, x, y);
      const mapping = ZZT_ELEMENT_MAP[t.elementId];
      const colors = dark ? { fg: 'black', bg: 'blue' } : zztColorToFgBg(t.color);
      const terrainType = mapping?.type === 'wall' || mapping?.solid ? 'wall' : 'floor';
      const pal = TERRAIN_PALETTE[terrainType] ?? TERRAIN_PALETTE.floor;
      objects.push({
        id: `t_${x}_${y}`,
        type: terrainType,
        x,
        y,
        glyph: dark ? ' ' : (mapping?.glyph ?? pal.glyph),
        fg: colors.fg,
        bg: colors.bg,
      });
    }
  }

  for (const a of state.actors.filter((x) => !x.dead)) {
    if (state.isDark && !isLit(state, a.x, a.y)) continue;
    const mapping = ZZT_ELEMENT_MAP[a.elementId];
    const colors = zztColorToFgBg(a.color);
    objects.push({
      id: a.runtimeId,
      type: mapping?.type ?? 'object',
      x: a.x,
      y: a.y,
      glyph: mapping?.glyph ?? '?',
      fg: colors.fg,
      bg: colors.bg,
    });
  }

  for (const b of state.bullets) {
    if (state.isDark && !isLit(state, b.x, b.y)) continue;
    const colors = zztColorToFgBg(b.color);
    objects.push({
      id: `bullet_${b.x}_${b.y}_${b.dx}_${b.dy}`,
      type: 'bullet',
      x: b.x,
      y: b.y,
      glyph: '*',
      fg: colors.fg,
      bg: colors.bg,
    });
  }

  return {
    boardId: `zzt_board_${state.boardIndex}`,
    width: b.width,
    height: b.height,
    terrain: [],
    objects,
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

export function zztDrainEvents(state: ZztEngineState): RuntimeEvent[] {
  const ev = [...state.events];
  state.events = [];
  return ev;
}
