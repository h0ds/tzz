import {
  BinaryReader,
  type ZztBoard,
  type ZztStatElement,
  type ZztTile,
  type ZztWorld,
  BOARD_SIZE,
} from './parserTypes';
import { isZztSaveFormat, parseZztSave } from './parserSave';

export { BinaryReader, type ZztBoard, type ZztStatElement, type ZztTile, type ZztWorld } from './parserTypes';

function cleanZztString(s: string): string {
  return s.replace(/\0/g, '').trim();
}

function decodeSharewareTiles(reader: BinaryReader, compressedSize: number): ZztTile[] {
  const start = reader.position;
  const tiles: ZztTile[] = [];

  while (reader.position < start + compressedSize && tiles.length < BOARD_SIZE) {
    const runLength = reader.readUint8();
    if (runLength < 255) {
      const elementId = reader.readUint8();
      const color = reader.readUint8();
      for (let i = 0; i < runLength; i++) {
        tiles.push({ elementId, color });
      }
    } else {
      tiles.push({
        elementId: reader.readUint8(),
        color: reader.readUint8(),
      });
    }
  }

  reader.seek(start + compressedSize);

  while (tiles.length < BOARD_SIZE) {
    tiles.push({ elementId: 0, color: 0 });
  }

  return tiles.slice(0, BOARD_SIZE);
}

function readSharewareStat(reader: BinaryReader, index: number): ZztStatElement {
  const x = reader.readUint8();
  const y = reader.readUint8();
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
  const statLength = reader.readUint16();

  let code: string | undefined;
  if (statLength > 0) {
    const codeBytes = reader.readBytes(statLength);
    code = String.fromCharCode(...codeBytes).replace(/\0/g, '');
  }

  return {
    index,
    x,
    y,
    stepX,
    stepY,
    cycle,
    p1,
    p2,
    p3,
    follower,
    leader,
    underTile: { elementId: underElement, color: underColor },
    code,
  };
}

function parseSharewareBoard(reader: BinaryReader, index: number): ZztBoard {
  const name = reader.readString(10);
  reader.skip(2);

  const exitNorth = reader.readInt16();
  const exitSouth = reader.readInt16();
  const exitEast = reader.readInt16();
  const exitWest = reader.readInt16();

  reader.skip(6);

  const messageLength = reader.readUint16();
  let message = '';
  if (messageLength > 0) {
    message = reader.readString(messageLength);
  }

  reader.readUint8();
  reader.readUint16();
  reader.readUint8();
  reader.readUint8();
  reader.readUint8();
  reader.readUint8();

  reader.readUint8();
  reader.readUint8();
  reader.readUint8();
  reader.readUint8();
  reader.skip(7);

  reader.readUint16();
  reader.readUint16();
  reader.readUint8();
  reader.readUint8();
  reader.readUint8();
  reader.readUint8();
  reader.skip(2);

  const compressedSize = reader.readUint16();
  const tiles = decodeSharewareTiles(reader, compressedSize);

  const statCount = reader.readUint16();
  const stats: ZztStatElement[] = [];
  for (let i = 0; i < statCount; i++) {
    stats.push(readSharewareStat(reader, i));
  }

  return {
    index,
    name: cleanZztString(name),
    width: 60,
    height: 25,
    tiles,
    stats,
    exitNorth,
    exitSouth,
    exitEast,
    exitWest,
    message,
  };
}

function parseShareware(buffer: ArrayBuffer): ZztWorld {
  const reader = new BinaryReader(buffer);
  const title = reader.readString(50);
  const boardCount = reader.readUint8();
  reader.skip(7);

  const boards: ZztBoard[] = [];
  for (let i = 0; i < boardCount; i++) {
    boards.push(parseSharewareBoard(reader, i));
  }

  return {
    format: 'shareware',
    title: cleanZztString(title),
    boardCount,
    boards,
  };
}

export function parseZzt(buffer: ArrayBuffer): ZztWorld {
  if (isZztSaveFormat(buffer)) {
    const save = parseZztSave(buffer);
    return {
      format: 'save',
      title: save.title,
      boardCount: save.boardCount,
      boards: save.boards,
      globals: {
        playerAmmo: save.globals.playerAmmo,
        playerGems: save.globals.playerGems,
        playerKeys: save.globals.playerKeys,
        playerHealth: save.globals.playerHealth,
        playerBoard: save.globals.playerBoard,
        playerTorches: save.globals.playerTorches,
        playerScore: save.globals.playerScore,
        flags: save.globals.flags,
        torchCycles: save.globals.torchCycles,
        energyCycles: save.globals.energyCycles,
        timeLeft: save.globals.timeLeft,
      },
    };
  }
  return parseShareware(buffer);
}

export function detectZztFormat(buffer: ArrayBuffer): 'shareware' | 'save' {
  return isZztSaveFormat(buffer) ? 'save' : 'shareware';
}
