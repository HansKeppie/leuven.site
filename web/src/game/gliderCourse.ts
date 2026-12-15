import * as T from 'three';
import type { Point } from '../../../shared/game.ts';

// Positions relative to the deck. The flight path bends away from the Totem
// and back over the square. Check the harness, not the tips of the wing.
export const gates = [
  [24, 0],
  [44, 3],
  [64, 9],
  [84, 11],
  [104, 6],
  [124, -2],
  [144, -7],
] as const;
const radius = 6.4;
const key = 'leuven.ladeuzeFlight';
export function gliderCourse(scene: T.Scene, launch: Point, heading: number) {
  const shape = new T.TorusGeometry(radius, 0.119, 8, 72);
  const gold = new T.MeshBasicMaterial({ color: new T.Color(3.2, 1.66, 0.08) });
  const pearl = new T.MeshBasicMaterial({ color: new T.Color(1.33, 1.68, 1.8), transparent: true, opacity: 0.66 });
  const group = new T.Group();
  scene.add(group);
  group.visible = false;
  group.position.set(launch.x, 0, launch.z);
  group.rotation.y = heading;
  const rings = gates.map(([distance, side]) => {
    const mesh = new T.Mesh(shape, pearl);
    mesh.name = 'Ladeuze flight gate';
    mesh.position.set(side, 1.8 - distance * 0.167, -distance);
    group.add(mesh);
    return mesh;
  });
  const point = new T.Vector3(),
    target = new T.Vector3();
  let passed = 0,
    score = 0,
    best = 0;
  try {
    best = Number(localStorage.getItem(key)) || 0;
  } catch {
    /* session only */
  }
  function focus() {
    const ring = rings[passed];
    if (!ring) return;
    ring.material = gold;
    ring.getWorldPosition(target);
  }
  return {
    get active() {
      return group.visible;
    },
    get retry() {
      return group.visible && (passed > score || passed === rings.length);
    },
    get finished() {
      return group.visible && passed === rings.length;
    },
    get status() {
      if (!group.visible) return '';
      return (
        (passed === rings.length ? 'Finish · ' : 'Glider rings · ') + score + ' / ' + rings.length + ' · Best ' + best
      );
    },
    get target() {
      return group.visible && passed < rings.length ? target : undefined;
    },
    reset(active: boolean, height = 0) {
      group.visible = active;
      if (!active) return;
      group.position.y = height;
      passed = score = 0;
      for (const ring of rings) {
        ring.material = pearl;
        ring.visible = true;
      }
      focus();
    },
    update(p: Point, h: number) {
      if (!group.visible || passed === rings.length) return;
      group.worldToLocal(point.set(p.x, h + 1.8, p.z));
      const ring = rings[passed];
      if (point.z > ring.position.z) return;
      if (Math.hypot(point.x - ring.position.x, point.y - ring.position.y) <= radius) {
        score++;
        if (score > best) {
          best = score;
          try {
            localStorage.setItem(key, String(best));
          } catch {
            /* session only */
          }
        }
      }
      ring.visible = false;
      passed++;
      focus();
    },
    dispose() {
      group.removeFromParent();
      shape.dispose();
      gold.dispose();
      pearl.dispose();
    },
  };
}
