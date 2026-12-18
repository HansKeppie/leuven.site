import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Mesh, MeshStandardMaterial } from 'three';
import plan from '../../../shared/barboek.json' with { type: 'json' };
import { coffeeSurface, serveCoffee } from '../../../web/src/game/coffeeSurface.ts';
import { U } from '../../../web/src/engine/env.ts';

it('keeps the active drink within the lip with room above the maximum crest', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Barboek.glb')).buffer,
    '',
  );
  const pos = (scene.getObjectByName('Barboek_Order') as Mesh).geometry.getAttribute('position');
  const [x, y, z, radius] = plan.coffee;
  let points = 0,
    lip = 0;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i) - x, pos.getZ(i) - z),
      dy = pos.getY(i) - y;
    if (Math.abs(dy) < 0.00001) {
      expect(r).toBeLessThan(radius + 0.00001);
      points++;
    } else if (dy > 0) {
      expect(r).toBeGreaterThan(radius - 0.00001);
      lip = Math.max(lip, dy);
    }
  }
  expect(points).toBe(641);
  expect(lip).toBeGreaterThan(0.0031);
});
it('settles while off screen, honours motion changes and clears the callback on a second order', () => {
  const before = U.uTime.value;
  try {
    const material = new MeshStandardMaterial();
    const cup = new Mesh(undefined, material);
    coffeeSurface(cup);
    const idle = cup.onBeforeRender;
    const draw = () => Reflect.apply(cup.onBeforeRender, cup, []);
    let reduced = false;
    const order = () => serveCoffee(cup, () => reduced);
    U.uTime.value = 3599.8;
    order();
    U.uTime.value = 0.1;
    draw();
    expect(cup.onBeforeRender).not.toBe(idle);
    U.uTime.value = 2;
    draw();
    expect(cup.onBeforeRender).toBe(idle);
    order();
    order();
    reduced = true;
    draw();
    expect(cup.onBeforeRender).toBe(idle);
    order();
    expect(cup.onBeforeRender).toBe(idle);
  } finally {
    U.uTime.value = before;
  }
});
