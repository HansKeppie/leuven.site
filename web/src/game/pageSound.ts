// Treat the dry sliding sound and the short impact as two parts of one
// gesture. The mixer scales both through the existing effects channel.
const hz = 24000;
export function paperBuffer(ctx: BaseAudioContext, landing: boolean) {
  const size = landing ? 2400 : 14400;
  const buffer = ctx.createBuffer(1, size, hz);
  const samples = buffer.getChannelData(0);
  let edge = 0,
    body = 0,
    fibre = 0;
  for (let i = 0; i < size; i++) {
    const t = i / hz;
    const random = 2 * Math.random() - 1;
    edge += 0.64 * (random - edge);
    body += 0.13 * (edge - body);
    fibre += 0.009 * (random - fibre);
    if (landing) {
      // A low thud followed by the free corner brushing the sheet below.
      const thud = Math.sin(2 * Math.PI * t * (237 - 580 * t)) * Math.exp(-92 * t);
      const brush = Math.exp(-Math.abs(t - 0.016) * 152) * (edge - body);
      samples[i] = 0.21 * Math.min(1, i / 29, (size - i - 1) / 80) * (thud + brush);
    } else {
      const grain = 0.4 + Math.min(0.6, Math.abs(fibre) * 4);
      samples[i] = grain * (edge - body) * Math.min(1, i / 83, (size - i - 1) / 83);
    }
  }
  return buffer;
}

export function paperMotion(delta: number, dt: number) {
  const speed = Math.min(1, Math.abs(delta) / Math.max(dt, 0.004) / 6);
  return { gain: 0.23 * Math.sqrt(speed), rate: 0.61 + 0.72 * speed, pan: -0.47 * Math.sign(delta) };
}

function play(output: GainNode, buffer: AudioBuffer, loop: boolean) {
  const ctx = output.context;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    pan = ctx.createStereoPanner();
  source.buffer = buffer;
  source.loop = loop;
  gain.gain.value = 0;
  source.connect(gain).connect(pan).connect(output);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
    pan.disconnect();
  };
  source.start();
  return { source, gain: gain.gain, pan: pan.pan };
}

export class PageSound {
  private sheet?: AudioBuffer;
  private impact?: AudioBuffer;
  private brush?: ReturnType<typeof play>;
  private tap?: ReturnType<typeof play>;
  private until = 0;
  private side = 0;
  update(output: GainNode | undefined, delta: number, dt: number, settled: boolean) {
    if (!output) return this.stop();
    const ctx = output.context,
      now = ctx.currentTime;
    if (delta) this.side = -Math.sign(delta);
    if (settled) {
      if (!this.side) return;
      this.tap?.source.stop();
      const tap = (this.tap = play(output, (this.impact ??= paperBuffer(ctx, true)), false));
      tap.pan.value = this.side * 0.54;
      tap.gain.value = 0.185;
      this.side = 0;
      return;
    }
    if (!delta) return;
    if (!this.brush || now >= this.until) {
      this.brush = play(output, (this.sheet ??= paperBuffer(ctx, false)), true);
    }
    const { gain, source, pan } = this.brush;
    const mix = paperMotion(delta, dt);
    pan.setTargetAtTime(mix.pan, now, 0.018);
    source.playbackRate.setTargetAtTime(mix.rate, now, 0.017);
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(mix.gain, now, 0.009);
    // Let the audio clock fade and stop the sound if the finger pauses
    // mid-fold or a browser stops delivering frames.
    gain.setTargetAtTime(0, now + 0.03, 0.016);
    this.until = now + 0.17;
    source.stop(this.until);
  }
  stop() {
    this.brush?.source.stop();
    this.tap?.source.stop();
    this.brush = this.tap = undefined;
    this.side = 0;
  }
}
