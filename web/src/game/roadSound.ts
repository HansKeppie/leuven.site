import { MathUtils } from 'three';
import type { Point3 } from '../../../shared/game.ts';

export type Vehicle = 'car' | 'van' | 'bus';
type Passing = { id: number; kind: Vehicle; at: Point3; speed: number; range: number };
type Wall = (x: number, z: number, a: number, b: number) => boolean;
const { clamp, smoothstep } = MathUtils;

export function roadTone(kind: Vehicle, speed: number, range: number, covered: boolean) {
  const bus = kind === 'bus';
  const size = bus ? 1.36 : kind === 'van' ? 1.12 : 1;
  const travel = clamp(speed, 0, 14);
  const roll = smoothstep(travel, 0, 10);
  const clear = (1 - smoothstep(range, 16, 43)) * (covered ? 0.21 : 1);
  return {
    tyre: 0.125 * size * clear * roll,
    pavement: 440 + 89 * travel,
    motor: size * clear * (0.006 + 0.012 * smoothstep(travel, 0, 8)),
    revs: (bus ? 23 : kind === 'van' ? 27 : 31) + (bus ? 3.7 : 4.7) * travel,
    cutoff: covered ? 430 : 4600 - 2950 * smoothstep(range, 6, 40),
  };
}

// A source follows one vehicle all the way past the listener. Panning is
// independent of the model's yaw, even through a bend or a stop at the kerb.
function engine(ctx: AudioContext, output: GainNode, noise: AudioBuffer, car: Passing) {
  const pan = ctx.createPanner(),
    filter = ctx.createBiquadFilter();
  pan.panningModel = 'equalpower';
  pan.refDistance = 4.4;
  pan.rolloffFactor = 1.03;
  const y = car.kind === 'bus' ? 0.78 : 0.41;
  pan.setPosition(car.at.x, car.at.y + y, car.at.z);
  filter.connect(pan).connect(output);
  const tyres = ctx.createBufferSource(),
    road = ctx.createBiquadFilter(),
    tread = ctx.createGain();
  tyres.buffer = noise;
  tyres.loop = true;
  road.type = 'bandpass';
  road.Q.value = 0.61;
  tread.gain.value = 0;
  tyres.connect(road).connect(tread).connect(filter);

  const motor = ctx.createOscillator(),
    throttle = ctx.createGain();
  const scale = 0.94 + Math.random() * 0.12;
  // The crank, firing order and their overtones. Offset each engine slightly
  // so idling vehicles don't lock into one sustained note.
  const partials =
    car.kind === 'bus'
      ? [0, 0.33, 0.92, 0.6, 0.35, 0.21, 0.39, 0.2, 0.08]
      : [0, 0.21, 0.89, 0.26, 0.48, 0.12, 0.19, 0.09];
  motor.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials)));
  throttle.gain.value = 0;
  motor.frequency.value = scale * roadTone(car.kind, car.speed, car.range, false).revs;
  motor.connect(throttle).connect(filter);
  tyres.start(0, Math.random() * noise.duration);
  motor.start();
  return {
    update({ at, speed, range, kind }: Passing, covered: boolean) {
      const t = ctx.currentTime;
      const tone = roadTone(kind, speed, range, covered);
      pan.positionX.setTargetAtTime(at.x, t, 0.036);
      pan.positionY.setTargetAtTime(at.y + y, t, 0.036);
      pan.positionZ.setTargetAtTime(at.z, t, 0.036);
      filter.frequency.setTargetAtTime(tone.cutoff, t, 0.11);
      road.frequency.setTargetAtTime(tone.pavement, t, 0.085);
      tyres.playbackRate.setTargetAtTime(0.64 + Math.min(speed, 14) * 0.046, t, 0.11);
      tread.gain.setTargetAtTime(tone.tyre, t, 0.092);
      motor.frequency.setTargetAtTime(tone.revs * scale, t, 0.19);
      throttle.gain.setTargetAtTime(tone.motor, t, 0.16);
    },
    release() {
      const t = ctx.currentTime;
      throttle.gain.setTargetAtTime(0, t, 0.054);
      tread.gain.setTargetAtTime(0, t, 0.054);
      motor.onended = () => {
        for (const n of [motor, throttle, tyres, road, tread, filter, pan]) n.disconnect();
      };
      tyres.stop(t + 0.32);
      motor.stop(t + 0.32);
    },
  };
}

export class RoadSound {
  private active = new Map<number, ReturnType<typeof engine>>();
  private nearby: Passing[] = [];
  private next = 0;
  add(ear: Point3, id: number, kind: Vehicle, at: Point3, speed: number) {
    const range = Math.hypot(at.x - ear.x, at.y - ear.y, at.z - ear.z);
    if (range < 43) this.nearby.push({ id, kind, at, speed, range });
  }
  mix(ctx: AudioContext, output: GainNode, noise: AudioBuffer, ear: Point3, wall: Wall) {
    const t = ctx.currentTime;
    if (t < this.next) {
      this.nearby.length = 0;
      return;
    }
    this.next = t + 0.065;
    // Prefer established sources near the cutoff to avoid bouncing between
    // two lanes. Hold at most three engines in the foreground.
    const score = (c: Passing) => c.range - (this.active.has(c.id) ? 4 : 0);
    const closest = this.nearby.sort((a, b) => score(a) - score(b)).slice(0, 3);
    this.nearby.length = 0;
    for (const [id, sound] of this.active)
      if (!closest.some((c) => c.id === id)) {
        sound.release();
        this.active.delete(id);
      }
    for (const car of closest) {
      let sound = this.active.get(car.id);
      if (!sound) {
        sound = engine(ctx, output, noise, car);
        this.active.set(car.id, sound);
      }
      sound.update(car, wall(ear.x, ear.z, car.at.x, car.at.z));
    }
  }
  dispose() {
    for (const sound of this.active.values()) sound.release();
    this.active.clear();
    this.nearby.length = 0;
  }
}
