import { coffeeHouse, coffeePlan as p } from '../../../shared/madmum.ts';
import type { Espresso } from './espresso.ts';
import { coffeeRadius, espressoLevel, lastDropTime } from './espressoPour.ts';

const rate = 24000;
const tau = Math.PI * 2;
type Sound = 'grinder' | 'pump' | 'drop';

// One whole second of motor harmonics for a seamless loop. Filter
// noise through the vibration of the casing. The grinder and the
// impact in the cup have their own short, non-looping envelopes.
export function machineBuffer(ctx: BaseAudioContext, kind: Sound) {
  const n = kind === 'pump' ? rate : kind === 'grinder' ? 4320 : 2904;
  const buffer = ctx.createBuffer(1, n, rate),
    out = buffer.getChannelData(0);
  let edge = 0,
    body = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate,
      u = i / n;
    edge += 0.5 * (2 * Math.random() - 1 - edge);
    body += 0.065 * (edge - body);
    const grain = edge - body;
    if (kind === 'pump') {
      const phase = tau * 50 * t + 0.041 * Math.sin(tau * 5 * t);
      const pulse = Math.sin(phase * 2);
      const motor =
        0.16 * Math.sin(phase) + 0.31 * pulse + 0.128 * Math.sin(phase * 4 + 0.57) + 0.08 * Math.sin(phase * 7);
      out[i] = motor + (0.17 + 0.086 * pulse) * grain * Math.min(1, i / 85, (n - i - 1) / 85);
    } else if (kind === 'grinder') {
      const turn = tau * (76 * t - 86 * t * t);
      const rasp = grain * (0.47 + 0.23 * Math.cos(turn)) + 0.16 * Math.sin(turn * 4);
      out[i] = rasp * Math.min(1, i / 120, (1 - u) * 2.1);
    } else {
      const plink = Math.sin(tau * t * (683 + 1920 * t)) * Math.exp(-t * 48);
      const china = Math.sin(tau * t * 2427) * Math.exp(-t * 40);
      out[i] =
        (0.46 * plink + 0.125 * china + 0.3 * grain * Math.exp(-108 * t)) * Math.min(1, i / 25, (n - i - 1) / 60);
    }
  }
  return buffer;
}

const spouts = coffeeHouse.at(p.machine + p.group, p.counter - p.tray);
const grinder = coffeeHouse.at(p.machine + 0.836, p.counter - 0.447);
export function pressure(seconds: number) {
  const x = Math.min(1, Math.max(0, seconds / 5.5));
  return x * x * (3 - 2 * x);
}

// The cup changes resonance as it fills. Use the same beat and
// intensity for the example, the reply and the silent meter.
export function pumpBeat(grams: number) {
  const x = Math.min(1, grams / 50);
  return 0.5 - 0.5 * Math.cos(tau * (grams / 9 + 1.4 * x * x));
}

function voice(output: GainNode, sample: AudioBuffer, kind: Sound, floor: number, mass: number) {
  const ctx = output.context;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    pan = ctx.createPanner();
  const point = kind === 'grinder' ? grinder : spouts;
  const height = kind === 'grinder' ? 0.38 : kind === 'pump' ? p.outlet : espressoLevel(coffeeRadius(mass));
  pan.panningModel = 'equalpower';
  pan.refDistance = 0.43;
  pan.rolloffFactor = 0.67;
  pan.setPosition(point.x, floor + p.worktop + height, point.z);
  source.buffer = sample;
  source.loop = kind === 'pump';
  gain.gain.value = 0;
  source.connect(gain).connect(pan).connect(output);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
    pan.disconnect();
  };
  return { source, gain: gain.gain };
}

export class EspressoSound {
  private samples: Partial<Record<Sound, AudioBuffer>> = {};
  private motor?: ReturnType<typeof voice>;
  private rasp?: ReturnType<typeof voice>;
  private drop?: ReturnType<typeof voice>;
  private until = 0;
  private cutoff = 0;
  private landed = false;
  private create(output: GainNode, kind: Sound, floor: number, grams = 0) {
    const sample = (this.samples[kind] ??= machineBuffer(output.context, kind));
    return voice(output, sample, kind, floor, grams);
  }
  grind(output: GainNode, floor: number, setting: number) {
    this.rasp?.source.stop();
    const rasp = (this.rasp = this.create(output, 'grinder', floor));
    rasp.gain.value = 0.29;
    rasp.source.playbackRate.value = 0.93 + 0.016 * (9 - setting);
    rasp.source.start();
  }
  pulse(output: GainNode, floor: number, seconds: number) {
    this.motor?.source.stop();
    const motor = (this.motor = this.create(output, 'pump', floor));
    const now = output.context.currentTime;
    motor.source.playbackRate.value = 0.77 + 0.31 * pressure(seconds);
    motor.gain.setTargetAtTime(0.104, now, 0.016);
    motor.gain.setTargetAtTime(0, now + 0.074, 0.019);
    motor.source.start();
    motor.source.stop(now + 0.19);
  }
  update(output: GainNode | undefined, floor: number, game: Espresso, dt: number, reduced: boolean) {
    if (!output) return this.stop();
    const now = output.context.currentTime;
    if (game.stage === 'pour' && !game.practice) {
      if (!this.motor || now >= this.until) {
        this.motor = this.create(output, 'pump', floor);
        this.motor.source.playbackRate.value = 0.77;
        this.motor.source.start();
      }
      const { gain, source } = this.motor;
      const load = pressure(game.seconds);
      const fill = game.byEar ? game.grams / 50 : 0;
      const beat = game.byEar ? pumpBeat(game.grams) : 0;
      source.playbackRate.setTargetAtTime(0.77 + 0.31 * load + 0.35 * fill + 0.056 * beat, now, 0.043);
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(0.059 + 0.07 * load + 0.049 * beat, now, 0.021);
      // A background tab may stop delivering frames during a pour.
      gain.setTargetAtTime(0, now + 0.12, 0.028);
      source.stop((this.until = now + 0.3));
    } else if (this.motor && !game.practice && this.until) {
      const { gain, source } = this.motor;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(0, now, 0.027);
      source.playbackRate.setTargetAtTime(0.58, now, 0.055);
      source.stop(now + 0.15);
      this.until = 0;
    }
    if (game.stage === 'taste' && game.grams && !this.landed) {
      this.cutoff += dt;
      if (reduced || this.cutoff >= lastDropTime(espressoLevel(coffeeRadius(game.grams)))) {
        this.landed = true;
        const drop = (this.drop = this.create(output, 'drop', floor, game.grams));
        drop.gain.value = 0.24;
        drop.source.start();
      }
    }
  }
  stop() {
    this.motor?.source.stop();
    this.rasp?.source.stop();
    this.drop?.source.stop();
    this.motor = this.rasp = this.drop = undefined;
    this.until = this.cutoff = 0;
    this.landed = false;
  }
}
