import { runnerWear } from './runnerWear.ts';

export const glances = [
  { turn: -0.21, tilt: 0.02 },
  { turn: 0.02, tilt: -0.07 },
  { turn: 0.19, tilt: 0.03 },
  { turn: -0.01, tilt: 0.15 },
];

export const gazeFor = (seed: number) => glances[Math.floor(seed / 4) % glances.length];
export const firstRaincoat = 0.17;
export const raincoatFor = (seed: number) =>
  seed % 5 === 1 || seed % 5 === 3 ? (seed + 5) % runnerWear.length : undefined;
export type Walker = { seed: number; phase: number };

const wet = (seed: number) => raincoatFor(seed) ?? seed % runnerWear.length;

function distinct(seed: number, other: number) {
  return (
    seed % 4 !== other % 4 &&
    seed % runnerWear.length !== other % runnerWear.length &&
    gazeFor(seed) !== gazeFor(other) &&
    wet(seed) !== wet(other)
  );
}

// Use the closest three neighbours, in distance order. A fourth face
// is always available. Search the face, glance and coat combinations
// only at spawn and leave the vehicle serial and route clock untouched.
export function chooseWalker(serial: number, near: Walker[]): Walker {
  const neighbours = near.slice(0, 3);
  let seed = serial,
    best = Infinity;
  const limit = 4 * glances.length * runnerWear.length;
  for (let offset = 0; offset < limit; offset++) {
    const candidate = serial + offset;
    if (neighbours.some((other) => !distinct(candidate, other.seed))) continue;
    // Routes converge after spawn. Prefer an unused combination across
    // the whole crowd, both before and after a shower. Break ties in
    // favour of matching someone farther away.
    let penalty = 0;
    for (const [i, other] of near.entries()) {
      if (candidate % 4 !== other.seed % 4) continue;
      if (candidate % runnerWear.length === other.seed % runnerWear.length || wet(candidate) === wet(other.seed))
        penalty += 1 + 1 / (1 + i);
    }
    if (penalty < best) {
      seed = candidate;
      best = penalty;
    }
    if (!penalty) break;
  }
  // Stagger the first footfall against *current* stride phases, including
  // a neighbour whose left foot is just about to plant across the wrap.
  const start = (seed * 0.217) % 1;
  for (let i = 0; i < 16; i++) {
    const phase = (start + i / 16) % 1;
    if (
      neighbours.every((other) => {
        const distance = Math.abs(phase - other.phase);
        return Math.min(distance, 1 - distance) >= 0.12;
      })
    )
      return { seed, phase };
  }
  return { seed, phase: start };
}
