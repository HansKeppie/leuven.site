import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

const origin = process.argv[2] ?? 'http://127.0.0.1:8787';
// Replay the published links, independent of how the parking table is ordered.
const stops = [
  ['grote-markt', '94.26742,75.98340,2.96706', 'cycling:-70000005:18'],
  ['oude-markt', '-79.47329,193.44713,0.34907', 'cycling:-70000005:21'],
  ['vismarkt', '-64.51010,-172.82030,0.69814', 'cycling:-70000006:24'],
  ['hogeschoolplein', '65.74230,273.89670,-1.24239', 'cycling:-70000006:27'],
];

await lightingWalk('Centre motorbikes', async ({ page, position, select, shot }) => {
  await page.addInitScript(() => {
    window.outputs = [];
    const Context = window.AudioContext;
    window.AudioContext = class extends Context {
      constructor(...args) {
        super(...args);
        window.outputs.push({ context: this, silent: args[0]?.sinkId?.type === 'none' });
      }
    };
  });
  async function checkSound() {
    await page.waitForFunction(() => window.outputs.some(({ context }) => context.state === 'running'));
    const output = await page.evaluate(() => {
      const [{ context, silent }] = window.outputs;
      return {
        count: window.outputs.length,
        silent,
        routed: 'setSinkId' in context && 'sinkId' in context,
        sink: context.sinkId,
      };
    });
    assert.equal(output.count, 1);
    if (output.routed) {
      assert.ok(output.silent);
      assert.equal(output.sink, '');
    }
  }
  const button = (name) => page.getByRole('button', { name, exact: true });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  async function centre(control) {
    await control.waitFor();
    const b = await control.boundingBox();
    assert.ok(b && b.x >= 0 && b.x + b.width <= 320 && b.y >= 0 && b.y + b.height <= 680);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 };
  }
  async function tap(control) {
    await touch('touchStart', await centre(control));
    await touch('touchEnd');
  }
  async function forward(phone, until) {
    if (phone) {
      const stick = await centre(page.locator('.street-pad'));
      await touch('touchStart', stick);
      await touch('touchMove', { ...stick, y: stick.y - 29 });
    } else await page.keyboard.down('w');
    try {
      await until();
    } finally {
      if (phone) await touch('touchEnd');
      else await page.keyboard.up('w');
    }
  }
  async function atApproach(roam) {
    const [x, z] = roam.split(',').map(Number);
    const start = await position();
    assert.ok(Math.hypot(start.x - x, start.z - z) < 0.02, 'Saved approach moved ' + roam);
  }
  async function visit(roam, view = '') {
    await page.goto(origin + '/?roam=' + roam + view, { waitUntil: 'domcontentloaded' });
    await page.locator('.street-head span:text("Free roam")').waitFor();
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await atApproach(roam);
  }
  // The original Bondgenotenlaan link still opens at its road motorcycle.
  await visit('930.608,-139.489,3.3988');
  await button('Ride motorcycle (E)').waitFor();
  await button('Explore').click();
  await page.getByRole('searchbox').fill('motorbike centrum');
  for (const name of [
    'Grote Markt · Road motorcycle',
    'Oude Markt · Road motorcycle',
    'Vismarkt · MX dirt bike',
    'Hogeschoolplein · MX dirt bike',
  ])
    await button(name).waitFor();
  await shot('explore');
  await button('Hogeschoolplein · MX dirt bike').click();
  await button('Ride MX (E)').waitFor();
  await atApproach(stops[3][1]);

  async function ride([name, roam, key], phone = false) {
    const mx = key.startsWith('cycling:-70000006:');
    const offer = button(mx ? 'Ride MX (E)' : 'Ride motorcycle (E)');
    const stopped = page.getByText((mx ? 'MX' : 'Motorcycle') + ' · 0 km/h', { exact: true });
    // On touch, approach on foot from the existing Grote Markt viewpoint.
    if (phone) await visit('95,73,2.92292', '&camera=third&pitch=-0.22&light=day&torch=off');
    else await visit(roam, '&camera=first&pitch=-0.44&light=day&torch=off');
    await select('Weather', 'clear');
    if (phone) {
      await page.waitForFunction(() => window.lb.e.city.pending === 0);
      assert.equal(await offer.isVisible(), false);
      await forward(true, () => offer.waitFor({ timeout: 6000 }));
    }
    await offer.waitFor();
    // Keep the actual parked mesh in view through pickup and dismount.
    // The headlamp position is offset while riding, so track the frame.
    await page.evaluate((key) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, ...args) {
        window.motor = scene.children.find((o) => o.userData.trafficId === key);
        post.render = draw;
        return draw.call(this, scene, ...args);
      };
    }, key);
    await page.waitForFunction(() => window.motor?.visible && window.lb.e.city.pending === 0);
    assert.equal(await page.evaluate(() => window.motor.name), mx ? 'MX dirt bike' : 'Road motorcycle');
    const frame = () =>
      page.evaluate(() => {
        const { x, z } = window.motor.position;
        return { x, z };
      });
    const start = await frame();
    const id = phone ? name + '-phone' : name;
    await shot(id);
    if (phone) await tap(offer);
    else await page.keyboard.press('e');
    await stopped.waitFor({ timeout: 10000 });
    await checkSound();
    assert.ok(await page.evaluate(() => window.motor.visible && window.motor.name === 'Taken motorcycle'));
    if (!phone) await page.keyboard.press('v');
    await shot(id + '-mounted');

    await forward(phone, () =>
      page.waitForFunction(
        ({ x, z }) => {
          const p = window.motor.position;
          return Math.hypot(p.x - x, p.z - z) > 2;
        },
        start,
        { timeout: 5000 },
      ),
    );
    if (phone) await tap(button('Brake'));
    else await page.keyboard.down('s');
    try {
      await stopped.waitFor({ timeout: 5000 });
    } finally {
      if (!phone) await page.keyboard.up('s');
    }
    const stop = await frame();
    if (phone) await tap(button('Dismount'));
    else await page.keyboard.press('c');
    await button('Remount motorcycle (C)').waitFor({ timeout: 6000 });
    await shot(id + '-parked');
    console.log(id, key, Math.hypot(start.x - stop.x, start.z - stop.z).toFixed(2), 'm, parked and ready to remount');
  }
  for (const stop of stops) await ride(stop);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 320, height: 680 });
  await page.evaluate(() => {
    window.name = 'small';
  });
  // A direct link allows a first tap without unlocking audio on the stick.
  await visit(stops[2][1], '&camera=first&pitch=-0.44&light=day&torch=off');
  await tap(button('Ride MX (E)'));
  await button('Dismount').waitFor();
  await checkSound();
  await ride(stops[0], true);
  assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
  await select('Language / Taal', 'nl');
  await tap(button('Verken'));
  await page.getByRole('searchbox').fill('motorfiets centrum');
  const vismarkt = button('Vismarkt · MX-crossmotor');
  await vismarkt.scrollIntoViewIfNeeded();
  await shot('explore-phone');
  await tap(vismarkt);
  await button('Rijd op de crossmotor (E)').waitFor();
  await atApproach(stops[2][1]);
  await shot('vismarkt-phone');
});
