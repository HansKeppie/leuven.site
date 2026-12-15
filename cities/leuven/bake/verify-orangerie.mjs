import assert from 'node:assert/strict';
import { gardenAngle, gardenPoint, hall, houses, localGarden } from '../../../shared/kruidtuin.ts';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('orangerie', async ({ page, arrive, walk, look, position, syncAim, overhead }) => {
  await page.setViewportSize({ width: 1032, height: 652 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const key = name => page.keyboard.press(name);
  const action = name => page.getByRole('button', { name, exact: true }).waitFor({ timeout: 5000 });
  const door = side => gardenPoint(side * hall.door, 3.9);
  const aisle = side => gardenPoint(side * hall.door, -4);
  const path = side => [[19.7, 12.13], [15.4, 10.36], [12.7, 6.56]].map(([x, d]) => gardenPoint(side * x, d));
  const lily = gardenPoint(houses[0].u, 11.38);
  await arrive(lily, gardenPoint(houses[0].u, 4), () => window.scene?.getObjectByName('Binnenzaal'), true);

  for (const [i, h] of houses.entries()) {
    const side = i ? 1 : -1;
    await walk(gardenPoint(h.u, 6.7));
    await key('h');
    await action('Back to garden (E)');
    await key('h');
    await look(h.name, gardenPoint(h.u, 2), i ? 0.06 : -0.26);
    await walk(gardenPoint(h.u, 11.38));
    for (const pt of path(side)) await walk(pt);
    await look('entrance-' + i, door(side), 0.18);
    await walk(door(side));
    await key('h');
    await action('Enter Orangerie (E)');
    await key('h');
    await walk(aisle(side));
    await key('h');
    await action('Back to garden (E)');
    await key('h');
    await look('aisle-' + i, aisle(-side), 0.085);
    await walk(gardenPoint(0, -4));
    await look('plants-' + i, gardenPoint(side * 2.4, -6.86), 0.075);
    await walk(aisle(-side));
    await look('exit-' + i, door(-side), 0.03);
    await walk(door(-side));
    await key('h');
    await action('Enter Orangerie (E)');
    // The shortcut must land inside and return to the same garden path.
    await key('e');
    await action('Back to garden (E)');
    let p = localGarden(await position());
    assert.ok(Math.abs(p.u + side * hall.door) < 0.05 && Math.abs(p.d + 4) < 0.05);
    await key('e');
    await action('Enter Orangerie (E)');
    p = localGarden(await position());
    assert.ok(Math.abs(p.u + side * hall.door) < 0.05 && Math.abs(p.d - 4) < 0.05);
    await key('h');
    await syncAim();
    for (const pt of path(-side).reverse()) await walk(pt);
    await walk(gardenPoint(houses[1 - i].u, 11.38));
    console.log(h.name + ' through the Orangerie to ' + houses[1 - i].name);
  }
  await overhead(gardenPoint(0, 0), 72, gardenAngle);
});
