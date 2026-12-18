import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { bikeShelters, campusPoint } from '../../../shared/gasthuisberg.ts';
import { rackSpacing } from '../../../web/src/game/bikeRack.ts';

await lightingWalk(
  'Gasthuisberg bicycle parking',
  async ({ page, arrive, aim, position, select, shot, phone, syncAim }) => {
    page.setDefaultTimeout(7500);
    const button = (name) => page.getByRole('button', { name, exact: true });
    const saved = () => page.evaluate(() => localStorage.getItem('leuven.bikeRack.v1'));
    const marker = page.locator('.roam-marker');
    async function explore(label, query, nl = false) {
      await button(nl ? 'Verken' : 'Explore').click();
      await page.getByRole('searchbox').fill(query);
      const dialog = page.locator('.roam-guide[open]');
      await dialog.getByRole('button', { name: label, exact: true }).click({ timeout: 5000 });
      await dialog.waitFor({ state: 'hidden' });
    }
    async function verifyBike(site) {
      const id = await saved();
      assert.ok(id?.startsWith(bikeShelters.indexOf(site) + '/'), String(id));
      const at = campusPoint(site, Number(id.split('/')[1]) * rackSpacing, 0);
      await page.waitForFunction(() => window.scene.getObjectByName('Leuven · city bike')?.getObjectByName('Kader'));
      const rows = await page.evaluate(() =>
        window.scene
          .getObjectsByProperty('name', 'Leuven · city bike')
          .filter((b) => b.visible)
          .map((b) => ({ x: b.position.x, z: b.position.z, pitch: b.rotation.x })),
      );
      console.log(id, rows, await position());
      assert.equal(rows.length, 1);
      assert.ok(Math.hypot(rows[0].x - at.x, rows[0].z - at.z) < 0.01);
      assert.ok(Math.abs(rows[0].pitch) < 0.19);
      await syncAim();
      await aim(at, -0.39);
    }
    const [east, west] = bikeShelters;
    const entry = campusPoint(east, -rackSpacing, 2.3),
      centre = campusPoint(east, -rackSpacing, 0);
    await arrive(entry, centre);
    await page.keyboard.press('h');
    await page.keyboard.press('c');
    await page.locator('.street-head span:text("Cycling")').waitFor();
    await page.keyboard.press('c');
    await button('Remount bike (C)').waitFor();
    await verifyBike(east);
    const original = await saved();
    await shot('parked');
    await explore('Spoed UZ Leuven', 'ER');
    await button('Enter Spoed (E)').waitFor();
    await page.keyboard.press('e');
    await button('Back to Herestraat (E)').waitFor();
    await page.keyboard.press('e');
    await button('Enter Spoed (E)').waitFor();
    await explore('Find my bike · Oost', 'bike');
    await marker.filter({ hasText: 'on foot' }).waitFor({ timeout: 10000 });
    console.log(await marker.innerText());
    assert.match(await marker.innerText(), /Your bike · Oost/);
    await shot('route');
    await button('Cancel walk').click();
    await marker.waitFor({ state: 'hidden' });
    assert.equal(await saved(), original);
    await arrive(entry, centre);
    await verifyBike(east);
    await page.keyboard.press('h');
    await button('Remount bike (C)').waitFor();
    await page.keyboard.press('c');
    await page.locator('.street-head span:text("Cycling")').waitFor();
    assert.equal(await saved(), null);

    const westStart = campusPoint(west, rackSpacing, 3.18),
      westTarget = campusPoint(west, rackSpacing, 0);
    await phone(westStart, westTarget);
    await select('Language / Taal', 'nl');
    await explore('Stap hier op de fiets', 'fiets', true);
    await explore('Stap van de fiets', 'fiets', true);
    await button('Stap weer op (C)').waitFor({ timeout: 5000 });
    await verifyBike(west);
    await shot('west');
    await explore('Spoed UZ Leuven', 'ER', true);
    await button('Ga Spoed binnen (E)').waitFor();
    await explore('Vind mijn fiets · West', 'fietsenstalling', true);
    await marker.filter({ hasText: 'te voet' }).waitFor({ timeout: 10000 });
    console.log(await marker.innerText());
    assert.match(await marker.innerText(), /Je fiets · West/);
    await shot('phone-route');
    await button('Wandeling annuleren').click();
    await phone(westStart, westTarget);
    await button('Remount bike (C)').click({ timeout: 6000 });
    await page.locator('.street-head span:text("Cycling")').waitFor();
    assert.equal(await saved(), null);
    await shot('phone-remount');
    // Choosing a new personal bike away from the rack retires its old spot.
    await explore('Dismount bike', 'bike');
    assert.ok((await saved())?.startsWith('1/'));
    await explore('Spoed UZ Leuven', 'ER');
    await button('Enter Spoed (E)').waitFor();
    await explore('Find my bike · West', 'bike');
    await marker.waitFor();
    await explore('Ride a bike here', 'bike');
    await page.locator('.street-head span:text("Cycling")').waitFor();
    await marker.waitFor({ state: 'hidden' });
    assert.equal(await saved(), null);
  },
);
