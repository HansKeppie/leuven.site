import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { checkLanterns, checkHandoff } from './checkLanterns.mjs';
import { streetWalk } from './streetWalk.mjs';
import { playableGrid } from '../tests/playableGrid.ts';
import { walkingRoute } from '../../../web/src/game/walkingRoute.ts';
import { noor } from '../../../web/src/game/friesDelivery.ts';
import { deWerf } from '../../../shared/werf.ts';
import { chipShop } from '../../../shared/pepas.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const grid = playableGrid();
const lights = process.env.LANTERNS === '1';
const answer = process.env.WAVE_BACK === '1';

await streetWalk('Fries delivery', async ({ page, arrive, walk, aim, shot, position, syncAim }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  const button = (name) => page.getByRole('button', { name, exact: true });
  const badge = page.locator('.fries-heat');
  const marker = page.locator('.roam-marker');
  const menu = page.locator('#fries-title');
  const weather = page.getByLabel('Weather', { exact: true });
  const take = button('Deliver fries (G)');
  const steam = () => page.locator('.fries-steam').evaluate((e) => +e.style.opacity);
  const cdp = await page.context().newCDPSession(page);
  async function tap(name) {
    const item = button(name);
    await item.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await item.boundingBox();
    assert.ok(x >= 0 && x + width <= 375 && y >= 0 && y + height <= 760, name);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  async function collect() {
    await take.waitFor();
    await page.keyboard.press('g');
    await button('Pick up fries').click();
    await badge.waitFor();
    await marker.filter({ hasText: 'Fries for Noor' }).waitFor();
  }
  try {
    await arrive(chipShop.approach, chipShop.entry, undefined, true);
    await page.keyboard.press('h');
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await weather.selectOption('rain', { force: true });
    await button('Enter Pepas (E)').waitFor();
    await page.keyboard.press('e');
    await collect();
    await shot('counter');
    await button('End delivery').click();
    await badge.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => !window.scene.getObjectByName('Noor'));
    await collect();
    await page.keyboard.press('e');
    await marker.filter({ hasText: /m on foot/ }).waitFor();
    await badge.filter({ hasText: 'Heat in rain' }).waitFor();
    await syncAim();
    const full = await steam();
    await walk({ x: 1, z: 306 });
    const wet = await steam();
    assert.ok(wet < full && wet > 0);
    await shot('wet-detour');
    await button('End delivery').click();
    await marker.waitFor({ state: 'hidden' });
    await walk(chipShop.approach);
    await weather.selectOption('clear', { force: true });
    await page.keyboard.press('e');
    await collect();
    await page.keyboard.press('e');
    await marker.filter({ hasText: /m on foot/ }).waitFor();
    await syncAim();
    const route = walkingRoute(grid, await position(), noor);
    let next = route.next();
    while (!next.done) next = route.next();
    assert.ok(next.value);
    await page.keyboard.down('Shift');
    try {
      for (const point of next.value.slice(1)) {
        if (Math.hypot(point.x - noor.x, point.z - noor.z) < 2) break;
        await walk(point);
      }
    } finally {
      await page.keyboard.up('Shift');
    }
    await aim(noor, -0.055);
    await page.waitForFunction(() => window.scene.getObjectByName('Noor')?.visible);
    assert.match(await badge.textContent(), /^Heat [0-9]+%$/);
    const dry = await steam();
    assert.ok(dry < 0.9 && dry > 0.5);
    await shot('friend');
    if (lights) await checkLanterns(page,shot);
    await page.evaluate((trackFeet) => {
      const root = window.scene.getObjectByName('Noor');
      const shoes = trackFeet && root.getObjectByName('CanvasCourtShoes');
      const arm = root.getObjectByName('armloR');
      const { e } = window.lb;
      const draw = e.post.render;
      const pt = root.position.clone();
      const poses = (window.greeting = []);
      window.greetingShots = {};
      const start = root.position.clone();
      e.post.render = function (...args) {
        const startCalls = e.r.info.render.calls;
        const result = draw.apply(this, args);
        const point = arm.localToWorld(pt.set(0.03943, 0.58793, 0.01044));
        root.worldToLocal(point);
        const cone = root.getObjectByName('Noor’s fries');
        const step = root.position.distanceTo(start);
        const gap = cone?.visible ? point.distanceTo(cone.position) : undefined;
        const height = point.y;
        const soles = shoes && [2995, 1170].map((i) => {
          const p = shoes.localToWorld(shoes.getVertexPosition(i, root.position.clone()));
          return [p.x, p.y - root.position.y, p.z];
        });
        poses.push({ height, step, gap, depth: point.z, soles });
        const caught = gap !== undefined && gap < 0.065;
        const name = caught
          ? 'cone'
          : gap !== undefined && gap < 0.75
            ? 'passing'
            : height > 1.47
              ? 'wave'
              : step > 0.375
                ? 'step'
                : null;
        if (name && !window.greetingShots[name]) window.greetingShots[name] = e.canvas.toDataURL('image/jpeg', 0.91);
        if (poses.length > 1400 || caught) e.post.render = draw;
        if (caught && window.spill) {
          window.lampHandoff = window.spill({args,calls:e.r.info.render.calls-startCalls,names:['shirt','RunnerPortrait1','Noor’s fries']});
        }
        return result;
      };
    }, process.env.FEET === '1');
    async function waveBack(touch) {
      const offer = button('Wave back (G)');
      await page.keyboard.down('w');
      try {
        await offer.waitFor({ timeout: 6000 });
      } finally {
        await page.keyboard.up('w');
      }
      await shot(touch ? 'phone-offer' : 'offer');
      if (touch) await tap('Wave back (G)');
      else await page.keyboard.press('g');
      await offer.waitFor({ state: 'hidden', timeout: 1000 });
      await badge.filter({ hasText: 'Meet under the awning' }).waitFor({ timeout: 1500 });
      await page.waitForTimeout(540);
      await shot(touch ? 'phone-reply' : 'reply');
      const wrist = await page.evaluate(() => {
        if (!window.scene.getObjectByName('Toss Hands')?.visible) return;
        const hand = window.scene.getObjectByName('Local player').getObjectByName('ikhandR');
        return hand.getWorldPosition(hand.position.clone()).project(window.cam).toArray();
      });
      console.log('Projected wrist', wrist);
      assert.ok(wrist && Math.abs(wrist[0]) < .79 && Math.abs(wrist[1]) < .79);
      if (!touch) {
        await page.waitForTimeout(1090);
        await shot('point');
        const hand = await page.evaluate(() => {
          const root = window.scene.getObjectByName('Noor');
          const arm = root.getObjectByName('armloR');
          const p = arm.localToWorld(root.position.clone().set(.03943,.58793,.01044));
          return p.sub(root.position).toArray();
        });
        console.log('Pointing hand', hand);
        assert.ok(hand[1] > 1.18 && hand[1] < 1.42 && Math.hypot(hand[0],hand[2]) > .5);
      }
    }
    if (answer) await waveBack(false);
    await page.keyboard.down('w');
    try {
      await menu.filter({ hasText: 'Still piping hot!' }).waitFor({ timeout: 15000 });
    } finally {
      await page.keyboard.up('w');
    }
    await shot('arrival');
    if (lights) await checkHandoff(page);
    const { poses, images } = await page.evaluate(() => ({ poses: window.greeting, images: window.greetingShots }));
    for (const [name, url] of Object.entries(images))
      await writeFile((process.argv[3] ?? '/tmp') + '/' + name + '.jpg', Buffer.from(url.split(',')[1], 'base64'));
    if (process.env.FEET === '1') {
      const walking = poses.filter(({ step }) => step > 0.01 && step < 0.49);
      const peaks = [0, 1].map((i) => Math.max(...walking.map((p) => p.soles[i][1])));
      const planted = walking.slice(1).filter(({ soles }, k) =>
        soles.some(([x, y, z], i) => {
          const previous = walking[k].soles[i];
          return y < 0.02 && Math.hypot(x - previous[0], z - previous[2]) < 0.001;
        }),
      );
      console.log('Foot heights and stationary contacts', peaks, planted.length, walking.length);
      assert.ok(Math.min(...peaks) > 0.035 && planted.length >= walking.length * 0.65);
    }
    const highest = Math.max(...poses.map((p) => p.height));
    const covered = Math.max(...poses.map((p) => p.step));
    const handoff = poses.filter((p) => p.gap !== undefined);
    assert.ok(handoff.length >= 4 && handoff[0].gap > 0.7);
    const receive = handoff.at(-1);
    console.log('Wave, distance, handoff', poses.length, highest, covered, receive);
    assert.ok(highest > 1.47);
    assert.ok(covered > 0.45 && covered < 0.56);
    assert.ok(receive?.gap < 0.065 && receive.depth > 0.29);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.setViewportSize({ width: 375, height: 760 });
    await tap('Back to Pepas');
    await tap('Enter Pepas (E)');
    await take.waitFor();
    const pad = await page.locator('.street-pad').boundingBox();
    const actions = await page.locator('.roam-interact').boundingBox();
    assert.ok(pad.y + pad.height < actions.y);
    await shot('phone-counter');
    await tap('Deliver fries (G)');
    await shot('phone-ticket');
    await tap('No timer');
    await tap('Back to Naamsestraat (E)');
    await marker.filter({ hasText: /m on foot/ }).waitFor();
    await badge.filter({ hasText: 'No timer' }).waitFor();
    await shot('phone');
    assert.equal(await steam(), 1);
    if (answer) {
      await syncAim();
      await page.keyboard.down('Shift');
      try {
        for (const point of next.value.slice(1)) {
          if (Math.hypot(point.x - noor.x, point.z - noor.z) < 2) break;
          await walk(point);
        }
      } finally {
        await page.keyboard.up('Shift');
      }
      await aim(noor, -0.055);
      await waveBack(true);
      await badge.filter({ hasText: 'No timer' }).waitFor();
    }
    await tap('End delivery');
    await marker.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => !window.scene.getObjectByName('Noor'));
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.shopfronts.v1']]), [
      '["Boekarest"]',
      '["acco"]',
    ]);
    if (lights) {
      await page.setViewportSize({ width: 1100, height: 720 });
      await arrive(deWerf.approach, deWerf.entry, undefined, true);
      await walk(deWerf.point(0,-1.88));
      await aim(deWerf.point(1.34,.1),-.14);
      await checkLanterns(page,shot,true);
    }
    console.log('Rain detour, cancel, hot delivery and untimed touch retry passed', { full, wet, dry });
  } catch (error) {
    await shot('error');
    throw error;
  }
});
