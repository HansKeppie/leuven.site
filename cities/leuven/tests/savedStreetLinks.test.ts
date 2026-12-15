import { expect, it } from 'vitest';
import { canResume } from '../../../web/src/game/returnPoint.ts';
import saved from '../bake/saved-street-links.json';
import { playableGrid } from './playableGrid.ts';

it('keeps all 27 original street bookmarks on ground with a clear way out', () => {
  const nav = playableGrid();
  expect(saved).toHaveLength(27);
  expect(new Set(saved.map(([name]) => name)).size).toBe(saved.length);
  expect(new Set(saved.map(([, link]) => link)).size).toBe(saved.length);
  for (const [name, link] of saved) {
    expect(link, name).toMatch(/^\/\?roam=[^,]+,[^,]+,[^,]+$/);
    const [x, z, yaw] = link.slice('/?roam='.length).split(',').map(Number);
    expect([x, z, yaw].every(Number.isFinite), name).toBe(true);
    expect(canResume(nav, { x, z }), name).toBe(true);
  }
});
