import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, maakleerplek } from '../../../shared/fittedFronts.ts';
import { quay } from '../../../shared/vaartkom.ts';

const at = (u, d) => frontPoint(maakleerplek, u, d);
const baseline = process.env.BASELINE === '1';
const mini = process.env.SMALL === '1';

await streetWalk('maakleerplek', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Stapelhuisstraat · Maakleerplek')
    : () => window.scene.getObjectByName('Maakleerplek_Door');
  await arrive(at(-16, 5.2), at(-4, 0), ready, mini);
  const ground = await page.evaluate(() =>
    (window.scene.getObjectByName('Maakleerplek') ?? window.scene.getObjectByName('Stapelhuisstraat · Maakleerplek')).position.y);
  console.log('Paving level', ground);
  await look('east', at(-4.3, 0), 0.305);
  await walk(at(-9, 4.6));
  await look('side', at(-3.1, 0), 0.341);
  await walk(at(-3.15, 7.36));
  await look('court', at(0.7, 0), 0.292);
  await look('upper', at(0.7, 0), 0.664);
  await walk(at(maakleerplek.door, 3.8));
  await look('door', at(maakleerplek.door, 0), 0.124);
  await walk(at(maakleerplek.door, 1.37));
  const p = await position();
  const door = at(maakleerplek.door, 0);
  assert.ok(Math.hypot(p.x - door.x, p.z - door.z) < 1.7);
  await walk(at(maakleerplek.door, 2));
  await walk(at(7.5, 6.1));
  await look('mill', at(7.9, 2.3), 0.279);
  await look('west', at(1.37, 0), 0.331);
  await walk(at(3.6, 2.1));
  await walk(at(-9, 2.15));
  if (!baseline) {
    const names = await page.evaluate(() => ['Stapelhuisstraat · Maakleerplek', 'Maakleerplek',
      'Maakleerplek_Door', 'Maakleerplek_Mill'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(names, [0, 1, 1, 1]);
  }
  // The old quay-side label was across a walkable lane by Apotheek De Vaart.
  await arrive(quay(239, 42), quay(210, 54), () => window.scene.getObjectByName('H_Molens'), mini);
  await look('quay-east', quay(213, 53), 0.365);
  await walk(quay(219, 42));
  await look('lane', quay(219, 54), 0.252);
  await walk(quay(219, 55));
  await look('bins', quay(222, 61), 0.745);
  await walk(quay(219, 42));
  await walk(quay(191, 42));
  await look('quay-west', quay(203, 54), 0.462);
  await overhead(quay(227, 83), ground + 109, 0);
});
