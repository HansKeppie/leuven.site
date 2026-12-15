import { streetWalk } from './streetWalk.mjs';
import assert from 'node:assert/strict';
await streetWalk('brusselsestraat', async ({ page, arrive, shot, syncAim, aim, walk, look, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));

  const rail = () => window.scene.getObjectByName('Brusselsestraat')?.getObjectByName('Balustrade')?.visible;
  for (const [name, x, z, X, Z, pitch] of [
    ['arc', -150, 0, -159, 27, -0.18],
    ['front', -143, 3, -163, 2, -0.08],
    ['wall', -138, 0, -158, 4, -0.08],
    ['bend', -150.5, -1, -135, -1, -0.12],
  ]) {
    await arrive({ x, z }, { x: X, z: Z }, rail);
    await look(name, { x: X, z: Z }, pitch);
  }
  await overhead({ x: -149, z: -2 }, 60);
  const south = [
    [-160, 0],
    [-155.5, 2],
    [-151.1, 3.8],
    [-146.4, 4.7],
    [-142.1, 5.1],
    [-138, 5.4],
  ];
  const north = [
    [-134, -11],
    [-139, -8.4],
    [-144, -6],
    [-149, -6.8],
    [-153.5, -8.7],
    [-158, -10],
  ];
  for (const [small, path] of [
    [false, south],
    [true, north],
  ]) {
    const points = path.map(([x, z]) => ({ x, z }));
    await arrive(points[0], points[1], rail, small);
    for (const [i, p] of points.entries()) {
      if (!i) continue;
      await walk(p);
      if (i === 2)
        await look(small ? 'square' : 'water', small ? { x: -138, z: -36 } : { x: -154, z: 11 }, small ? -0.16 : -0.5);
    }
  }
  await arrive({ x: -143, z: -8 }, { x: -138, z: -27 }, rail);
  await walk({ x: -140.3, z: -17 });
  await walk({ x: -138.5, z: -22.8 });
  await look('lei', { x: -137, z: -32 }, -0.33);
  // Fly from the library using regular mouse steering and lift above the roofs.
  await arrive({ x: 462, z: 175 }, { x: 401, z: 140 });
  await page.keyboard.press('h');
  await page.locator('.explore').click();
  await page.getByRole('button', { name: 'Paraglide', exact: true }).click();
  await page.keyboard.press('h');
  await page.waitForFunction(() => window.scene.getObjectByName('Paraglider')?.visible);
  const target = { x: -149, z: -0.5 };
  await page.keyboard.down('w');
  for (const x of [475, 340, 120, 56, -32, -86, -112, -132, -148, -157]) {
    await page.waitForFunction((x) => window.scene.getObjectByName('Paraglider').position.x < x, x, { timeout: 85000 });
    const p = await page.evaluate(() => {
      const g = window.scene.getObjectByName('Paraglider');
      return [
        g.position.x,
        g.position.z,
        g.position.y,
        window.cam.rotation.y,
        window.cam.rotation.x,
        g.visible,
        !!window.scene.getObjectByName('Balustrade')?.visible,
      ];
    });
    console.log(x, p.map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join(' '));
    assert.ok(p[5]);
    if (x === 120) await page.keyboard.down('Space');
    if (x === 56) await page.keyboard.up('Space');
    if (x > -140) {
      await syncAim();
      await aim(target, x <= -132 ? -1.27 : x <= -112 ? -1.19 : x <= -86 ? -0.94 : -0.44);
    }
    if (x <= -86) await shot('glide' + x);
    if (x === -148) {
      assert.ok(p[6]);
      assert.ok(p[2] > 38);
      assert.ok(Math.abs(p[1] - target.z) < 4);
    }
  }
  await page.keyboard.up('w');
});
