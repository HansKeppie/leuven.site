import { expect, it } from 'vitest';
import { Espresso, atMachine, yieldGrams } from '../../../web/src/game/espresso.ts';
import { coffeeHouse, coffeePlan } from '../../../shared/madmum.ts';

it('serves from the blue machine without taking the pastry and entry controls', () => {
  const { machine, counter } = coffeePlan;
  const eligible = (x: number, d: number) => atMachine(coffeeHouse.local(coffeeHouse.at(x, d)));
  expect(eligible(machine, -3.7)).toBe(true);
  expect(eligible(3.43, -3.55)).toBe(false);
  expect(eligible(machine, counter - 0.2)).toBe(false);
  expect(atMachine(coffeeHouse.local(coffeeHouse.entry))).toBe(false);
});
it('pre-wets before pouring and scores time as well as mass', () => {
  expect(yieldGrams(4, 4)).toBe(0);
  expect(yieldGrams(4, 5)).toBeCloseTo(yieldGrams(4, 6) / 4);
  expect(yieldGrams(4, 28)).toBeCloseTo(36);
  expect(yieldGrams(6, 23)).toBeGreaterThan(36);
  expect(yieldGrams(2, 30)).toBeLessThan(34);
  for (const [grind, seconds, result] of [
    [4, 28, 'balanced'],
    [4, 11, 'short'],
    [4, 30, 'long'],
    [6, 22, 'fast'],
    [3, 32, 'slow'],
  ] as const) {
    const game = new Espresso();
    game.adjust(grind - game.grind);
    game.start(false);
    game.advance(seconds / 4);
    game.stop();
    expect(game.result).toBe(result);
    game.advance(20);
    expect(game.seconds).toBe(seconds);
  }
});
it('lets the player practice at their own pace and try the same setting again', () => {
  const game = new Espresso();
  game.adjust(-20);
  expect(game.grind).toBe(1);
  game.adjust(20);
  expect(game.grind).toBe(9);
  game.adjust(-5);
  game.start(true);
  game.start(false);
  game.adjust(1);
  game.advance(70);
  expect(game.grams).toBe(0);
  for (let i = 0; i < 7; i++) game.step();
  expect(game.grams).toBeCloseTo(36);
  game.stop();
  game.step();
  expect(game.result).toBe('balanced');
  game.reset();
  expect(game.grind).toBe(4);
  game.start(false);
  game.advance(3);
  game.reset();
  game.advance(5);
  expect(game.stage).toBe('ready');
  expect(game.grams).toBe(0);
});
it.each([30, 60, 120])('keeps the mark through a 100 ms stall and cuts the pump at %i fps', (fps) => {
  const game = new Espresso();
  game.adjust(-2);
  game.start(false);
  game.advance(0.1);
  for (let i = 0; i < 6.9 * fps; i++) game.advance(1 / fps);
  expect(game.grams).toBeCloseTo(36);
  game.advance(1000);
  expect(game.stage).toBe('taste');
  expect(game.grams).toBeCloseTo(50);
  game.reset();
  game.adjust(-3);
  game.start(true);
  for (let i = 0; i < 12; i++) game.step();
  expect(game.seconds).toBe(44);
  expect(game.stage).toBe('taste');
});

it('scores the tenths actually visible on the grinder display', () => {
  const shot = new Espresso();
  shot.adjust(-2);
  shot.start(false);
  shot.advance((5 + (33.98 * 23) / 36) / 4);
  expect(shot.grams).toBeLessThan(34);
  expect(shot.weight).toBe(34);
  expect(shot.result).toBe('balanced');
});
