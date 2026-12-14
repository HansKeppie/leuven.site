import * as T from 'three';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { cablePoint, zipHeading, cableY, zipMotion, zipFinish, zipGrip } from './zipMotion.ts';

const rubber = '#202732',
  webbing = '#183748',
  ochre = '#f5a928',
  steel = '#9aa9ad',
  red = '#c7552e';
const pivot = cableY - 0.181;
const wheelRadius = 0.081;

function makeRig() {
  const steelwork = streetModel(),
    sling = streetModel(),
    wheel = streetModel();
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const make = (shape: ReturnType<typeof streetModel>, name: string) => {
    const mesh = new T.Mesh(shape.finish(), material);
    mesh.name = name;
    return mesh;
  };
  // Paired sheaves, the cheek plates and the lower pivot pin.
  for (const s of [-1, 1]) {
    steelwork.box(s * 0.085, 0.033, 0, 0.026, 0.228, 0.47, ochre);
    steelwork.rod([s * 0.085, -0.052, 0.164], [s * 0.085, -0.184, 0], 0.024, steel);
    steelwork.rod([s * 0.085, -0.052, -0.164], [s * 0.085, -0.184, 0], 0.024, steel);
    steelwork.rod([-0.128, 0.117, s * 0.141], [0.128, 0.117, s * 0.141], 0.025, rubber);
    wheel.paint(new T.CylinderGeometry(0.097, 0.097, 0.012, 16).rotateZ(Math.PI / 2).translate(s * 0.056, 0, 0), steel);
    wheel.box(s * 0.065, 0.071, 0, 0.007, 0.034, 0.014, red);
  }
  wheel.paint(new T.CylinderGeometry(wheelRadius, wheelRadius, 0.11, 20).rotateZ(Math.PI / 2), rubber);
  steelwork.rod([-0.127, -0.181, 0], [0.127, -0.181, 0], 0.027, red);
  const carriage = make(steelwork, 'Cable carriage'),
    roller = make(wheel, 'Rear sheave'),
    front = roller.clone();
  front.name = 'Front sheave';
  roller.position.set(0, 0.117, -0.141);
  front.position.set(0, 0.117, 0.141);
  carriage.add(roller, front);
  carriage.position.y = cableY;
  const grip = zipGrip(1);
  sling.rod([-0.43, grip.y, grip.z], [0.43, grip.y, grip.z], 0.023, ochre, 10);
  for (const side of [-1, 1]) {
    const handle: [number, number, number] = [side * 0.242, grip.y, grip.z];
    sling.rod([side * 0.245, grip.y, grip.z], [side * 0.391, grip.y, grip.z], 0.029, rubber, 12);
    sling.rod([side * 0.064, pivot, 0], handle, 0.022, steel);
    // Keep the webbing outside the cheeks and either side of the torso.
    sling.rod(handle, [side * 0.264, 1.12, -0.022], 0.019, webbing);
    sling.rod([side * 0.264, 1.12, -0.022], [side * 0.203, 0.676, -0.132], 0.019, webbing);
    sling.rod([side * 0.264, 1.12, -0.022], [side * 0.203, 0.676, 0.172], 0.019, webbing);
    sling.box(side * 0.257, 1.127, -0.018, 0.054, 0.084, 0.063, red);
    sling.box(side * 0.207, 0.69, 0.018, 0.038, 0.057, 0.342, ochre);
  }
  sling.box(0, 0.655, 0.02, 0.435, 0.076, 0.335, webbing);
  sling.box(0, 0.764, -0.146, 0.422, 0.192, 0.054, webbing);
  const seat = make(sling, 'Zipline harness');
  for (const side of [-1, 1]) {
    const marker = new T.Object3D();
    marker.name = 'Grip ' + side;
    marker.position.copy(zipGrip(side));
    seat.add(marker);
  }
  const anchor = new T.Vector3(0, -0.181, 0);
  const pin = new T.Vector3(0, pivot, 0);
  return {
    carriage,
    seat,
    update(motion: ReturnType<typeof zipMotion>) {
      carriage.rotation.x = motion.slope;
      front.rotation.x = roller.rotation.x = motion.travel / wheelRadius;
      seat.rotation.x = motion.swing;
      seat.position
        .copy(anchor)
        .applyQuaternion(carriage.quaternion)
        .add(carriage.position)
        .sub(pin.clone().applyQuaternion(seat.quaternion));
    },
    dispose() {
      for (const m of [carriage, seat, roller]) m.geometry.dispose();
      material.dispose();
    },
  };
}

export function zipline(scene: T.Scene, floor: (x: number, z: number) => number) {
  const root = new T.Group();
  root.name = 'Zipline';
  root.visible = false;
  scene.add(root);
  let rig: ReturnType<typeof makeRig> | undefined;
  return {
    root,
    update(rider: T.Object3D, x: number, z: number) {
      if (!rig) {
        rig = makeRig();
        root.add(rig.carriage, rig.seat);
        receiveStreetSun(root);
      }
      // Snap interpolated peer positions back to the curve between snapshots.
      const endY = floor(zipFinish.x, zipFinish.z);
      const motion = zipMotion(x, z, endY);
      root.visible = true;
      root.position.set(...cablePoint(motion.progress, endY));
      root.position.y -= cableY;
      root.rotation.y = zipHeading + Math.PI;
      rig.update(motion);
      rider.position.copy(rig.seat.position).applyQuaternion(root.quaternion).add(root.position);
      rider.quaternion.copy(root.quaternion).multiply(rig.seat.quaternion);
      return { kind: 'zip' as const, motion };
    },
    dispose() {
      root.removeFromParent();
      rig?.dispose();
    },
  };
}
