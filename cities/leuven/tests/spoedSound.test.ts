import { Vector4 } from 'three';
import { expect, it, vi } from 'vitest';
import { emergencyRoom } from '../../../shared/spoed.ts';
import { bayLevels, SpoedSound } from '../../../web/src/game/spoedSound.ts';

const outside = { ...emergencyRoom.at(-1, -9), y: 60 };
const inside = { ...emergencyRoom.at(0.5, -15), y: 60 };
const bay = (speed: number, slide = 0, light = 1) => ({
  slide,
  floor: 58.5,
  van: new Vector4(2, -5.3, 1, 0),
  lamps: new Vector4(light, 0, speed, 1),
});

it('stops the warning with the wheels and attenuates the engine through shut doors', () => {
  const backing = bayLevels(bay(-2.2), outside, 0),
    stopped = bayLevels(bay(0), outside, 0);
  expect(backing.reverse).toBeGreaterThan(0);
  expect(backing.tyres).toBeGreaterThan(0);
  expect(stopped.tyres + stopped.reverse + stopped.door).toBe(0);
  expect(stopped.motor).toBeGreaterThan(0);
  expect(stopped.revs).toBeLessThan(backing.revs);
  expect(bayLevels(bay(2.2), outside, 0).reverse).toBe(0);
  expect(bayLevels(bay(-2.2, 0, 0), outside, 0).reverse).toBe(0);
  const closed = bayLevels(bay(-2.2), inside, 0);
  expect(closed.motor).toBeLessThan(backing.motor * 0.25);
  expect(closed.cutoff).toBeLessThan(500);
  expect(closed.reverse).toBeLessThan(backing.reverse * 0.2);
  expect(bayLevels(bay(-2.2, 1.52), inside, 0).motor).toBeGreaterThan(closed.motor * 3);
});

it('plays the door independently of the van and treats both travel directions equally', () => {
  const still = bay(0);
  still.lamps.set(0, 0, 0, 0);
  const open = bayLevels(still, inside, 2);
  expect(open.door).toBeGreaterThan(0);
  expect(open.door).toBe(bayLevels(still, inside, -2).door);
  expect(open.motor + open.tyres + open.reverse).toBe(0);
  expect(bayLevels(still, { ...emergencyRoom.at(0, 5), y: 60 }, 2).door).toBe(0);
});

it('keeps one graph across repeated passes and releases all four sources on every exit', () => {
  const sound = new SpoedSound();
  const start = vi.fn(),
    stop = vi.fn(),
    disconnect = vi.fn();
  const param = () => ({ value: 0, setTargetAtTime: vi.fn() });
  const node = () => ({
    start,
    stop,
    disconnect,
    gain: param(),
    frequency: param(),
    Q: param(),
    positionX: param(),
    positionY: param(),
    positionZ: param(),
    setPosition: vi.fn(),
    connect: vi.fn(),
    setPeriodicWave: vi.fn(),
  });
  const ctx = {
    currentTime: 0,
    createGain: node,
    createOscillator: node,
    createPeriodicWave: vi.fn(),
    createBufferSource: node,
    createBiquadFilter: node,
    createPanner: node,
  } as unknown as BaseAudioContext;
  const tick = (b: ReturnType<typeof bay>) => sound.update(ctx, {} as GainNode, {} as AudioBuffer, b, outside, 0.016);
  const quiet = bay(0, 1.54);
  quiet.lamps.set(0, 0, 0, 0);
  for (let i = 1; i <= 5; i++) {
    tick(quiet);
    expect(start).toHaveBeenCalledTimes((i - 1) * 4);
    for (const v of [-1, -2, 0, 1, 2, 0]) tick(bay(v));
    expect(start).toHaveBeenCalledTimes(i * 4);
    sound.dispose();
    sound.dispose();
    expect(stop).toHaveBeenCalledTimes(i * 4);
    expect(disconnect).toHaveBeenCalledTimes(i * 13);
  }
});
