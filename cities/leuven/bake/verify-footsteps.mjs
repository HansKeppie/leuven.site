import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { playerViews } from './playerViews.mjs';

// Inspect the browser's real buffer starts, including their duration after
// detuning. Leave the walking routes, sound graph and playback untouched.
await playerViews('footsteps', async ({ enter, out }) => {
  const page = await enter('975,-158.3,0.25');
  await page.evaluate(() => {
    const links = new WeakMap(),
      connect = AudioNode.prototype.connect,
      start = AudioBufferSourceNode.prototype.start;
    const t = window.trial;
    t.steps = [];
    t.crowd = 0;
    t.sample = () => {
      t.crowd = Math.max(
        t.crowd,
        t.scene.children.filter(
          (c) => c.name === 'walking' && c.visible && c.position.distanceTo(t.player.position) < 13,
        ).length,
      );
    };
    AudioNode.prototype.connect = function (node, ...args) {
      links.set(this, node);
      return connect.call(this, node, ...args);
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      const gain = links.get(this),
        pan = links.get(gain);
      if (
        this.buffer?.sampleRate === 24000 &&
        gain instanceof GainNode &&
        (pan instanceof PannerNode || pan instanceof StereoPannerNode)
      ) {
        t.ctx = this.context;
        t.steps.push({
          time: this.context.currentTime,
          volume: gain.gain.value,
          local: pan instanceof StereoPannerNode,
          duration: this.buffer.duration / this.playbackRate.value,
        });
      }
      return start.apply(this, args);
    };
  });
  const steps = () => page.evaluate(() => window.trial.steps.splice(0));
  const walk = async (ms) => {
    await page.keyboard.down('w');
    await page.waitForTimeout(ms);
    await page.keyboard.up('w');
  };
  await page.waitForTimeout(6000);
  await walk(2800);
  const contacts = await steps(),
    crowd = await page.evaluate(() => window.trial.crowd);
  const others = contacts.filter((c) => !c.local),
    own = contacts.filter((c) => c.local);
  const concurrent = Math.max(
    ...others.map(({ time }) => others.filter((c) => c.time <= time && time < c.time + c.duration).length),
  );
  const gap = Math.min(...others.slice(1).map((c, i) => c.time - others[i].time));
  const peak = Math.max(...others.map((c) => c.volume));
  console.log({ crowd, walkers: others.length, own: own.length, concurrent, gap, peak, player: own[0]?.volume });
  await writeFile(join(out, 'contacts.json'), JSON.stringify(contacts));
  assert.ok(crowd >= 3 && own.length >= 6 && others.length > 1);
  assert.ok(peak < 0.5 && concurrent <= 2 && gap >= 0.2);
  assert.ok(own.some((c) => c.volume > 0.81));
  await page.keyboard.press('h');
  const settings = page.locator('.roam-options > summary');
  await settings.click();
  await page.locator('.street-audio > summary').click();
  const level = async (name, value) => page.getByLabel(name + ' volume').fill(String(value));
  await level('Ambience', 0);
  await settings.click();
  await steps();
  await walk(1600);
  const dry = await steps();
  assert.ok(dry.length >= 3 && dry.every((c) => c.local));
  await settings.click();
  await level('Ambience', 45);
  await level('Effects', 0);
  await settings.click();
  await steps();
  await walk(1100);
  await page.waitForFunction(() => window.trial.steps.length >= 1, null, { timeout: 10000 });
  assert.ok((await steps()).every((c) => !c.local));
  await settings.click();
  await level('Effects', 80);
  await page.getByLabel('Mute all').check();
  await settings.click();
  await steps();
  await walk(1200);
  assert.deepEqual(await steps(), []);
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await page.waitForFunction(() => window.trial.ctx.state === 'closed');
  console.log('Both volume controls, mute and leaving the street passed');
});
