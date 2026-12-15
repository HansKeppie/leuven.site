import { MathUtils } from 'three';
import type { Point3 } from '../../../shared/game.ts';
import { gameAsset } from './assets.ts';

type Wall = (x: number, z: number, a: number, b: number) => boolean;
type Diners = () => Iterable<Point3>;
const { smoothstep } = MathUtils;

export function tableMix(ear: Point3, seats: Iterable<Point3>, hour: number, wall: Wall) {
  // People on the other side of a building should only contribute a
  // little of the low murmur. A single diner cannot make a crowd.
  let nearest: Point3 | undefined,
    distance = 21,
    density = 0;
  let muffled = false;
  for (const seat of seats) {
    const d = Math.hypot(ear.x - seat.x, ear.z - seat.z, ear.y - seat.y - 1.23);
    if (d >= 21) continue;
    const covered = wall(ear.x, ear.z, seat.x, seat.z);
    const weight = (1 - smoothstep(d, 4, 21)) * (covered ? 0.15 : 1);
    density += weight;
    const effective = d + (covered ? 9 : 0);
    if (effective < distance) {
      distance = effective;
      nearest = seat;
      muffled = covered;
    }
  }
  if (!nearest) return;
  // Fade down after midnight, rise at breakfast and build toward dinner.
  const day = hour < 4 ? hour + 24 : hour;
  const activity =
    (0.19 + 0.45 * smoothstep(day, 8, 12) + 0.36 * smoothstep(day, 16, 19)) *
    smoothstep(day, 6, 8) *
    (1 - smoothstep(day, 23, 26));
  const strength = activity * (1 - smoothstep(distance, 6, 21));
  if (strength < 0.001) return;
  return {
    seat: nearest,
    muffled,
    level: strength * smoothstep(density, 1, 10),
    clink: !muffled && distance < 11 ? strength : 0,
  };
}

// Short inharmonic modes of a glass rim or a fork against a plate.
export function tableware(ctx: BaseAudioContext, glass: boolean) {
  const rate = 22050;
  const buffer = ctx.createBuffer(1, Math.ceil(rate * (glass ? 0.83 : 0.44)), rate);
  const samples = buffer.getChannelData(0);
  const modes = glass
    ? [
        [1180, 1, 0.14],
        [1186, 0.61, 0.12],
        [2883, 0.44, 0.066],
        [5190, 0.27, 0.03],
      ]
    : [
        [1647, 0.66, 0.035],
        [2491, 0.8, 0.048],
        [3861, 0.43, 0.031],
        [5710, 0.36, 0.027],
      ];
  for (const [delay, gain] of glass
    ? [[0, 1]]
    : [
        [0, 0.85],
        [0.092, 0.47],
        [0.23, 0.21],
      ]) {
    const first = Math.floor(delay * rate);
    for (let i = first; i < samples.length; i++) {
      const t = (i - first) / rate;
      let v = (Math.random() - 0.5) * Math.exp(-t * 630);
      for (const [hz, amp, decay] of modes) v += amp * Math.cos(2 * Math.PI * hz * t) * Math.exp(-t / decay);
      samples[i] += 0.16 * gain * v * Math.min(1, t * 1100);
    }
  }
  return buffer;
}

function crowd(ctx: AudioContext, output: GainNode, seat: Point3) {
  const filter = ctx.createBiquadFilter(),
    level = ctx.createGain();
  level.gain.value = 0;
  filter.connect(level);
  // Both positions hear the same excerpt. Use complementary linear fades
  // so their sum stays at unity when two adjacent tables swap places.
  function position(weight: number) {
    const pan = ctx.createPanner(),
      gain = ctx.createGain();
    pan.setPosition(seat.x, seat.y + 1.23, seat.z);
    pan.refDistance = 5;
    pan.rolloffFactor = 0.88;
    pan.panningModel = 'equalpower';
    gain.gain.value = weight;
    level.connect(gain).connect(pan).connect(output);
    return { pan, weight: gain.gain };
  }
  let active = position(1),
    spare = position(0),
    ready = 0;
  return {
    filter,
    level,
    move(to: Point3, t: number) {
      if (t < ready || (to.x === seat.x && to.z === seat.z)) return;
      // Reuse only the silent panner, even when running past several tables.
      spare.pan.setPosition(to.x, to.y + 1.23, to.z);
      ready = t + 0.46;
      active.weight.setValueAtTime(1, t).linearRampToValueAtTime(0, ready);
      spare.weight.setValueAtTime(0, t).linearRampToValueAtTime(1, ready);
      [active, spare] = [spare, active];
      seat = to;
    },
    disconnect() {
      active.pan.disconnect();
      spare.pan.disconnect();
      level.disconnect();
      filter.disconnect();
    },
  };
}

