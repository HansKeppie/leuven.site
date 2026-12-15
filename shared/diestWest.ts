import fashion from './diestFashion.json' with { type: 'json' };
import junction from './diestJunction.json' with { type: 'json' };
import survey from './diestWest.json' with { type: 'json' };
import type { Site } from './livingCity.ts';
import type { Fixture } from './game.ts';

function street(plan: typeof survey | typeof junction) {
  const c = Math.cos(plan.yaw),
    s = Math.sin(plan.yaw);
  // Stationwards along the odd numbers, then out into the street.
  function point(u: number, d = 0) {
    return { x: plan.x + c * u + s * d, z: plan.z - s * u + c * d };
  }
  function display(name: string | number, trade: string | number, a: number, b: number, u: number, d: number) {
    return {
      name: String(name),
      trade: String(trade),
      ...point((a + u) / 2, (b + d) / 2),
      yaw: plan.yaw + Math.atan2(b - d, u - a),
      width: Math.hypot(u - a, d - b),
    };
  }
  return { point, display };
}
const west = street(survey);
export const diestSpot = west.point;
export const diestCentre = diestSpot(survey.centre);
export const diestWidth = survey.joints.at(-1)![0] - survey.joints[0][0];

// Each frontage reserves its own piece of the curved building line. Even
// the unsigned door and the unit for sale have their own fitted frames.
export const diestDisplays = survey.fronts.map(([name, trade], i) => {
  const [a, b] = survey.joints[i],
    [u, d] = survey.joints[i + 1];
  return west.display(name, trade, a, b, u, d);
});

const crossing = street(junction);
export const junctionSpot = crossing.point;
export const junctionCentre = junctionSpot(junction.centre);
function spans(fronts: typeof junction.fronts) {
  return fronts.map(([name, trade, a, b, u, d]) =>
    crossing.display(name, trade, Number(a), Number(b), Number(u), Number(d)),
  );
}
export const junctionDisplays = spans(junction.fronts);
export const fashionCentre = junctionSpot(fashion.centre);
export const fashionDisplays = spans(fashion.fronts);
export const allDiestDisplays = [...diestDisplays, ...junctionDisplays, ...fashionDisplays];

// Keep the fitted walls solid at the closed doors and display panes. A
// shorter second line follows the trestle bench outside number 23.
export function diestWestFixtures() {
  const fixtures: Fixture[] = [];
  for (const { name, x, z, yaw, width } of allDiestDisplays) {
    function line(mid: number, span: number, depth: number, radius: number, top: number) {
      const n = Math.ceil(span / 0.435);
      for (let i = 0; i < n; i++) {
        const u = mid + span * ((i + 0.5) / n - 0.5);
        fixtures.push({
          x: x + u * Math.cos(yaw) + depth * Math.sin(yaw),
          z: z - u * Math.sin(yaw) + depth * Math.cos(yaw),
          radius,
          parts: [{ radius, bottom: 0, top }],
        });
      }
    }
    line(0, width, 0.237, 0.34, 3.54);
    if (name === 'Brasserie Deauville') {
      // Leave both the separate residential door and the middle aisle free.
      for (const depth of junction.aisles) for (const mid of junction.tables) line(mid, 1.58, depth, 0.355, 0.92);
      for (const mid of junction.palms) line(mid, 0.54, 3.55, 0.292, 1.14);
    }
    if (name === 'LagoMkind') line(-0.769, 2.43, 0.723, 0.224, 0.482);
  }
  for (const [i, u, d, radius, top] of fashion.stands) {
    const { x, z, yaw } = fashionDisplays[i];
    fixtures.push({
      x: x + u * Math.cos(yaw) + d * Math.sin(yaw),
      z: z - u * Math.sin(yaw) + d * Math.cos(yaw),
      radius,
      parts: [{ radius, bottom: 0, top }],
    });
  }
  return fixtures;
}

// The generated menu stands in front of Mavico. Place it next to the first
// palm, clear of the residential door and the gap between the café tables.
export function diestFurniture(site: Site): Site {
  const [kind, a, b, , seed] = site;
  if (kind !== 'menu' || a !== 162.34 || b !== -11.81) return site;
  const { x, z, yaw } = junctionDisplays[0];
  const u = -4.88,
    d = 3.396;
  return [kind, x + u * Math.cos(yaw) + d * Math.sin(yaw), z - u * Math.sin(yaw) + d * Math.cos(yaw), yaw, seed];
}
