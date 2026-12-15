export function contains(ring: number[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const a = ring[i + 1],
      b = ring[j + 1];
    if (a > z !== b > z && x < ring[i] + ((ring[j] - ring[i]) * (z - a)) / (b - a)) inside = !inside;
  }
  return inside;
}
