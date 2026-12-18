import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkBlender } from './checkBlender.ts';
import { prepareCourier } from '../../../web/src/game/koerier.ts';
import { estate } from '../../../web/src/game/estate.ts';
import { axleOffset, halfTrack, tyreRadius } from '../../../web/src/game/livingVehicles.ts';
import { finish } from '../../../web/src/game/livingFinish.ts';

const { scene } = await new GLTFLoader().parseAsync(
  Uint8Array.from(readFileSync('cities/leuven/static/game/Koerier.glb')).buffer,
  '',
);

it('uses the same opaque colour layout as the cars without changing any paint or rubber', () => {
  prepareCourier(scene);
  const van = estate(() => 0, 3);
  const [wheel, glass, needle] = van.streetMeshes();
  expect([wheel, glass, needle].every(m => m.children.length === 0)).toBe(true);
  expect(glass.material).toMatchObject({ transparent: true });
  expect(needle.name).toBe('Instrument needle');
  function compare(mesh: T.Mesh, sources: string[]) {
    const rgb = mesh.geometry.attributes.color;
    expect(rgb.itemSize).toBe(3);
    const expected: number[] = [];
    for (const name of sources) {
      const color = (scene.getObjectByName(name) as T.Mesh).geometry.attributes.color;
      for (let i = 0; i < color.count; i++) {
        if (color.itemSize === 4 && color.getW(i) !== 1) throw new Error('Translucent paint on ' + name);
        expected.push(color.getX(i), color.getY(i), color.getZ(i));
      }
    }
    const actual: number[] = [];
    for (let i = 0; i < rgb.count; i++) actual.push(rgb.getX(i), rgb.getY(i), rgb.getZ(i));
    expect(actual).toEqual(expected);
  }
  compare(wheel, ['FrontRight']);
  compare(van.body, ['Coachwork', 'Bumpers', 'Trim', 'Headlamps', 'Taillights']);
  van.dispose();
});

it('matches the exported body, wheel sockets and street light finishes to the delivery rig', () => {
  checkBlender(scene, {
    metres: [4.962, 2.1765, 1.946],
    tolerance: 0.001,
    parts: { Coachwork: 1, Bumpers: 1, Trim: 1, Headlamps: 1, Taillights: 1, FrontLeft: 4, RearRight: 4 },
  });
  prepareCourier(scene);
  const van = estate(() => 0, 3);
  van.update(0, 0, 0);
  const body = van.body;
  expect(body.geometry.name).toEqual('Vaart Koerier');
  for (const [name, kind] of [
    ['Headlamps', finish.headlamp],
    ['Taillights', finish.tailLight],
  ] as const) {
    const count = (scene.getObjectByName(name) as T.Mesh).geometry.attributes.position.count;
    expect(body.geometry.attributes.finishKind.array.filter((v) => v === kind).length).toEqual(count);
  }
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const axle = x > 0 ? 'Front' : 'Rear',
        side = z > 0 ? 'Right' : 'Left';
      const wheel = van.root.getObjectByName(axle + ' ' + side.toLowerCase()) as T.Mesh;
      const source = scene.getObjectByName(axle + side) as T.Mesh;
      const expected = new T.Vector3(x * axleOffset('van', 3), tyreRadius, z * halfTrack);
      expect(source.position.distanceTo(expected)).toBeLessThan(1e-6);
      expect(wheel.position.distanceTo(expected)).toBeLessThan(1e-6);
      expect(wheel.geometry.attributes.position.count).toBe(source.geometry.attributes.position.count);
    }
  van.update(0.14, 0.005, 0.033, { yaw: -0.024, steer: -0.44, reverse: false });
  const [left, right, rear] = ['Front left', 'Front right', 'Rear left'].map((n) => van.root.getObjectByName(n)!);
  expect(right.rotation.y).toBeLessThan(left.rotation.y);
  expect(left.rotation.y).toBeLessThan(-0.25);
  expect(rear.rotation.y).toBe(0);
  expect(rear.rotation.z).toBeLessThan(-0.3);
  van.dispose();
});
