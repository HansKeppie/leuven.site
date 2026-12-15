import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { finish } from './livingFinish.ts';

// The four wheels in the Blender file are instances of one tyre. Its
// origin is the hub, matching the independently sprung wheels in roadMotion.
export function courierKit(scene: T.Object3D) {
  function part(name: string, kind: number) {
    const source = scene.getObjectByName(name) as T.Mesh;
    const geometry = source.geometry.clone();
    const count = geometry.getAttribute('position').count;
    geometry.setAttribute('finishKind', new T.Float32BufferAttribute(new Float32Array(count).fill(kind), 1));
    return geometry;
  }
  const shell = mergeGeometries([
    part('Coachwork', finish.paintwork),
    part('Bumpers', finish.rubber),
    part('Trim', finish.chrome),
    part('Headlamps', finish.headlamp),
    part('Taillights', finish.tailLight),
  ]);
  shell.name = 'Vaart Koerier';
  const wheel = part('FrontRight', finish.rubber);
  return { shell, wheel };
}

export let courier: ReturnType<typeof courierKit> | undefined;
export function prepareCourier(scene: T.Object3D) {
  courier ??= courierKit(scene);
}
