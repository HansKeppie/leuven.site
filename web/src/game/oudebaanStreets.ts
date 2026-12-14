import lines from './oudebaanStreets.json' with { type: 'json' };

// The city-centre label points stop short of these streets. Work from
// clipped Wegenregister centre lines. Keep each disconnected way separate,
// even for the two Korbeekhof streets on opposite sides of Leuven.
const east: Segment[] = [],
  west: Segment[] = [];
type Segment = { name: string; x: number; z: number; dx: number; dz: number; length2: number; radius: number };
for (const [name, ways] of Object.entries(lines)) {
  const radius = name === 'Tiensesteenweg' ? 14 : name === 'Bierbeekstraat' || name === 'Oudebaan' ? 11 : 9;
  for (const way of ways) {
    const region = way[0] < 0 ? west : east;
    for (let i = 2; i < way.length; i += 2) {
      const x = way[i - 2],
        z = way[i - 1],
        dx = way[i] - x,
        dz = way[i + 1] - z;
      const length2 = dx * dx + dz * dz;
      if (length2) region.push({ name, x, z, dx, dz, length2, radius });
    }
  }
}

// Keep the through street across the mouth of a side road. Distances
// stop at the edge of the carriageway, so turning a corner changes the
// label as soon as the player is through the junction.
const turns: [number, number, number, string][] = [
  [3862.8, 2081.9, 3.8, 'Oudebaan'],
  [3894.7, 2100.4, 4.85, 'Oudebaan'],
  [4011.3, 2040.9, 4, 'Oudebaan'],
  [4091.4, 2027.5, 4, 'Oudebaan'],
  [4366.2, 2004.8, 4, 'Bierbeekstraat'],
  [4366.7, 1925.65, 8.4, 'Tiensesteenweg'],
  [4052.8, 1812.7, 4.2, 'Tiensesteenweg'],
  [4382.4, 2180.1, 4.1, 'Bierbeekstraat'],
  [4386.5, 2212.6, 4, 'Bierbeekstraat'],
  [4511, 2170.7, 3.9, 'Pastoriestraat'],
  [4004.9, 2149.9, 3.6, 'Vengerstraat'],
  [-3191.7, 2216.8, 3.4, 'Toverberg'],
];
export function neighbourhoodName(x: number, z: number) {
  const region =
    x >= 3756 && x <= 4574 && z >= 1706 && z <= 2396
      ? east
      : x >= -3249 && x <= -3117 && z >= 2170 && z <= 2279
        ? west
        : undefined;
  if (!region) return '';
  for (const [u, v, r, name] of turns) if ((x - u) ** 2 + (z - v) ** 2 <= r * r) return name;
  let best = Infinity,
    label = '';
  for (const s of region) {
    const u = x - s.x,
      v = z - s.z;
    const t = Math.max(0, Math.min(1, (u * s.dx + v * s.dz) / s.length2));
    const distance = (u - t * s.dx) ** 2 + (v - t * s.dz) ** 2;
    if (distance < best && distance < s.radius * s.radius) {
      best = distance;
      label = s.name;
    }
  }
  return label;
}
