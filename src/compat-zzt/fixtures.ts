/** Build minimal valid .ZZT binary files for tests */

class ByteWriter {
  private bytes: number[] = [];

  u8(v: number) {
    this.bytes.push(v & 0xff);
  }

  i16(v: number) {
    const n = v < 0 ? 0x10000 + v : v;
    this.bytes.push(n & 0xff, (n >> 8) & 0xff);
  }

  u16(v: number) {
    this.bytes.push(v & 0xff, (v >> 8) & 0xff);
  }

  str(s: string, len: number) {
    for (let i = 0; i < len; i++) {
      this.bytes.push(i < s.length ? s.charCodeAt(i) : 0);
    }
  }

  raw(data: number[]) {
    this.bytes.push(...data);
  }

  toBuffer(): ArrayBuffer {
    return new Uint8Array(this.bytes).buffer;
  }
}

function encodeTilesRle(tiles: Array<{ elementId: number; color: number }>): number[] {
  const out: number[] = [];
  let i = 0;
  while (i < tiles.length) {
    const { elementId, color } = tiles[i];
    let run = 1;
    while (
      i + run < tiles.length &&
      run < 254 &&
      tiles[i + run].elementId === elementId &&
      tiles[i + run].color === color
    ) {
      run++;
    }
    if (run === 1) {
      out.push(255, elementId, color);
      i++;
    } else {
      out.push(run, elementId, color);
      i += run;
    }
  }
  return out;
}

export function buildMinimalZztWorld(
  options: {
    title?: string;
    boardName?: string;
    signCode?: string;
    wallBorder?: boolean;
  } = {},
): ArrayBuffer {
  const title = options.title ?? 'Test World';
  const boardName = options.boardName ?? 'TestBoard';
  const signCode =
    options.signCode ?? '@sign\n#end\n:touch\n#say Hello from ZZT-OOP!\n#end\n';
  const wallBorder = options.wallBorder ?? true;

  const BOARD_W = 60;
  const BOARD_H = 25;
  const tiles: Array<{ elementId: number; color: number }> = [];

  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      const isBorder =
        wallBorder && (x === 0 || y === 0 || x === BOARD_W - 1 || y === BOARD_H - 1);
      const isSign = x === 30 && y === 12;
      const isPlayer = x === 30 && y === 13;
      tiles.push({
        elementId: isPlayer ? 2 : isSign ? 52 : isBorder ? 12 : 0,
        color: isPlayer ? 0x1f : isSign ? 0x0f : isBorder ? 0x0f : 0x11,
      });
    }
  }

  const compressed = encodeTilesRle(tiles);
  const codeBytes = [...signCode].map((c) => c.charCodeAt(0));
  codeBytes.push(0);

  const board = new ByteWriter();
  board.str(boardName, 10);
  board.raw([0, 0]); // padding
  board.i16(-1); // exit N
  board.i16(-1); // exit S
  board.i16(-1); // exit E
  board.i16(-1); // exit W
  board.i16(0); // restart x
  board.i16(0); // restart y
  board.raw([0, 0]); // padding
  board.u16(0); // message length
  board.u8(0); // player lock
  board.u16(0); // time limit
  board.u8(0); // padding
  board.u8(0); // max shots
  board.u8(0); // game over
  board.u8(0); // padding
  board.u8(0); // start floor
  board.u8(0); // start time
  board.u8(0); // start ammo
  board.u8(0); // start gems
  board.raw([0, 0, 0, 0, 0, 0, 0]); // keys
  board.u16(0); // score
  board.u16(100); // health
  board.u8(0); // board dirs
  board.u8(0);
  board.u8(0);
  board.u8(0);
  board.raw([0, 0]); // padding
  board.u16(compressed.length);
  board.raw(compressed);
  board.u16(2); // two stats: player + sign
  // stat 0 — player (must be first per ZZT format)
  board.u8(30); // x
  board.u8(13); // y
  board.i16(0); // stepX
  board.i16(0); // stepY
  board.i16(1); // cycle
  board.u8(0); // p1
  board.u8(0); // p2
  board.u8(0); // p3
  board.i16(0); // follower
  board.i16(0); // leader
  board.u8(0); // under element (floor)
  board.u8(0x11); // under color
  board.u16(0); // no code
  // stat 1 — sign
  board.u8(30); // x
  board.u8(12); // y
  board.i16(0); // stepX
  board.i16(0); // stepY
  board.i16(1); // cycle
  board.u8(0); // p1
  board.u8(0); // p2
  board.u8(0); // p3
  board.i16(0); // follower
  board.i16(0); // leader
  board.u8(52); // sign element
  board.u8(0x0f); // color
  board.u16(codeBytes.length);
  board.raw(codeBytes);

  const world = new ByteWriter();
  world.str(title, 50);
  world.u8(1); // board count
  world.raw([0, 0, 0, 0, 0, 0, 0]); // padding
  world.raw([...new Uint8Array(board.toBuffer())]);

  return world.toBuffer();
}

export function buildTownStyleWorld(): ArrayBuffer {
  return buildMinimalZztWorld({
    title: 'Town of ZZT',
    boardName: 'Town',
    signCode:
      '@boardmsg\n#end\n:touch\n#say Welcome to the legacy runtime!\n#end\n',
  });
}
