import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';

await playerViews('backpack', async ({ enter, position, views }) => {
  const [rider, witness] = await Promise.all([enter('419,122,1.82', true), enter('411,126,-1.15', true)]);
  await rider.waitForFunction(() => Number(document.querySelector('.roam-presence')?.dataset.player) > 0);
  const id = await rider.locator('.roam-presence').getAttribute('data-player');
  await witness.waitForFunction((id) => window.trial.scene.getObjectByName('Player ' + id)?.getObjectByName('bag'), id);
  await witness.evaluate((id) => {
    const t = window.trial;
    t.peer = t.scene.getObjectByName('Player ' + id);
    t.packOnPeer = t.peer.getObjectByName('bag');
    t.peerBoard = t.scene.getObjectByName('Board ' + id);
    t.missing = 0;
    t.sample = () => {
      const bag = t.peer.getObjectByName('bag');
      if (!t.peer.visible || !bag?.visible || bag !== t.packOnPeer || bag.parent.name !== 'torso') t.missing++;
    };
  }, id);
  const board = async (riding) => {
    await rider.keyboard.press('b');
    await Promise.all([
      rider.waitForFunction(
        (on) => window.trial.board.visible === on && window.trial.board.getObjectByName('Deck'),
        riding,
      ),
      witness.waitForFunction((on) => window.trial.peerBoard.visible === on, riding),
    ]);
    await rider.waitForTimeout(330);
  };
  await rider.keyboard.down('w');
  await rider.waitForTimeout(500);
  await views(rider, 'walk');
  await rider.keyboard.up('w');
  await board(true);
  await views(rider, 'mount');
  const [x] = await position(rider);
  await rider.keyboard.down('w');
  try {
    await rider.waitForFunction((x) => window.trial.player.position.x < x - 2.2, x);
    await views(rider, 'riding');
  } finally {
    await rider.keyboard.up('w');
  }
  await rider.waitForTimeout(950);
  const distance = x - (await position(rider))[0];
  assert.ok(distance > 2);
  await views(rider, 'brake');
  await board(false);
  await views(rider, 'off');
  await board(true);
  await views(rider, 'again');
  const stats = await rider.evaluate(() => ({ frames: window.trial.frames, detached: window.trial.detached }));
  const missing = await witness.evaluate(() => window.trial.missing);
  console.log({ distance, ...stats, missing });
  assert.equal(stats.detached, 0);
  assert.equal(missing, 0);
});
