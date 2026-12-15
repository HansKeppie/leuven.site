import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { streetWalk } from './streetWalk.mjs';

// Survey stations stay fixed even if the shop later moves in the catalogue.
// Camera yaw and pitch are in radians. All three are first-person views.
const views = [
  { id: 'north', x: -97.63, z: 148.16, yaw: -0.13, pitch: 0.1466 },
  { id: 'south', x: -90.33, z: 133.92, yaw: 2.34, pitch: 0.1466 },
  { id: 'upper', x: -93.09, z: 141.5, yaw: 1.097, pitch: 0.611, clip: { x: 222, y: 24, width: 996, height: 774 } },
];
const out = process.argv[3] ?? '/tmp/leuven-frontage-block';
const time = '2026-07-12T12:15:00Z';
const summerSun = [-0.11356833, 0.8705555, 0.47878529];
const catalogue = JSON.parse(await readFile('cities/leuven/static/game/street-details.json', 'utf8'));
const row = catalogue.centralStorefronts.filter(shop => shop.id === 'onan');
assert.equal(row.length, 1);
await streetWalk('frontage-block', async ({ page, arrive, aim }) => {
  await page.clock.setFixedTime(new Date(time));
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.lb.U.uHour.value === 14.25 && window.lb.U.uStreetMaterials.value === 1 &&
    window.scene.getObjectByName('Core Leuven storefronts')?.getObjectByName('Parijsstraat 28 · Onan');
  const results = [];
  for (const { id, x, z, yaw, pitch, clip } of views) {
    const target = { x: x - Math.sin(yaw), z: z - Math.cos(yaw) };
    await arrive({ x, z }, target, ready);
    await aim(target, pitch);
    await page.waitForFunction(() => Math.abs(window.cam.fov - 68) < 0.021 && window.lb.e.city.pending === 0);
    await page.waitForTimeout(500);
    const frame = await page.evaluate(() => {
      const cam = window.cam;
      const facade = window.scene.getObjectByName('Parijsstraat 28 · Onan');
      const p = facade.getWorldPosition(cam.position.clone());
      const at = height => p.clone().setY(p.y + height).project(cam).toArray();
      return {
        eye: cam.position.toArray(), yaw: cam.rotation.y, pitch: cam.rotation.x, fov: cam.fov,
        sun: window.lb.U.uSunDir.value.toArray(), hour: window.lb.U.uHour.value,
        map: window.lb.e.city.version, entry: document.querySelector('script[type="module"]').src.split('/').pop(),
        shop: at(1.7), upper: at(6.3),
      };
    });
    assert.equal(frame.hour, 14.25);
    assert.ok(frame.sun.every((v, i) => Math.abs(v - summerSun[i]) < 0.00001), 'Sun moved');
    assert.ok(Math.hypot(frame.eye[0] - x, frame.eye[2] - z) < 0.01, 'View moved off the pavement');
    assert.ok(Math.abs(frame.yaw - yaw) < 0.001 && Math.abs(frame.pitch - pitch) < 0.002, 'View rotated');
    const [u, v, d] = clip ? frame.upper : frame.shop;
    assert.ok(Math.abs(u) < (clip ? 0.05 : 0.5) && Math.abs(v) < 0.45 && d > 0 && d < 1, 'Onan out of frame');
    console.log(id, 'camera', frame.eye, frame.yaw, frame.pitch, 'sun', frame.sun);
    await page.screenshot({ path: join(out, 'onan-' + id + '.jpg'), quality: 95, clip });
    results.push({ id, clip, ...frame });
  }
  // Pass this exact storefront to the existing isolated renderer.
  await writeFile(join(out, 'catalogue.json'), JSON.stringify(row, null, 2) + '\n');
  await writeFile(join(out, 'frontage-block.json'), JSON.stringify({ time, views: results }, null, 2) + '\n');
});
