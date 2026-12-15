import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { stationDoor } from '../../../shared/spoorlijn.ts';

await streetWalk('heverlee-transfer', async ({ page, arrive, walk, syncAim, position, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('Naamsesteenweg · overweg') && !document.querySelector('.bus-planner').hidden;
  await arrive(stationDoor, { x: 1068, z: -172 }, ready, true);
  await page.keyboard.press('h');
  const button = (name) => page.getByRole('button', { name, exact: true });
  const marker = page.locator('.roam-marker');
  const cancel = button('Cancel walk');
  const transfer = button('Walk to bus 2 · Campus Arenberg (F)');
  await page.evaluate(() => {
    const card = document.querySelector('.roam-guide');
    window.openedGuide = false;
    new MutationObserver(() => (window.openedGuide = true)).observe(card, { attributeFilter: ['open'] });
  });
  await button('Platform 1 (E)').waitFor();
  await page.keyboard.press('e');
  await button('Ride to Heverlee (E)').waitFor();
  assert.ok(await transfer.isHidden());
  await page.keyboard.press('e');
  await button('Walk aisle (F)').waitFor();
  console.log('Riding the full Leuven → Heverlee train');
  await shot('train');
  await button('Step off (E)').waitFor({ timeout: 420000 });
  await page.keyboard.press('e');
  await transfer.waitFor();
  await page.waitForTimeout(500);
  await syncAim();
  console.log('Stepped off', await position());
  await shot('transfer');
  await page.evaluate(() => {
    const { e, U } = window.lb;
    const render = e.post.render;
    window.steps = [];
    e.post.render = function (...args) {
      const { x, z } = U.uTorch.value;
      window.steps.push({ x, z });
      return render.apply(this, args);
    };
  });
  await transfer.click();
  await cancel.click();
  await marker.waitFor({ state: 'hidden' });
  await transfer.waitFor();
  await page.keyboard.press('f');
  await marker.filter({ hasText: /Heverlee Station.*on foot/ }).waitFor();
  console.log(await marker.textContent());
  await shot('route');
  // Follow the bends shown by the game, including the ramp onto Naamsesteenweg.
  for (let i = 0; i < 16 && await marker.isVisible(); i++) {
    await marker.filter({ hasText: 'on foot' }).waitFor();
    const next = await page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      const points = document.querySelector('.minimap-route').getAttribute('points');
      const [dx, dz] = points.split(' ').map((s) => s.split(',').map(Number)).find(([x, z]) => Math.hypot(x, z) > 0.6);
      return { x: x + dx, z: z + dz };
    });
    await walk(next);
    if (i === 0) await shot('ramp');
  }
  assert.ok(await marker.isHidden());
  assert.ok(await cancel.isHidden());
  const samples = await page.evaluate(() => window.steps);
  let largest = 0, distance = 0;
  let previous = samples[0];
  for (const p of samples) {
    const delta = Math.hypot(p.x - previous.x, p.z - previous.z);
    largest = Math.max(largest, delta);
    distance += delta;
    previous = p;
  }
  console.log('At bus stop', await position(), 'walked', distance, 'largest step', largest);
  assert.ok(largest < 0.45 && distance > 120 && distance < 145);
  await shot('stop');
  await button('Board bus 2 (E)').waitFor({ timeout: 480000 });
  await page.keyboard.press('e');
  await button('Get off (E)').waitFor();
  await page.getByText('Bus 2 · At Heverlee Station', { exact: true }).waitFor();
  await shot('boarded');
  await page.getByText(/Bus 2 · Next stop Heverlee H.Hartinstituut/).waitFor();
  await shot('campus');
  assert.equal(await page.evaluate(() => window.openedGuide), false);
  console.log('On line 2 from Heverlee Station towards Heverlee H.Hartinstituut');
});
