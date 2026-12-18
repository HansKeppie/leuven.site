import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-languages'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1290, height: 850 } });
  page.setDefaultTimeout(18000);
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    if (!localStorage.getItem('leuven.visited')) {
      localStorage.setItem('leuven.visited', '["Oude Markt","Grote Markt"]');
      localStorage.setItem('leuven.stamps', '["Boekarest"]');
      localStorage.setItem('leuven.keyboard.layout', 'azerty');
    }
  });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 87 });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const status = (text) => page.locator('.street-head span').first().filter({ hasText: text }).waitFor();
  const dialog = page.locator('dialog.roam-guide');
  const switchTo = async (language) => {
    const settings = page.locator('.roam-options > summary');
    await settings.click();
    await page.getByLabel('Language / Taal').selectOption(language);
    await settings.click();
    assert.equal(await page.locator('.street-ui').getAttribute('lang'), language);
  };
  const saved = () =>
    page.evaluate(() => ['visited', 'stamps', 'keyboard.layout'].map((k) => localStorage.getItem('leuven.' + k)));
  const pos = () =>
    page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      return { x, z };
    });
  try {
    await page.goto(base + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
    await page.locator('.explore:enabled').waitFor();
    await status('Free roam');
    const start = await pos(),
      prior = await saved();
    await switchTo('nl');
    await status('Vrij verkennen');
    assert.deepEqual(await pos(), start);
    assert.deepEqual(await saved(), prior);
    assert.match(await page.locator('.street-help').textContent(), /ZQSD bewegen/);
    await button('Verken').click();
    const destinations = await dialog.locator('.roam-places button:visible').count();
    assert.ok(destinations >= 39);
    assert.ok((await dialog.innerText()).includes(`2 van ${destinations} bezocht`));
    assert.match(await dialog.innerText(), /Speel orgel · Sint-Michielskerk/);
    assert.equal(await dialog.locator('.bus-matches').getAttribute('aria-label'), 'Gevonden bussen');
    await page.getByLabel('Zoek in Leuven').fill('paraglide');
    await button('Paragliden').waitFor();
    await page.getByLabel('Zoek in Leuven').fill('vliegen');
    await button('Paragliden').waitFor();
    await page.getByLabel('Zoek in Leuven').fill('');
    await button('Winkels').click();
    await button('Boekarest').waitFor();
    assert.match(await dialog.innerText(), /1 \/ 7 stempels/);
    await button('Plekken').click();
    await page.getByLabel('Hoe wil je op verkenning?').selectOption('mark');
    await button('Sint-Michielskerk').click();
    await page.locator('.roam-marker').filter({ hasText: 'te voet' }).waitFor();
    assert.deepEqual(await pos(), start);
    await shot('mark');
    await switchTo('en');
    await status('Free roam');
    await page.locator('.roam-marker').filter({ hasText: 'on foot' }).waitFor();
    await button('Explore').click();
    await button('Clear marker · Sint-Michielskerk').click();
    await button('Ride a bike here').click();
    await status('Cycling');
    await switchTo('nl');
    await status('Fietsen');
    await button('Afstappen').click();
    await status('Vrij verkennen');
    assert.deepEqual(await saved(), prior);
    await button('Verken').click();
    await page.locator('.bus-planner summary').click();
    await page.getByLabel('Waar stap je uit?').fill('Sint-Michielskerk');
    await page.getByLabel('Opstaphalte').selectOption({ label: 'Rector De Somerplein perron C' });
    assert.match(await dialog.locator('.bus-results').first().innerText(), /^\d+ rit(ten)?$/);
    await shot('planner');
    await button('Stap hier op').click();
    await status('Halte Rector De Somerplein');
    await button('Volgende halte (W)').click();
    await status('Halte Sint-Michielskerk');
    await switchTo('en');
    await status('At Sint-Michielskerk');
    await button('Get off (E)').click();
    await status('Free roam');
    await button('Explore').click();
    const planner = dialog.locator('.bus-planner');
    if (!(await planner.evaluate((el) => el.open))) await planner.locator('summary').click();
    assert.match(await planner.locator('.bus-results').first().innerText(), /^\d+ journeys?$/);
    assert.equal(await planner.getByLabel('Destination stop').inputValue(), 'Sint-Michielskerk');
    assert.match(await planner.getByLabel('Boarding stop').inputValue(), /Rector De Somerplein/);
    if (await planner.locator('.bus-end').isVisible())
      assert.match(await planner.locator('.bus-end').innerText(), /Last playable stop/);
    await page.keyboard.press('Escape');
    if (await dialog.isVisible()) await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await switchTo('nl');
    await button('Verken').click();
    await button('Vlieg door zeven ringen').click();
    await status('Vlieg door de ringen');
    await button('Vrij vliegen (F)').click();
    await status('Paragliden');
    await shot('flight');
    await button('Terug naar het plein (E)').click();
    await page.setViewportSize({ width: 360, height: 740 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await status('Vrij verkennen');
    await button('Verken').click();
    await page.getByLabel('Zoek in Leuven').fill('boot');
    await button('Vaar met een boot op de Vaartkom').waitFor();
    await shot('mobile');
    assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await button('Vaar met een boot op de Vaartkom').click();
    await status('Elektrische boot');
    await button('Boot herstellen (F)').click();
    await button('Terug naar de kade (E)').click();
    await switchTo('en');
    await status('Free roam');
    const after = await saved();
    assert.ok(JSON.parse(prior[0]).every((v) => JSON.parse(after[0]).includes(v)));
    assert.deepEqual(after.slice(1), prior.slice(1));
    assert.deepEqual(errors, []);
    console.log('Saved', after);
  } catch (e) {
    console.error(
      'Errors',
      errors,
      await page
        .locator('.street-head')
        .innerText({ timeout: 1500 })
        .catch(() => ''),
    );
    await shot('error');
    throw e;
  }
} finally {
  await browser.close();
}
