import { MathUtils } from 'three';
import { baraccaPlan, pizzeria } from '../../../shared/baracca.ts';
import { hearth } from './pizza.ts';

type Listener = { u: number; d: number; height: number };
const logs = -4.54;
const oven = pizzeria.at(hearth.x, logs);
const blade = pizzeria.at(hearth.x, hearth.z);

// Follow the line to the logs through the timber ribs. Blend across the
// open end of the screen and fade to silence beyond the door mat.
export function hearthMix(p?: Listener) {
  if (!p) return 0;
  const x = p.u + baraccaPlan.door;
  const mouth = 1 - MathUtils.smoothstep(p.d, -1.6, 1.6);
  if (x <= baraccaPlan.screen) return mouth;
  const atScreen = logs + ((p.d - logs) * (baraccaPlan.screen - hearth.x)) / (x - hearth.x);
  return mouth * (0.46 + 0.54 * MathUtils.smoothstep(atScreen, -4.06, -3.48));
}

const rate = 22050;

// Original mono sound. A soft bed of filtered noise under short
// bursts of embers. Wrap tails into the beginning of the loop.
export function embers(ctx: BaseAudioContext) {
  const size = 8 * rate;
  const buffer = ctx.createBuffer(1, size, rate);
  const out = buffer.getChannelData(0);
  let glow = 0,
    air = 0;
  for (let i = 0; i < size; i++) {
    glow += 0.065 * (Math.random() * 2 - 1 - glow);
    air += 0.006 * (glow - air);
    out[i] = 0.33 * (glow - air) * Math.min(1, i / 260, (size - i - 1) / 260);
  }
  for (let i = 0; i < 176; i++) {
    const start = Math.floor(Math.random() * size);
    const pitch = 430 + Math.random() ** 2 * 3240;
    const level = 0.044 + Math.random() ** 4 * 0.45;
    const decay = 62 + Math.random() * 324;
    for (let n = 0; n < rate * 0.12; n++) {
      const t = n / rate;
      const amp = level * Math.min(1, n / 6) * Math.exp(-t * decay);
      out[(start + n) % size] += amp * (0.74 * Math.random() - 0.37 + 0.6 * Math.sin(2 * Math.PI * pitch * t));
    }
  }
  // Ease the noisiest transients through zero over two milliseconds.
  for (let i = 0; i < 44; i++) {
    out[i] *= i / 44;
    out[size - 1 - i] *= i / 44;
  }
  return buffer;
}

// The scrape follows the half-second pull, ending with a wooden tap.
export function peelBuffer(ctx: BaseAudioContext) {
  const size = Math.round(rate * 0.47);
  const buffer = ctx.createBuffer(1, size, rate);
  const out = buffer.getChannelData(0);
  let grain = 0;
  for (let i = 0; i < size; i++) {
    const t = i / rate,
      u = i / (size - 1);
    const speed = Math.sin(u * Math.PI);
    const rib = 0.67 + 0.33 * Math.sin(149 * u * u * (3 - 2 * u));
    const noise = Math.random() * 2 - 1;
    grain += 0.23 * (noise - grain);
    const hit = Math.max(0, t - 0.378);
    const tap = Math.min(1, hit * 900) * Math.exp(-hit * 70) * Math.sin(2 * Math.PI * 281 * hit);
    out[i] = 0.36 * speed * rib * (grain + 0.13 * noise) + 0.22 * tap;
  }
  return buffer;
}

function sourceAt(ctx: AudioContext, point: typeof oven, y: number) {
  const pan = ctx.createPanner();
  pan.panningModel = 'equalpower';
  pan.refDistance = 1.65;
  pan.rolloffFactor = 0.67;
  pan.setPosition(point.x, y, point.z);
  return pan;
}

export class HearthSound {
  private stream?: { source: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode; pan: PannerNode };
  private last = 0;
  private since?: number;
  private hiss?: AudioBuffer;
  private scrape?: AudioBuffer;
  private pull?: AudioBufferSourceNode;

  update(ctx: AudioContext, output: GainNode, p?: Listener) {
    const mix = hearthMix(p);
    if (!this.stream) {
      if (!p || !mix) return;
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      const pan = sourceAt(ctx, oven, p.height + 1.36);
      source.buffer = this.hiss ??= embers(ctx);
      source.loop = true;
      filter.type = 'lowpass';
      filter.Q.value = -2;
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(pan).connect(output);
      source.start(0, ctx.currentTime % source.buffer.duration);
      this.stream = { source, filter, gain, pan };
    }
    if (this.last !== mix) {
      const { gain, filter } = this.stream;
      gain.gain.setTargetAtTime(0.48 * mix, ctx.currentTime, 0.065);
      filter.frequency.setTargetAtTime(740 + 5010 * mix * mix, ctx.currentTime, 0.056);
      this.last = mix;
    }
    if (mix) this.since = undefined;
    else if (this.since === undefined) this.since = ctx.currentTime;
    else if (ctx.currentTime - this.since > 1.2) this.stop();
  }

  slideOut(ctx: AudioContext, output: GainNode, floor: number) {
    if (this.pull) return;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    const pan = sourceAt(ctx, blade, floor + 1.26);
    source.buffer = this.scrape ??= peelBuffer(ctx);
    gain.gain.value = 0.41;
    source.connect(gain).connect(pan).connect(output);
    this.pull = source;
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      pan.disconnect();
      this.pull = undefined;
    };
    source.start();
  }

  private stop() {
    if (!this.stream) return;
    const { source, gain, filter, pan } = this.stream;
    source.stop();
    source.disconnect();
    filter.disconnect();
    gain.disconnect();
    pan.disconnect();
    this.stream = undefined;
    this.since = undefined;
    this.last = 0;
  }
  dispose() {
    this.stop();
    this.pull?.stop();
    this.hiss = this.scrape = undefined;
  }
}
