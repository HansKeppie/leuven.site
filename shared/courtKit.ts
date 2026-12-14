import type { Fixture, Point } from './game.ts';

// Sportpleinpark.glb uses 2 m bays for mesh and glass. Place the panels
// and their collision lines in the same local frame at each sports ground.
export function courtKit(point: (u: number, v: number) => Point, yaw: number) {
  function site(name: string, u: number, v: number, angle = 0, stretch = 1, drop = 0) {
    return { name, ...point(u, v), rotation: yaw + angle, stretch, drop };
  }
  const halfTurn = Math.PI / 2;
  const sites: ReturnType<typeof site>[] = [];
  const barriers: Fixture[] = [];
  function line(u: number, v: number, x: number, z: number, radius: number, top: number) {
    const count = Math.ceil(Math.hypot(x - u, z - v) / (radius + 0.24));
    for (let i = 0; i <= count; i++) {
      const p = point(u + ((x - u) * i) / count, v + ((z - v) * i) / count);
      barriers.push({ ...p, radius, parts: [{ radius, bottom: 0, top }] });
    }
  }
  function panels(name: string, u: number, v: number, x: number, z: number) {
    const count = Math.round(Math.hypot(x - u, z - v) / 2);
    const angle = Math.atan2(v - z, x - u);
    const scale = Math.hypot(x - u, z - v) / (2 * count);
    for (let i = 0; i < count; i++) {
      const a = u + ((x - u) * (i + 0.5)) / count,
        b = v + ((z - v) * (i + 0.5)) / count;
      sites.push(site(name, a, b, angle, scale));
      if (name === 'Padelwand') sites.push(site('Glas', a, b, angle, scale));
    }
    line(u, v, x, z, 0.066, name === 'Padelwand' ? 4 : 3.1);
  }
  function padel(courts: readonly { u: number; v: number }[]) {
    for (const { u, v } of courts) {
      for (const side of [-1, 1]) {
        panels('Padelwand', u + 10 * side, v - 5, u + 10 * side, v + 5);
        for (const dir of [-1, 1]) {
          panels('Padelwand', u + 10 * dir, v + 5 * side, u + 6 * dir, v + 5 * side);
          panels('Gaas', u + 6 * dir, v + 5 * side, u + 1 * dir, v + 5 * side);
        }
        sites.push(site('Lichtmast', u + 6 * side, v + 5, -halfTurn));
      }
      sites.push(site('Padelnet', u, v, halfTurn));
      line(u, v - 4.9, u, v + 4.9, 0.06, 0.94);
    }
  }
  return { site, sites, barriers, line, panels, padel };
}
