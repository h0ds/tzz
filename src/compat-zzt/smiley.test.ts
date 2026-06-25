import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseZzt } from './parser';
import { mapZztToProject } from './importMapper';
import { extractOopCommands } from './zztRuntime/oopVm';
import { createZztEngine, zztApplyCommand, zztTick } from './zztRuntime/ZztEngine';
import { buildWorldScriptBank } from './zztRuntime/worldScripts';
import { E_OBJECT, E_PASSAGE } from './zztRuntime/elements';

const SMILEY = join(__dirname, '../../zzt_worlds_1991/Smiley/SMILEY.ZZT');

function loadSmiley() {
  const buf = readFileSync(SMILEY);
  return parseZzt(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}

describe('SMILEY.ZZT — Smiley Guy', () => {
  it('file exists and parses', () => {
    expect(existsSync(SMILEY)).toBe(true);
    const world = loadSmiley();
    expect(world.format).toBe('save');
    expect(world.boardCount).toBe(29);
    expect(world.boards.length).toBe(29);
  });

  it('has rich OOP script bank', () => {
    const world = loadSmiley();
    const scripts = world.boards.reduce((n, b) => n + b.stats.filter((s) => s.code).length, 0);
    expect(scripts).toBeGreaterThan(700);
    const bank = buildWorldScriptBank(world);
    expect(bank.byName.size).toBeGreaterThan(100);
  });

  it('classifies counter-tile @objects as E_OBJECT not counter', () => {
    const world = loadSmiley();
    const engine = createZztEngine(world, 0);
    const oopObjects = engine.actors.filter((a) => a.oop && a.elementId === E_OBJECT);
    expect(oopObjects.length).toBeGreaterThan(50);
  });

  it('maps to project with scripts', () => {
    const world = loadSmiley();
    const { project, report } = mapZztToProject(world, 'SMILEY.ZZT');
    expect(project.runtimeProfile).toBe('zzt-3.2-compatible');
    expect(report.scriptCount).toBeGreaterThan(700);
  });

  it('catalogues OOP commands used in world', () => {
    const world = loadSmiley();
    const allCommands = new Set<string>();
    for (const board of world.boards) {
      for (const stat of board.stats) {
        if (stat.code) {
          for (const c of extractOopCommands(stat.code)) allCommands.add(c);
        }
      }
    }
    expect(allCommands.has('shoot')).toBe(true);
    expect(allCommands.has('become')).toBe(true);
    expect(allCommands.has('send')).toBe(true);
    expect(allCommands.has('walk')).toBe(true);
  });

  it('engine ticks without crashing on title screen', () => {
    const world = loadSmiley();
    const engine = createZztEngine(world, 0);
    for (let i = 0; i < 200; i++) zztTick(engine);
    expect(engine.gameOver).toBe(false);
  });

  it('counts passages on boards', () => {
    const world = loadSmiley();
    let passages = 0;
    for (const b of world.boards) {
      for (const t of b.tiles) if (t.elementId === E_PASSAGE) passages++;
    }
    expect(passages).toBeGreaterThan(0);
  });

  it('player can move on title screen', () => {
    const world = loadSmiley();
    const engine = createZztEngine(world, 0);
    const player = engine.actors.find((a) => a.index === 0)!;
    const startY = player.y;
    zztApplyCommand(engine, { type: 'move', dx: 0, dy: 1 });
    expect(player.y).not.toBe(startY);
  });
});
