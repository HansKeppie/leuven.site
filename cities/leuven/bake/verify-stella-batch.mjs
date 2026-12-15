import assert from 'node:assert/strict';
import { breweryArrival, localBrewery, visitorPoint as point } from '../../../shared/stella.ts';
import { streetWalk } from './streetWalk.mjs';

// Observe the actual Web Audio sources without changing playback.
function listen() {
  const sources = (window.exhibits = []);
  const start = AudioBufferSourceNode.prototype.start;
  const connect = AudioBufferSourceNode.prototype.connect;
  window.halls = [];
  AudioBufferSourceNode.prototype.connect = function (destination, ...args) {
    if (
      this.loop &&
      this.buffer?.sampleRate === 16000 &&
      this.buffer.length === 32000 &&
      destination instanceof GainNode
    ) {
      const hall = { gain: destination.gain, ended: false };
      window.halls.push(hall);
      this.addEventListener('ended', () => (hall.ended = true));
    }
    return connect.call(this, destination, ...args);
  };
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.loop && this.buffer?.sampleRate === 16000 && this.buffer.length === 48000) {
      const row = { ended: false, buffer: this.buffer, ctx: this.context };
      sources.push(row);
      this.addEventListener('ended', () => (row.ended = true));
    }
    return start.apply(this, args);
  };
}
await streetWalk('stella-batch', async ({ page, arrive, walk, aim, position, shot }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.addInitScript(listen);
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  await arrive(breweryArrival, point(0, 0), () => window.scene?.getObjectByName('Mout'), true);
  const caption = (label) =>
    page.waitForFunction((label) => document.querySelector('.street-head span')?.textContent.includes(label), label, {
      timeout: 30000,
    });
  async function check(name, text) {
    await caption(text);
    await page.waitForTimeout(525);
    await shot(name);
    const sample = await page.evaluate(() => {
      const track = window.exhibits.at(-1),
        root = window.scene.getObjectByName('Mout');
      const part = (name) => root.getObjectByName(name);
      const data = track?.buffer.getChannelData(0);
      return {
        label: document.querySelector('.street-head span').textContent,
        count: window.exhibits.length,
        live: window.exhibits.filter((row) => !row.ended && row.ctx.state === 'running').length,
        peak: data?.reduce((p, x) => Math.max(p, Math.abs(x)), 0),
        rotor: part('Moutrol').rotation.x,
        grain: part('Korrel').count,
        blue: part('Water').visible,
        mix: part('Beslag').scale.y,
        wort: part('Wort').scale.y,
        hops: window.scene.getObjectByName('Hop').count,
        drops: window.scene.getObjectByName('Stroom').count,
        steam: window.scene.getObjectByName('Damp 0').material.opacity,
        hum: window.halls.at(-1)?.gain.value,
      };
    });
    console.log(name, sample);
    assert.ok(sample.label.includes(text) && sample.peak > 0.05 && sample.live === 1);
    return sample;
  }
  await walk(point(0, 10.87));
  await page.keyboard.press('h');
  await aim(point(-4, 10.87), -0.024);
  const grain = await check('malt', 'Grain rolls');
  const water = await check('water', 'Water swirls');
  const basket = await check('sieve', 'screen catches');
  const wort = await check('wort', 'Wort collects');
  assert.equal(grain.count, 1);
  assert.ok(grain.rotor > 0 && grain.grain > 0 && !grain.blue);
  assert.ok(water.rotor > grain.rotor && water.grain > 0 && water.blue && water.mix > 0.04);
  assert.ok(basket.grain > 0 && !basket.blue);
  assert.ok(wort.wort > basket.wort && wort.mix < basket.mix);
  assert.equal(wort.count - grain.count, 2);
  await caption('Follow the amber pipe');
  await walk(point(0, 15.59));
  await aim(point(-4.3, 15.72), 0.079);
  const inlet = await check('inlet', 'Wort flows');
  const hops = await check('hops', 'Green hops');
  await page.waitForTimeout(770);
  await shot('kettle');
  const steam = await check('steam', 'Steam rises');
  assert.ok(inlet.drops > 0 && inlet.wort > 0);
  assert.ok(hops.hops > 0 && steam.steam > 0 && steam.wort < 0.001);
  await caption('Follow the pipe');
  await walk(point(0, 18.86));
  await aim(point(-4.2, 18.9), -0.027);
  const cooling = await check('cooling', 'winds through the cooler');
  await page.waitForTimeout(2200);
  await shot('coil');
  const cooled = await check('cooled', 'leaves the hall');
  assert.ok(cooling.drops > 0 && cooled.steam === 0 && cooled.drops > 0);
  assert.equal(cooled.count, 6);
  await caption('pipe to the tanks');
  await walk(point(0, 30.41));
  await aim(point(-4, 30.41), 0.015);
  const action = (name) => page.getByRole('button', { name, exact: true });
  await action('Look inside (E)').waitFor();
  await shot('tank');
  const inside = () =>
    page.evaluate(() => {
      const obj = (name) => window.scene.getObjectByName(name);
      return {
        bubbles: obj('Bellen').count,
        level: obj('Tankinhoud').scale.y,
        tint: obj('Tankinhoud').material.color.getHex(),
        needle: obj('Wijzer').rotation.x,
        cover: obj('Tankluik').visible,
      };
    });
  assert.equal((await inside()).cover, true);
  await page.keyboard.press('e');
  await caption('Time lapse · Fermentation');
  await page.waitForTimeout(1200);
  await shot('fermentation');
  await page.keyboard.press('e');
  await caption('Time lapse paused');
  const paused = await inside();
  await page.waitForTimeout(705);
  assert.deepEqual(await inside(), paused);
  assert.ok(paused.bubbles > 0 && !paused.cover);
  await action('Resume time lapse (E)').click();
  await caption('Time lapse · Maturation');
  await page.waitForTimeout(1030);
  await shot('maturation');
  await action('Replay time lapse (E)').waitFor();
  const finished = await inside();
  assert.ok(!finished.bubbles && finished.needle < paused.needle && finished.tint !== paused.tint);
  await page.keyboard.press('e');
  await caption('The same batch arrives');
  const again = await inside();
  assert.ok(again.needle > finished.needle && again.level < finished.level);
  console.log('Tank paused, finished, replayed', paused, finished, again);
  await walk(point(0, 41.41));
  await aim(point(-4.6, 41.41), 0.01);
  const conveyor = async (name, label, ready) => {
    await caption(label);
    await page.waitForFunction(ready);
    await shot(name);
    const sample = await page.evaluate(() => {
      const obj = (name) => window.scene.getObjectByName(name);
      const bottle = obj('Gouden fles'),
        cap = obj('Dop'),
        crate = obj('Krat');
      return {
        label: document.querySelector('.street-head span').textContent,
        id: bottle.id,
        depth: -bottle.position.z,
        y: bottle.position.y,
        crate: -crate.position.z,
        fill: obj('Bier').scale.y,
        capped:
          Math.abs(cap.position.z - bottle.position.z) < 0.001 &&
          Math.abs(cap.position.y - bottle.position.y - 0.978) < 0.004,
        paper: obj('Etiket').scale.y,
        ring: obj('Volglicht').parent === bottle,
      };
    });
    console.log(name, sample);
    assert.ok(sample.label.includes(label) && sample.ring);
    return sample;
  };
  const filling = await conveyor('filling', 'Filling', () => window.scene.getObjectByName('Bier').scale.y > 0.53);
  const capped = await conveyor('capped', 'red cap', () => window.scene.getObjectByName('Dop').position.y < 2.148);
  const label = await conveyor('labelled', 'paper label', () => window.scene.getObjectByName('Etiket').scale.y > 0.64);
  const carry = await conveyor(
    'packing',
    'gripper',
    () => window.scene.getObjectByName('Gouden fles').position.z < -43.49,
  );
  const packed = await conveyor(
    'packed',
    'Watch the gold ring',
    () => window.scene.getObjectByName('Krat').position.z < -44.92,
  );
  assert.ok([filling, capped, label, carry, packed].every((x) => x.id === filling.id));
  assert.ok(filling.fill > 0 && !filling.capped && capped.fill === 1 && capped.capped && label.paper > 0);
  assert.ok(carry.y > filling.y && packed.capped && packed.y < carry.y && packed.paper === 1);
  assert.ok(Math.abs(packed.depth - packed.crate + 0.464) < 0.002);
  await caption('Visit complete');
  await walk(point(0, 47.26));

  await page.keyboard.press('h');
  await walk(point(0, 23.88));
  await walk(point(0, 2.1));
  await page.waitForTimeout(420);
  const threshold = await page.evaluate(() => window.halls.at(-1).gain.value);
  console.log('Hall gain at kettle and door', steam.hum, threshold);
  assert.ok(threshold > 0 && threshold < steam.hum * 0.51);
  await walk(breweryArrival);
  assert.ok(await page.evaluate(() => window.halls.every((x) => x.ended)));
  assert.ok(localBrewery(await position()).depth < -4.1);
  assert.ok(await page.evaluate(() => window.exhibits.every((x) => x.ended)));
  assert.equal((await inside()).cover, true);
  assert.equal(await page.evaluate(() => window.scene.getObjectByName('Bier').visible), false);
  // Repeat with the tank window closed. Measure the same canvas twice
  // with no screenshots, first facing the entrance and then the moving line.
  async function frameTimes(name) {
    const summary = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const times = [];
          requestAnimationFrame((start) => {
            let previous = start;
            function record(t) {
              times.push(t - previous);
              previous = t;
              if (t - start < 3600 || times.length < 40) return requestAnimationFrame(record);
              times.sort((a, b) => a - b);
              const { e } = window.lb;
              resolve({
                quality: e.quality,
                render: [e.post.w, e.post.h],
                samples: times.length,
                medianMs: times[Math.floor(0.5 * times.length)],
                p95Ms: times[Math.floor(0.95 * times.length)],
              });
            }
            requestAnimationFrame(record);
          });
        }),
    );
    console.log(name, summary);
    return summary;
  }
  await aim(point(0, 0), 0.22);
  await page.waitForTimeout(510);
  const approach = await frameTimes('Second visit, pavement');
  await walk(point(0, 10.87));
  await aim(point(-4, 10.87), -0.024);
  await caption('Follow the amber pipe');
  await walk(point(0, 15.59));
  await aim(point(-4.3, 15.72), 0.079);
  await caption('Follow the pipe');
  await walk(point(0, 18.86));
  await aim(point(-4.2, 18.9), -0.027);
  await caption('pipe to the tanks');
  await walk(point(0, 30.41));
  assert.equal((await inside()).cover, true);
  await walk(point(0, 41.41));
  await aim(point(-4.6, 41.41), 0.01);
  await caption('Filling');
  const line = await frameTimes('Second visit, moving line');
  assert.deepEqual(line.render, approach.render);
  await caption('Visit complete');
  await shot('second-crate');
  await walk(point(0, 23.88));
  await walk(breweryArrival);
  assert.ok(localBrewery(await position()).depth < -4.1);
  assert.ok(
    await page.evaluate(() => window.halls.length === 2 && [...window.halls, ...window.exhibits].every((x) => x.ended)),
  );
});
