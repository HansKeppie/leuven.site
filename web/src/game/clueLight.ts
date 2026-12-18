import type { StreetLightMode } from '../../../shared/game.ts';

// Keep the exposure used by the last clue. A clock tick in a fixed
// lighting preset changes neither the sky nor the room. In live time,
// let small changes accumulate until the lamp or sun has visibly moved.
export function clueLight() {
  let mode: StreetLightMode | undefined;
  let wet = 0,
    cloud = 0,
    lamps = 0,
    sun = 0;
  return (light: StreetLightMode, rain: number, target: number, cover: number, glow: number, elevation: number) => {
    // The sky can change immediately but a shower fades over many
    // frames. Take one fresh picture once both agree. Leave switches
    // between lighting presets responsive even during a downpour.
    if (mode === light) {
      if (Math.abs(target - rain) > 0.08) return false;
      if (
        Math.abs(rain - wet) < 0.21 &&
        Math.abs(cover - cloud) < 0.05 &&
        Math.abs(glow - lamps) < 0.025 &&
        Math.abs(elevation - sun) < 0.01
      )
        return false;
    }
    mode = light;
    wet = rain;
    cloud = cover;
    lamps = glow;
    sun = elevation;
    return true;
  };
}
