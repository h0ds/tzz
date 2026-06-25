/** Shared ZZT binary format types and reader */

export class BinaryReader {
  private view: DataView;
  private offset = 0;

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
  }

  get position() {
    return this.offset;
  }

  get remaining() {
    return this.view.byteLength - this.offset;
  }

  readUint8(): number {
    const v = this.view.getUint8(this.offset);
    this.offset += 1;
    return v;
  }

  readInt16(): number {
    const v = this.view.getInt16(this.offset, true);
    this.offset += 2;
    return v;
  }

  readUint16(): number {
    const v = this.view.getUint16(this.offset, true);
    this.offset += 2;
    return v;
  }

  readBytes(length: number): Uint8Array {
    const bytes = new Uint8Array(this.view.buffer, this.offset, length);
    this.offset += length;
    return bytes;
  }

  readString(length: number): string {
    const bytes = this.readBytes(length);
    return String.fromCharCode(...bytes);
  }

  seek(position: number) {
    this.offset = position;
  }

  skip(bytes: number) {
    this.offset += bytes;
  }
}

export type ZztTile = {
  elementId: number;
  color: number;
};

export type ZztStatElement = {
  index: number;
  x: number;
  y: number;
  stepX: number;
  stepY: number;
  cycle: number;
  p1: number;
  p2: number;
  p3: number;
  follower: number;
  leader: number;
  underTile: ZztTile;
  code?: string;
  currentInstruction?: number;
  codeLength?: number;
};

export type ZztBoard = {
  index: number;
  name: string;
  width: 60;
  height: 25;
  tiles: ZztTile[];
  stats: ZztStatElement[];
  exitNorth: number;
  exitSouth: number;
  exitEast: number;
  exitWest: number;
  message: string;
  isDark?: boolean;
  maxShots?: number;
};

export type ZztGlobals = {
  playerAmmo: number;
  playerGems: number;
  playerKeys: boolean[];
  playerHealth: number;
  playerBoard: number;
  playerTorches: number;
  playerScore: number;
  flags: string[];
  torchCycles?: number;
  energyCycles?: number;
  timeLeft?: number;
};

export type ZztWorld = {
  title: string;
  boardCount: number;
  boards: ZztBoard[];
  format: 'shareware' | 'save';
  globals?: ZztGlobals;
};

export const BOARD_WIDTH = 60;
export const BOARD_HEIGHT = 25;
export const BOARD_SIZE = BOARD_WIDTH * BOARD_HEIGHT;
