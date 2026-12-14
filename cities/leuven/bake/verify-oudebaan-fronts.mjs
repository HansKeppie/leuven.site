import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('oudebaan-fronts', async ({ page, arrive, walk, look, shot, overhead }) => {
  const ready = () => window.scene.getObjectByName('Oudebaan · 3–9')?.children.length === 4;
  await arrive({ x: 4353, z: 2005 }, { x: 4304, z: 2012 }, ready);
  await look('west', { x: 4304, z: 2012 }, 0.096);
  for (const [x, z, u, v, title] of [
    [4347, 2003, 4346, 2012, 'pair'],
    [4325, 2006, 4324, 2017, 'flats'],
    [4304, 2010, 4305, 2025, 'setback'],
  ]) {
    await walk({ x, z });
    await look(title, { x: u, z: v }, 0.27);
  }
  await walk({ x: 4308.2, z: 2017.6 });
  await walk({ x: 4308.72, z: 2022.7 });
  await look('door', { x: 4309, z: 2024 }, -0.08);
  await walk({ x: 4308.2, z: 2017.6 });
  await walk({ x: 4316, z: 2014.6 });
  await look('balcony', { x: 4319, z: 2017 }, 0.48);
  await walk({ x: 4330, z: 2013 });
  await look('east', { x: 4356, z: 2009 }, 0.12);
  await walk({ x: 4344, z: 2011 });
  await look('garage', { x: 4342, z: 2013 }, 0.06);
  await walk({ x: 4353, z: 2010.3 });
  await look('junction', { x: 4366, z: 2004 }, 0.04);
  await arrive({ x: 4325, z: 2006 }, { x: 4324, z: 2017 }, ready, true);
  await look('small', { x: 4324, z: 2017 }, 0.23);
  await page.keyboard.press('l');
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('select[aria-label="Street lighting"]').inputValue(), 'dusk');
  await shot('dusk');
  await arrive({ x: 4348, z: 2029 }, { x: 4346, z: 2022 }, ready);
  await look('rear', { x: 4346, z: 2022 }, 0.39);
  await overhead({ x: 4326, z: 2018 }, 91);
});
