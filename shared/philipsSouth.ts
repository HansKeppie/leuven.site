import { philipsHouse, type PhilipsHome } from './philipsHomes.ts';
import { fitStreetRoof, foldStreetRoofs } from './streetRoof.ts';
import type { Sections } from './tileCodec.ts';

// Survey axis up Philipslaan from Hoegaardsestraat. Positive u points
// to the odd numbers. Distances are in metres.
const c = 0.43286,
  s = 0.90146;
export function alongPhilips(u: number, v: number) {
  return { x: 1717.71 + c * u + s * v, z: 1657.87 + s * u - c * v };
}
export function localPhilips(x: number, z: number) {
  x -= 1717.71;
  z -= 1657.87;
  return { u: c * x + s * z, v: s * x - c * z };
}

// Measured in the same frame as the approach from Spaanse-Burchtlaan.
export function philipsRing(...pairs: number[]) {
  const points: number[] = [];
  for (let i = 0; i < pairs.length; i += 2) {
    const p = alongPhilips(pairs[i], pairs[i + 1]);
    points.push(p.x, p.z);
  }
  return points;
}
export const philipsRect = (a: number, b: number, v: number, to: number) => philipsRing(a, v, b, v, b, to, a, to);

// Detailed walls and measured ridges. 62 and 64 share one footprint.
// The older elevation scan shows an empty plot at 79, so its height
// follows the attached half of the pair at 81 on the 2025 aerial.
const slate = '#38444b',
  ivory = '#e9e3ce',
  bronze = '#56453b';
