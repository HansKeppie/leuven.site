import { expect, it } from 'vitest';
import { moveRunner, type Point } from '../../../shared/game.ts';
import { SquareWalk } from '../../../web/src/game/squareClues.ts';
import { walkingRoute } from '../../../web/src/game/walkingRoute.ts';
import { playableGrid } from './playableGrid.ts';

const grid = playableGrid();
const speed = 6.8;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a: Point, b: Point) => Math.atan2(a.x - b.x, a.z - b.z);

// Replay the actual gold route. Sample controls at the same times even
// when the last step before the bend is shorter than one display frame.
function replay(fps: number, hitch: boolean, turn: boolean) {
  const walk = new SquareWalk();
  walk.start();
  walk.advance(grid, walk.clue.pin, true);
  const office = walk.clue.pin;
  walk.advance(grid, office, true);
  const clock = walk.clue.pin;
  const route = walkingRoute(grid, office, clock);
  let result = route.next();
  while (!result.done) result = route.next();
  expect(result.value).toHaveLength(3);
  const bend = result.value![1];
  const player = { x: office.x, z: office.z, yaw: 0, pitch: 0, riding: false, velocity: 0 };
  const events: string[] = [];
  let elapsed = 0,
    arrived = 0,
    collisions = 0,
    closed = 0;
  function sprint(yaw: number, seconds: number, slowFrame: boolean) {
    for (let t = 0; t < seconds - 1e-10; ) {
      const dt = Math.min(seconds - t, slowFrame && !t ? 0.1 : 1 / fps);
      const { x, z } = player;
      moveRunner(grid, player, { forward: 1, strafe: 0, sprint: true, yaw, pitch: 0 }, dt);
      elapsed += dt;
      t += dt;
      if (distance({ x, z }, player) < speed * dt - 0.001) collisions++;
      if (!grid.positionOpen(player)) closed++;
      const event = walk.advance(grid, player, true);
      if (event) {
        events.push(event);
        arrived = elapsed;
      }
    }
  }
  sprint(bearing(office, bend), distance(office, bend) / speed, false);
  // Missing the drag keeps the old bearing for five seconds past the
  // intended finish. This reaches the wall on the far side of the arch.
  sprint(turn ? bearing(bend, clock) : player.yaw, distance(bend, clock) / speed + (turn ? 0 : 5), hitch);
  return { player, clock, events, elapsed, arrived, collisions, closed };
}

it.each([15, 30, 60])('reaches the station clock once at %i fps, including a 100 ms frame after the bend', (fps) => {
  for (const hitch of [false, true]) {
    const run = replay(fps, hitch, true);
    expect(run.closed).toBe(0);
    expect(run.collisions).toBe(0);
    expect(run.events).toEqual(['complete']);
    expect(distance(run.player, run.clock)).toBeLessThan(0.001);
    // The game samples the four-metre finish radius at the end of each step.
    const delta = run.arrived - (run.elapsed - 4 / speed);
    expect(delta).toBeGreaterThanOrEqual(-1e-8);
    expect(delta).toBeLessThanOrEqual(1 / fps + 1e-8);
  }
});

it('stays on the same side of the wall and misses the clock if the last turn is dropped', () => {
  // The detailed wall mask stops us earlier than the base grid used by
  // the offline suite. Both end in this same cell, blocked on both axes.
  const corner = grid.index({ x: 1070.38, z: -144.8 });
  for (const fps of [15, 30, 60])
    for (const hitch of [false, true]) {
      const run = replay(fps, hitch, false);
      expect(run.events).toEqual([]);
      expect(run.collisions).toBeGreaterThan(0);
      expect(run.closed).toBe(0);
      const { x, z, yaw } = run.player;
      expect(grid.index(run.player)).toBe(corner);
      const step = speed / fps;
      expect(grid.positionOpen({ x: x - step * Math.sin(yaw), z })).toBe(false);
      expect(grid.positionOpen({ x, z: z - step * Math.cos(yaw) })).toBe(false);
    }
});