export class TerraceSound {
  private request = new AbortController();
  private recording?: AudioBuffer;
  private dishes = new Map<boolean, AudioBuffer>();
  private loadAt = 0;
  private sampleAt = 0;
  private nextVoice = 0;
  private nextDish = 0;
  private voices?: ReturnType<typeof crowd>;
  private lastOffset = -1;
  private async load(ctx: AudioContext) {
    this.loadAt = Infinity;
    try {
      const response = await fetch(gameAsset('Terras.mp3'), { signal: this.request.signal });
      if (!response.ok) throw Error('Missing terrace recording');
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      if (!this.request.signal.aborted) this.recording = buffer;
    } catch {
      // Keep the table sounds and retry later if the recording is offline.
      this.loadAt = ctx.currentTime + 30;
    }
  }

  update(ctx: AudioContext, output: GainNode, ear: Point3, diners: Diners, hour: number, wall: Wall, enabled: boolean) {
    const t = ctx.currentTime;
    if (t < this.sampleAt) return;
    this.sampleAt = t + 0.24;
    const mix = enabled ? tableMix(ear, diners(), hour, wall) : undefined;
    if (!mix) {
      this.voices?.level.gain.setTargetAtTime(0, t, 0.21);
      this.nextDish = 0;
      return;
    }
    const { seat, level, muffled, clink } = mix;
    if (level > 0 && t >= this.loadAt) void this.load(ctx);
    const bus = (this.voices ??= crowd(ctx, output, seat));
    bus.move(seat, t);
    bus.filter.frequency.setTargetAtTime(muffled ? 470 : 2450, t, 0.17);
    bus.level.gain.setTargetAtTime(0.47 * level, t, 0.36);

    if (this.recording && level > 0 && t >= this.nextVoice) {
      const src = ctx.createBufferSource(),
        envelope = ctx.createGain();
      src.buffer = this.recording;
      const duration = 6 + Math.random() * 5;
      const offset = (this.lastOffset + 8 + Math.random() * 6) % (src.buffer.duration - 12);
      this.lastOffset = offset;
      src.playbackRate.value = 0.965 + Math.random() * 0.065;
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(1, t + 1.1);
      envelope.gain.setValueAtTime(1, t + duration - 1.2);
      envelope.gain.linearRampToValueAtTime(0, t + duration);
      src.connect(envelope).connect(bus.filter);
      src.onended = () => {
        src.disconnect();
        envelope.disconnect();
      };
      src.start(t, offset);
      src.stop(t + duration);
      // Allow the 1.2 s tail and one sampling interval for the next fade-in.
      this.nextVoice = t + duration - 1.44;
    }

    if (!clink) this.nextDish = 0;
    else if (!this.nextDish) this.nextDish = t + 1.7 + Math.random() * 2;
    else if (t >= this.nextDish) {
      this.nextDish = t + (4 + Math.random() * 6) / (0.56 + 0.44 * clink);
      const glass = Math.random() < 0.54;
      if (!this.dishes.has(glass)) this.dishes.set(glass, tableware(ctx, glass));
      const src = ctx.createBufferSource(),
        env = ctx.createGain(),
        pan = ctx.createPanner();
      src.buffer = this.dishes.get(glass)!;
      src.playbackRate.value = 0.83 + 0.36 * Math.random();
      pan.panningModel = 'equalpower';
      pan.refDistance = 2.7;
      pan.setPosition(seat.x, seat.y + 0.83, seat.z);
      env.gain.value = clink * (0.085 + Math.random() * 0.075);
      src.connect(env).connect(pan).connect(output);
      src.onended = () => {
        src.disconnect();
        env.disconnect();
        pan.disconnect();
      };
      src.start();
    }
  }
  dispose() {
    this.request.abort();
    this.voices?.disconnect();
    this.voices = undefined;
    this.recording = undefined;
    this.dishes.clear();
  }
}
