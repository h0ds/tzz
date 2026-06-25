import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'node:path';
import { parseZzt } from '../parser';
import {
  createZztEngine,
  zztApplyCommand,
} from './ZztEngine';

const SUPERG1 = join(__dirname, '../../../zzt_worlds_1991/files/THECITY/SUPERG1.ZZT');

describe('ZztEngine tile-grid logic', () => {
  it('blocks player from walking into bears on In The Ghetto', () => {
    const buf = readFileSync(SUPERG1);
    const world = parseZzt(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    const engine = createZztEngine(world, 1);
    const player = engine.actors.find((a) => a.index === 0)!;
    const startX = player.x;
    const startY = player.y;
    // Try moving north into bear wall (y decreases toward bears at top of map)
    for (let i = 0; i < 15; i++) {
      zztApplyCommand(engine, { type: 'move', dx: 0, dy: -1 });
    }
    expect(player.y).toBeGreaterThan(5);
    expect(player.y).toBeLessThan(startY);
  });

  it('spawns tile actors for creatures without stats', () => {
    const buf = readFileSync(SUPERG1);
    const world = parseZzt(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    const engine = createZztEngine(world, 1);
    const creatures = engine.actors.filter((a) => a.fromTile);
    expect(creatures.length).toBeGreaterThan(100);
  });
});
