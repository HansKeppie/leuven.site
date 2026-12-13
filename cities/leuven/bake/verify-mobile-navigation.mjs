// Run against a Leuven server with the baked map installed.
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const url = new URL(process.argv[2] ?? 'http://localhost:8787');
url.hash = '#-77,195,520,160,40';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const cdp = await page.context().newCDPSession(page);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
const tap = async point => { await touch('touchStart', point); await touch('touchEnd'); };
const box = async selector => {
  const rect = await page.locator(selector).boundingBox();
  assert.ok(rect, selector + ' should be visible');
  return rect;
};
const center = r => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('lb.met', 'true');
  });
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.locator('.boot').waitFor({ state: 'detached', timeout: 90000 });
  await page.locator('.drop-in').waitFor();
  const point = { x: 188, y: 430, id: 1 };
  await page.evaluate(() => {
    const app = window.lb.app, select = app.select.bind(app);
    window.selections = 0;
    app.select = (...args) => { window.selections++; return select(...args); };
  });
  await tap(point);
  await page.waitForFunction(() => window.selections === 1);
  // A pinch followed by a tap and a drag followed by a tap must stay on the map.
  const distanceBeforePinch = await page.evaluate(() => window.lb.e.rig.goal.dist);
  const second = { x: 245, y: 430, id: 2 };
  await touch('touchStart', point, second);
  await touch('touchMove', { ...point, x: 155 }, { ...second, x: 270 });
  await touch('touchEnd');
  assert.ok(await page.evaluate(() => window.lb.e.rig.goal.dist) < distanceBeforePinch);
  await tap(point);
  await delay(420);
  const positionBeforePan = await page.evaluate(() => ({...window.lb.e.rig.goal}));
  await touch('touchStart', point);
  await touch('touchMove', { ...point, y: 455 });
  await touch('touchEnd');
  await tap(point);
  await delay(420);
  assert.equal(new URL(page.url()).searchParams.has('roam'),false);
  const positionAfterPan = await page.evaluate(() => window.lb.e.rig.goal);
  assert.ok(Math.hypot(positionAfterPan.x-positionBeforePan.x, positionAfterPan.z-positionBeforePan.z) > 1);
  const selections = await page.evaluate(() => window.selections);
  await page.evaluate(() => {
    const canvas = document.querySelector('#city');
    canvas.addEventListener('pointerup', e => {
      const engine = window.lb.e, ray = engine.rig.ray(e.clientX, e.clientY);
      const spot = engine.city.pick(ray)?.point ?? engine.city.ground(ray);
      window.tappedSpot = [spot.x, spot.z].map(n => +n.toFixed(2));
    }, {capture:true});
  });
  await tap(point);
  await tap({ ...point, x: point.x + 3 });
  await page.locator('.street-active .street-pad').waitFor({timeout:60000});
  await page.waitForSelector('.street-head span:text("Free roam")');
  const coords = new URL(page.url()).searchParams.get('roam').split(',').map(Number);
  assert.deepEqual(coords.slice(0,2),await page.evaluate(()=>window.tappedSpot));
  assert.equal(await page.evaluate(() => window.selections), selections);
  for (const viewport of [{ width: 390, height: 844 }, { width: 740, height: 360 }]) {
    await page.setViewportSize(viewport);
    const base = await box('.street-pad');
    const origin = center(base);
    const thumb = center(await box('.stick-thumb'));
    assert.ok(Math.hypot(origin.x - thumb.x, origin.y - thumb.y) < 1);
    const forward = { ...center(await box('.stick-direction.up')), id: 1 };
    for (const selector of ['.street-pad','.roam-jump','.explore']) {
      const r = await box(selector);
      assert.ok(r.width >= 44 && r.height >= 44 && r.x >= 0 && r.y >= 0 && r.x+r.width <= viewport.width && r.y+r.height <= viewport.height);
      assert.ok(await page.locator(selector).evaluate(el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2));
      }), selector + ' receives touches');
    }
    await touch('touchStart', forward);
    await page.locator('.street-pad.sprinting').waitFor();
    await touch('touchCancel');
    await page.locator('.street-pad.sprinting').waitFor({state:'detached'});
    assert.deepEqual(center(await box('.stick-thumb')),thumb);
  }
  await page.getByRole('button', {name:'Map',exact:true}).tap();
  await page.locator('.street-ui').waitFor({state:'detached'});
  assert.equal(new URL(page.url()).searchParams.has('roam'),false);
  assert.deepEqual(errors, []);
  console.log('Passed map gestures, movement stick, cancellation and return to map in portrait and landscape.');
} finally { await browser.close(); }
