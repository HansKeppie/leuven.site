import { expect, it } from 'vitest';
import { Espresso } from '../../../web/src/game/espresso.ts';
import { espressoPour } from '../../../web/src/game/espressoPour.ts';
import { machineBuffer, pressure, pumpBeat, EspressoSound } from '../../../web/src/game/espressoSound.ts';

function rig() {
  const plays: string[] = [],
    stops: number[] = [];
  const param = () => ({ value: 0, setTargetAtTime() {}, cancelScheduledValues() {} });
  const connect = (node: unknown) => node;
  const ctx = {
    currentTime: 0,
    createBuffer(_: number, size: number, rate: number) {
      const samples = new Float32Array(size);
      return { duration: size / rate, getChannelData: () => samples };
    },
    createGain: () => ({ gain: param(), connect }),
    createPanner: () => ({ setPosition() {}, connect }),
    createBufferSource: () => ({
      connect,
      playbackRate: param(),
      buffer: { duration: 0 },
      start() {
        plays.push(this.buffer.duration === 1 ? 'pump' : this.buffer.duration < 0.14 ? 'drop' : 'grinder');
      },
      stop(at?: number) {
        stops.push(at ?? 0);
      },
    }),
  };
  return { plays, stops, ctx, output: { context: ctx } as unknown as GainNode };
}
it('has a periodic motor, tapered grinder and a separate sound for the cup', () => {
  const { output } = rig();
  for (const kind of ['pump', 'grinder', 'drop'] as const) {
    const sample = machineBuffer(output.context, kind);
    const signal = sample.getChannelData(0);
    // The looping motor can cross the seam at a nonzero phase.
    expect(Math.abs(signal[0] - signal.at(-1)!)).toBeLessThan(0.028);
    if (kind !== 'pump') expect(Math.abs(signal[0])).toBe(0);
    expect(signal.every((x) => Number.isFinite(x) && Math.abs(x) < 1.13)).toBe(true);
    expect(signal.some((x) => Math.abs(x) > 0.2)).toBe(true);
  }
  expect(pressure(0)).toBe(0);
  expect(pressure(4)).toBeGreaterThan(pressure(2));
  expect(pressure(6)).toBe(1);
});

it.each([30, 60, 120])('places the last sound on the first frame of the ripple at %i fps', (fps) => {
  for (const seconds of [6, 21, 28, 44]) {
    const rigged = rig(),
      game = new Espresso(),
      sound = new EspressoSound(),
      pour = espressoPour();
    const update = (dt: number) => {
      rigged.ctx.currentTime += dt;
      sound.update(rigged.output, 2, game, dt, false);
      pour.update(game, dt, false);
    };
    game.start(false);
    update(0.02);
    game.advance(seconds / 4);
    game.stop();
    let hit = false;
    for (let i = 1; i <= fps; i++) {
      update(i === 4 ? 0.1 : 1 / fps);
      if (!hit) {
        expect(rigged.plays.includes('drop')).toBe(pour.swirl.w > 0);
        hit = pour.swirl.w > 0;
      }
    }
    expect(rigged.plays).toEqual(['pump', 'drop']);
    expect(rigged.stops.at(-1)! - 0.02 - 1 / fps).toBeCloseTo(0.15);
    sound.stop();
  }
});
it('keeps practice still between taps and cancels pending impacts on leaving', () => {
  const { output, plays, stops } = rig(),
    game = new Espresso(),
    sound = new EspressoSound();
  sound.grind(output, 1, 5);
  game.start(true);
  for (let i = 0; i < 3; i++) {
    game.step();
    sound.pulse(output, 1, game.seconds);
    expect(stops.at(-1)).toBeCloseTo(0.19);
    for (let j = 0; j < 90; j++) sound.update(output, 1, game, 1 / 60, false);
  }
  game.stop();
  sound.update(output, 1, game, 0.05, false);
  sound.stop();
  game.reset();
  for (let i = 0; i < 30; i++) sound.update(output, 1, game, 0.05, false);
  expect(plays).toEqual(['grinder', 'pump', 'pump', 'pump']);
  expect(stops.at(-1)).toBe(0);
});
it('does not start a muted pump or play a drop when the player stops before wetting ends', () => {
  const { output, plays } = rig(),
    game = new Espresso(),
    sound = new EspressoSound();
  game.start(false);
  sound.update(undefined, 2, game, 0.1, false);
  game.advance(0.85);
  game.stop();
  for (let i = 0; i < 60; i++) sound.update(output, 2, game, 0.02, false);
  expect(plays).toEqual([]);
});

it('gives both pours the same beat at the same weight including between frames', () => {
  const shot = new Espresso();
  shot.start(false);
  shot.stop();
  shot.listen();
  shot.advance(1.99);
  const a = pumpBeat(shot.grams);
  shot.advance(12);
  shot.copy();
  for (let i = 0; i < 199; i++) shot.advance(0.01);
  expect(pumpBeat(shot.grams)).toBeCloseTo(a, 7);
  const beats = Array.from({ length: 501 }, (_, i) => pumpBeat(i / 10));
  expect(Math.max(...beats)).toBeGreaterThan(0.98);
  expect(Math.max(...beats)).toBeLessThanOrEqual(1);
  expect(Math.min(...beats)).toBe(0);
  expect(beats.filter((v, i) => v > 0.5 && beats[i - 1] <= 0.5)).toHaveLength(7);
});
