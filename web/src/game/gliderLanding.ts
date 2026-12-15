import * as T from 'three';
import { clearPath, type Point, type WalkGrid } from '../../../shared/game.ts';
import { canResume } from './returnPoint.ts';

type Elevation = (x: number, z: number) => number;

// Predict where the final short flare will start. Recheck on each frame
// because steering or lifting can still change the approach.
export function touchdown(
  nav: WalkGrid,
  p: Point,
  dx: number,
  dz: number,
  height: number,
  speed: number,
  vertical: number,
  floor: Elevation,
  roof: Elevation,
) {
  if (height > 16 || height <= 0 || vertical >= 0 || !nav.positionOpen(p)) return;
  const final = height < 4.2;
  const run = final ? 0 : (speed * (height - 4)) / Math.max(5, -vertical);
  if (run > 16) return;
  const projected = { x: p.x + run * dx, z: p.z + run * dz };
  if (!clearPath(nav, p, projected)) return;
  const open = (point: Point) => roof(point.x, point.z) < floor(point.x, point.z) + 2;
  if (!open(projected)) return;
  let target = projected;
  const reach = 1.25 * (final ? height : 4);
  for (let i = 1; i <= reach; i++) {
    const next = { x: projected.x + dx * i, z: projected.z + dz * i };
    if (!clearPath(nav, target, next) || !open(next)) break;
    target = next;
  }
  if (canResume(nav, target)) return target;
}

// Thin dark rims keep the green landing circle visible on pale paving.
export function landingRing(scene: T.Scene, floor: Elevation) {
  const shape = new T.RingGeometry(0.7, 1.04, 48, 3).rotateX(-Math.PI / 2);
  const position = shape.getAttribute('position');
  const colours = [];
  for (let i = 0; i < position.count; i++) {
    const r = Math.hypot(position.getX(i), position.getZ(i));
    if (r > 0.76 && r < 0.98) colours.push(0.26, 1, 0.64);
    else colours.push(0.015, 0.065, 0.043);
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  const paint = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const ring = new T.Mesh(shape, paint);
  ring.visible = false;
  ring.name = 'Glider touchdown';
  scene.add(ring);
  let previous: Point | undefined;
  return {
    get position() {
      return ring.visible ? ring.position : undefined;
    },
    show(target?: Point) {
      ring.visible = !!target;
      if (!target || target === previous) return;
      previous = target;
      const { x, z } = target;
      const y = floor(x, z);
      ring.position.set(x, y + 0.12, z);
      const slopeX = T.MathUtils.clamp((floor(x + 1, z) - floor(x - 1, z)) / 2, -0.3, 0.3);
      const slopeZ = T.MathUtils.clamp((floor(x, z + 1) - floor(x, z - 1)) / 2, -0.3, 0.3);
      for (let i = 0; i < position.count; i++) {
        position.setY(i, slopeX * position.getX(i) + slopeZ * position.getZ(i));
      }
      position.needsUpdate = true;
    },
    dispose() {
      ring.removeFromParent();
      paint.dispose();
      shape.dispose();
    },
  };
}
