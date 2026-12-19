import { prepareOutput } from './audioOutput.ts';
import { impactSound, type Impact } from './impact.ts';
import { driveSound, type RideSound } from './driveSound.ts';
import { pipeOrgan } from './organSound.ts';
import { CITY } from '../../../shared/city.ts';
import { playStreetSound, type StreetSound } from './livingSound.ts';
import { SpoedSound, type BayMotion } from './spoedSound.ts';
import { cabinSound } from './cabinSound.ts';
import { RoadSound, type Vehicle } from './roadSound.ts';
import { TerraceSound } from './terraceSound.ts';
import { HearthSound } from './hearthSound.ts';
import { DijleSound } from './dijleSound.ts';
import type { Point3 } from '../../../shared/game.ts';
import { Vector3 } from 'three';
import { FootstepBank, PassingSteps, type StepFoot, type StepSurface } from './footsteps.ts';
import type { Footing } from '../../../shared/streetGround.ts';
type Channel = 'effects' | 'ambience';
const settingsKey = 'leuven.street.audio.v1';
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const vertical = new Vector3(0, 1, 0);
const reflections = {
  street: { time: 0.043, amount: 0.2 },
  square: { time: 0.091, amount: 0.17 },
  path: { time: 0.116, amount: 0.061 },
  grass: { time: 0.131, amount: 0.038 },
} satisfies Record<Footing, { time: number; amount: number }>;

export class GameAudio {
  private ctx?: AudioContext;
  private opening?: ReturnType<typeof prepareOutput>;
  private master?: DynamicsCompressorNode;
  private noise?: AudioBuffer;
  private steps = new FootstepBank();
  private spatialSteps = 0;
  private passing = new PassingSteps();
  private road = new RoadSound();
  private tables = new TerraceSound();
  private river = new DijleSound();
  private hearth = new HearthSound();
  private bay = new SpoedSound();
  private listenerPosition = new Vector3();

  readonly levels = { effects: 0.8, ambience: 0.45 };
  muted = false;
  busChimes = true;
  private effects?: GainNode;
  private ambience?: GainNode;
  private traffic?: GainNode;
  private exterior?: ReturnType<typeof cabinSound>;
  private trafficLevel = 1;
  private drive?: ReturnType<typeof driveSound>;
  private wash?: BiquadFilterNode;
  private air?: GainNode;
  private reflections?: { input: GainNode; taps: { delay: DelayNode; level: GainNode }[] };
  private location: Footing = 'street';
  private stationCover = 0;
  private counterCover = 0;
  private fryer?: GainNode;
  private ambienceSources: AudioScheduledSourceNode[] = [];

