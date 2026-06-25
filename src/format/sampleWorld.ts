import type { TzzBoard, TzzObject, TzzProject } from '@/format/types';
import { createBoard, terrainIndex } from '@/format/types';
import { ZZT_GLYPHS } from '@/renderer/Palette';

const now = () => new Date().toISOString();

function wallRect(board: TzzBoard, x1: number, y1: number, x2: number, y2: number) {
  for (let y = y1; y <= y2; y++) {
    for (let x = x1; x <= x2; x++) {
      const i = terrainIndex(board.width, x, y);
      board.terrain[i] = { type: 'wall', glyph: ZZT_GLYPHS.wall, fg: 'blue', bg: 'black' };
    }
  }
}

function floorRect(board: TzzBoard, x1: number, y1: number, x2: number, y2: number) {
  for (let y = y1; y <= y2; y++) {
    for (let x = x1; x <= x2; x++) {
      const i = terrainIndex(board.width, x, y);
      board.terrain[i] = { type: 'floor', glyph: ZZT_GLYPHS.floor, fg: 'black', bg: 'blue' };
    }
  }
}

function addObject(board: TzzBoard, obj: Omit<TzzObject, 'id'> & { id?: string }): TzzObject {
  const full: TzzObject = { id: obj.id ?? `obj_${board.objects.length}`, ...obj };
  board.objects.push(full);
  return full;
}

export function createDemoProject(): TzzProject {
  const timestamp = now();

  const town = createBoard('town', 'Town Square', 60, 25);
  floorRect(town, 0, 0, 59, 24);
  wallRect(town, 0, 0, 59, 0);
  wallRect(town, 0, 24, 59, 24);
  wallRect(town, 0, 0, 0, 24);
  wallRect(town, 59, 0, 59, 24);
  wallRect(town, 10, 5, 48, 18);

  addObject(town, {
    type: 'player',
    x: 30,
    y: 20,
    glyph: ZZT_GLYPHS.player,
    fg: 'yellow',
  });

  addObject(town, {
    type: 'sign',
    x: 28,
    y: 8,
    glyph: '!',
    fg: 'white',
    script: {
      language: 'tzz-script',
      source: '@text Welcome to TZZ! Build worlds in your browser. Walk north to the cave.',
    },
  });

  addObject(town, {
    type: 'key',
    x: 45,
    y: 15,
    glyph: ZZT_GLYPHS.key.replace('\u2640', '\u2640'),
    fg: 'bright-cyan',
    properties: { color: 'bright-cyan' },
  });

  town.exits = { north: 'cave' };

  const cave = createBoard('cave', 'Dark Cave', 60, 25);
  floorRect(cave, 0, 0, 59, 24);
  wallRect(cave, 0, 0, 59, 0);
  wallRect(cave, 0, 24, 59, 24);
  wallRect(cave, 0, 0, 0, 24);
  wallRect(cave, 59, 0, 59, 24);
  wallRect(cave, 5, 5, 54, 20);

  addObject(cave, {
    type: 'door',
    x: 30,
    y: 5,
    glyph: '\u25CB',
    fg: 'bright-cyan',
    solid: true,
    properties: { keyColor: 'bright-cyan' },
  });

  addObject(cave, {
    type: 'passage',
    x: 30,
    y: 10,
    glyph: '\u2261',
    fg: 'brown',
    properties: { targetBoardId: 'treasure', targetX: 30, targetY: 20 },
  });

  addObject(cave, {
    type: 'player',
    x: 30,
    y: 22,
    glyph: ZZT_GLYPHS.player,
    fg: 'yellow',
  });

  cave.exits = { south: 'town' };

  const treasure = createBoard('treasure', 'Treasure Room', 60, 25);
  floorRect(treasure, 0, 0, 59, 24);
  wallRect(treasure, 0, 0, 59, 0);
  wallRect(treasure, 0, 24, 59, 24);
  wallRect(treasure, 0, 0, 0, 24);
  wallRect(treasure, 59, 0, 59, 24);
  wallRect(treasure, 15, 8, 44, 17);

  addObject(treasure, {
    type: 'gem',
    x: 25,
    y: 12,
    glyph: '\u2666',
    fg: 'bright-magenta',
  });

  addObject(treasure, {
    type: 'gem',
    x: 35,
    y: 12,
    glyph: '\u2666',
    fg: 'bright-magenta',
  });

  addObject(treasure, {
    type: 'win',
    x: 30,
    y: 10,
    glyph: '\u2605',
    fg: 'yellow',
    properties: { label: 'Victory!' },
  });

  addObject(treasure, {
    type: 'player',
    x: 30,
    y: 20,
    glyph: ZZT_GLYPHS.player,
    fg: 'yellow',
  });

  return {
    format: 'tzz-project',
    version: 1,
    title: 'Town of TZZ',
    runtimeProfile: 'tzz-modern',
    startBoardId: 'town',
    boards: { town, cave, treasure },
    assets: { palettes: {}, tilesets: {}, sounds: {} },
    metadata: {
      author: 'TZZ',
      description: 'Demo world — explore, find the key, open the door, claim treasure!',
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  };
}

export function createEmptyProject(title = 'Untitled World'): TzzProject {
  const timestamp = now();
  const board = createBoard('board_start', 'Start', 60, 25);
  floorRect(board, 0, 0, 59, 24);
  wallRect(board, 0, 0, 59, 0);
  wallRect(board, 0, 24, 59, 24);
  wallRect(board, 0, 0, 0, 24);
  wallRect(board, 59, 0, 59, 24);

  addObject(board, {
    type: 'player',
    x: 30,
    y: 12,
    glyph: ZZT_GLYPHS.player,
    fg: 'yellow',
  });

  return {
    format: 'tzz-project',
    version: 1,
    title,
    runtimeProfile: 'tzz-modern',
    startBoardId: 'board_start',
    boards: { board_start: board },
    assets: { palettes: {}, tilesets: {}, sounds: {} },
    metadata: {
      author: '',
      description: '',
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  };
}

export function fillBoardTerrain(board: TzzBoard, type: 'floor' | 'wall') {
  const fn = type === 'wall' ? wallRect : floorRect;
  fn(board, 0, 0, board.width - 1, board.height - 1);
}

export function setTerrainCell(board: TzzBoard, x: number, y: number, type: 'floor' | 'wall') {
  const i = terrainIndex(board.width, x, y);
  if (type === 'wall') {
    board.terrain[i] = { type: 'wall', glyph: ZZT_GLYPHS.wall, fg: 'blue', bg: 'black' };
  } else {
    board.terrain[i] = { type: 'floor', glyph: ZZT_GLYPHS.floor, fg: 'black', bg: 'blue' };
  }
}

export { wallRect, floorRect, addObject };
