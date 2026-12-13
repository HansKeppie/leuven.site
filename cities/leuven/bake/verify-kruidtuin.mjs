/** Follow garden paths with movement keys and use the journal on desktop and touch. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { beds, butterflyPath, gardenPoint, localGarden, orangerie, stops } from '../../../shared/kruidtuin.ts';
const [origin = 'http://localhost:5173', out = 'shots/flora/play'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
let p,
  touch = false;
const issues = [];
const button = (name) => p.getByRole('button', { name, exact: typeof name === 'string' });
const click = (name) => (touch ? button(name).tap() : button(name).click());
const press = (key) => p.keyboard.press(key);
const journal = () => p.locator('.field-journal[open]');
const recorded = () => p.evaluate(() => JSON.parse(localStorage.getItem('leuven.vlinders') || '[]'));
async function here() {
  const { x, z, heading } = await p.evaluate(() => {
    const { x, z } = window.lb.U.uTorch.value,
      aim = window.lb.U.uTorchDir.value;
    return { x, z, heading: Math.atan2(-aim.x, -aim.z) };
  });
  return { ...localGarden({ x, z }), x, z, heading };
}
async function snap(key) {
  await p.waitForTimeout(380);
  await p.screenshot({ path: join(out, key + '.jpg'), quality: 95 });
}
async function attach() {
  await p.locator('.street-head span:text("Free roam")').waitFor();
  await p.evaluate(() => {
    const post = window.lb.e.post,
      render = post.render;
    post.render = function (scene, ...args) {
      window.kruidtuin = scene;
      return render.call(this, scene, ...args);
    };
  });
  await p.waitForFunction(() => window.kruidtuin?.getObjectByName('Oranjerie') && window.lb.e.city.pending === 0);
}
async function open() {
  p = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1512, height: 928 },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: touch ? 'reduce' : 'no-preference',
  });
  p.setDefaultTimeout(45000);
  p.on('pageerror', (e) => issues.push(e.message));
  p.on('console', (m) => {
    if (/invalid operation|shader error|unavailable|could not load pedestrian/i.test(m.text())) issues.push(m.text());
  });
  p.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.includes('/game/')) issues.push(r.url());
  });
  await p.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  await p.goto(origin + '/?roam=-626,222,1.33', { waitUntil: 'domcontentloaded' });
  await attach();
}
async function start() {
  const saved = await recorded();
  const target = stops.find((entry) => !saved.includes(entry.nl)) ?? stops[0];
  await click('Explore');
  await click('Kruidtuin butterfly walk');
  await p.waitForFunction(({ x, z, yaw }) => {
    const pos = window.lb.U.uTorch.value,
      aim = window.lb.U.uTorchDir.value;
    return Math.hypot(pos.x - x, pos.z - z) < 0.1 && Math.cos(Math.atan2(-aim.x, -aim.z) - yaw) > 0.999;
  }, target.at);
  await button(/Spot butterfly|View Dagpauwoog/).waitFor();
}
async function countPlants() {
  return p.evaluate(() => [0, 1, 2].reduce((n, i) => n + window.kruidtuin.getObjectByName('Bloemen' + i).count, 0));
}
async function observe(i) {
  await button(/Spot butterfly/).waitFor();
  if (touch) await click(/Spot butterfly/);
  else await press('f');
  await journal().waitFor();
  assert.equal(await journal().locator('h2').textContent(), stops[i].nl);
  assert.deepEqual(
    await recorded(),
    stops.slice(0, i + 1).map((s) => s.nl),
  );
}
async function face(yaw) {
  let delta = yaw - (await here()).heading;
  delta = Math.atan2(Math.sin(delta), Math.cos(delta));
  if (Math.abs(delta) < 0.008) return;
  const x = delta > 0 ? 1230 : 260;
  await p.mouse.move(x, 397);
  await p.mouse.down();
  await p.mouse.move(x - delta / 0.004, 397);
  await p.mouse.up();
  await p.waitForFunction(
    (a) => {
      const dir = window.lb.U.uTorchDir.value;
      return Math.cos(Math.atan2(-dir.x, -dir.z) - a) > 0.9999;
    },
    yaw,
    { timeout: 2600 },
  );
}
async function move(to) {
  const a = await here();
  // The main avenue alone takes 8.57 s at walking speed. Leave room for
  // frames spent streaming the city on a first visit.
  const walkMs = (Math.hypot(a.x - to.x, a.z - to.z) / 2.45) * 1000;
  await face(Math.atan2(a.x - to.x, a.z - to.z));
  await p.keyboard.down('w');
  try {
    await p.waitForFunction(
      ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.26,
      to,
      { timeout: Math.ceil(walkMs * 1.5) + 3000 },
    );
  } finally {
    await p.keyboard.up('w');
  }
}
async function walk(i) {
  await click('Walk to next');
  await p.waitForFunction(() => window.kruidtuin.getObjectByName('Vlinderpad').visible);
  if (i === 0) await snap('route');
  for (const t of butterflyPath(i, i + 1).slice(1)) await move(t);
  await face(stops[i + 1].at.yaw);
  await button(/Spot butterfly/).waitFor();
  console.log('Walked to', stops[i + 1].spot);
}
async function gate() {
  await button(/Enter Kruidtuin/).waitFor();
  await snap('gate');
  if (touch) await click(/Enter Kruidtuin/);
  else await press('e');
  await button(/Visit Orangerie/).waitFor();
  await click(/Visit Orangerie/);
  await p.waitForFunction((x) => Math.abs(window.lb.U.uTorch.value.x - x) < 0.2, orangerie.x);
  await snap(touch ? 'portrait' : 'lawn');
  if (touch) return;
  await press('h');
  await snap('orangerie');
  await press('l');
  await snap('evening');
  await press('l');
  await snap('midnight');
  await press('l');
  await press('l');
  await press('h');
  assert.equal(await countPlants(), beds.length);
  await p.locator('.roam-options>summary').click();
  await p.getByLabel('Resolution').selectOption('mini');
  await p.waitForFunction(() => window.lb.e.post.w * window.lb.e.post.h < 630000);
  assert.equal(await countPlants(), beds.length);
  await p.getByLabel('Resolution').selectOption('medium');
  await p.locator('.roam-options>summary').click();
  await move(gardenPoint(0, 3.8));
  assert.ok((await here()).d < 4.2);
  console.log('Gate, main avenue and resolution passed with', beds.length, 'flower clusters.');
}
async function room(i) {
  const name = stops[i].spot,
    door = stops[i].u;
  await face(orangerie.yaw);
  await button(new RegExp('Enter ' + name)).waitFor();
  await snap(name + '-door');
  await p.keyboard.down('w');
  await button(/Back to garden/).waitFor({ timeout: 8000 });
  await p.waitForTimeout(1124);
  await p.keyboard.up('w');
  const pos = await here();
  assert.ok(pos.d > 5.99 && pos.d < 6.24, JSON.stringify(pos));
  await press('h');
  await snap(name);
  await press('h');
  await press('r');
  await press('r');
  await snap(name + '-rain');
  await press('r');
  await press('r');
  await press('p');
  await p.locator('.postcard-preview[open]').waitFor();
  assert.equal(await p.locator('.postcard-preview canvas').getAttribute('aria-label'), 'View of Kruidtuin · ' + name);
  await press('Escape');
  await p.keyboard.down('s');
  await button(new RegExp('Enter ' + name)).waitFor();
  await p.waitForTimeout(510);
  await p.keyboard.up('s');
  const outside = await here();
  assert.ok(outside.d > 9.15 && Math.abs(outside.u - door) < 0.56, JSON.stringify(outside));
  await press('e');
  await button(/Back to garden/).waitFor();
  await press('h');
  await snap(name + '-wide');
  await press('h');
  await press('e');
  await button(/Spot butterfly/).waitFor();
  await face(stops[i].at.yaw);
  console.log(name, 'walk-in, pond or planting boundary, postcard and both exits passed.');
}
try {
  await open();
  await gate();
  await start();
  await room(0);
  await snap('peacock');
  await observe(0);
  await snap('journal');
  await walk(0);
  await observe(1);
  await snap('brimstone');
  await walk(1);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await attach();
  await start();
  await room(2);
  await observe(2);
  await snap('admiral');
  await walk(2);
  await snap('pond');
  await move(gardenPoint(-42.53, 20.25));
  await click(/Take a seat/);
  await p.locator('.street-head span:text("Garden bench")').waitFor();
  await snap('bench');
  await click(/Stand up/);
  await p.locator('.street-head span:text("Free roam")').waitFor();
  await move(stops[3].at);
  await observe(3);
  await walk(3);
  await observe(4);
  await snap('complete');
  assert.match(await journal().locator('strong').innerText(), /complete/i);
  await click('Dagpauwoog');
  assert.equal(await journal().locator('h2').innerText(), 'Dagpauwoog');
  await press('Escape');
  await click('Explore');
  await click('Paraglide');
  await p.locator('.glide-rate').waitFor();
  await p.waitForFunction(() => !window.kruidtuin.getObjectByName('Kruidtuin').visible);
  assert.equal(await button(/Spot butterfly|Back to garden/).isVisible(), false);
  await p.close();
  touch = true;
  await open();
  await gate();
  await start();
  const wing = () => p.evaluate(() => window.kruidtuin.getObjectByName('Dagpauwoog').children[0].rotation.y);
  const atRest = await wing();
  await snap('touch-flower');
  assert.equal(await wing(), atRest);
  await click(/Enter Cactussen/);
  await snap('touch-cactus');
  await click(/Back to garden/);
  for (let i = 0; i < 5; i++) {
    await observe(i);
    if (i === 0) await snap('touch-journal');
    if (i === 2) {
      await p.setViewportSize({ width: 844, height: 390 });
      await snap('wide');
    }
    if (i !== 4) await click('Next butterfly');
  }
  await snap('wide-complete');
  await click('Close');
  await start();
  await click(/View Dagpauwoog/);
  await click('Next butterfly');
  await click(/View Citroenvlinder/);
  assert.equal(await journal().locator('h2').textContent(), stops[1].nl);
  assert.equal((await recorded()).length, 5);
  await click('Close');
  await click('Map');
  await p.waitForFunction(() => !window.lb.e.streetFrame && !location.search.includes('roam='));
  assert.deepEqual(issues, []);
  console.log('Butterfly journal, reload, visits, portrait, landscape, reduced motion and map exit passed.');
} catch (e) {
  console.log(issues, await here().catch(() => null));
  await snap('failure').catch(() => {});
  throw e;
} finally {
  await browser.close();
}
