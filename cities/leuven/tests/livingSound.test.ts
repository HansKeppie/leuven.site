import { tableMix, tableware } from '../../../web/src/game/terraceSound.ts';
import { expect, it, vi } from 'vitest';
import { soundscape } from '../../../web/src/game/livingSound.ts';
import type { GameAudio } from '../../../web/src/game/audio.ts';

it('gates ambience, chooses the closest activity and rings once at the half hour', () => {
  const sound = soundscape(() => 12);
  const streetSound = vi.fn();
  const audio = { streetSound, audible: false };
  const tick = (time: number, hour: number) =>
    sound.update(audio as unknown as GameAudio, 400, 155, time, hour, 0.25, () => true);
  sound.cafe(410, 155);
  sound.cafe(402, 156);
  sound.add(['river', 300, 155, 0, 14]);
  tick(0, 12.5);
  expect(streetSound).not.toHaveBeenCalled();
  audio.audible = true;
  tick(1, 12.5);
  tick(2, 12.5);
  expect(streetSound.mock.calls.filter(([k]) => k === 'carillon')).toEqual([['carillon', 402, 56, 155, false, true]]);
  expect(streetSound).toHaveBeenCalledWith('rain', 402, 13.3, 156, true);
  expect(streetSound.mock.calls.some(([k]) => k === 'water')).toBe(false);
  expect(streetSound.mock.calls.filter(([k]) => k === 'rain')).toHaveLength(1);
  streetSound.mockClear();
  sound.update(audio as unknown as GameAudio, 400, 155, 100, 4, 0, () => true);
  expect(streetSound).not.toHaveBeenCalled();
});

it('follows occupied tables, with a quiet morning and a busier evening', () => {
  const diners = Array.from({ length: 22 }, (_, i) => ({ x: i * 0.54, y: 6, z: 0 }));
  const mix = (x: number, hour: number, n = 22, wall = false, y = 7) =>
    tableMix({ x, y, z: 0 }, diners.slice(0, n), hour, () => wall);
  expect(mix(0, 20, 0)).toBeUndefined();
  expect(mix(0, 20, 1)?.level).toBe(0);
  expect(mix(0, 20, 1)?.clink).toBeGreaterThan(0);
  expect(mix(0, 3)).toBeUndefined();
  expect(mix(0, 7)!.level).toBeLessThan(0.2);
  expect(mix(0, 20)!.level).toBeCloseTo(1);
  expect(mix(0, 20, 22, true)!.level).toBeLessThan(0.2);
  expect(mix(0, 20, 22, true)?.clink).toBe(0);
  expect(mix(6.5, 20)?.seat).toBe(diners[12]);
  expect(mix(-18, 20)!.level).toBeLessThan(0.1);
  expect(mix(-22, 20)).toBeUndefined();
  expect(mix(0, 20, 22, false, 37)).toBeUndefined();
});

it('leaves room for speech and lets a glass ring longer than a fork', () => {
  const ctx = {
    createBuffer(_channels: number, length: number) {
      const a = new Float32Array(length);
      return { getChannelData: () => a };
    },
  } as unknown as AudioContext;
  const [rim, plate] = [true, false].map((g) => tableware(ctx, g).getChannelData(0));
  expect(rim.length).toBeGreaterThan(plate.length);
  for (const sound of [rim, plate]) {
    expect(Math.max(...sound.map(Math.abs))).toBeLessThan(0.63);
    expect(Math.max(...sound.slice(-100).map(Math.abs))).toBeLessThan(0.003);
    expect(Math.max(...sound.slice(0, 100).map(Math.abs))).toBeGreaterThan(0.1);
  }
});