  private chimeTimer?: ReturnType<typeof setTimeout>;
  private disposed = false;

  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(settingsKey) || '{}');
      for (const key of ['effects', 'ambience'] as const)
        if (Number.isFinite(data[key])) this.levels[key] = clamp(data[key]);
      this.muted = data.muted === true;
      this.busChimes = data.busChimes !== false;
    } catch {
      /* Browser storage is optional. */
    }
  }

  private applyLevels() {
    const ctx = this.ctx;
    if (ctx && this.effects && this.ambience) {
      this.effects.gain.setTargetAtTime(this.muted ? 0 : this.levels.effects ** 2, ctx.currentTime, 0.012);
      this.ambience.gain.setTargetAtTime(this.muted ? 0 : this.levels.ambience ** 2, ctx.currentTime, 0.012);
    }
    try {
      localStorage.setItem(settingsKey, JSON.stringify({ ...this.levels, muted: this.muted, busChimes: this.busChimes }));
    } catch {
      /* private mode */
    }
  }

  setLevel(channel: Channel, value: number) {
    if (Number.isFinite(value)) {
      this.levels[channel] = clamp(value);
      this.applyLevels();
    }
  }
  setMuted(muted: boolean) {
    this.muted = muted;
    this.applyLevels();
  }

  setBusChimes(enabled: boolean) {
    this.busChimes = enabled;
    this.applyLevels();
  }

  busChime() {
    const ctx = this.ctx,
      output = this.effects;
    if (!this.busChimes || this.muted || !this.levels.effects) return;
    if (!ctx || !output || ctx.state !== 'running' || this.disposed) return;
    for (const [hz, delay] of [[698.46, 0], [932.33, 0.18]]) {
      const note = ctx.createOscillator(),
        envelope = ctx.createGain();
      const t = ctx.currentTime + delay;
      note.frequency.value = hz;
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(0.055, t + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.0001, t + 0.54);
      note.connect(envelope).connect(output);
      note.onended = () => {
        note.disconnect();
        envelope.disconnect();
      };
      note.start(t);
      note.stop(t + 0.56);
    }
  }

  get effectsOutput() {
    return !this.muted && this.levels.effects && this.ctx?.state === 'running' ? this.effects : undefined;
  }
  get ambienceOutput() {
    return this.audible ? this.ambience : undefined;
  }
  get audible() {
    return !this.muted && this.levels.ambience > 0 && this.ctx?.state === 'running';
  }
  ambulanceBay(motion: BayMotion | undefined, dt: number) {
    if (motion && dt > 0 && this.audible && this.ctx && this.ambience && this.noise)
      this.bay.update(this.ctx, this.ambience, this.noise, motion, this.listenerPosition, dt);
    else this.bay.dispose();
  }
  streetSound(kind: StreetSound, x: number, y: number, z: number, covered = false, short = false) {
    if (this.audible && this.ctx && this.ambience && this.noise)
      playStreetSound(this.ctx, this.ambience, this.noise, kind, x, y, z, covered, short);
  }

  async unlock(navigation = false) {
    if (this.disposed || this.muted) return;
    let prepared: AudioContext | undefined;
    if (!this.ctx && navigation) this.opening ??= prepareOutput();
    if (this.opening) {
      const request = this.opening;
      prepared = await request.ready;
      if (this.disposed) return;
      if (request === this.opening) this.opening = undefined;
      if (this.muted) {
        request.cancel();
        return;
      }
    }
    if (!this.ctx) {
      const ctx = prepared ?? new AudioContext();
      this.ctx = ctx;
      this.master = ctx.createDynamicsCompressor();
      this.master.threshold.value = -16;
      this.master.connect(ctx.destination);
      this.effects = ctx.createGain();
      this.effects.connect(this.master);
      this.ambience = ctx.createGain();
      this.ambience.connect(this.master);
      this.traffic = ctx.createGain();
      this.exterior = cabinSound(ctx, this.ambience);
      this.traffic.connect(this.exterior.input);
      this.effects.gain.value = this.muted ? 0 : this.levels.effects ** 2;
      this.ambience.gain.value = this.muted ? 0 : this.levels.ambience ** 2;
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      this.startReflections(ctx, this.effects);
      this.startAmbience(ctx, this.ambience);
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }

  private startReflections(ctx: AudioContext, output: GainNode) {
    const input = ctx.createGain();
    const taps = [-0.34, 0.41].map((side, i) => {
      const delay = ctx.createDelay(0.26);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = i === 0 ? 2050 : 1320;
      const pan = ctx.createStereoPanner();
      pan.pan.value = side;
      const level = ctx.createGain();
      input.connect(delay).connect(filter).connect(pan).connect(level).connect(output);
      return { delay, level };
    });
    input.gain.value = this.stationCover;
    this.reflections = { input, taps };
  }

  stationHall(cover: number) {
    if (this.stationCover === cover) return;
    const crossing = Boolean(cover) !== Boolean(this.stationCover);
    this.stationCover = cover;
    if (!this.ctx || !this.reflections) return;
    this.reflections.input.gain.setTargetAtTime(cover, this.ctx.currentTime, .045);
    // Set delays before the first indoor contact. Ease back to the
    // outdoor timing on exit, even if the paving stays the same.
    if (crossing) this.tuneReflections(cover > 0);
  }

  // Keep the fryer on the ambience channel. Reuse its source and filter
  // across visits so turning around on the sill cannot stack loops.
  chipShop(cover: number) {
    const ctx = this.ctx;
    if (!ctx || !this.ambience || !this.noise || cover === this.counterCover) return;
    if (!this.fryer) {
      const hiss = ctx.createBufferSource(), oil = ctx.createBiquadFilter();
      const gain = ctx.createGain(), pan = ctx.createPanner();
      const heat = ctx.createOscillator(), shimmer = ctx.createGain();
      hiss.buffer = this.noise;
      hiss.loop = true;
      hiss.playbackRate.value = .88;
      oil.type = 'bandpass';
      oil.frequency.value = 3640;
      oil.Q.value = .73;
      // Modulate the filter rather than the output so the exit stays silent.
      heat.frequency.value = .71;
      shimmer.gain.value = 255;
      heat.connect(shimmer).connect(oil.frequency);
      gain.gain.value = 0;
      pan.panningModel = 'equalpower';
      pan.refDistance = 2.45;
      pan.rolloffFactor = .88;
      // Centre of the fry range behind the till in pepas.py.
      pan.setPosition(-7.91, 34.11, 296.30);
      hiss.connect(oil).connect(gain).connect(pan).connect(this.ambience);
      heat.start();
      hiss.start();
      this.ambienceSources.push(heat, hiss);
      this.fryer = gain;
    }
    this.counterCover = cover;
    this.fryer.gain.setTargetAtTime(.104 * cover, ctx.currentTime, .065);
  }

  kitchen(p?: { u: number; d: number; height: number }) {
    if (this.ctx && this.ambience) this.hearth.update(this.ctx, this.ambience, this.audible ? p : undefined);
  }

  pizzaPeel(floor: number) {
    if (!this.muted && this.levels.effects && this.ctx?.state === 'running' && this.effects)
      this.hearth.slideOut(this.ctx, this.effects, floor);
  }

  private rainfall?: GainNode;
  rain(amount: number) {
    if (!this.exterior || !this.noise) return;
    const ctx = this.exterior.input.context;
    if (!this.rainfall) {
      this.rainfall = ctx.createGain();
      this.rainfall.gain.value = 0;
      this.rainfall.connect(this.exterior.input);
      for (const side of [-1, 1]) {
        const drops = ctx.createBufferSource(),
          pan = ctx.createStereoPanner(),
          filter = ctx.createBiquadFilter();
        drops.buffer = this.noise;
        drops.loop = true;
        drops.playbackRate.value = 1.15 + side * 0.17;
        filter.type = 'bandpass';
        filter.frequency.value = 2800 + side * 550;
        filter.Q.value = 0.47;
        pan.pan.value = side * 0.74;
        drops.connect(filter).connect(pan).connect(this.rainfall);
        drops.start();
        this.ambienceSources.push(drops);
      }
    }
    this.rainfall.gain.value = amount * 0.105 * (1 - .78 * this.stationCover);
  }

  private startAmbience(ctx: AudioContext, output: GainNode) {
    // Wide, slow gusts and a lower passing-traffic wash share the same noise bank.
    for (const high of [false, true]) {
      if (!high && CITY.id === 'leuven') continue;
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      const pan = ctx.createStereoPanner(),
        drift = ctx.createOscillator(),
        depth = ctx.createGain();
      source.buffer = this.noise!;
      source.loop = true;
      source.playbackRate.value = high ? 0.79 : 1.04;
      filter.type = high ? 'bandpass' : 'lowpass';
      filter.frequency.value = high ? 1000 : 350;
      filter.Q.value = high ? 0.6 : 0.4;
      gain.gain.value = high ? 0.042 : 0.21;
      pan.pan.value = high ? 0.25 : -0.3;
      drift.frequency.value = high ? 0.13 : 0.052;
      depth.gain.value = high ? 0.025 : 0.13;
      drift.connect(depth).connect(gain.gain);
      source.connect(filter).connect(gain).connect(pan).connect(output);
      source.start(0, high ? 1.18 : 0);
      drift.start();
      this.ambienceSources.push(source, drift);
      if (high) this.air = gain;
      else this.wash = filter;
    }
    this.environment(this.location, true);
    if (CITY.id === 'leuven') return;
    const chime = () => {
      if (this.disposed) return;
      if (!this.muted && this.levels.ambience > 0 && this.location === 'square' && ctx.state === 'running') {
        this.bell(true);
      }
      this.chimeTimer = setTimeout(chime, 12000 + Math.random() * 20000);
    };
    this.chimeTimer = setTimeout(chime, 6000 + Math.random() * 7000);
  }

  private instrument?: ReturnType<typeof pipeOrgan>;
  organ(note: number, stops: number) {
    if (!this.ctx || !this.effects || this.disposed) return () => {};
    this.instrument ??= pipeOrgan(this.ctx, this.effects);
    return this.instrument(note, stops);
  }

  carillon(hz: number) {
    const ctx = this.ctx, output = this.effects;
    if (!ctx || !output || this.disposed || this.muted || !this.levels.effects) return;
    // The hum outlasts the prime. A minor third and a slightly split
    // nominal give the bronze a beat as the hammer noise dies away.
    const t = ctx.currentTime;
    for (const [ratio, peak, tail] of [
      [0.5, 0.045, 3.72],
      [1, 0.091, 3.04],
      [1.194, 0.034, 2.34],
      [1.505, 0.019, 1.36],
      [2, 0.04, 1.94],
      [2.006, 0.029, 1.7],
      [2.712, 0.023, 0.77],
      [4.127, 0.019, 0.14],
    ]) {
      const mode = ctx.createOscillator(), envelope = ctx.createGain();
      mode.frequency.value = hz * ratio;
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(peak, t + 0.003);
      envelope.gain.exponentialRampToValueAtTime(0.0001, t + tail);
      mode.connect(envelope).connect(output);
      mode.onended = () => {
        mode.disconnect();
        envelope.disconnect();
      };
      mode.start(t);
      mode.stop(t + tail + 0.02);
    }
  }

  piano(note: number) {
    const ctx = this.ctx,
      output = this.effects;
    if (!ctx || !output || this.disposed || this.muted) return;
    const t = ctx.currentTime;
    const base = 261.625565 * 2 ** (note / 12);
    // Two slightly detuned strings and a short, brighter hammer attack.
    // Upper partials have a little stretch and decay ahead of the fundamental.
    for (const [ratio, peak, tail] of [
      [1, 0.103, 2.24],
      [1.002, 0.048, 1.67],
      [2.001, 0.062, 1.06],
      [3.005, 0.044, 0.74],
      [4.009, 0.025, 0.39],
      [6.02, 0.022, 0.132],
      [8.045, 0.013, 0.072],
    ]) {
      const o = ctx.createOscillator(),
        amp = ctx.createGain();
      o.frequency.value = base * ratio;
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(peak, t + 0.006);
      amp.gain.exponentialRampToValueAtTime(peak * 0.36, t + 0.055);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + tail);
      o.connect(amp).connect(output);
      o.onended = () => {
        o.disconnect();
        amp.disconnect();
      };
      o.start(t);
      o.stop(t + tail + 0.016);
    }
  }

  football(cue: 'kick' | 'goal' | 'save' | 'post' | 'bounce') {
    const ctx = this.ctx,
      noise = this.noise;
    const output = cue === 'goal' ? this.ambience : this.effects;
    if (!ctx || !noise || !output || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if (cue === 'goal') {
      // Stagger the crowd on both sides of the pitch.
      for (let i = 0; i < 5; i++) {
        const source = ctx.createBufferSource(),
          filter = ctx.createBiquadFilter(),
          pan = ctx.createStereoPanner(),
          env = ctx.createGain();
        const start = t + 0.046 * i;
        source.buffer = noise;
        filter.type = 'bandpass';
        filter.frequency.value = 507 + 234 * i;
        filter.Q.value = 2.7;
        pan.pan.value = i % 2 ? 0.72 : -0.72;
        env.gain.setValueAtTime(0, start);
        env.gain.linearRampToValueAtTime(0.153, start + 0.192);
        env.gain.exponentialRampToValueAtTime(0.0001, start + 2.35);
        source.connect(filter).connect(env).connect(pan).connect(output);
        source.start(start, i * 0.104);
        source.stop(start + 2.39);
      }
      return;
    }
    const ring = cue === 'post',
      bounce = cue === 'bounce';
    const osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.frequency.setValueAtTime(ring ? 726 : bounce ? 105 : 188, t);
    osc.frequency.exponentialRampToValueAtTime(ring ? 661 : 52, t + 0.099);
    env.gain.setValueAtTime(ring ? 0.075 : bounce ? 0.103 : 0.348, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + (ring ? 0.614 : 0.211));
    osc.connect(env).connect(output);
    osc.start(t);
    osc.stop(t + 0.62);
  }

  coinClink(strength: number) {
    const ctx = this.ctx, output = this.effects;
    if (!ctx || !output || ctx.state !== 'running' || this.disposed || this.muted || !this.levels.effects) return;
    // A soft case damps the edge of the coin quickly. The higher, inharmonic
    // partials die away first, leaving room for the guitar between impacts.
    const t = ctx.currentTime;
    for (const [hz, decay, level] of [
      [2153, 0.146, 0.067],
      [3566, 0.093, 0.033],
      [5817, 0.049, 0.015],
    ]) {
      const tone = ctx.createOscillator(), env = ctx.createGain();
      tone.frequency.value = hz;
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(level * clamp(strength), t + 0.0015);
      env.gain.exponentialRampToValueAtTime(0.00001, t + decay);
      tone.connect(env).connect(output);
      tone.onended = () => {
        tone.disconnect();
        env.disconnect();
      };
      tone.start(t);
      tone.stop(t + decay + 0.01);
    }
  }

  crash(event: Impact) {
    if (this.audible && this.ctx && this.effects && this.noise) impactSound(this.ctx, this.effects, this.noise, event);
  }
  bell(distant = false) {
    const ctx = this.ctx,
      output = distant ? this.ambience : this.effects;
    if (!ctx || !output || ctx.state !== 'running') return;
    // Two partials ring out independently through the correct volume control.
    for (const [hz, length, gain] of [
      [1520, 0.55, 0.033],
      [2264, 0.22, 0.012],
    ]) {
      const osc = ctx.createOscillator(),
        env = ctx.createGain(),
        pan = ctx.createStereoPanner(),
        t = ctx.currentTime;
      osc.frequency.value = hz;
      pan.pan.value = distant ? -0.58 : 0.19;
      env.gain.setValueAtTime(distant ? gain : gain * 2.4, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(env).connect(pan).connect(output);
      osc.start();
      osc.stop(t + length + 0.03);
      osc.onended = () => {
        osc.disconnect();
        env.disconnect();
        pan.disconnect();
      };
    }
  }

  horn() {
    const ctx = this.ctx,
      output = this.effects;
    if (!ctx || !output || ctx.state !== 'running') return;
    for (const hz of [234, 293, 468]) {
      const tone = ctx.createOscillator(),
        envelope = ctx.createGain(),
        now = ctx.currentTime;
      tone.type = 'triangle';
      tone.frequency.setValueAtTime(hz * 0.955, now);
      tone.frequency.linearRampToValueAtTime(hz, now + 0.062);
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(hz > 400 ? 0.028 : 0.054, now + 0.045);
      envelope.gain.setTargetAtTime(0.0001, now + 0.291, 0.043);
      tone.connect(envelope).connect(output);
      tone.start();
      tone.stop(now + 0.59);
      tone.onended = () => {
        tone.disconnect();
        envelope.disconnect();
      };
    }
  }

  riding(ride?: RideSound) {
    if (!ride) {
      this.drive?.dispose();
      this.drive = undefined;
      return;
    }
    if (!this.ctx || !this.noise || !this.effects) return;
    this.drive ??= driveSound(this.ctx, this.effects, this.noise);
    this.drive.update(ride);
  }

  environment(footing: Footing, force = false) {
    if (!force && this.location === footing) return;
    this.location = footing;
    const ctx = this.ctx;
    if (!ctx || !this.air) return;
    this.wash?.frequency.setTargetAtTime(
      footing === 'street' ? 440 : footing === 'square' ? 205 : 155,
      ctx.currentTime,
      1.1,
    );
    this.air.gain.setTargetAtTime(
      footing === 'grass' ? 0.1 : footing === 'square' ? 0.065 : 0.042,
      ctx.currentTime,
      0.9,
    );
    this.tuneReflections(force);
  }

  private tuneReflections(force: boolean) {
    const ctx = this.ctx;
    if (!ctx) return;
    // Approximate early returns from the stone walls at 32 and 53 ms.
    const reflection = this.stationCover ? { time: .032, amount: .26 } : reflections[this.location];
    this.reflections?.taps.forEach(({ delay, level }, i) => {
      const time = reflection.time * (i === 0 ? 1 : 1.65);
      const amount = reflection.amount * (i === 0 ? 1 : 0.53);
      if (force) {
        delay.delayTime.value = time;
        level.gain.value = amount;
      } else {
        delay.delayTime.setTargetAtTime(time, ctx.currentTime, 0.35);
        level.gain.setTargetAtTime(amount, ctx.currentTime, 0.35);
      }
    });
  }

  updateListener(position: Vector3, forward: Vector3, up = vertical) {
    this.listenerPosition.copy(position);
    if (CITY.id === 'leuven' && this.ctx && this.ambience)
      this.river.update(this.ctx, this.ambience, position, this.audible);
    const listener = this.ctx?.listener;
    if (!listener) return;
    if (listener.positionX) {
      listener.positionX.value = position.x;
      listener.positionY.value = position.y;
      listener.positionZ.value = position.z;
      listener.forwardX.value = forward.x;
      listener.forwardY.value = forward.y;
      listener.forwardZ.value = forward.z;
      listener.upX.value = up.x;
      listener.upY.value = up.y;
      listener.upZ.value = up.z;
    } else {
      listener.setPosition(position.x, position.y, position.z);
      listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }

  vehicle(id: number, kind: Vehicle, at: Point3, speed: number, coast = false) {
    if (this.audible) this.road.add(this.listenerPosition, id, kind, at, speed, coast);
  }
  playRoad(wall: (x: number, z: number, a: number, b: number) => boolean, inNave: boolean, transit: boolean, seal: number) {
    if (!this.ctx || !this.traffic || !this.noise) return;
    // Keep existing vehicles moving and sounding as the doors close. Only
    // their shared output fades, leaving the player's effects level untouched.
    this.exterior?.update(seal);
    const level = inNave ? 0.08 : transit ? 0.48 : (1 - .77 * this.counterCover) * (1 - .52 * seal);
    if (level !== this.trafficLevel) {
      this.trafficLevel = level;
      this.traffic.gain.setTargetAtTime(level, this.ctx.currentTime, 0.12);
    }
    this.road.mix(this.ctx, this.traffic, this.noise, this.listenerPosition, wall);
  }

  terrace(diners: () => Iterable<Point3>, hour: number, wall: (x: number, z: number, a: number, b: number) => boolean) {
    if (this.ctx && this.ambience)
      this.tables.update(this.ctx, this.ambience, this.listenerPosition, diners, hour, wall, this.audible);
  }

  walker(position: Vector3, speed: number, foot?: StepFoot) {
    if (this.audible) this.passing.consider(position, this.listenerPosition.distanceTo(position), speed, foot);
  }

  playWalkers(footing: (x: number, z: number) => Footing) {
    const step = this.passing.take(this.ctx?.currentTime ?? 0);
    if (step && this.spatialSteps < 2) {
      const { x, z } = step.position;
      this.footstep(step.foot, step.speed, footing(x, z), step);
    }
  }

  footstep(foot: StepFoot, speed: number, footing: StepSurface, walker?: { position: Vector3; level: number }) {
    const ctx = this.ctx;
    const output = walker ? this.ambience : this.effects;
    if (!ctx || ctx.state !== 'running' || !output || this.muted || !this.levels[walker ? 'ambience' : 'effects'])
      return;
    const position = walker?.position;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    const effort = clamp(speed / 5);
    source.buffer = this.steps.contact(ctx, walker ? 'walker' : 'runner', footing, foot);
    source.playbackRate.value = 0.91 + effort * 0.15 + Math.random() * 0.08;
    gain.gain.value = walker?.level ?? 0.68 + effort * 0.31;
    let pan: PannerNode | StereoPannerNode;
    if (position) {
      const spatial = ctx.createPanner();
      spatial.panningModel = 'equalpower';
      spatial.refDistance = 2.4;
      spatial.rolloffFactor = 0.92;
      spatial.setPosition(position.x, position.y, position.z);
      pan = spatial;
      this.spatialSteps++;
    } else {
      const local = ctx.createStereoPanner();
      local.pan.value = foot === 'left' ? -0.1 : 0.1;
      pan = local;
    }
    source.connect(gain).connect(pan).connect(output);
    if (!walker && this.stationCover && this.reflections) pan.connect(this.reflections.input);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      pan.disconnect();
      if (position) this.spatialSteps--;
    };
    source.start();
  }

  dispose() {
    this.disposed = true;
    this.opening?.cancel();
    this.opening = undefined;
    this.riding();
    this.road.dispose();
    this.tables.dispose();
    this.river.dispose();
    this.hearth.dispose();
    this.bay.dispose();
    clearTimeout(this.chimeTimer);

    this.ambienceSources.forEach((source) => {
      source.stop();
      source.disconnect();
    });
    this.ambienceSources.length = 0;
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close();
    this.ctx = undefined;
    this.master = undefined;
    this.exterior?.dispose();
    this.exterior = undefined;
    this.traffic = undefined;
    this.rainfall = undefined;
    this.fryer = undefined;
    this.noise = undefined;
    this.reflections = undefined;
  }
}
