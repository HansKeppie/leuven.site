import { courtHouses, kx, kz } from './korbeekhof.ts';
import type { Sections } from './tileCodec.ts';

// A material seed repeats immediately after number 15. Check all four
// original corners in cyclic order before replacing a whole building.
// The fitted party walls differ from the source by up to 9 sixteenths.
export function korbeekRoofs({ p, a, info }: Sections) {
  if (!p || !a) return;
  for (let j = 0; j < p.length; j += 4) {
    if (p[j + 3] >= 0 || p[j] < -1600 || p[j] > 0 || p[j + 2] < -7600 || p[j + 2] > -5888) continue;
    const h = courtHouses.find((h) => {
      if (h.key !== a[j + 1]) return false;
      const r = h.ring;
      for (let start = 0; start < 8; start += 2) {
        let i = 0;
        for (; i < 4; i++) {
          const t = j + i * 4,
            c = (start + i * 2) % 8;
          if (
            p[t + 3] >= 0 ||
            Math.abs(p[t] - (kx + r[c] - 4500) * 16) > 9 ||
            Math.abs(p[t + 2] - (kz + r[c + 1] - 2500) * 16) > 9
          )
            break;
        }
        if (i === 4) return true;
      }
      return false;
    });
    if (!h) continue;
    const count = info && h.rise ? 10 : 12;
    if (a[j + (count - 1) * 4 + 1] !== h.key) continue;
    const { ring: r, top, base, rise } = h;
    const west = Math.min(p[j], p[j + 4], p[j + 8], p[j + 12]) / 4;
    const north = -Math.min(p[j + 2], p[j + 6], p[j + 10], p[j + 14]) / 4;
    if (info)
      for (let k = 0; k < info.length; k += 7) {
        if (Math.abs(info[k] - west) <= 1 && Math.abs(info[k + 3] - north) <= 1) {
          info[k + 5] = Math.round((top + rise) * 4);
          break;
        }
      }
    for (let i = 0; i < count; i++) {
      const t = j + i * 4,
        c = (i % 4) * 2;
      const ridge = i >= 8 && count === 10;
      const first = i === 8 ? 2 : 6,
        second = i === 8 ? 4 : 0;
      const x = ridge ? (r[first] + r[second]) / 2 : r[c],
        z = ridge ? (r[first + 1] + r[second + 1]) / 2 : r[c + 1];
      p[t] = Math.round((kx + x - 4500) * 16);
      p[t + 2] = Math.round((kz + z - 2500) * 16);
      if (i >= 4) {
        const y = info ? (ridge ? top + rise : top) : top + rise * 0.42;
        p[t + 1] = Math.round(y * 16);
        p[t + 3] = Math.round((y - base) * 8);
      }
      // Render on the detached homes, brick on the terraces. Both
      // material seeds select slate in the street and overhead views.
      a[t] = h.number % 2 === 0 || h.number === 27 ? 4 : 1;
      a[t + 1] = a[t] === 4 ? 125 : 142;
      a[t + 2] = Math.round(top - base);
    }
    j += (count - 1) * 4;
  }
}
