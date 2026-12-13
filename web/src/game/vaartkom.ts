import * as T from 'three';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';

function cruiser(colour: string) {
  const m = streetModel();
  const white = '#edece2',
    steel = '#8e9799';
  // Bow, stern and sheer line around a hard-chine hull in local metres.
  const stations = [
    [-5.7, 0.04, 1.52],
    [-4.5, 1.18, 1.25],
    [-2.2, 1.68, 1.03],
    [1, 1.72, 0.92],
    [5.3, 1.54, 0.99],
  ];
  for (let i = 1; i < stations.length; i++) {
    const [z, w, h] = stations[i - 1],
      [b, v, k] = stations[i];
    for (const s of [-1, 1]) {
      const points = [
        [s * w * 0.57, -0.41, z],
        [s * w, h, z],
        [s * v, k, b],
        [s * v * 0.57, -0.41, b],
      ];
      const face = new T.BufferGeometry();
      face.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [0, 1, 2, 2, 3, 0].flatMap((j) => points[j]),
          3,
        ),
      );
      face.setIndex([0, 1, 2, 3, 4, 5]);
      face.computeVertexNormals();
      m.paint(face, colour);
      for (const lift of [0, 0.57])
        m.rod([s * w, h + lift, z], [s * v, k + lift, b], lift ? 0.023 : 0.067, lift ? steel : white);
      m.rod([s * v, k, b], [s * v, k + 0.57, b], 0.025, steel);
    }
    const deck = new T.BufferGeometry();
    deck.setAttribute(
      'position',
      new T.Float32BufferAttribute([-w, h, z, w, h, z, v, k, b, v, k, b, -v, k, b, -w, h, z], 3),
    );
    deck.setIndex([0, 1, 2, 3, 4, 5]);
    deck.computeVertexNormals();
    m.paint(deck, white);
  }
  m.box(0, 0.35, 5.3, 3.04, 1.27, 0.1, colour);
  m.box(0, 1.24, 0.03, 2.77, 0.67, 6.51, white);
  m.box(0, 1.92, 0.52, 2.59, 0.78, 5.37, '#273946');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) m.box(1.31 * s, 1.94, -2.14 + i * 1.06, 0.071, 0.86, 0.077, white);
    for (let j = 0; j < 4; j++) m.disk(1.77 * s, 0.63, -2.33 + j * 2, 0.13, 0.142, 0.74, white, 16);
  }
  m.box(0, 2.38, 0.54, 2.87, 0.17, 5.71, white);
  m.box(0, 2.52, 1.81, 1.12, 0.17, 0.94, steel);
  m.rod([0, 2.47, 1.38], [0, 3.77, 1.61], 0.043, steel);
  m.box(0, 3.42, 1.53, 1.27, 0.07, 0.07, steel);
  const boat = new T.Mesh(m.finish(), new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }));
  receiveStreetSun(boat);
  return boat;
}
export function vaartkom(scene: T.Scene, water: (x: number, z: number) => number | undefined) {
  const boats: T.Mesh[] = [];
  return {
    update(x: number, z: number, time: number) {
      const near = Math.hypot(x - 116, z + 855) < 245;
      if (near && !boats.length) {
        for (const [i, tone] of ['#1b436b', '#8c3424', '#2f4944', '#244273', '#edebdf', '#476974'].entries()) {
          const boat = cruiser(tone),
            a = 69 + 23 * i;
          boat.name = 'Vaartkom';
          boat.position.set(a, 0, (i % 3 === 0 ? -851 : -870) + 0.124 * (a - 52));
          boat.rotation.y = i % 2 ? 1.435 : -1.697;
          scene.add(boat);
          boats.push(boat);
        }
      }
      for (const boat of boats) {
        const { x: a, z: b } = boat.position;
        const h = near ? water(a, b) : undefined;
        boat.visible = h !== undefined;
        if (h !== undefined) {
          boat.position.y = h + 0.034 * Math.sin(time * 0.784 + a);
          boat.rotation.z = 0.017 * Math.cos(time * 0.73 + b);
        }
      }
    },
    dispose() {
      for (const boat of boats) {
        boat.removeFromParent();
        boat.geometry.dispose();
        (boat.material as T.Material).dispose();
      }
    },
  };
}
