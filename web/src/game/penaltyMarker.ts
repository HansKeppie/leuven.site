import * as T from 'three';
import type { Football } from './football.ts';

// Draw in the plane of the net. The open centre leaves the keeper visible
// while aiming. Both outcomes use the same colours and a different silhouette.
export function penaltyMarker() {
  const root = new T.Group();
  root.name = 'Aim';
  root.rotation.y = -Math.PI / 2;
  root.renderOrder = 29;
  const paint = (color: number) => new T.MeshBasicMaterial({
    color, side: T.DoubleSide, depthTest: false, depthWrite: false, transparent: true, fog: false,
  });
  const dark = paint(0x040a16);
  const light = paint(0xffeb67);
  const ring = new T.RingGeometry(0.205, 0.292, 48);
  const outline = new T.RingGeometry(0.14, 0.358, 48);
  const disc = new T.CircleGeometry(0.425, 48);
  const symbol = (points: [number, number][]) =>
    new T.ShapeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))));
  const goal = symbol([
    [-0.32, 0], [-0.22, 0.1], [-0.08, -0.045], [0.21, 0.247], [0.31, 0.147], [-0.08, -0.247],
  ]);
  const save = symbol([
    [-0.26, 0.16], [-0.16, 0.26], [0, 0.10], [0.16, 0.26], [0.26, 0.16], [0.10, 0],
    [0.26, -0.16], [0.16, -0.26], [0, -0.10], [-0.16, -0.26], [-0.26, -0.16], [-0.10, 0],
  ]);
  const backing = new T.Mesh<T.BufferGeometry>(outline, dark);
  const mark = new T.Mesh<T.BufferGeometry>(ring, light);
  mark.renderOrder = 1;
  root.add(backing, mark);
  function update(match: Football) {
    const result = match.result;
    const outcome = result === 'Goal' || result === 'Saved';
    root.visible = match.challenge && !match.complete && (!match.moving || outcome);
    if (!root.visible) return;
    root.position.set(52.31, match.target.y, match.target.d);
    backing.geometry = outcome ? disc : outline;
    mark.geometry = result === 'Goal' ? goal : result === 'Saved' ? save : ring;
    mark.name = result === 'Goal' ? 'Check' : result === 'Saved' ? 'Cross' : 'Ring';
  }
  function dispose() {
    for (const resource of [dark, light, ring, outline, disc, goal, save]) resource.dispose();
  }
  return { root, update, dispose };
}
