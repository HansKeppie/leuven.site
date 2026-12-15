import { expect, it } from 'vitest';
import { bells, follow, phrase, pitch } from '../../../web/src/game/carillon.ts';

it('tunes four ascending bells to concert C4, D4, E4 and G4', () => {
  expect(bells.map((_, i) => +pitch(i).toFixed(2))).toEqual([261.63, 293.66, 329.63, 392]);
});

it('can start the tune again after a wrong strike or a complete phrase', () => {
  expect([0, 2, 2].reduce(follow, 0)).toBe(0);
  expect([0, 2, 0].reduce(follow, 0)).toBe(1);
  expect([...phrase, ...phrase].reduce(follow, 0)).toBe(phrase.length);
  expect(phrase.map((i) => bells[i]).join('')).toBe('CEDGC');
});
