// The return stairs at Raffat start and end on flat floors. Soften
// changes in vertical speed independently of the player's walk height.
// Keep the camera centred between the rails and leave pitch to the player.
export function galleryCamera() {
  let previous: number | undefined;
  let eye = 0,
    speed = 0;
  return (level: number | undefined, dt: number) => {
    if (level === undefined || previous === undefined || Math.abs(level - previous) > 0.22 || dt <= 0 || dt > 0.1) {
      previous = level;
      eye = level ?? 0;
      speed = 0;
      return 0;
    }
    // Exact critically damped response to a linearly moving floor.
    // Including its slope keeps a skipped frame on the same trajectory.
    const rate = 28;
    const velocity = (level - previous) / dt;
    const offset = eye - previous + (2 * velocity) / rate;
    const slope = speed - velocity + rate * offset;
    const decay = Math.exp(-rate * dt);
    eye = level - (2 * velocity) / rate + (offset + dt * slope) * decay;
    speed = velocity + (speed - velocity - dt * rate * slope) * decay;
    previous = level;
    return eye - level;
  };
}
