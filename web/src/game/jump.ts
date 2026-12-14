import { JUMP_DURATION_MS, jumpLift } from '../../../shared/game.ts';

// Follow a ballistic arc relative to the take-off point. Climbing shortens
// the flight and dropping off a kerb extends it. Stay on the ground after
// first contact, even if the player immediately walks down another step.
export function jumpFrom(start: number, height: number) {
  const apex = jumpLift(0, JUMP_DURATION_MS / 2);
  let landed: number | undefined;
  return {
    get airborne() {
      return landed === undefined;
    },
    sample(now: number, ground: number) {
      const t = Math.max(0, (now - start) / JUMP_DURATION_MS);
      const above = height - ground + 4 * apex * t * (1 - t);
      const impact = 0.5 + 0.5 * Math.sqrt(Math.max(0, 1 + (height - ground) / apex));
      if (landed === undefined && t > 0 && above <= 0) landed = Math.min(t, impact);
      if (landed !== undefined) {
        const elapsed = t - landed;
        return { lift: 0, phase: elapsed < 0.48 ? 1 + elapsed : undefined };
      }
      return { lift: Math.max(0, above), phase: Math.min(t / impact, 1) };
    },
  };
}

export function landingWeight(phase?: number) {
  if (phase === undefined || phase < 1 || phase >= 1.48) return 0;
  const smooth = (x: number) => x * x * (3 - 2 * x);
  return phase < 1.135 ? smooth((phase - 1) / 0.135) : 1 - smooth((phase - 1.135) / 0.345);
}
export function jumpShadow(phase?: number) {
  return phase === undefined || phase >= 1 ? 1 : 1 - 0.77 * Math.sin(phase * Math.PI);
}
