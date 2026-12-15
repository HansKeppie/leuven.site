import type { WalkGrid } from '../../../shared/game.ts';

// World metres, x east and z south. Each line starts in the district,
// then gives a second drop near the end of the same approach and a point beyond.
export const approaches = [
  ['Wilsele', 'Aarschotsesteenweg', [751.03, -2800], [1472, -4989], [1506.35, -5086.98]],
  ['Kessel-Lo', 'Diestsesteenweg', [2800, -684.87], [4989, -1110.16], [5074.29, -1120.67]],
  ['Heverlee', 'Naamsesteenweg', [-338.17, 2800], [-104.76, 4989], [-76.11, 5142.31]],
  ['West', 'Tervuursesteenweg', [-2800, 866.09], [-4989, 1583.39], [-5007.05, 1589.88]],
  ['Northwest', 'Brusselsesteenweg', [-2800, -930.3], [-4989, -1695.07], [-5071.48, -1723.9]],
] as const;

export const pockets = [
  ['Predikherenstraat', -261.56, 3.73],
  ['Rechtestraat', -309.56, 912.73],
  ['Vengerstraat', 4310.44, 2144.23],
] as const;

export const start = { x: 95, z: 73 }; // Grote Markt in Explore

// A byte per sample. Keep just two successive frontiers in memory.
// 0 is blocked, 1 open but unverified, 2 connected to the seed.
export function flood(cells: Uint8Array, width: number, seed: number, cross: (i: number, j: number) => boolean) {
  if (cells[seed] !== 1) throw Error('Survey seed is blocked');
  cells[seed] = 2;
  let frontier = [seed], next: number[] = [];
  let reached = 0;
  function visit(i: number, j: number) {
    if (cells[j] === 1 && cross(i, j)) {
      cells[j] = 2;
      next.push(j);
    }
  }
  while (frontier.length) {
    reached += frontier.length;
    for (const i of frontier) {
      if (i % width) visit(i, i - 1);
      if (i % width < width - 1) visit(i, i + 1);
      visit(i, i - width);
      visit(i, i + width);
    }
    frontier = next;
    next = [];
  }
  return reached;
}

// Check for an exit in a 128 m square. Start on a fine sample close to the
// given cell centre. A single contact with any edge invalidates the example.
export function enclosed(nav: WalkGrid, x: number, z: number) {
  const centre = nav.point(nav.index({ x, z }));
  const width = 1024, step = 0.125;
  const point = (i: number) => ({
    x: centre.x + (i % width - width / 2 + 0.5) * step,
    z: centre.z + (Math.floor(i / width) - width / 2 + 0.5) * step,
  });
  const seed = width * width / 2 + width / 2;
  if (!nav.positionOpen(centre) || !nav.positionOpen(point(seed))) throw Error('Pocket is blocked');
  const cells = new Uint8Array(width * width).fill(1);
  const size = flood(cells, width, seed, (_, j) => nav.positionOpen(point(j)));
  for (let i = 0; i < width; i++) {
    if ([i, cells.length - i - 1, i * width, (i + 1) * width - 1].some((j) => cells[j] === 2)) return false;
  }
  return size;
}
