import { Neighbourhood, type Detail, type Site } from '../../../shared/livingCity.ts';
import type { GameAudio } from './audio.ts';

export type StreetSound = 'bells' | 'carillon' | 'water' | 'wind' | 'rain' | 'bird' | 'music' | 'rail' | 'platform';
const tones: Partial<Record<StreetSound, number[]>> = {
  bells: [261.63, 392, 523.26],
  carillon: [784, 659, 587, 523, 659, 587, 494, 523],
  music: [110, 165, 146, 130],
  bird: [2300, 3100, 2650],
  platform: [659, 523, 784],
};
const noiseBands: Partial<Record<StreetSound, number>> = {
  water: 840,
  wind: 340,
  rain: 3500,
  rail: 270,
  platform: 720,
};
export function playStreetSound(
  ctx: BaseAudioContext,
  output: AudioNode,
  noise: AudioBuffer,
  kind: StreetSound,
  x: number,
  y: number,
  z: number,
  covered: boolean,
  short = false,
) {
  const pan = ctx.createPanner();
  pan.panningModel = 'equalpower';
  pan.refDistance = kind === 'bells' || kind === 'carillon' ? 55 : kind === 'rail' || kind === 'platform' ? 23 : 6;
  pan.rolloffFactor = 1.65;
  pan.positionX.value = x;
  pan.positionY.value = y;
  pan.positionZ.value = z;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = covered ? 540 : 11000;
  filter.connect(pan).connect(output);
  let sources = 0;
  function play(node: AudioScheduledSourceNode, delay: number, duration: number, level: number, attack = 0.012) {
    const t = ctx.currentTime + delay,
      env = ctx.createGain();
    env.gain.setValueAtTime(0.00001, t);
    env.gain.linearRampToValueAtTime(level * (covered ? 0.38 : 1), t + attack);
    env.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    node.connect(env).connect(filter);
    sources++;
    node.onended = () => {
      node.disconnect();
      env.disconnect();
      if (--sources === 0) {
        filter.disconnect();
        pan.disconnect();
      }
    };
    node.start(t);
    node.stop(t + duration + 0.01);
  }
  const notes = tones[kind];
  const bell = kind === 'bells' || kind === 'carillon';
  if (notes)
    for (const [i, hz] of notes.entries()) {
      if (short && i >= 4) break;
      const oscillator = ctx.createOscillator();
      oscillator.frequency.value = hz * (kind === 'bird' ? 0.92 + Math.random() * 0.16 : 1);
      const delay =
        i *
        (kind === 'bells'
          ? 0
          : kind === 'carillon'
            ? 0.43
            : kind === 'music'
              ? 0.31
              : kind === 'platform'
                ? 0.2
                : 0.102);
      if (kind === 'bird') oscillator.frequency.exponentialRampToValueAtTime(hz * 1.25, ctx.currentTime + delay + 0.12);
      play(
        oscillator,
        delay,
        bell ? 3.8 : kind === 'bird' ? 0.21 : 0.94,
        bell ? 0.084 : kind === 'bird' ? 0.024 : 0.049,
        0.009,
      );
    }
  const band = noiseBands[kind];
  if (!band) return;
  // Overlapping, pitch-shaped bursts for water, distant speech and rolling wheels.
  const chatter = kind === 'platform';
  for (let i = 0; i < (chatter ? 9 : 2); i++) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.playbackRate.value = 0.75 + Math.random() * 0.22;
    const b = ctx.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = band * (0.8 + Math.random() * 0.48);
    b.Q.value = chatter ? 8 : 1.4;
    const t = ctx.currentTime + (kind === 'platform' ? 0.69 : 0) + i * (chatter ? 0.155 : 0.76);
    const duration = chatter ? 0.37 : 2.55;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.00001, t);
    env.gain.linearRampToValueAtTime(covered ? 0.039 : chatter ? 0.145 : 0.126, t + (chatter ? 0.07 : 0.65));
    env.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    source.connect(b).connect(env).connect(filter);
    sources++;
    source.onended = () => {
      source.disconnect();
      b.disconnect();
      env.disconnect();
      if (--sources === 0) {
        filter.disconnect();
        pan.disconnect();
      }
    };
    source.start(t, Math.random() * 0.35);
    source.stop(t + duration);
  }
}

const intervals: Partial<Record<StreetSound, number>> = {
  water: 1.64,
  wind: 6,
  bird: 7,
  music: 8,
  rain: 1.5,
};
export function soundscape(floor: (x: number, z: number) => number) {
  const anchors = new Neighbourhood<[number, number, StreetSound]>();
  const next = new Map<StreetSound, number>();
  let last = -Infinity,
    lastBell = -1;
  function anchor(x: number, z: number, k: StreetSound) {
    anchors.add(x, z, [x, z, k]);
  }
  function cafe(x: number, z: number) {
    anchor(x, z, 'music');
    anchor(x, z, 'rain');
  }
  function add([kind, x, z, , s]: Site | Detail) {
    if (kind === 'tree') anchor(x, z, 'bird');
    if (kind === 'river') anchor(x, z, 'water');
    if (kind === 'table' || kind === 'menu') cafe(x, z);
    if (kind === 'wall') {
      if (s % 4 === 2) anchor(x, z, 'rain');
      if (s % 3 === 0) anchor(x, z, 'wind');
    }
  }
  function update(
    audio: GameAudio,
    x: number,
    z: number,
    now: number,
    hour: number,
    rain: number,
    blocked: (x: number, z: number) => boolean,
  ) {
    if (now - last < 0.35 || !audio.audible) return;
    last = now;
    const minute = Math.floor(hour * 60 + 0.001);
    if (minute !== lastBell && minute % 30 === 0 && hour >= 8 && hour < 22) {
      lastBell = minute;
      if (Math.hypot(x - 402, z - 155) < 490)
        audio.streetSound('carillon', 402, floor(402, 155) + 44, 155, false, minute % 60 !== 0);
      if (minute % 60 === 0 && Math.hypot(x - 50, z - 29) < 420)
        audio.streetSound('bells', 50, floor(50, 29) + 26, 29, false);
    }
    const nearest = new Map<StreetSound, [number, number, number]>();
    for (const [a, b, k] of anchors.near(x, z, 38)) {
      if ((next.get(k) ?? 0) > now) continue;
      if ((k === 'rain' && !rain) || (k === 'bird' && (hour < 5 || hour > 21))) continue;
      if (k === 'music' && hour >= 2 && hour < 9) continue;
      const d = Math.hypot(x - a, z - b);
      if (d < (nearest.get(k)?.[2] ?? (k === 'water' ? 38 : k === 'music' ? 14 : 24))) nearest.set(k, [a, b, d]);
    }
    for (const [k, [a, b]] of nearest) {
      audio.streetSound(k, a, floor(a, b) + (k === 'bird' ? 4 : 1.3), b, blocked(a, b) || k === 'music');
      next.set(k, now + intervals[k]! * (0.86 + Math.random() * 0.51));
    }
  }
  return { add, cafe, update };
}
