import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { clinicStop as stop, clinicCrossing, platformPoint as at } from '../../../shared/gasthuisberg.ts';
import { emergencyRoom } from '../../../shared/spoed.ts';

const room = 'Spoed UZ Leuven';
const taxi = emergencyRoom.approach;
const ready = () => window.scene.getObjectByName('Gasthuisberg platform')?.visible;
await lightingWalk('Gasthuisberg line 11', async ({ page, arrive, walk, phone, select, shot, look, position }) => {
  const button = (name) => page.getByRole('button', { name, exact: true });
  async function closeTo(p) {
    const q = await position();
    assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.43, JSON.stringify(q));
  }
  async function find(name, query, mark, nl = false) {
    await button(nl ? 'Verken' : 'Explore').click();
    await page.getByRole('searchbox').fill(query);
    const dialog = page.locator('.roam-guide[open]');
    if (mark) await dialog.getByLabel(nl ? 'Hoe wil je op verkenning?' : 'How to explore').selectOption('mark');
    await dialog.getByRole('button', { name, exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    const marker = page.locator('.roam-marker');
    if (mark) {
      await marker.filter({ hasText: nl ? 'te voet' : 'on foot' }).waitFor({ timeout: 8000 });
      const text = await marker.innerText();
      assert.ok(text.includes(name));
      assert.match(text, /\b(4[7-9]|5[0-6])\d m\b/);
      console.log(text);
    } else await marker.waitFor({ state: 'hidden' });
  }

  await arrive(stop, at(-14, 0), ready);
  await select('Street lighting', 'day');
  await select('Weather', 'clear');
  await closeTo(stop);
  await look('platform', at(-12, 0), 0.04);
  await page.keyboard.press('h');
  await find(room, 'ER', true);
  await closeTo(stop);
  await shot('marker');
  await page.keyboard.press('h');
  await walk(clinicCrossing[0]);
  await look('crossing', clinicCrossing[1], -0.32);
  await walk(clinicCrossing[1]);
  await look('outside', at(0, 0), -0.01);
  await select('Street lighting', 'night');
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.85);
  if (await page.evaluate(() => window.lb.U.uTorch.value.w > 0)) await page.keyboard.press('t');
  await walk(clinicCrossing[0]);
  await page.waitForFunction(
    ({ x, z }) => {
      const U = window.lb.U;
      return U.uStreetLampLights.value
        .slice(0, U.uStreetLampCount.value)
        .some((p) => Math.hypot(p.x - x, p.z - z) < 0.1 && p.w > 0.5);
    },
    at(-12.5, 0.2),
  );
  await look('cover', at(12, 0.15), 0.08);
  await page.keyboard.press('h');
  await find(room, 'emergency room', false);
  await closeTo(taxi);
  await button('Enter Spoed (E)').waitFor();
  await find(stop.name, 'perron 1', true);
  await closeTo(taxi);
  await find(stop.name, 'lijn 11', false);
  await closeTo(stop);
  await phone(stop, at(-12, 0));
  await page.waitForFunction(ready);
  await select('Language / Taal', 'nl');
  await find(room, 'ziekenhuis', true, true);
  await shot('phone-marker');
  await find(room, 'Gasthuisberg', false, true);
  await closeTo(taxi);
  await button('Ga Spoed binnen (E)').waitFor();
  await find(stop.name, 'lijn 11', true, true);
  await find(stop.name, 'Gasthuisberg Kliniek', false, true);
  await closeTo(stop);
});
