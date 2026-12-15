import type { Point } from '../../../shared/game.ts';
import { stella } from '../../../shared/stella.ts';

export type BreweryCue = 'roll' | 'pour' | 'sieve' | 'inlet' | 'boil' | 'cool' | 'hall' | 'tank' | 'line';
const tone = (hz: number, t: number) => Math.sin(Math.PI * 2 * hz * t);

export function machinery(ctx: BaseAudioContext, cue: BreweryCue) {
  const hz = 16000;
  const buffer = ctx.createBuffer(1, (cue === 'hall' ? 2 : 3) * hz, hz);
  const samples = buffer.getChannelData(0);
  let rough = 0,
    bass = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / hz;
    rough += 0.43 * (Math.random() * 2 - 1 - rough);
    bass += 0.095 * (rough - bass);
    const click = Math.exp(-((t * 11) % 1) * 13);
    const drop = Math.exp(-((t * 7) % 1) * 6);
    switch (cue) {
      case 'line':
        samples[i] = 0.26 * bass + 0.066 * tone(132, t) + 0.14 * click * tone(973, t) + 0.096 * drop * tone(1549, t);
        break;
      case 'tank':
        samples[i] = 0.33 * bass + 0.027 * tone(79, t) + 0.082 * drop * tone(322, t);
        break;
      case 'inlet':
        samples[i] = 0.46 * bass + 0.09 * drop * tone(228, t) + 0.039 * tone(66, t);
        break;
      case 'boil':
        samples[i] = 0.28 * rough + 0.49 * bass + 0.064 * drop * tone(163, t);
        break;
      case 'cool':
        samples[i] = 0.33 * (rough - bass) + 0.072 * tone(142, t) + 0.042 * tone(201, t);
        break;
      case 'hall':
        samples[i] = 0.27 * bass + 0.094 * tone(63, t) + 0.054 * tone(125, t);
        break;
      case 'roll':
        samples[i] = 0.086 * tone(87, t) + 0.047 * tone(173, t) + (0.25 + 0.52 * click) * rough;
        break;
      case 'pour':
        samples[i] = 0.42 * rough + 0.11 * bass + 0.05 * drop * tone(361, t);
        break;
      case 'sieve':
        samples[i] = 0.38 * bass + 0.32 * drop * (rough - bass) + 0.043 * click * tone(743, t);
        break;
    }
  }
  return buffer;
}

// The existing ambience slider and listener also control the tour.
// A running loop belongs only to the current exhibit.
export class BrewerySound {
  private level = 0;
  private stream?: { source: AudioBufferSourceNode; gain: GainNode; pan: PannerNode; cue: BreweryCue };
  update(output: GainNode | undefined, cue: BreweryCue | undefined, at: Point, level = 0.68) {
    if (!cue || !output) {
      this.dispose();
      return;
    }
    if (this.stream?.cue === cue) {
      if (level !== this.level) this.stream.gain.gain.setTargetAtTime(level, output.context.currentTime, 0.061);
      this.level = level;
      return;
    }
    this.dispose();
    const ctx = output.context;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createPanner();
    source.buffer = machinery(ctx, cue);
    source.loop = true;
    pan.panningModel = 'equalpower';
    pan.refDistance = cue === 'hall' ? 15 : 3.38;
    pan.setPosition(at.x, stella.y + 1.6, at.z);
    gain.gain.value = 0;
    this.level = level;
    gain.gain.setTargetAtTime(level, ctx.currentTime, 0.075);
    source.connect(gain).connect(pan).connect(output);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      pan.disconnect();
    };
    source.start();
    this.stream = { source, gain, pan, cue };
  }
  dispose() {
    if (!this.stream) return;
    const { gain, source } = this.stream;
    const now = gain.context.currentTime;
    gain.gain.setTargetAtTime(0, now, 0.057);
    source.stop(now + 0.32);
    this.stream = undefined;
  }
}
