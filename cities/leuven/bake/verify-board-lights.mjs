import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
const local = new URL(origin).protocol !== 'https:';
process.env.LB_QUALITY = 'mini';
async function prepare(page) {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.walkTips.v1', 'seen');
  });
  if (local) return;
  await page.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
    return route.continue();
  });
  await page.context().routeWebSocket('**/*', socket => socket.close());
}

await playerViews('board-lights', async ({ enter, views, out }) => {
  const rider = await enter('413,140,1.82', local, prepare);
  if (process.env.REVISION) assert.equal(await rider.evaluate(() => window.lb.revision), process.env.REVISION);
  assert.equal(await rider.evaluate(() => window.lb.e.tier), 'mini');
  const witness = local && await enter('405,144,-1.15', true);
  if (witness) {
    await rider.waitForFunction(() => Number(document.querySelector('.roam-presence')?.dataset.player) > 0);
    const id = await rider.locator('.roam-presence').getAttribute('data-player');
    await witness.waitForFunction(id => window.trial.scene.getObjectByName('Board ' + id), id);
    await witness.evaluate(id => {
      window.trial.boardSeen = window.trial.scene.getObjectByName('Board ' + id);
    }, id);
  }
  await rider.keyboard.press('b');
  async function check(page, phase, peer = false) {
    await page.getByLabel('Street lighting').selectOption(phase, { force: true });
    await page.waitForFunction(({ peer, phase }) => {
      const t = window.trial, b = peer ? t.boardSeen : t.board;
      const front = b.getObjectByName('Headlight'), back = b.getObjectByName('Tail');
      const lamps = window.lb.U.uLamps.value;
      if (phase === 'day' ? lamps !== 0 : lamps < 0.6) return false;
      return b.visible && front && back && front.parent === b.getObjectByName('Deck').parent &&
        back.parent === front.parent && front.material.emissiveIntensity === lamps &&
        back.material.emissiveIntensity === lamps && front.material.emissive.b > 4 &&
        back.material.emissive.r > 3 && back.material.emissive.b < 0.1;
    }, { peer, phase });
    console.log(phase, peer ? 'second player' : 'rider');
  }
  await check(rider, 'day');
  await views(rider, 'day');
  await check(rider, 'dusk');
  await check(rider, 'night');
  if (witness) await check(witness, 'night', true);
  await views(rider, 'night');
  await rider.evaluate(() => {
    const t = window.trial;
    t.floor = t.board.position.y;
    t.bank = t.high = t.detachedLights = 0;
    t.sample = (_, board) => {
      const deck = board.getObjectByName('Deck').parent;
      t.high = Math.max(t.high, board.position.y - t.floor);
      t.bank = Math.max(t.bank, Math.abs(deck.rotation.z));
      for (const name of ['Tail', 'Headlight']) {
        const part = board.getObjectByName(name);
        if (!part.visible || part.parent !== deck || part.material.emissiveIntensity < 0.9) t.detachedLights++;
      }
    };
  });
  await rider.keyboard.down('w');
  try {
    await rider.waitForTimeout(780);
    await rider.keyboard.down('ArrowLeft');
    await rider.waitForFunction(() => window.trial.bank > 0.03, null, { timeout: 4000 });
    await rider.keyboard.up('ArrowLeft');
    await rider.keyboard.press('Space');
    await rider.waitForFunction(() => window.trial.high > 0.18, null, { timeout: 4000 });
    await views(rider, 'jump');
  } finally {
    await rider.keyboard.up('w');
    await rider.keyboard.up('ArrowLeft');
  }
  const motion = await rider.evaluate(() => {
    const t = window.trial;
    t.sample = undefined;
    return [t.bank, t.high, t.detachedLights];
  });
  console.log('Bank in radians, height in metres, detached lights', motion);
  assert.equal(motion[2], 0);
  await rider.waitForTimeout(950);
  const cdp = await rider.context().newCDPSession(rider);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await rider.setViewportSize({ width: 375, height: 760 });
  await rider.keyboard.press('h');
  await rider.screenshot({ path: out + '/phone.jpg' });
  const button = rider.getByRole('button', { name: 'Dismount', exact: true });
  const { x, y, width, height } = await button.boundingBox();
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await rider.waitForFunction(() => !window.trial.board.visible);
  if (witness) await witness.waitForFunction(() => !window.trial.boardSeen.visible);
  assert.equal(await rider.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
});
