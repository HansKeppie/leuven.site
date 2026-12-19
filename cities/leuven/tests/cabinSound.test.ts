import { expect, it, vi } from 'vitest';
import { cabinSeal, cabinSound } from '../../../web/src/game/cabinSound.ts';
import { carPose, seated } from '../../../web/src/game/carPose.ts';
import { vanPose } from '../../../web/src/game/vanPose.ts';

it.each([carPose, vanPose])('follows the moving door in both directions after climbing in', (pose) => {
  const seals = Array.from({ length: 121 }, (_, i) => {
    const t = (seated * i) / 120;
    const frame = pose(t, 0, () => 0);
    return cabinSeal(t, frame.angle);
  });
  expect(seals.slice(0, 83).every((s) => s === 0)).toBe(true);
  expect(seals.at(-1)).toBe(1);
  expect(seals.filter((s) => s > 0.05 && s < 0.95).length).toBeGreaterThan(6);
  for (let i = 1; i < seals.length; i++) expect(seals[i]).toBeGreaterThanOrEqual(seals[i - 1]);
  expect(cabinSeal(seated, -1.02)).toBe(0);
  expect(cabinSeal(seated, -0.51)).toBeCloseTo(0.5);
  expect(cabinSeal(0.58, 0)).toBe(0);
});

it.each([44100, 48000])('reuses one filter at %i Hz, leaving an open door at Nyquist', (sampleRate) => {
  const frequency = { value: 0, setTargetAtTime: vi.fn() };
  const filter = { frequency, Q: { value: 0 }, type: '', connect: vi.fn(), disconnect: vi.fn() };
  const ctx = { sampleRate, currentTime: 12, createBiquadFilter: vi.fn(() => filter) };
  const ambience = {} as GainNode;
  const sound = cabinSound(ctx as unknown as BaseAudioContext, ambience);
  expect(filter.type).toBe('lowpass');
  expect(filter.connect).toHaveBeenCalledWith(ambience);
  expect(frequency.value).toBe(sampleRate / 2);
  for (let ride = 0; ride < 4; ride++) {
    sound.update(0.5);
    sound.update(1);
    sound.update(1);
    sound.update(0);
  }
  expect(frequency.setTargetAtTime).toHaveBeenCalledTimes(12);
  const [open, closed, back] = frequency.setTargetAtTime.mock.calls;
  expect(open[0]).toBeCloseTo(Math.sqrt((1450 * sampleRate) / 2));
  expect(closed[0]).toBeCloseTo(1450);
  expect(back).toEqual([sampleRate / 2, 12, 0.036]);
  expect(ctx.createBiquadFilter).toHaveBeenCalledOnce();
  sound.dispose();
  expect(filter.disconnect).toHaveBeenCalledOnce();
});
