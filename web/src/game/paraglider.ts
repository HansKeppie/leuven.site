import * as T from 'three';
import { type Wing } from '../../../shared/presence.ts';
import { brakeTarget } from './wingMotion.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';

const reverse = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
const up = new T.Vector3(0, 1, 0);
const points = (data: number[]) =>
  Array.from({ length: data.length / 3 }, (_, i) => new T.Vector3().fromArray(data, 3 * i));

// The forked fans above the junctions are part of the wing. Each
// individual lower line joins a moving knot to the seat or a brake.
export function rigging(source: T.Object3D) {
  const sail = source.getObjectByName('Canopy')!.clone();
  const seat = source.getObjectByName('Suspension')!.clone();
  const knots = points(sail.userData.junctions),
    brakes = points(sail.userData.brakes);
  const riser = new T.Vector3().fromArray(seat.userData.riser);
  const pivot = new T.Vector3(0, riser.y, 0);
  const lines = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 6),
    new T.MeshStandardMaterial({ roughness: 0.72 }),
    knots.length + 4,
  );
  lines.instanceMatrix.setUsage(T.DynamicDrawUsage);
  lines.frustumCulled = false;
  lines.name = 'Risers and brakes';
  for (let i = 0; i < lines.count; i++)
    lines.setColorAt(i, new T.Color(i < knots.length ? 0x202838 : i < knots.length + 2 ? 0xf05435 : 0xffc329));
  const transform = new T.Object3D(),
    delta = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3();
  function line(i: number, start: T.Vector3, end: T.Vector3, r: number) {
    delta.subVectors(end, start);
    transform.position.lerpVectors(start, end, 0.5);
    transform.scale.set(r, delta.length(), r);
    transform.quaternion.setFromUnitVectors(up, delta.normalize());
    transform.updateMatrix();
    lines.setMatrixAt(i, transform.matrix);
  }
  const group = new T.Group();
  group.add(sail, seat, lines);
  receiveStreetSun(group);
  return {
    group,
    sail,
    seat,
    lines,
    update(wing: Wing) {
      sail.rotation.set(wing[1], 0, wing[0], 'ZXY');
      seat.rotation.set(wing[3], 0, wing[2], 'ZXY');
      for (const obj of [seat, sail]) {
        obj.position.copy(pivot).applyQuaternion(obj.quaternion).negate().add(pivot);
        obj.updateMatrix();
      }
      for (const [i, knot] of knots.entries()) {
        a.set(Math.sign(knot.x) * riser.x, riser.y, riser.z).applyMatrix4(seat.matrix);
        line(i, a, b.copy(knot).applyMatrix4(sail.matrix), 0.012);
      }
      for (const [i, knot] of brakes.entries()) {
        const side = -Math.sign(knot.x);
        const point = brakeTarget(wing, side).applyQuaternion(reverse);
        a.copy(point).applyMatrix4(seat.matrix);
        line(knots.length + i, a, b.copy(knot).applyMatrix4(sail.matrix), 0.009);
        a.copy(point);
        a.x -= 0.081;
        b.copy(point);
        b.x += 0.081;
        line(knots.length + 2 + i, a.applyMatrix4(seat.matrix), b.applyMatrix4(seat.matrix), 0.022);
      }
      lines.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      group.removeFromParent();
      lines.dispose();
      lines.geometry.dispose();
      lines.material.dispose();
    },
  };
}

export function paraglider(scene: T.Scene) {
  const root = new T.Group();
  root.name = 'Paraglider';
  root.visible = false;
  scene.add(root);
  let rig: ReturnType<typeof rigging> | undefined,
    loading = false,
    retryAt = 0,
    disposed = false;
  return {
    root,
    update(pilot: T.Object3D, x: number, y: number, z: number, yaw: number, wing: Wing) {
      if (!rig && !loading && performance.now() >= retryAt) {
        loading = true;
        void modelFile('Parapente')
          .then(({ scene }) => {
            if (disposed) return;
            rig = rigging(scene);
            root.add(rig.group);
          })
          .catch((e) => {
            retryAt = performance.now() + 5000;
            loading = false;
            console.warn('Paraglider unavailable', e);
          });
      }
      root.visible = true;
      root.position.set(x, y, z);
      root.rotation.y = yaw;
      rig?.update(wing);
      pilot.position.copy(root.position);
      pilot.quaternion.copy(root.quaternion).multiply(reverse);
      if (rig) {
        pilot.position.add(rig.seat.position.clone().applyQuaternion(root.quaternion));
        pilot.quaternion.copy(root.quaternion).multiply(rig.seat.quaternion).multiply(reverse);
      }
    },
    dispose() {
      disposed = true;
      rig?.dispose();
      root.removeFromParent();
    },
  };
}
