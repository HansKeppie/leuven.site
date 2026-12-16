import { MathUtils as M } from 'three';
import type { Engine, Powertrain } from './powertrain.ts';
import type { Footing } from '../../../shared/streetGround.ts';
import { freewheel } from './roadSound.ts';

export type DriveKind = Engine | 'board' | 'bike' | 'boat' | 'yacht' | 'bus' | 'rail';
export interface RideSound {
  kind: DriveKind;
  speed: number;
  throttle: number;
  surface: Footing;
  rain: number;
  inside: boolean;
  engine?: Powertrain;
}

// Fundamental and overtones of the firing pulses. A slow single, a
// high-revving four, a diesel and an electric drive have different spectra.
const voice = {
  street: [0, 0.18, 0.98, 0.14, 0.67, 0.085, 0.38, 0.09, 0.16, 0.03, 0.13, 0.04, 0.05],
  mx: [0, 0.87, 0.49, 0.9, 0.42, 0.49, 0.38, 0.29, 0.26, 0.23, 0.17, 0.22, 0.11, 0.08, 0.08],
  car: [0, 0.26, 1, 0.29, 0.48, 0.13, 0.28, 0.09, 0.17, 0.08, 0.05],
  van: [0, 0.64, 0.91, 0.33, 0.7, 0.25, 0.24, 0.31, 0.06],
  bus: [0, 0.52, 0.71, 0.87, 0.42, 0.33, 0.29, 0.16],
  yacht: [0, 0.6, 0.35, 0.96, 0.53, 0.2, 0.11],
  boat: [0, 0.96, 0.27, 0.11, 0.08],
  board: [0, 1, 0.13, 0.06],
  rail: [0, 0.46, 0.88, 0.18, 0.031],
  bike: [0, 1],
};
export function driveTone(s: RideSound) {
  const { kind, engine: e, inside } = s;
  const speed = Math.abs(s.speed);
  const load = e?.load ?? Math.min(1, Math.abs(s.throttle));
  const revs = e?.revs ?? 0;
  const water = kind === 'boat' || kind === 'yacht',
    rail = kind === 'rail',
    board = kind === 'board',
    bike = kind === 'bike';

  const moving = M.smoothstep(speed, 0, bike ? 5 : board ? 9 : 13);
  const rough = s.surface === 'grass' || s.surface === 'path';
  const freq = {
    street: 19 + 178 * revs,
    mx: 14 + 78 * revs,
    car: 14 + 94 * revs,
    van: 14 + 57 * revs,
    boat: 64 + speed * 21 + load * 15,
    yacht: 21 + speed * 3.4 + load * 9,
    bus: 22 + Math.min(11, speed) * 2.65,
    rail: 66 + speed * 6.8,
    board: 74 + speed * 18,
    bike: 0,
  }[kind];
  const grit = rail ? 182 : water ? 680 : rough ? 390 : s.surface === 'square' ? 615 : 940;
  const rolling = (water ? 0.24 : bike ? 0.072 : rough ? 0.21 : 0.14) * moving;
  const shift = e?.shift ?? 0;
  const power =
    (water && !speed && !load
      ? 0
      : kind === 'boat'
        ? 0.04 * moving + 0.022 * load
        : board || rail
          ? 0.043 * moving
          : bike
            ? 0
            : (kind === 'bus' ? 0.031 : 0.055) + 0.065 * load + 0.021 * revs) * (shift > 0.045 ? 0.51 : 1);
  return {
    freq,
    power: power * (inside ? 0.74 : 1),
    cutoff: board || rail ? 1500 : (inside ? 510 : 730) + load * 1860 + revs * 1310,
    tyre: rolling * (inside ? 0.73 : 1),
    tread: grit + (water ? 36 : 20) * speed,
    wind: (inside ? 0.05 : 0.18) * M.smoothstep(speed, 2, bike ? 13 : 30) + (e?.boosting ? 0.064 : 0),
    hiss: (water ? 0.16 : rail ? 0.013 : s.rain * 0.13) * moving + (e?.boosting ? 0.092 : 0),
    scrub: (e?.skid ?? 0) * (rough ? 0.023 : 0.048) * (1 - 0.48 * s.rain),
    tick: bike && load < 0.05 ? 0.36 * M.smoothstep(speed, 0.14, 2) : 0,
    impact: e?.impact ?? 0,
    shift,
  };
}

