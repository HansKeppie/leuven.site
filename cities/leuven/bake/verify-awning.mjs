import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { mediterranee, frontPoint } from '../../../shared/fittedFronts.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Méditerranée canopy', async ({ page, arrive, walk, look, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', socket => socket.close());
  }
  const at = (u, d) => frontPoint(mediterranee, u, d);
  await arrive(at(0, 4), at(0, 0), () => window.scene.getObjectByName('Mediterranee_Canopy'));
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const weather = page.getByLabel('Weather', { exact: true });
  const motion = page.getByLabel('Travel motion');
  const select = (item, value) => item.selectOption(value, { force: true });

  const sample = () => page.evaluate(() => {
    const mesh = window.scene.getObjectByName('Méditerranée · canopy drips');
    return {
      visible: mesh.visible, height: window.lb.U.uAwningFloor.value, x: mesh.position.x,
      drops: Array.from({ length: mesh.count }, (_, i) => mesh.instanceMatrix.array[i*16+13]),
    };
  });
  const uploads = (frames) => page.evaluate(async frames => {
    const data = window.scene.getObjectByName('Méditerranée · canopy drips').instanceMatrix;
    const before = data.version;
    for (let i=0; i<frames; i++) await new Promise(resolve => requestAnimationFrame(resolve));
    return data.version - before;
  }, frames);
  const measure = process.argv.includes('--buffers');
  await select(motion, 'full');
  await select(weather, 'clear');
  await page.waitForFunction(() => window.lb.U.uShower.value < .01);
  assert.equal((await sample()).visible, false);
  await look('dry', at(0,0), .12);
  await select(weather, 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > .97);
  const a = await sample();
  assert.ok(a.visible && a.height > 0 && Math.abs(a.x-mediterranee.x) < .001);
  assert.equal(a.drops.length, 12);
  assert.ok(a.drops.some(y => y < 2.25) && a.drops.some(y => y > 2.28));
  if (measure) {
    const moving = await uploads(30);
    console.log('Changes in 30 moving frames', moving);
    assert.ok(moving > 20);
  }
  await look('rain', at(0,0), .12);
  assert.notDeepEqual((await sample()).drops, a.drops);
  await walk(at(-2.2, 2.6));
  await look('left', at(-.8, 1.36), .28);
  await walk(at(2.2, 2.6));
  await look('right', at(.8, 1.36), .28);
  await select(motion, 'reduced');
  await page.waitForTimeout(500);
  const beads = await sample();
  assert.ok(beads.drops.every(y => Math.abs(y-2.284)<.001));
  if (measure) {
    await page.waitForFunction(() => window.lb.U.uShower.value > .9999);
    const steady = await uploads(120);
    console.log('Changes in 120 reduced-motion frames', steady);
    if (!process.argv.includes('--baseline')) assert.equal(steady, 0);
  }
  await look('beads', at(.9, 1.36), .28);
  assert.deepEqual((await sample()).drops, beads.drops);
  await select(weather, 'clear');
  await page.waitForFunction(() => window.lb.U.uShower.value < .01);
  assert.equal((await sample()).visible, false);
  await arrive(at(0,4), at(0,0), () => window.scene.getObjectByName('Mediterranee_Canopy'), true);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.keyboard.press('h');
  await page.waitForSelector('.street-pad');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
  const { x, y, width, height } = await page.locator('.roam-options > summary').boundingBox();
  async function settings() {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await settings();
  await weather.selectOption('rain');
  await settings();
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.98);
  assert.equal(await motion.inputValue(), 'reduced');
  assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
  assert.ok((await sample()).drops.every(y => Math.abs(y-2.284)<.001));
  await shot('touch');
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.getByRole('searchbox').fill('Grote Markt');
  await page.getByRole('button', { name: 'Grote Markt', exact: true }).click();
  await page.waitForFunction(() => window.lb.U.uAwningFloor.value === -100);
  assert.equal((await sample()).visible, false);
  console.log('Both approaches, twelve beads, motion, weather, saved progress and departure passed');
});
