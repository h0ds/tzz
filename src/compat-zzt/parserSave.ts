import { BinaryReader, type ZztBoard, type ZztStatElement, type ZztTile, type ZztWorld, BOARD_SIZE } from './parserTypes';

export type ZztSaveGlobals = {
  worldType: number;
  playerAmmo: number;
  playerGems: number;
  playerKeys: boolean[];
  playerHealth: number;
  playerBoard: number;
  playerTorches: number;
  torchCycles: number;
  energyCycles: number;
  playerScore: number;
  worldName: string;
  flags: string[];
  timeLeft: number;
  locked: boolean;
};

function readPascalString(reader: BinaryReader, maxLen: number): string {
  const len = reader.readUint8();
  const actual = Math.min(len, maxLen);
  const str = reader.readString(actual);
  reader.skip(maxLen - actual);
  return str.replace(/\r/g, '\n');
}

function decodeSaveTiles(reader: BinaryReader): ZztTile[] {
  const tiles: ZztTile[] = [];
  while (tiles.length < BOARD_SIZE) {
    let count = reader.readUint8();
    const elementId = reader.readUint8();
    const color = reader.readUint8();
    if (count === 0) count = 256;
    for (let i = 0; i < count && tiles.length < BOARD_SIZE; i++) {
      tiles.push({ elementId, color });
    }
  }
  while (tiles.length < BOARD_SIZE) {
    tiles.push({ elementId: 0, color: 0 });
  }
  return tiles.slice(0, BOARD_SIZE);
}

type RawSaveStat = ZztStatElement & {
  currentInstruction: number;
  codeLength: number;
  code?: string;
};

function readSaveStat(reader: BinaryReader, index: number): RawSaveStat {
  const x = reader.readUint8() - 1;
  const y = reader.readUint8() - 1;
  const stepX = reader.readInt16();
  const stepY = reader.readInt16();
  const cycle = reader.readInt16();
  const p1 = reader.readUint8();
  const p2 = reader.readUint8();
  const p3 = reader.readUint8();
  const follower = reader.readInt16();
  const leader = reader.readInt16();
  const underElement = reader.readUint8();
  const underColor = reader.readUint8();
  reader.skip(4);
  const currentInstruction = reader.readInt16();
  const codeLength = reader.readInt16();
  reader.skip(8);

  let code: string | undefined;
  if (codeLength > 0) {
    code = reader.readString(codeLength).replace(/\0/g, '');
  }

  return {
    index,
    x: Math.max(0, x),
    y: Math.max(0, y),
    stepX,
    stepY,
    cycle,
    p1,
    p2,
    p3,
    follower,
    leader,
    underTile: { elementId: underElement, color: underColor },
    currentInstruction,
    codeLength,
    code,
  };
}

function parseSaveBoard(reader: BinaryReader, index: number): ZztBoard {
  const boardOffset = reader.position;
  const boardSize = reader.readInt16();
  const name = readPascalString(reader, 50);
  const tiles = decodeSaveTiles(reader);

  const maxPlayerShots = reader.readUint8();
  const isDark = reader.readUint8() > 0;
  const exitNorth = reader.readUint8();
  const exitSouth = reader.readUint8();
  const exitWest = reader.readUint8();
  const exitEast = reader.readUint8();
  reader.readUint8(); // restartOnZap
  const message = readPascalString(reader, 58);
  reader.readUint8(); // playerEnterX
  reader.readUint8(); // playerEnterY
  reader.readUint16(); // timeLimit
  reader.skip(16);

  const statCount = reader.readInt16() + 1;
  const rawStats: RawSaveStat[] = [];
  for (let i = 0; i < statCount; i++) {
    rawStats.push(readSaveStat(reader, i));
  }

  // Resolve shared code pointers (negative codeLength = 1-based stat index)
  for (const stat of rawStats) {
    if (stat.codeLength < 0 && !stat.code) {
      const ref = -stat.codeLength - 1;
      if (ref >= 0 && ref < rawStats.length) {
        stat.code = rawStats[ref].code;
      }
    }
  }

  const stats: ZztStatElement[] = rawStats.map((s) => ({
    index: s.index,
    x: s.x,
    y: s.y,
    stepX: s.stepX,
    stepY: s.stepY,
    cycle: s.cycle,
    p1: s.p1,
    p2: s.p2,
    p3: s.p3,
    follower: s.follower,
    leader: s.leader,
    underTile: s.underTile,
    code: s.code,
    currentInstruction: s.currentInstruction,
    codeLength: s.codeLength,
  }));

  reader.seek(boardOffset + boardSize + 2);

  return {
    index,
    name: name.trim(),
    width: 60,
    height: 25,
    tiles,
    stats,
    exitNorth,
    exitSouth,
    exitEast,
    exitWest,
    message,
    isDark,
    maxShots: maxPlayerShots,
  };
}

export function parseZztSave(buffer: ArrayBuffer): ZztWorld & { globals: ZztSaveGlobals; format: 'save' } {
  const reader = new BinaryReader(buffer);

  const worldType = reader.readInt16();
  const boardCount = reader.readInt16();
  const playerAmmo = reader.readInt16();
  const playerGems = reader.readInt16();
  const playerKeys: boolean[] = [];
  for (let i = 0; i < 7; i++) playerKeys.push(reader.readUint8() > 0);
  const playerHealth = reader.readInt16();
  const playerBoard = reader.readInt16();
  const playerTorches = reader.readInt16();
  const torchCycles = reader.readInt16();
  const energyCycles = reader.readInt16();
  reader.skip(2);
  const playerScore = reader.readInt16();
  const worldName = readPascalString(reader, 20);
  const flags: string[] = [];
  for (let i = 0; i < 10; i++) flags.push(readPascalString(reader, 20));
  const timeLeft = reader.readInt16();
  reader.skip(2);
  const locked = reader.readUint8() > 0;

  reader.seek(512);

  const boards: ZztBoard[] = [];
  for (let i = 0; i < boardCount; i++) {
    boards.push(parseSaveBoard(reader, i));
  }

  return {
    format: 'save',
    title: worldName.trim() || 'ZZT World',
    boardCount,
    boards,
    globals: {
      worldType,
      playerAmmo,
      playerGems,
      playerKeys,
      playerHealth,
      playerBoard,
      playerTorches,
      torchCycles,
      energyCycles,
      playerScore,
      worldName,
      flags,
      timeLeft,
      locked,
    },
  };
}

export function isZztSaveFormat(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 512) return false;
  const view = new DataView(buffer);
  const worldType = view.getInt16(0, true);
  const numBoards = view.getInt16(2, true);
  const byte50 = view.getUint8(50);

  if (worldType === -1 && numBoards > 0 && numBoards < 200) return true;
  if (byte50 === 0 && buffer.byteLength > 600 && numBoards > 0) return true;
  return false;
}
