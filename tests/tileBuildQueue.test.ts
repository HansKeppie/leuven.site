import { expect, test } from 'vitest';
import { requestLimit, sideStreet, TileBuildQueue } from '../web/src/engine/tileBuildQueue.ts';

test('a burst of ground builds takes precedence over deferred surface decoration', () => {
  const queue = new TileBuildQueue();
  let time = 0;
  const events: string[] = [];
  const frame = () => queue.drain(2, undefined, () => time);
  queue.push(() => {
    events.push('ground', 'collision');
    time += 3;
    queue.decorate(() => events.push('lawn'));
    queue.decorate(() => events.push('paths'));
  });
  queue.push(() => events.push('building'));
  frame();
  expect(events).toEqual(['ground', 'collision']);
  expect(queue.length).toBe(3);
  frame();
  expect(events.at(-1)).toBe('building');
  queue.drain(0);
  expect(queue.length).toBe(2);
  frame();
  expect(events.at(-1)).toBe('lawn');
  queue.push(() => events.push('next ground'));
  frame();
  frame();
  expect(events.slice(-2)).toEqual(['next ground', 'paths']);
  expect(queue.length).toBe(0);
});

test('a turn puts visible gaps before trees, side streets and stale requests', () => {
  const queue = new TileBuildQueue();
  const order: string[] = [];
  const behind = { kind: 'g', used: 5, wantT: 1 };
  const nearby = { kind: 'g', used: 5, wantT: sideStreet + 20 };
  const side = { kind: 'g', used: 6, wantT: sideStreet + 50 };
  queue.push(() => order.push('behind'), behind);
  queue.push(() => order.push('side'), side);
  queue.push(() => order.push('distant'), { kind: 'g', used: 6, wantT: 3000 });
  queue.push(() => order.push('nearby'), nearby);
  nearby.used = 6;
  nearby.wantT = 20;
  const trees = { ...nearby, kind: 't' };
  queue.push(() => order.push('trees'), trees);
  expect(requestLimit(nearby, 6)).toBe(14);
  expect(requestLimit(side, 6)).toBe(10);
  expect(requestLimit(behind, 6)).toBe(10);
  expect(requestLimit(trees, 6)).toBe(10);
  queue.drain(2, 6, () => 0);
  expect(order).toEqual(['nearby', 'distant', 'trees', 'side', 'behind']);
});
