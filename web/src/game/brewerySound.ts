import type { Point } from '../../../shared/game.ts';
import { stella } from '../../../shared/stella.ts';

export type BreweryCue = 'roll' | 'pour' | 'sieve';
const tone = (hz: number, t: number) => Math.sin(Math.PI * 2 * hz * t);

export function machinery(ctx: BaseAudioContext, cue: BreweryCue) {
  const hz = 16000;
  const buffer = ctx.createBuffer(1, 3 * hz, hz);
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
  private stream?: { source: AudioBufferSourceNode; gain: GainNode; pan: PannerNode; cue: BreweryCue };
  update(output: GainNode | undefined, cue: BreweryCue | undefined, at: Point) {
    if (!cue || !output) {
      this.dispose();
      return;
    }
    if (this.stream?.cue === cue) return;
    this.dispose();
    const ctx = output.context;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createPanner();
    source.buffer = machinery(ctx, cue);
    source.loop = true;
    pan.panningModel = 'equalpower';
    pan.refDistance = 3.38;
    pan.setPosition(at.x, stella.y + 1.6, at.z);
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(0.68, ctx.currentTime, 0.075);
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
