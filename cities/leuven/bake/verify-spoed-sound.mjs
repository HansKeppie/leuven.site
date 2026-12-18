import assert from 'node:assert/strict';
import { emergencyRoom as room } from '../../../shared/spoed.ts';
import { lightingWalk } from './lightingWalk.mjs';

// Tap only the game's spatial outputs. The audio graph, listener,
// filters, panners and playback controls run as in a normal visit.
await lightingWalk('Warning lights and sounds at Spoed', async ({ page, arrive, walk, phone, select, aim, shot }) => {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    const taps = (window.bayTaps = []);
    AudioNode.prototype.connect = function (destination, ...args) {
      if (this instanceof PannerNode && [4.4, 3.2].includes(this.refDistance)) {
        const analyser = this.context.createAnalyser();
        analyser.fftSize = 4096;
        analyser.smoothingTimeConstant = 0.03;
        connect.call(this, analyser);
        const bins = new Float32Array(analyser.frequencyBinCount);
        const tap = { panner: this, tone: -200, peak: -200 };
        taps.push(tap);
        const sample = () => {
          analyser.getFloatFrequencyData(bins);
          if (this.positionX.value < -2020 && this.positionZ.value > 330 && this.positionZ.value < 395) {
            const idx = Math.round((937 * analyser.fftSize) / this.context.sampleRate);
            tap.tone = Math.max(tap.tone, bins[idx]);
            tap.peak = Math.max(tap.peak, ...bins);
          }
          if (!tap.done) requestAnimationFrame(sample);
        };
        const disconnect = this.disconnect;
        this.disconnect = function (...a) {
          tap.done = true;
          return disconnect.apply(this, a);
        };
        requestAnimationFrame(sample);
      }
      return connect.call(this, destination, ...args);
    };
  });
  const label = 'Covered drop-off on level 00';
  const start = room.at(0.34, -8.48),
    toward = room.at(0, 0);
  const ready = () => !!window.scene.getObjectByName('Spoed_Room');
  await arrive(start, toward, ready, false, label);
  await select('Resolution', 'high');
  await select('Travel motion', 'reduced');
  await select('Street lighting', 'night');
  await select('Weather', 'rain');
  if (await page.evaluate(() => window.lb.U.uTorch.value.w > 0)) await page.keyboard.press('t');
  await page.waitForFunction(() => window.lb.U.uWet.value > 0.6);
  await aim(toward, -0.013);
  await select('Travel motion', 'full');
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Transfer_Visitor')?.position.z < 2.1);
  await shot('signal');
  const result = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const { e } = window.lb,
          post = e.post,
          render = post.render;
        post.render = function (scene, camera, ...args) {
          this.render = render;
          const material = scene.getObjectByName('Spoed_Room').material;
          const { bayWet, transferLights, transferVan } = e.r.properties.get(material).uniforms;
          const signal = transferLights.value,
            saved = signal.x,
            wet = bayWet.value;
          const canvas = document.createElement('canvas'),
            w = (canvas.width = e.canvas.width),
            h = (canvas.height = e.canvas.height);
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          const draw = (brightness, water) => {
            signal.x = brightness;
            bayWet.value = water;
            render.call(this, scene, camera, ...args);
            ctx.drawImage(e.canvas, 0, 0);
            return ctx.getImageData(0, 0, w, h).data;
          };
          try {
            const off = draw(0, 1),
              on = draw(1, 1),
              dry = draw(0, 0),
              lit = draw(1, 0);
            let roof = 0,
              floor = 0,
              wetOnly = 0;
            for (let i = 0; i < off.length; i += 4) {
              const amber = on[i] - off[i] - (on[i + 2] - off[i + 2]);
              const y = i / (4 * w * h);
              if (amber > 5 && y < 0.36) roof++;
              if (amber > 5 && y > 0.56) {
                floor++;
                if (amber - (lit[i] - dry[i] - lit[i + 2] + dry[i + 2]) > 4) wetOnly++;
              }
            }
            resolve({ roof, floor, wetOnly, d: transferVan.value.y, velocity: signal.z });
          } finally {
            draw(saved, wet);
          }
        };
      }),
  );
  console.log(result);
  assert.ok(result.roof > 50 && result.floor > 50 && result.wetOnly > 3);
  await page.waitForFunction(() => window.scene.getObjectByName('Spoed_Transfer_Visitor').position.z < -5.3);
  await aim(room.at(0, -12.39), -0.21);
  await walk(room.at(0.25, -12.96));
  await shot('sliding');
  const taps = await page.evaluate(() =>
    window.bayTaps.map(({ panner: p, tone, peak }) => ({ x: p.positionX.value, ref: p.refDistance, tone, peak })),
  );
  console.log(taps);
  assert.ok(taps.some((t) => t.ref === 4.4 && t.tone > -72));
  assert.ok(taps.some((t) => t.ref === 3.2 && t.peak > -88));
  await walk(room.entry);
  await select('Travel motion', 'reduced');
  await page.waitForFunction(() => window.bayTaps.some((t) => t.panner.refDistance === 3.2 && t.done));
  await select('Travel motion', 'full');
  await page.waitForFunction(() => window.bayTaps.some((t) => t.panner.refDistance === 3.2 && !t.done));
  assert.equal(
    await page.evaluate(() => window.bayTaps.filter((t) => t.panner.refDistance === 3.2 && !t.done).length),
    1,
  );
  await select('Travel motion', 'reduced');
  await phone(room.at(-1.32, -3.70), room.at(-3.12, -3.70), label);
  await select('Street lighting', 'night');
  if (await page.evaluate(() => window.lb.U.uTorch.value.w > 0)) await page.keyboard.press('t');
  await aim(room.at(-4.305, -4.754), -0.262);
  await shot('steady');
  assert.equal(
    await page.evaluate(() => !!window.scene.getObjectByName('Spoed_Transfer_Visitor')?.parent.visible),
    false,
  );
});
