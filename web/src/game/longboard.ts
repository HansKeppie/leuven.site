import * as T from 'three';
import { U } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { boardMotion } from './boardStance.ts';

// Dimensions match bake/longboard.py. The independent trucks keep the four
// wheels on the road while the deck and rider bank together.
export const wheelRadius = 0.055,
  halfWheelbase = 0.3875,
  deckHeight = 0.116;

export function electricBoard(floor: (x: number, z: number) => number) {
  const balance = boardMotion();
  const root = new T.Group(),
    deck = new T.Group();
  root.name = 'Leuven · electric longboard';
  root.visible = false;
  const finish = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.57, metalness: 0.2 });
  const headlight = new T.MeshStandardMaterial({ vertexColors: true, emissive: new T.Color(4.5, 4.8, 5) });
  const tail = new T.MeshStandardMaterial({ vertexColors: true, emissive: new T.Color(4, 0.045, 0.01) });
  const trucks = [new T.Group(), new T.Group()];
  const wheels: T.Mesh[] = [];
  let loading = false,
    failed = false,
    disposed = false,
    angle = 0;
  async function load() {
    loading = true;
    const { scene } = await modelFile('Longboard');
    if (disposed) return;
    function part(name: string, parent: T.Group, material = finish) {
      const source = scene.getObjectByName(name);
      if (!(source instanceof T.Mesh)) throw Error('Missing longboard part ' + name);
      const mesh = new T.Mesh(source.geometry, material);
      mesh.name = name;
      parent.add(mesh);
      return mesh;
    }
    part('Deck', deck);
    part('Tail', deck, tail);
    part('Headlight', deck, headlight);
    for (const [i, truck] of trucks.entries()) {
      truck.position.set(0, wheelRadius, i ? halfWheelbase : -halfWheelbase);
      part('Truck', truck).rotation.y = i ? Math.PI : 0;
      if (!i) part('Motors', truck);
      for (const x of [-0.133, 0.133]) {
        const wheel = part('Wheel', truck);
        wheel.position.x = x;
        wheels.push(wheel);
      }
    }
    root.add(deck, ...trucks);
    receiveStreetSun(root);
  }

  return {
    root,
    update(
      rider: T.Group,
      x: number,
      z: number,
      yaw: number,
      lift: number,
      dt: number,
      travel: number,
      speed = travel / Math.max(dt, 0.001),
      still = false,
      phase?: number,
    ) {
      if (!loading)
        void load().catch((e) => {
          failed = true;
          console.warn('Electric longboard unavailable', e);
        });
      const dx = halfWheelbase * Math.sin(yaw),
        dz = halfWheelbase * Math.cos(yaw);
      const front = floor(x + dx, z + dz),
        back = floor(x - dx, z - dz);
      const slope = T.MathUtils.clamp(Math.atan2(front - back, 2 * halfWheelbase), -0.32, 0.32);
      const lean = balance.update(dt, speed, yaw, slope, still, phase);
      root.position.set(x, (front + back) / 2 + lift + 0.003, z);
      root.rotation.set(-slope, yaw, 0, 'YXZ');
      root.visible = true;
      angle = (angle + travel / wheelRadius) % (2 * Math.PI);
      for (const wheel of wheels) wheel.rotation.x = angle;
      trucks[0].rotation.y = -0.43 * lean;
      trucks[1].rotation.y = 0.43 * lean;
      deck.rotation.z = -lean;
      headlight.emissiveIntensity = tail.emissiveIntensity = U.uLamps.value;
      rider.position
        .set(0, deckHeight, 0)
        .applyQuaternion(deck.quaternion)
        .applyQuaternion(root.quaternion)
        .add(root.position);
      rider.quaternion.copy(root.quaternion).multiply(deck.quaternion);
      return balance.weights;
    },
    dismount() {
      balance.reset();
      if (failed) failed = loading = false;
      root.visible = false;
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      finish.dispose();
      headlight.dispose();
      tail.dispose();
    },
  };
}
