import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Mesh, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

async function wing() {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Kritieke.glb')).buffer,
    '',
  );
  scene.updateMatrixWorld(true);
  return scene;
}

it('keeps the ground paths clear under the projecting bays and fits the stepped hospital wall', async () => {
  const model = await wing();
  const rays = new Raycaster();
  const face = (x: number, y: number) => {
    rays.set(new Vector3(x, y, 5), new Vector3(0, 0, -1));
    return rays.intersectObject(model)[0];
  };
  expect(model.children.map((o) => o.name).sort()).toEqual(['K1_Brick', 'K1_Glass', 'K1_Metal']);
  const glass = model.getObjectByName('K1_Glass') as Mesh;
  expect(glass.geometry.getAttribute('uv').count).toEqual(glass.geometry.getAttribute('position').count);
  expect(face(9.3, 14).object.name).toBe('K1_Glass');
  expect(face(9.3, 14).point.z).toBeCloseTo(1.38);
  expect(face(1.52, 5.2).point.z).toBeCloseTo(0.067);
  expect(face(3.1, 5.2).object.name).toBe('K1_Brick');
  expect(face(60, 8).object.name).toBe('K1_Metal');
  for (let i = 0; i < 152; i += 0.67) {
    const front = face(i + 0.06, 2.1).point.z;
    expect(front).toBeGreaterThan(0.05);
    expect(front).toBeLessThan(0.27);
  }
});

it('keeps the inner court open from above and the plant on the two roof slabs', async () => {
  const model = await wing();
  const rays = new Raycaster();
  function height(x: number, z: number) {
    rays.set(new Vector3(x, 25, z), new Vector3(0, -1, 0));
    return rays.intersectObject(model)[0]?.point.y;
  }
  expect(height(62, -20)).toBeUndefined();
  expect(height(62, -13)).toBeCloseTo(17.31);
  expect(height(14.65, -20)).toBeCloseTo(17.53);
  expect(height(10.46, -10)).toBeGreaterThan(19);
  expect(height(79.14, -10)).toBeGreaterThan(19);
  expect(height(2, -21)).toBeUndefined();
});

it('tags only the slats and their backing on the lower ventilation bank', async () => {
  const geometry = ((await wing()).getObjectByName('K1_Metal') as Mesh).geometry;
  const colors = geometry.getAttribute('color'),
    p = geometry.getAttribute('position');
  let marked = 0;
  const heights = new Set<number>();
  for (let i = 0; i < colors.count; i++) {
    if (colors.getW(i) > 0.75) continue;
    expect(colors.getW(i)).toBeCloseTo(0.5, 2);
    heights.add(Math.round(p.getY(i) * 1000));
    marked++;
  }
  expect(marked).toBe(29 * 4);
  expect(heights.size).toBe(58);
  for (let i = 0; i < 28; i++) {
    expect(heights.has(600 + i * 102)).toBe(true);
    expect(heights.has(667 + i * 102)).toBe(true);
  }
});