// prettier-ignore
export const southHomes=[
  philipsHouse(82, [1721, 1642.9375], [1729.4375, 1638.9375], [1729.4375, 1638.9375], 88, 36.375, 5.25, 7.875, true, -1.32, 2.45, '#c59a6b', bronze),
  philipsHouse(78, [1744.25, 1632.1875], [1752.1875, 1628.375], [1741.4375, 1617.25], 45, 38.0625, 5.75, 9.8125, false, -1.64, 0, '#975038', ivory),
  philipsHouse(68, [1791.75, 1609.75], [1800.875, 1605.5625], [1800.875, 1605.5625], 12, 39.625, 4.875, 9, false, -2.94, 1.77, '#9e563f', slate),
  philipsHouse(66, [1808.625, 1601.875], [1816.5625, 1598.1875], [1800.375, 1584.3125], 73, 40, 3.75, 6.875, false, -1.6, 2.1, '#c18465', ivory),
  philipsHouse(62, [1824.3125, 1594.5], [1832.625, 1590.5625], [1824.5, 1571.3125], 110, 40.125, 5.25, 9.5, false, 0.29, 2.8, '#8f4e3b', bronze),
  philipsHouse(60, [1840.4375, 1586.875], [1849.4375, 1582.625], [1840.1875, 1572.3125], 215, 40.1875, 3.375, 6.375, false, 1.74, 0, '#d1c6b3', slate),
  philipsHouse(58, [1856.875, 1579.125], [1863.4375, 1575.9375], [1852.1875, 1559.5], 186, 40.1875, 4.125, 7.5, false, -1.31, 0, '#b76442', ivory),
  philipsHouse(56, [1874.625, 1569.8125], [1879.6875, 1567.375], [1871.1875, 1554.375], 167, 40.1875, 7.25, 10.5, true, 1.4, -1.04, '#88412e', slate),
  philipsHouse(54, [1889.6875, 1563.625], [1897.75, 1559.8125], [1893.3125, 1550.125], 124, 40.125, 5.3125, 8, false, -1.72, 1.95, '#d5cfc4', bronze),
  philipsHouse(48, [1925, 1547.0625], [1937.3125, 1541.125], [1917.4375, 1531.375], 68, 40.1875, 5.9375, 9.5, true, 0.31, -3.76, '#a7573d', ivory),
  philipsHouse(42, [1968.5625, 1522.0625], [1978.6875, 1517.3125], [1974.6875, 1508.6875], 118, 39.75, 3.6875, 7.625, true, -3.72, 0, '#ad6645', slate),
  philipsHouse(119, [1761, 1650.625], [1753.375, 1654.1875], [1753.375, 1654.1875], 88, 37.4375, 8, 12.125, true, 1.23, -2.12, '#8a4331', ivory),
  philipsHouse(117, [1767.375, 1647.5625], [1760.9375, 1650.625], [1772.75, 1658.8125], 20, 37.875, 8, 11.9375, true, 1.57, -1.38, '#9b523f', slate),
  philipsHouse(115, [1773.75, 1644.5625], [1767.375, 1647.5625], [1778.5, 1654.5], 159, 38.3125, 7.9375, 11.6875, true, -1.55, 1.42, '#914937', bronze),
  philipsHouse(113, [1781.125, 1640.9375], [1773.625, 1644.6875], [1787.0625, 1652.875], 202, 38.5625, 7.625, 11.25, true, -1.36, 2.08, '#c09167', ivory),
  philipsHouse(111, [1796.25, 1631.375], [1789.0625, 1634.875], [1801.6875, 1642.75], 195, 38.75, 8.1875, 12.25, true, -1.67, 1.96, '#a75e40', ivory),
  philipsHouse(109, [1802.875, 1628.875], [1796.5, 1631.9375], [1796.5, 1631.9375], 63, 38.875, 8.1875, 12, true, 1.52, -1.37, '#b1684b', slate),
  philipsHouse(107, [1809.25, 1625.8125], [1802.875, 1628.875], [1802.875, 1628.875], 102, 39.0625, 8.375, 12.875, true, -1.55, 1.45, '#95432f', ivory),
  philipsHouse(105, [1815.5625, 1622.8125], [1809.25, 1625.8125], [1820.375, 1632.875], 254, 39.1875, 8.3125, 12.75, true, 1.43, -1.5, '#90412f', bronze),
  philipsHouse(103, [1822.1875, 1619.625], [1815.1875, 1623], [1815.1875, 1623], 20, 39.1875, 8.3125, 12.75, true, 1.32, -1.75, '#91513e', slate),
  philipsHouse(101, [1839.8125, 1613.5625], [1832.8125, 1616.875], [1832.8125, 1616.875], 223, 39.125, 9.375, 11.5, true, 1.42, -1.82, '#c28654', slate),
  philipsHouse(99, [1846.0625, 1610.625], [1839.75, 1613.5625], [1852.5, 1624.1875], 178, 39.1875, 9.875, 11.5, true, -1.41, 1.45, '#b88862', ivory),
  philipsHouse(97, [1852.375, 1607.625], [1846.0625, 1610.5625], [1846.0625, 1610.5625], 211, 39.1875, 10, 11.8125, true, 1.64, -1.33, '#a06844', bronze),
  philipsHouse(95, [1858.625, 1604.625], [1852.375, 1607.5625], [1852.375, 1607.5625], 3, 39.1875, 7.4375, 11.75, true, 1.58, -1.42, '#924f37', slate),
  philipsHouse(93, [1866.3125, 1601.0625], [1858.625, 1604.625], [1866.3125, 1601.0625], 127, 39.25, 7.125, 10.625, true, -1.48, 2.08, '#92503c', ivory),
  philipsHouse(91, [1881.625, 1592], [1874.25, 1595.4375], [1874.25, 1595.4375], 104, 39.5625, 7.8125, 11.375, true, 1.46, -1.8, '#ab5c3a', ivory),
  philipsHouse(89, [1887.875, 1589], [1881.625, 1591.9375], [1892.6875, 1599.1875], 208, 39.5, 7.8125, 11.4375, true, 1.49, -1.41, '#9e5437', slate),
  philipsHouse(87, [1894.25, 1586], [1887.875, 1589], [1887.875, 1589], 146, 39.5, 7.8125, 11.4375, true, -1.54, 1.39, '#985136', bronze),
  philipsHouse(85, [1900.5625, 1583], [1894.1875, 1586], [1905.1875, 1592.9375], 77, 39.4375, 7.875, 11.375, true, -1.5, 0, '#b06f4d', ivory),
  philipsHouse(81, [1924.8125, 1573.5625], [1917.3125, 1577.125], [1917.3125, 1577.125], 185, 39.25, 7.25, 11.0625, true, 1.91, 0, '#b9a78a', slate),
  philipsHouse(79, [1931.1875, 1570.5625], [1924.8125, 1573.5625], [1924.8125, 1573.5625], 212, 39.25, 7.25, 11.0625, true, -1.61, 1.46, '#a97d57', slate),
  philipsHouse(75, [1952.75, 1558.1875], [1944.75, 1561.9375], [1944.75, 1561.9375], 106, 39.125, 6.125, 10, true, 1.2, -1.93, '#93452d', ivory),
  philipsHouse(73, [1961.5625, 1554], [1952.75, 1558.1875], [1967.4375, 1566.4375], 251, 39.0625, 6.125, 10.125, true, -1.27, 2.53, '#944833', slate),
  philipsHouse(71, [1974.5625, 1547.8125], [1966.25, 1551.75], [1966.25, 1551.75], 222, 38.9375, 6.375, 10.375, true, 1.27, -2.42, '#b37953', ivory),
  philipsHouse(69, [1982.5, 1544.125], [1974.5625, 1547.875], [1987.5, 1554.625], 88, 38.9375, 6.375, 10.375, true, -1.23, 2.21, '#b17a55', bronze),
];
// Indented, bevelled or stepped footprints keep their original corners.
// The medium tile replaces each with a rectangle at a different origin.
const stepped = new Map<number, number[]>([
  [42, [6, 1964.9375, 1527.4375]],
  [54, [8, 1884.9375, 1554.125]],
  [56, [7, 1870.9375, 1554.25]],
  [58, [8, 1866.0625, 1574.9375]],
  [60, [6, 1849.5, 1582.625]],
  [62, [12, 1814.25, 1576.1875]],
  [78, [12, 1757, 1626.1875]],
  [93, [8, 1873.5, 1616.25]],
]);

