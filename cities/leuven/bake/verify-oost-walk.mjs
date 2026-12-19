import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { playableGrid } from '../tests/playableGrid.ts';
import { walkingRoute } from '../../../web/src/game/walkingRoute.ts';
import { oostStops, oostStart, visitorEstate } from '../../../web/src/game/oostWalk.ts';

function listen() {
  const connect = AudioNode.prototype.connect;
  window.keysHeard = [];
  AudioNode.prototype.connect = function (node, ...rest) {
    if (
      this instanceof PannerNode &&
      this.context instanceof AudioContext &&
      this.refDistance === 5 &&
      this.rolloffFactor === 1.1
    )
      window.keysHeard.push(this);
    return connect.call(this, node, ...rest);
  };
  localStorage.setItem('leuven.street.audio.v1', JSON.stringify({ effects: 0.6, muted: innerWidth < 400 }));
}

async function acoustics() {
  const [real] = window.keysHeard;
  const levels = [];
  for (const distance of [5, 35]) {
    const ctx = new OfflineAudioContext(2, 8192, 44100);
    const pan = ctx.createPanner();
    pan.panningModel = real.panningModel;
    pan.distanceModel = real.distanceModel;
    pan.refDistance = real.refDistance;
    pan.rolloffFactor = real.rolloffFactor;
    pan.positionZ.value = -distance;
    const tone = ctx.createOscillator();
    tone.frequency.value = 1160;
    tone.connect(pan).connect(ctx.destination);
    tone.start();
    const data = (await ctx.startRendering()).getChannelData(0);
    levels.push(Math.sqrt(data.reduce((s, n) => s + n * n, 0) / data.length));
  }
  return { levels, x: real.positionX.value, z: real.positionZ.value, n: window.keysHeard.length };
}
await lightingWalk(
  'Walk back to Oost',
  async ({ page, arrive, walk, shot, aim, syncAim, position, phone, select }) => {
    const grid = playableGrid();
    const button = (name) => page.getByRole('button', { name, exact: true });
    const panel = page.locator('.oost-walk');
    await page.addInitScript(listen);
    const facing = oostStops(false)[0];
    const cdp = await page.context().newCDPSession(page);
    async function tap(control) {
      await control.waitFor({ timeout: 4000 });
      await control.scrollIntoViewIfNeeded();
      const b = await control.boundingBox();
      assert.ok(b && b.x >= 0 && b.x + b.width <= 321);
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    async function start(touch = false) {
      const push = async (b) => (touch ? tap(b) : b.click());
      await push(button('Explore'));
      await page.getByRole('searchbox').fill('oost');
      await push(button('Lost car at Oost'));
      await panel.waitFor({ timeout: 5000 });
      await button('Direct (K)').waitFor({ timeout: 2500 });
      await shot(touch ? 'choice-phone' : 'choice');
    }
    await arrive(oostStart, facing);
    await page.keyboard.press('h');
    await select('Travel motion', 'full');
    await start();
    await page.keyboard.press('k');
    await page.locator('.roam-marker').filter({ hasText: 'on foot' }).waitFor({ timeout: 7000 });
    await page.keyboard.press('j');
    await panel.filter({ hasText: /East|North|South/ }).waitFor({ timeout: 2500 });
    await shot('bearing');
    await button('Show line (J)').click();
    await page.keyboard.press('k');
    await page.keyboard.press('k');
    await page.waitForFunction(() => window.keysHeard.length > 0, null, { timeout: 3500 });
    const sound = await page.evaluate(acoustics);
    console.log('sound', sound);
    assert.equal(sound.n, 1);
    assert.ok(Math.hypot(visitorEstate.x - sound.x, visitorEstate.z - sound.z) < 0.1);
    assert.ok(sound.levels[1] / sound.levels[0] > 0.12 && sound.levels[1] / sound.levels[0] < 0.14);
    await shot('street');
    await page.keyboard.press('h');
    await syncAim();
    for (const target of oostStops(false)) {
      const it = walkingRoute(grid, await position(), target);
      let r = it.next();
      while (!r.done) r = it.next();
      assert.ok(r.value, target.name);
      for (const p of r.value.slice(1)) {
        const here = await position();
        const run = Math.hypot(here.x - p.x, here.z - p.z) > 6;
        if (run) await page.keyboard.down('Shift');
        try {
          await walk(p);
        } finally {
          await page.keyboard.up('Shift');
        }
      }
      console.log(target.name, await panel.textContent());
    }
    await aim(visitorEstate, -0.26);
    await page.keyboard.press('h');
    await button('Open passenger door (E)').waitFor({ timeout: 4500 });
    await page.keyboard.press('k');
    await page.waitForFunction(
      () => window.scene.getObjectByName('Oost estate').getObjectByName('Estate indicators').material.opacity > 0.63,
      null,
      { timeout: 3000 },
    );
    await shot('at-car');
    await page.keyboard.press('e');
    await panel.filter({ hasText: '✓ Found the green estate' }).waitFor({ timeout: 3500 });
    await shot('door');
    const angle = await page.evaluate(() => window.scene.getObjectByName('Passenger door').rotation.y);
    assert.ok(angle > 1);
    await button('Done').click();
    const gone = () =>
      page.waitForFunction(() => !window.scene.getObjectByName('Oost estate'), null, { timeout: 2200 });
    await gone();
    await phone(oostStart, facing);
    await start(true);
    await tap(button('Bike racks (J)'));
    await tap(button('Bearing (J)'));
    await tap(button('Key (K)'));
    await shot('quiet');
    const quiet = await page.evaluate(() => [
      window.keysHeard.length,
      window.scene.getObjectByName('Oost estate').getObjectByName('Estate indicators').visible,
    ]);
    assert.deepEqual(quiet, [0, false]);
    await tap(button('Cancel'));
    await gone();
    console.log('right door', angle, 'quiet', quiet);
  },
);
