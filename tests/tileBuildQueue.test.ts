import { expect, test } from 'vitest';
import { TileBuildQueue } from '../web/src/engine/tileBuildQueue.ts';

test('a burst of ground builds takes precedence over deferred surface decoration', () => {
  const queue = new TileBuildQueue();
  let time = 0;
  const events: string[] = [];
  const frame = () => queue.drain(2, () => time);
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
