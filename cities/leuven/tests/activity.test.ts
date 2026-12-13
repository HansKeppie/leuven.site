import { it, expect } from 'vitest';
import * as T from 'three';
import { livingActivity } from '../../../web/src/game/livingActivity.ts';
import { activityLevels } from '../../../web/src/game/livingTime.ts';
import { activityModel } from '../../../web/src/game/livingObjects.ts';

it('builds the street props with finite geometry', () => {
  for (const kind of 'cup case fries cat line trolley garland bulbs window stall crate bird wing'.split(
    ' ',
  )) {
    const g = activityModel(kind);
    g.computeBoundingSphere();
    expect(g.boundingSphere!.radius).toBeGreaterThan(0);
    g.dispose();
  }
});
it('keeps stops and terraces clear of weeds and scatters birds near the player', () => {
  const scene = new T.Scene();
  const layer = livingActivity(scene, () => 10, false, [
    ['table', 0, 0, 0, 12],
    ['fallen', 3, 4, 0, 22],
  ]);
  layer.add(['stop', 1, 1, 1, 4]);
  layer.add(['fries', 3, 3, 1, 42]);
  const tick = (x: number, t: number) => layer.update(x, x, t, activityLevels(Date.UTC(2026, 11, 12), 11, 0));
  const visible = () =>
    scene.children
      .filter((m) => m.visible)
      .map((m) => m.name.replace('Leuven activity ', ''))
      .sort();
  tick(10, 0);
  expect(visible()).toEqual(['bird', 'cup', 'fries']);
  tick(2, 1);
  tick(2, 2);
  expect(visible()).toContain('wing');
  tick(2, 6);
  expect(visible()).not.toContain('bird');
  tick(10, 24);
  expect(visible()).toContain('bird');
  layer.dispose();
  expect(scene.children).toHaveLength(0);
});
