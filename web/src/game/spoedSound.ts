import { MathUtils, type Vector4 } from 'three';
import type { Point3 } from '../../../shared/game.ts';
import { emergencyRoom, spoedPlan } from '../../../shared/spoed.ts';
import { roadTone } from './roadSound.ts';

export interface BayMotion {
  slide: number;
  floor: number;
  van: Vector4;
  lamps: Vector4;
}

export function bayLevels(bay: BayMotion, ear: Point3, slideSpeed: number) {
  const { van, lamps, floor } = bay;
  const p = emergencyRoom.local(ear);
  const closed = p.d < spoedPlan.door && bay.slide < 0.5;
  const vanRange = Math.hypot(p.u - van.x, p.d - van.y, ear.y - floor);
  const trackRange = Math.hypot(p.u, p.d - spoedPlan.door, ear.y - floor);
  const tone = roadTone('van', Math.abs(lamps.z), vanRange, closed);
  const active = lamps.w > 0 && vanRange < 24;
  const door = (1 - MathUtils.smoothstep(trackRange, 4, 15)) * MathUtils.smoothstep(Math.abs(slideSpeed), 0.05, 4);
  return {
    active,
    cutoff: tone.cutoff,
    revs: tone.revs,
    motor: active ? tone.motor * 0.84 : 0,
    tyres: active ? tone.tyre * 1.65 : 0,
    reverse: active && lamps.z < -0.08 && lamps.x > 0 ? (closed ? 0.0015 : 0.009) : 0,
    door: door * 0.074,
  };
}

function bayGraph(ctx: BaseAudioContext, output: GainNode, noise: AudioBuffer, floor: number) {
  const nodes: AudioNode[] = [];
  function source(range: number) {
    const p = ctx.createPanner();
    p.panningModel = 'equalpower';
    p.refDistance = range;
    p.connect(output);
    nodes.push(p);
    return p;
  }
  function volume(to: AudioNode) {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(to);
    nodes.push(gain);
    return gain;
  }
  function wash(to: AudioNode, freq: number) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.72;
    const loop = ctx.createBufferSource();
    loop.buffer = noise;
    loop.loop = true;
    loop.connect(filter);
    nodes.push(loop, filter);
    const gain = volume(to);
    filter.connect(gain);
    loop.start();
    return { gain: gain.gain, loop };
  }
  const van = source(4.4),
    track = source(3.2);
  const opening = emergencyRoom.at(0, spoedPlan.door);
  track.setPosition(opening.x, floor + 2.32, opening.z);
  const muffle = ctx.createBiquadFilter();
  muffle.connect(van);
  const engine = ctx.createOscillator(),
    beep = ctx.createOscillator();
  const motor = volume(muffle),
    alarm = volume(muffle);
  engine.setPeriodicWave(
    ctx.createPeriodicWave(new Float32Array(8), Float32Array.of(0, 0.24, 0.81, 0.38, 0.54, 0.13, 0.28, 0.09)),
  );
  engine.frequency.value = 27;
  beep.frequency.value = 937;
  engine.connect(motor);
  beep.connect(alarm);
  nodes.push(engine, beep, muffle);
  const tyres = wash(muffle, 625),
    slide = wash(track, 1380);
  engine.start();
  beep.start();
  return {
    play(bay: BayMotion, levels: ReturnType<typeof bayLevels>) {
      const t = ctx.currentTime;
      const at = emergencyRoom.at(bay.van.x, bay.van.y);
      van.positionX.setTargetAtTime(at.x, t, 0.03);
      van.positionY.setTargetAtTime(bay.floor + bay.lamps.y + 0.54, t, 0.03);
      van.positionZ.setTargetAtTime(at.z, t, 0.03);
      engine.frequency.setTargetAtTime(levels.revs, t, 0.087);
      motor.gain.setTargetAtTime(levels.motor, t, 0.09);
      alarm.gain.setTargetAtTime(levels.reverse, t, 0.014);
      tyres.gain.setTargetAtTime(levels.tyres, t, 0.053);
      slide.gain.setTargetAtTime(levels.door, t, 0.031);
      muffle.frequency.setTargetAtTime(levels.cutoff, t, 0.075);
    },
    stop() {
      for (const src of [engine, beep, tyres.loop, slide.loop]) src.stop();
      for (const node of nodes) node.disconnect();
    },
  };
}

// A single pair of spatial sources per visit. Never initiate playback
// from scenery. Follow the player's existing unlocked ambience bus.
export class SpoedSound {
  private graph?: ReturnType<typeof bayGraph>;
  private previous?: number;
  update(ctx: BaseAudioContext, output: GainNode, noise: AudioBuffer, bay: BayMotion, ear: Point3, dt: number) {
    const speed = this.previous === undefined || dt <= 0 ? 0 : (bay.slide - this.previous) / dt;
    this.previous = bay.slide;
    const levels = bayLevels(bay, ear, speed);
    if (!this.graph && !levels.active && !levels.door) return;
    this.graph ??= bayGraph(ctx, output, noise, bay.floor);
    this.graph.play(bay, levels);
  }
  dispose() {
    this.graph?.stop();
    this.graph = undefined;
    this.previous = undefined;
  }
}
