import * as T from 'three';
import { pedestrian } from './pedestrian.ts';
import { stations, stroke, type Practice } from './rowing.ts';

// Hull, slides and oars are separate meshes in Haven.glb. Each oar
// rotates about the fixed gate and feathers about its own shaft.
export function doubleScull(parent: T.Group) {
  const hull = new T.Group();
  hull.name = 'Roeiploeg';
  const geometry = new T.RingGeometry(0.88, 1, 24).rotateX(-Math.PI / 2);
  const material = new T.MeshBasicMaterial({
    color: '#e6fff6',
    transparent: true,
    opacity: 0.71,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const rings = new T.InstancedMesh(geometry, material, 12);
  rings.name = 'Roeislag';
  rings.frustumCulled = false;
  const scratch = new T.Object3D();
  const splashes = Array.from({ length: 12 }, () => ({ age: 2, point: new T.Vector3() }));
  let index = 0;
  parent.add(hull, rings);
  const crew = stations.map((z) => ({
    z,
    actor: undefined as ReturnType<typeof pedestrian> | undefined,
    seat: undefined as T.Mesh | undefined,
    pair: [1, -1].map(() => ({ pole: undefined as T.Mesh | undefined, wet: false })),
  }));
  function attach(source: T.Mesh, add: (part: T.Mesh) => void) {
    const fit = (name: string) => {
      const part = source.clone();
      part.name = name;
      hull.add(part);
      add(part);
      return part;
    };
    if (source.name === 'Dubbeltwee') fit(source.name);
    else
      for (const [i, row] of crew.entries()) {
        if (source.name === 'Rolbank') row.seat = fit('Rolbank ' + i);
        if (source.name === 'Riem') for (const [j, side] of row.pair.entries()) side.pole = fit('Riem ' + i + ' ' + j);
      }
  }
  function update(trip: Practice, dt: number, still: boolean, near: boolean) {
    hull.visible = rings.visible = near;
    if (!near) {
      for (const splash of splashes) splash.age = 2;
      return;
    }
    const wave = still ? 0 : Math.sin(trip.phase * 2 * Math.PI);
    hull.position.set(trip.u, 0.009 * wave, trip.d);
    hull.rotation.set(0.006 * wave, -Math.PI / 2 - trip.heading, -0.009 * wave, 'YXZ');
    hull.updateMatrix();
    for (const [i, row] of crew.entries()) {
      if (!row.actor) {
        row.actor = pedestrian(i + 1, 'motorist');
        row.actor.root.position.z = row.z;
        row.actor.root.name = 'Roeier ' + i;
        hull.add(row.actor.root);
      }
      const { seat, actor } = row;
      const frame = stroke(trip.phase, trip.turn);
      seat!.position.z = row.z + frame.slide;
      actor.update(dt, 0, false, frame.pose);
      for (const [j, side] of row.pair.entries()) {
        const { gate, rotation, blade } = frame.oars[j];
        const pole = side.pole!;
        pole.position.copy(gate);
        pole.position.z += row.z;
        pole.rotation.copy(rotation);
        const point = blade.clone();
        point.z += row.z;
        point.applyMatrix4(hull.matrix);
        const wet = point.y < 0.048;
        if (!still && wet !== side.wet) {
          const splash = splashes[index++ % splashes.length];
          splash.age = 0;
          splash.point.set(point.x, 0.061, point.z);
        }
        side.wet = wet;
      }
    }
    rings.count = 0;
    for (const splash of splashes) {
      splash.age += dt;
      if (splash.age > 1.17 || still) continue;
      scratch.position.copy(splash.point);
      const size = 0.083 + 0.42 * splash.age;
      scratch.scale.set(size, 0.1, 0.76 * size);
      scratch.updateMatrix();
      rings.setMatrixAt(rings.count++, scratch.matrix);
    }
    rings.instanceMatrix.needsUpdate = true;
  }
  return {
    attach,
    update,
    dispose() {
      for (const { actor } of crew) actor?.dispose();
      rings.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
