import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseZzt } from './parser';
import { mapZztToProject } from './importMapper';
import { extractOopCommands } from './zztRuntime/oopVm';

const SUPERG1 = join(__dirname, '../../zzt_worlds_1991/files/THECITY/SUPERG1.ZZT');

describe('SUPERG1.ZZT — Super Geek\'s Bumbling Adventure', () => {
  it('parses without error', () => {
    expect(existsSync(SUPERG1)).toBe(true);
    const buf = readFileSync(SUPERG1);
    const world = parseZzt(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    expect(world.title.length).toBeGreaterThan(0);
    expect(world.boardCount).toBeGreaterThan(0);
    expect(world.boards.length).toBe(world.boardCount);

    for (const board of world.boards) {
      expect(board.tiles).toHaveLength(1500);
      expect(board.stats.length).toBeLessThanOrEqual(151);
    }
  });

  it('maps to legacy project', () => {
    const buf = readFileSync(SUPERG1);
    const world = parseZzt(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    const { project, report } = mapZztToProject(world, 'SUPERG1.ZZT');
    expect(project.runtimeProfile).toBe('zzt-3.2-compatible');
    expect(Object.keys(project.boards).length).toBe(world.boardCount);
    expect(report.objectCount).toBeGreaterThan(0);
    expect(report.scriptCount).toBeGreaterThan(0);
  });

  it('catalogues OOP commands used in world', () => {
    const buf = readFileSync(SUPERG1);
    const world = parseZzt(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    const allCommands = new Set<string>();
    let scriptCount = 0;

    for (const board of world.boards) {
      for (const stat of board.stats) {
        if (stat.code) {
          scriptCount++;
          for (const c of extractOopCommands(stat.code)) allCommands.add(c);
        }
      }
    }

    console.log('boards:', world.boardCount);
    console.log('scripts:', scriptCount);
    console.log('OOP commands:', [...allCommands].sort().join(', '));

    expect(scriptCount).toBeGreaterThan(10);
    // SUPERG1 is a saved game — scripts use char/restart/give/take, not full world OOP
    expect(allCommands.has('char')).toBe(true);
    expect(allCommands.has('give')).toBe(true);
  });
});
