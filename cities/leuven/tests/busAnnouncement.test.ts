import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { callText, stopRows } from '../../../web/src/game/busAnnouncement.ts';
import { GameAudio } from '../../../web/src/game/audio.ts';
import type { BusRoute } from '../../../web/src/game/routes.ts';

const routes: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
afterEach(() => vi.unstubAllGlobals());

it('shows the next name while moving and the correct final stop even on clipped services', () => {
  for (const route of routes) {
    for (const [i, [, name]] of route.stops.entries()) {
      const next = route.stops[i + 1]?.[1];
      const at = callText({ here: name, next });
      expect(at.label).toBe(next ? 'HALTE' : 'EINDHALTE');
      expect(at.spoken).toBe((next ? 'At ' : 'Terminus ') + name);
      if (next)
        expect(callText({ here: undefined, next })).toEqual({
          name: next,
          label: 'VOLGENDE HALTE',
          spoken: 'Next stop ' + next,
        });
    }
  }
});

it('fits long platform names on two lines without truncating the platform letter', () => {
  const measure = (s: string) => s.length * 32;
  const name = 'Rector De Somerplein perron B';
  expect(stopRows(name, measure).rows).toEqual(['Rector De', 'Somerplein perron B']);
  expect(stopRows('OPEK', measure)).toEqual({ rows: ['OPEK'], size: 64 });
  for (const route of routes)
    for (const [, name] of route.stops) {
      const { rows, size } = stopRows(name, measure);
      expect(rows.join(' ')).toBe(name);
      expect(rows.length).toBeLessThanOrEqual(2);
      expect(rows.every((row) => (measure(row) * size) / 64 <= 676)).toBe(true);
    }
});

it('keeps older volume preferences and remembers the independent bus cue switch', () => {
  let saved = JSON.stringify({ effects: 0.6, ambience: 0.35, muted: true });
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (_key: string, value: string) => (saved = value) });
  const first = new GameAudio();
  expect(first.busChimes).toBe(true);
  first.setBusChimes(false);
  const second = new GameAudio();
  expect(second.busChimes).toBe(false);
  expect(second.muted).toBe(true);
  second.setMuted(false);
  const third = new GameAudio();
  expect(third.busChimes).toBe(false);
  expect(third.levels).toEqual({ effects: 0.6, ambience: 0.35 });
});
