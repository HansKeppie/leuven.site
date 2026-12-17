import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/market-bag'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, hasTouch: true });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const button = name => page.getByRole('button', { name, exact: true });
const panel = page.locator('.market-bag[open]');
const shot = name => page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });
async function play(dutch) {
  const name = dutch ? 'phone' : 'desktop';
  const press = async text => dutch ? button(text).tap() : button(text).click();
  await press(dutch ? 'Verken' : 'Explore');
  await page.getByRole('searchbox').fill('Méditerranée');
  await press(dutch ? 'Vul je boodschappentas' : 'Fill your shopping bag');
  await panel.locator('.fruit-crates:visible').waitFor();
  await shot(name + '-list');
  const colours = await panel.locator('canvas').evaluateAll(canvases => canvases.map(canvas => {
    const { data } = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
    const rgb = [0,0,0];
    for (let i=0; i<data.length; i+=4) for(let j=0;j<3;j++) rgb[j]+=data[i+j];
    return rgb.map(n=>Math.round(n*4/data.length));
  }));
  console.log(name, colours);
  assert.equal(new Set(colours.map(rgb=>rgb.join())).size,6);
  assert.ok(await panel.evaluate(el=>el.clientWidth>=el.scrollWidth));
  const buttons = panel.locator('.fruit-crates button');
  const names = await buttons.evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')));
  const items = async () => (await panel.locator('li').evaluateAll(els=>els.map(el=>el.lastChild.textContent)))
    .map(label=>names.indexOf(label)).sort();
  const pick = i => dutch ? buttons.nth(i).tap() : page.keyboard.press(String(i+1));
  const wanted = await items();
  assert.ok(wanted.length===3 && wanted[0]>=0);
  const extra = names.findIndex((_,i)=>!wanted.includes(i));
  await pick(extra);
  await panel.locator('button.extra').waitFor();
  await shot(name + '-extra');
  if (dutch) await press('Ongedaan maken');
  else await page.keyboard.press('Backspace');
  assert.equal(await panel.locator('[aria-pressed=true]').count(),0);
  for (const i of wanted) await pick(i);
  const replay = dutch ? 'Nieuw lijstje' : 'New list';
  await button(replay).waitFor();
  await shot(name + '-done');
  await press(replay);
  const next = await items();
  assert.notDeepEqual(next,wanted);
  if (dutch) {
    await page.setViewportSize({width:760,height:375});
    await shot('landscape');
    assert.ok(await panel.evaluate(el=>el.clientWidth>=el.scrollWidth));
  }
  for (const i of next) await pick(i);
  await button(replay).waitFor();
  await press(dutch ? 'Terug naar de straat' : 'Back to street');
  await panel.waitFor({state:'hidden'});
  await page.waitForTimeout(300);
  await shot(name + '-street');
}
try {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', socket => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    if (sessionStorage.getItem('savedVisit')) return;
    sessionStorage.setItem('savedVisit','1');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', window.name === 'small' ? '"mini"' : '"medium"');
  });
  await page.goto(origin + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
  await play(false);
  if (process.env.REVISION) assert.equal(await page.evaluate(()=>window.lb.revision),process.env.REVISION);
  await page.setViewportSize({ width: 375, height: 760 });
  await page.evaluate(() => { window.name = 'small'; });
  await page.goto(origin + '/?roam=779.22,185.73,0.8793', { waitUntil: 'domcontentloaded' });
  const settings = page.locator('.roam-options > summary');
  await settings.tap();
  await page.getByLabel('Language / Taal').selectOption('nl');
  await settings.tap();
  await play(true);
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.shopfronts.v1']]),
    ['["Boekarest"]', '["acco"]']);
  assert.deepEqual(errors, []);
  console.log('Two lists, six distinct crate photos, undo, keyboard, touch and saved progress passed');
} catch (error) {
  await shot('error');
  console.error(errors);
  throw error;
} finally {
  await browser.close();
}
