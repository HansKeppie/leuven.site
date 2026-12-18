import { coffeeRadius, espressoPour } from '../../../web/src/game/espressoPour.ts';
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

it('fits the coffee and crema to the tapered bowl without clipping the gold lip', () => {
  const { radius, slope, bowl, split } = coffeePlan;
  expect(split + 0.0024).toBeLessThan(radius);
  let prev = 0;
  for (const grams of [0, 0.1, 6, 18, 36, 50]) {
    const r = coffeeRadius(grams),
      h = (r - radius) / slope;
    expect(r).toBeGreaterThan(prev);
    expect(h + bowl).toBeLessThan(0.165);
    const volume = (Math.PI * h * (r * r + r * radius + radius * radius)) / 3;
    expect(volume * 1e6).toBeCloseTo(grams * 1.35, 6);
    prev = r;
  }
});

it.each([30, 60, 120])('lands the last drop before the eddies die down at %i fps', (fps) => {
  const game = new Espresso(),
    liquid = espressoPour();
  game.adjust(-2);
  game.start(false);
  game.advance(1);
  expect(liquid.update(game, 1 / fps, false)).toBe(false);
  for (let i = 1; i <= 6 * fps; i++) {
    game.advance(1 / fps);
    expect(liquid.update(game, 1 / fps, false)).toBe(true);
    if (i === 1) expect(liquid.flow.y).toBeGreaterThan(liquid.cup.x);
    if (i > fps) expect(liquid.flow.y).toBeCloseTo(liquid.cup.x, 6);
  }
  expect(liquid.cup.y).toBeCloseTo(coffeeRadius(36), 6);
  expect(liquid.flow.z).toBeCloseTo(1, 3);
  game.stop();
  let hit = 0,
    drops = 0,
    last = coffeePlan.outlet;
  for (let i = 1; i <= 2 * fps; i++) {
    liquid.update(game, 1 / fps, false);
    if (liquid.flow.w > 0) {
      expect(liquid.flow.w).toBeLessThanOrEqual(last);
      last = liquid.flow.w;
      expect(last).toBeGreaterThan(liquid.cup.x);
      expect(liquid.flow.z).toBe(0);
      drops++;
    }
    if (!hit && liquid.swirl.w > 0) hit = i / fps;
  }
  expect(drops).toBeGreaterThanOrEqual(3);
  const contact = 0.125 + Math.sqrt((coffeePlan.outlet - liquid.cup.x) / 4.905);
  expect(hit).toBeGreaterThanOrEqual(contact);
  expect(hit - contact).toBeLessThanOrEqual(1 / fps);
  expect(liquid.swirl.y).toBe(0);
  expect(liquid.swirl.w).toBe(0);
  expect(liquid.update(undefined, 0, false)).toBe(false);
});

it('holds the practice pour between taps and keeps reduced motion still through cutoff', () => {
  const game = new Espresso(),
    liquid = espressoPour();
  game.start(true);
  for (let i = 0; i < 4; i++) game.step();
  liquid.update(game, 0.1, false);
  const before = liquid.swirl.clone();
  liquid.update(game, 0.1, false);
  expect(liquid.swirl).toEqual(before);
  const level = liquid.cup.clone();
  liquid.update(game, 0.2, true);
  expect(liquid.swirl.x).toBe(0);
  expect(liquid.swirl.y).toBe(0);
  game.stop();
  liquid.update(game, 0.17, true);
  expect(liquid.flow.z).toBe(0);
  expect(liquid.flow.w).toBe(0);
  expect(liquid.swirl.w).toBe(0);
  expect(liquid.cup).toEqual(level);
  game.reset();
  expect(liquid.update(game, 0.2, false)).toBe(false);
});

it('pours a precise 36 gram example for every grind and frame rate without changing the recipe', () => {
  for (const fps of [15, 30, 60, 120]) {
    for (let grind = 1; grind <= 9; grind++) {
      const game = new Espresso();
      game.adjust(grind - game.grind);
      game.copy();
      game.listen();
      expect(game.stage).toBe('ready');
      game.start(true);
      game.step();
      game.stop();
      game.listen();
      expect(game.practice).toBe(false);
      expect(game.byEar).toBe('example');
      for (let i = 0; i < fps * 12; i++) game.advance(1 / fps);
      expect(game.grams).toBeCloseTo(36, 8);
      expect(game.stage).toBe('taste');
      const reference = game.seconds;
      game.copy();
      game.adjust(2);
      expect(game.grind).toBe(grind);
      expect(game.byEar).toBe('copy');
      expect(game.seconds).toBe(0);
      game.advance(reference / 4);
      game.stop();
      expect(game.difference).toBe(0);
      game.copy();
      game.advance(0.2);
      game.stop();
      expect(game.difference).toBe(-36);
      game.copy();
      game.advance(20);
      expect(game.stage).toBe('taste');
      expect(game.difference).toBeGreaterThan(2);
      game.listen();
      game.advance(30);
      expect(game.weight).toBe(36);
      game.reset();
      expect(game.byEar).toBeUndefined();
      expect(game.stage).toBe('ready');
      expect(game.grind).toBe(grind);
    }
  }
});
