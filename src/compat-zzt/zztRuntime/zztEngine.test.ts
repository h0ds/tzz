import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseZzt } from '../parser';
import {
  createZztEngine,
  zztApplyCommand,
  zztCreateSnapshot,
  zztTick,
} from './ZztEngine';

const SUPERG1 = join(__dirname, '../../../zzt_worlds_1991/files/THECITY/SUPERG1.ZZT');

describe('ZztEngine with SUPERG1', () => {
  it('creates engine from parsed save world', () => {
    expect(existsSync(SUPERG1)).toBe(true);
    const buf = readFileSync(SUPERG1);
    const world = parseZzt(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    const engine = createZztEngine(world);
    expect(engine.actors.length).toBeGreaterThan(0);
    expect(engine.inventory.health).toBeGreaterThan(0);
    const snap = zztCreateSnapshot(engine);
    expect(snap.width).toBe(60);
    expect(snap.height).toBe(25);
  });

  it('runs board tick loop without crashing', () => {
    const buf = readFileSync(SUPERG1);
    const world = parseZzt(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    const engine = createZztEngine(world);
    for (let i = 0; i < 500; i++) zztTick(engine);
    zztApplyCommand(engine, { type: 'move', dx: 0, dy: 1 });
    expect(zztCreateSnapshot(engine).objects.length).toBeGreaterThan(100);
  });
});