// Each layer is a single continuously scheduled source. Change pitch
// at the wheels and intake separately, with short ramps to avoid clicks.
export function driveSound(ctx: AudioContext, output: GainNode, noise: AudioBuffer) {
  const bus = ctx.createGain();
  bus.connect(output);
  const sources: AudioScheduledSourceNode[] = [];
  function level() {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(bus);
    return g;
  }
  function noiseBand(q: number) {
    const filter = ctx.createBiquadFilter(),
      source = ctx.createBufferSource(),
      g = level();
    filter.type = 'bandpass';
    filter.Q.value = q;
    source.buffer = noise;
    source.loop = true;
    source.connect(filter).connect(g);
    source.start(0, Math.random() * noise.duration);
    sources.push(source);
    return { source, filter, volume: g.gain };
  }
  const tyre = noiseBand(0.82),
    wind = noiseBand(0.62),
    spray = noiseBand(0.71),
    intake = noiseBand(1.7),
    thud = noiseBand(1.02);
  const tick = ctx.createBufferSource(),
    free = level();
  tick.buffer = freewheel(ctx);
  tick.loop = true;
  tick.connect(free);
  tick.start();
  sources.push(tick);
  const core = ctx.createOscillator(),
    exhaust = ctx.createBiquadFilter(),
    drive = level();
  core.connect(exhaust).connect(drive);
  exhaust.type = 'lowpass';
  exhaust.Q.value = 0.7;
  const wobble = ctx.createOscillator(),
    mod = ctx.createGain();
  wobble.frequency.value = 13.8;
  wobble.connect(mod).connect(core.frequency);
  const whine = ctx.createOscillator(),
    skid = level();
  whine.type = 'triangle';
  whine.connect(skid);
  for (const o of [core, wobble, whine]) {
    o.start();
    sources.push(o);
  }
  let last: DriveKind | undefined,
    next = 0;
  const smooth = (param: AudioParam, target: number, tau = 0.048) =>
    param.setTargetAtTime(target, ctx.currentTime, tau);
  return {
    update(s: RideSound) {
      if (ctx.currentTime < next && s.kind === last) return;
      next = ctx.currentTime + 0.019;
      const a = driveTone(s),
        v = Math.abs(s.speed);
      if (last !== s.kind) {
        const shape = voice[s.kind];
        core.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(shape.length), Float32Array.from(shape)));
        core.frequency.value = a.freq;
        last = s.kind;
      }
      smooth(core.frequency, a.freq, a.shift ? 0.023 : 0.044);
      smooth(mod.gain, (s.kind === 'mx' ? 1.5 : 0.39) + a.freq * 0.003);
      smooth(exhaust.frequency, a.cutoff);
      smooth(drive.gain, a.power, 0.032);
      smooth(intake.filter.frequency, a.freq * 4 + 32);
      smooth(intake.volume, a.power * (s.kind === 'board' || s.kind === 'rail' ? 0.13 : 0.91));
      smooth(tyre.filter.frequency, a.tread, 0.074);
      smooth(tyre.volume, a.tyre);
      smooth(tyre.source.playbackRate, 0.54 + 0.047 * v);
      smooth(wind.filter.frequency, 227 + v * 12);
      smooth(wind.volume, a.wind, 0.11);
      smooth(spray.filter.frequency, s.kind === 'boat' || s.kind === 'yacht' ? 2140 : 3460);
      smooth(spray.volume, a.hiss);
      smooth(whine.frequency, 496 + v * 9.7 + 144 * a.scrub);
      smooth(skid.gain, a.scrub);
      smooth(tick.playbackRate, M.clamp(v * 0.232, 0.18, 3.8));
      smooth(free.gain, a.tick);
      smooth(thud.filter.frequency, 102 + 85 * a.impact);
      smooth(thud.volume, a.impact * 0.92 + (a.shift > 0.065 ? 0.14 : 0), 0.014);
    },
    dispose() {
      const t = ctx.currentTime;
      bus.gain.setTargetAtTime(0, t, 0.03);
      for (const src of sources) src.stop(t + 0.21);
      core.onended = () => bus.disconnect();
    },
  };
}
