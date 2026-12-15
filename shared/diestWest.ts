import survey from './diestWest.json';
import type { Fixture } from './game.ts';

const c = Math.cos(survey.yaw),
  s = Math.sin(survey.yaw);
// Stationwards along the odd numbers, then out into the street.
export function diestSpot(u: number, d = 0) {
  return { x: survey.x + c * u + s * d, z: survey.z - s * u + c * d };
}
export const diestCentre = diestSpot(survey.centre);
export const diestWidth = survey.joints.at(-1)![0] - survey.joints[0][0];

// Each frontage reserves its own piece of the curved building line. Even
// the unsigned door and the unit for sale have their own fitted frames.
export const diestDisplays = survey.fronts.map(([name, trade], i) => {
  const [a, b] = survey.joints[i],
    [u, d] = survey.joints[i + 1];
  const { x, z } = diestSpot((a + u) / 2, (b + d) / 2);
  return {
    name: String(name),
    trade: String(trade),
    x,
    z,
    yaw: survey.yaw + Math.atan2(b - d, u - a),
    width: Math.hypot(u - a, d - b),
  };
});

// Keep both wall masks solid at the closed doors and display panes. A
// shorter second line follows the trestle bench outside number 23.
export function diestWestFixtures() {
  const fixtures: Fixture[] = [];
  for (const { name, x, z, yaw, width } of diestDisplays) {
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
    if (name === 'LagoMkind') line(-0.769, 2.43, 0.723, 0.224, 0.482);
  }
  return fixtures;
}
