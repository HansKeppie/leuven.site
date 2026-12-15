import { MathUtils } from 'three';
import type { Point3 } from '../../../shared/game.ts';

// Immediately beyond the middle section of the south parapet on Brusselsestraat.
export const current = { x: -151.95, y: 20.25, z: 6.46 };
export const reach = 22;
export function currentLevel(ear: Point3) {
  const d = Math.hypot(ear.x - current.x, ear.y - current.y, ear.z - current.z);
  return 0.62 * (1 - MathUtils.smoothstep(d, 3, reach)) / Math.max(1, d / 5);
}

// An original mono loop. Two time scales of filtered noise give a broad
// rush. Small rising tones break at the surface and die away quickly.
export function currentBuffer(ctx: BaseAudioContext) {
  const rate = 16000, size = rate * 7;
  const buffer = ctx.createBuffer(1, size, rate);
  const data = buffer.getChannelData(0);
  let fast = 0, slow = 0;
  for (let i = 0; i < size; i++) {
    fast += 0.4 * (Math.random() * 2 - 1 - fast);
    slow += 0.08 * (fast - slow);
    data[i] = (fast - slow) * (0.29 + 0.045 * Math.sin(i * 6 * Math.PI / size));
  }
  for (let i = 0; i < 175; i++) {
    const start = Math.floor(Math.random() * size);
    const pitch = 340 + Math.random() ** 2 * 1650;
    const level = 0.018 + Math.random() * 0.06;
    for (let j = 0; j < rate / 10; j++) {
      const t = j / rate;
      const envelope = level * Math.min(1, t * 560) * Math.exp(-t * 54);
      data[(start + j) % size] += envelope * Math.sin(2 * Math.PI * pitch * t * (1 + t * 1.24));
    }
  }
  return buffer;
}

export class DijleSound {
  private stream?: { source: AudioBufferSourceNode; gain: GainNode; pan: PannerNode };
  private silentSince?: number;
  private lastLevel = 0;
  update(ctx: AudioContext, output: GainNode, ear: Point3, audible: boolean) {
    const level = audible ? currentLevel(ear) : 0;
    if (!this.stream) {
      if (!level) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain(), pan = ctx.createPanner();
      source.buffer = currentBuffer(ctx);
      source.loop = true;
      gain.gain.value = 0;
      pan.panningModel = 'equalpower';
      pan.rolloffFactor = 0; // currentLevel handles the distance to the water.
      pan.setPosition(current.x, current.y, current.z);
      source.connect(gain).connect(pan).connect(output);
      source.start();
      this.stream = { source, gain, pan };
    }
    if (level !== this.lastLevel) {
      this.lastLevel = level;
      this.stream.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.12);
    }
    // Let a quick turn back across the edge reuse the fading source.
    if (level) this.silentSince = undefined;
    else if (this.silentSince === undefined) this.silentSince = ctx.currentTime;
    else if (ctx.currentTime - this.silentSince > 1) this.dispose();
  }
  dispose() {
    if (!this.stream) return;
    const { source, gain, pan } = this.stream;
    source.stop();
    source.disconnect();
    gain.disconnect();
    pan.disconnect();
    this.stream = undefined;
    this.silentSince = undefined;
    this.lastLevel = 0;
  }
}
