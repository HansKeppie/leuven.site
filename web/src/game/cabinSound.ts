import { MathUtils } from 'three';

// The same action runs in reverse on exit. Reaching for the handle or
// backing out before climbing aboard should still sound like the pavement.
export function cabinSeal(time: number, doorAngle: number) {
  const seat = MathUtils.smoothstep(time, 2.45, 3.32);
  return seat * (1 - MathUtils.smoothstep(Math.abs(doorAngle), 0, 1.02));
}

// All passing vehicles and falling rain share one filter. Keep the driver's
// engine and the effects channel out of this path, even when idling.
export function cabinSound(ctx: BaseAudioContext, ambience: GainNode) {
  const input = ctx.createBiquadFilter();
  const open = ctx.sampleRate / 2;
  input.type = 'lowpass';
  input.Q.value = -3;
  input.frequency.value = open;
  input.connect(ambience);
  let seal = 0;
  return {
    input,
    update(next: number) {
      if (next === seal) return;
      seal = next;
      input.frequency.setTargetAtTime(open * (1450 / open) ** seal, ctx.currentTime, 0.036);
    },
    dispose() {
      input.disconnect();
    },
  };
}
