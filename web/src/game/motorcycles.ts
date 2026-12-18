import * as T from 'three';
import { finish as F } from './livingFinish.ts';
import type { Motor } from './powertrain.ts';

// The bay index is part of the shared vehicle key. Append new locations
// so older tabs can still recognise every parked bike they know about.
export const garages: { motor: Motor; x: number; z: number; yaw: number; square?: string }[] = [
  { motor: 'street', x: 931, z: -138, yaw: 1.828 },
  { motor: 'mx', x: -656, z: 1367, yaw: 0.5236 },
  { motor: 'street', x: 467, z: 131, yaw: 2.618 },
  { motor: 'mx', x: 95, z: -571, yaw: 5.236 },
  { motor: 'street', x: 1241, z: 936, yaw: 3.0107 },
  { motor: 'mx', x: 1052, z: 58, yaw: 3.5343 },
  { motor: 'street', x: 94, z: 77.5, yaw: 1.39626, square: 'Grote Markt' },
  { motor: 'street', x: -80, z: 192, yaw: -1.22173, square: 'Oude Markt' },
  { motor: 'mx', x: -65.5, z: -174, yaw: -0.87266, square: 'Vismarkt' },
  { motor: 'mx', x: 67.2, z: 273.4, yaw: -2.81319, square: 'Hogeschoolplein' },
];
export function garageVisit(i: number) {
  const { x, z, yaw } = garages[i],
    a = yaw + Math.PI / 2;
  return { x: x + 1.54 * Math.sin(a), z: z + 1.54 * Math.cos(a), yaw: a };
}
export function motorFromKey(key: string) {
  return key.startsWith('cycling:-70000005:') ? 'street' : key.startsWith('cycling:-70000006:') ? 'mx' : undefined;
}
export function hubs(motor: Motor) {
  return { rear: motor === 'mx' ? 0.332 : 0.315, front: motor === 'mx' ? 0.36 : 0.31 };
}

// The two Blender assemblies share their hinge locations with the riding
// rig. Keep the cached glTF intact as skeletons take ownership of copies.
let kit: T.Object3D | undefined;
export function installMotors(scene: T.Object3D) {
  kit = scene;
}
let retryAt = 0;
export function motorsReady(load: (name: string) => Promise<{ scene: T.Object3D }>) {
  if (kit) return true;
  // A remote rider can enter view even when no parking site is nearby.
  if (performance.now() >= retryAt) {
    retryAt = Infinity;
    void load('Motorcycles')
      .then((file) => installMotors(file.scene))
      .catch(() => {
        retryAt = performance.now() + 8000;
      });
  }
  return false;
}
export function motorPart(motor: Motor, id: string) {
  const src = kit!.getObjectByName((motor === 'mx' ? 'MX' : 'Street') + id) as T.Mesh;
  const g = src.geometry.clone();
  const attr = g.getAttribute('color');
  const rgb = new Float32Array(attr.count * 3),
    surface = new Float32Array(attr.count);
  for (let i = 0; i < attr.count; i++) {
    const r = attr.getX(i),
      green = attr.getY(i),
      b = attr.getZ(i);
    rgb.set([r, green, b], i * 3);
    const lens =
      id === 'Body' &&
      g.attributes.position.getX(i) < -0.79 &&
      Math.abs(g.attributes.position.getZ(i)) < 0.09 &&
      r > 0.88 &&
      green < 0.05;
    surface[i] =
      green > 0.86 && b > 0.96
        ? F.headlamp
        : lens
          ? F.tailLight
          : r > 0.35 && green > 0.35
            ? F.chrome
            : r < 0.025 && green < 0.025
              ? F.rubber
              : F.paintwork;
  }
  g.setAttribute('color', new T.BufferAttribute(rgb, 3));
  g.setAttribute('finishKind', new T.BufferAttribute(surface, 1));
  return g;
}
