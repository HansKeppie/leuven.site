import { Vector3, type Camera } from 'three';
import { acco, filosofia, frontPoint, iceMonki, kaminsky, lukemieke } from '../../../shared/fittedFronts.ts';
import { STREET_EYE_HEIGHT, type Point } from '../../../shared/game.ts';

function stop(
  site: Parameters<typeof frontPoint>[0] & { file: string }, id: string, name: string, detail: string,
  u: number, setback: number, height: number, depth = 0.2,
) {
  const spot = frontPoint(site, u, setback);
  const target = frontPoint(site, u, depth);
  return {
    ...spot, id, name, detail, file: site.file, yaw: site.yaw,
    pitch: Math.atan2(height - STREET_EYE_HEIGHT, setback - depth),
    target: { ...target, height },
  };
}

export const shopWalk = [
  stop(filosofia, 'filosofia', 'La Filosofia', 'Restaurant sign', filosofia.door, 6, 3.53),
  stop(lukemieke, 'lukemieke', 'Lukemieke', 'Arched windows', 0, 6, 5.84),
  stop(acco, 'acco', 'Acco', 'Book display', 2.32, 4.25, 1.38),
  stop(kaminsky, 'kaminsky', 'Kaminsky', 'Café lettering', kaminsky.door, 6, 3.71),
  stop(iceMonki, 'ice-monki', 'Ice Monki', 'Ice cream cone', iceMonki.cone.u, 10.6, 1.25, iceMonki.cone.d),
];

export function nearbyShop(person: Point) {
  return shopWalk.find(site => (person.x - site.x) ** 2 + (person.z - site.z) ** 2 <= 3.5 ** 2);
}

// Project the actual detail, including the wall's local ground height. A
// location alone cannot tell whether a portrait camera has the subject in view.
const projected = new Vector3();
export function framedShop(person: Point, camera: Camera, loadedHeight: (file: string) => number | undefined) {
  const site = nearbyShop(person);
  if (!site) return;
  const floor = loadedHeight(site.file);
  if (floor === undefined) return;
  const { x, z, height } = site.target;
  projected.set(x, floor + height, z).project(camera);
  if (Math.abs(projected.x) < 0.8 && Math.abs(projected.y) < 0.8 && Math.abs(projected.z) <= 1) return site;
}
