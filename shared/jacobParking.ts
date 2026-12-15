import type { Site } from './livingCity.ts';

// The kerb and the parking rows run parallel on the south of the square.
// Distances follow the winter 2025 orthophoto, measured from the first bay.
const angle = 0.266,
  c = Math.cos(angle),
  s = Math.sin(angle);
function at(u: number, d: number) {
  return [-707.9 + c * u - s * d, 28.96 + s * u + c * d] as const;
}
export const jacobParking: Site[] = [];
export const bayLines: number[][] = [];
const width = 3.08;
function row(u: number, d: number, direction: number, gaps: number[]) {
  const run = -3.27;
  const depth = 4;
  function line(t: number, offset: number) {
    return at(u + t + run * offset, d + direction * depth * offset);
  }
  bayLines.push([
    ...at(u, d - 0.055),
    ...at(u + 20 * width, d - 0.055),
    ...at(u + 20 * width, d + 0.055),
    ...at(u, d + 0.055),
  ]);
  for (let j = 0; j <= 20; j++) {
    const a = j * width;
    bayLines.push([...line(a - 0.069, 0), ...line(a + 0.069, 0), ...line(a + 0.069, 1), ...line(a - 0.069, 1)]);
    if (j === 20 || gaps.includes(j)) continue;
    const seed = j * 37 + Math.round(61 - d) * 13;
    const [x, z] = line(a + width / 2, 0.59 + 0.007 * (seed % 7));
    const yaw = -angle - Math.atan2(direction * depth, run) + (seed % 5 === 1 ? Math.PI : 0);
    jacobParking.push(['car', x, z, yaw, seed]);
  }
}
row(0, 0, -1, [3, 4, 5, 8, 11, 14, 18]);
row(0, -15, 1, [1, 4, 5, 6, 9, 11, 16, 19]);
row(0, -15, -1, [0, 4, 5, 7, 10, 11, 13, 16, 19]);
