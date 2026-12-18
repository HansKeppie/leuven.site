import type { Sections } from './tileCodec.ts';

// Tile b/0_-1 contains both the mapped corner block and a second gabled
// house crossing its windows and the pavement. Match all eight wall
// vertices and both ends of that ridge on the packed 1/16 m grid.
// Leave the real corner block in place even when the shop is unloaded.
const duplicate = [
  [-5548, 7022],
  [-5729, 6900],
  [-5805, 7014],
  [-5625, 7136],
  [-5767, 6957],
  [-5586, 7079],
];
export function clearStanGable(s: Sections) {
  const { p, a, i } = s;
  if (!p || !a || !i) return;
  let first = -1;
  for (let j = 0; j <= p.length - 40; j += 4) {
    if (p[j] !== duplicate[0][0] || p[j + 2] !== duplicate[0][1] || p[j + 1] !== 590) continue;
    for (let v = 0; v < 10; v++) {
      const k = j + 4 * v;
      const [x, z] = duplicate[v < 8 ? v % 4 : v - 4];
      const y = v < 4 ? 590 : v < 8 ? 676 : 720;
      if (p[k] !== x || p[k + 1] !== y || p[k + 2] !== z || a[k] !== 3 || a[k + 1] !== 153 || a[k + 2] !== 8) return;
    }
    first = j / 4;
    break;
  }
  if (first < 0) return;
  // A shared vertex or changed triangulation calls for a new survey.
  const start = i.indexOf(first);
  if (start < 0 || start % 3 !== 0 || start + 42 > i.length) return;
  for (let j = 0; j < i.length; j++) {
    const inside = i[j] >= first && i[j] < first + 10;
    if (inside !== (j >= start && j < start + 42)) return;
  }
  i.copyWithin(start, start + 42);
  s.i = i.subarray(0, i.length - 42);
}