export function southRoofs(tile: Sections) {
  rowRoofs(tile, 1500, southHomes, stepped);
}

export function rowRoofs(tile: Sections, cx: number, homes: PhilipsHome[], steps: Map<number, number[]>) {
  const { p, a, info } = tile;
  if (!p || !a) return;
  const folds = [];
  const blocks = new Map<number, PhilipsHome>();
  for (const h of homes) {
    const step = steps.get(h.number);
    const [x, z] = !info && step ? step.slice(1) : h.corner;
    blocks.set((x - cx) * 16 * 65536 + (z - 1500) * 16, h);
  }
  for (let j = 0; j < p.length && blocks.size; j += 4) {
    if (p[j + 3] >= 0) continue;
    const key = p[j] * 65536 + p[j + 2];
    const h = blocks.get(key);
    if (!h || a[j + 1] !== h.key) continue;
    const n = info ? (steps.get(h.number)?.[0] ?? 4) : 4,
      top = j + 4 * n;
    if (p[top] !== p[j] || p[top + 2] !== p[j + 2] || p[top + 3] <= 0) continue;
    fitStreetRoof(tile, j, h.base, h.eaves, h.peak - h.eaves, h.rotate, n);
    const count = info && n === 4 ? 10 : n * 3;
    for (let k = j; k < j + count * 4; k += 4) a[k] = h.number === 60 || h.number === 54 ? 3 : 1;
    if (n > 4) folds.push({ ...h, j, n });
    blocks.delete(key);
  }
  foldStreetRoofs(tile, folds);
}
