import assert from 'node:assert/strict';
import { stationDriver } from './stationDriver.mjs';

// Observe the graph without inserting nodes in the output path.
function meters() {
  localStorage.setItem('leuven.street.audio.v1', JSON.stringify({ ambience: 0.45, effects: 0.6 }));
  const next = new WeakMap();
  const connect = AudioNode.prototype.connect;
  const wave = OscillatorNode.prototype.setPeriodicWave;
  const state = (window.cabinAudio = { filters: 0, feed: new Set(), doors: [] });
  AudioNode.prototype.connect = function (node, ...rest) {
    next.set(this, node);
    if (
      this instanceof BiquadFilterNode &&
      this.type === 'lowpass' &&
      this.Q.value === -3 &&
      next.get(node) instanceof DynamicsCompressorNode
    ) {
      state.filters++;
      state.low = this;
      state.ambient = node;
    }
    if (node === state.low) state.feed.add(this);
    return connect.call(this, node, ...rest);
  };
  OscillatorNode.prototype.setPeriodicWave = function (shape) {
    let node = this;
    for (let i = 0; i < 8 && node; i++, node = next.get(node)) {
      if (next.get(node) instanceof DynamicsCompressorNode && node !== state.ambient) state.effects = node;
    }
    wave.call(this, shape);
  };
  function follow() {
    const door = window.scene?.getObjectByName('Station estate')?.getObjectByName('Driver door');
    if (door && state.low) state.doors.push([Math.abs(door.rotation.y), state.low.frequency.value]);
    requestAnimationFrame(follow);
  }
  requestAnimationFrame(follow);
}

function sample() {
  const { filters, low, feed, ambient, effects, doors } = window.cabinAudio;
  const mag = new Float32Array(2);
  low.getFrequencyResponse(new Float32Array([160, 5800]), mag, new Float32Array(2));
  return {
    filters,
    inputs: feed.size,
    low: mag[0],
    high: mag[1],
    hz: low.frequency.value,
    ambience: ambient.gain.value,
    effects: effects?.gain.value,
    open: doors.some(([angle, hz]) => angle > 0.89 && hz > 15000),
    moving: doors.some(([angle, hz]) => angle > 0.1 && angle < 0.9 && hz > 2100 && hz < 14000),
  };
}

await stationDriver(
  'Rain and traffic at the driver door',
  async ({ page, select, small, button, tap }) => {
    await select('Weather', 'rain');
    await page.waitForFunction(
      () => window.lb.U.uShower.value > 0.88 && window.cabinAudio.low?.context.state === 'running',
    );
    const action = async (name) => {
      await button(name).waitFor({ timeout: 15000 });
      if (small) await tap(name);
      else await page.keyboard.press('e');
    };
    for (let ride = 0; ride < (small ? 1 : 2); ride++) {
      if (ride) {
        await action('Drive car (E)');
        await page.locator('.street-head span:text("Driving")').waitFor();
        await page.waitForTimeout(500);
      }
      const closed = await page.evaluate(sample);
      console.log(small, ride, 'closed', closed);
      assert.ok(closed.open && closed.moving && closed.filters === 1 && closed.inputs === 2);
      assert.ok(closed.high < 0.09 && closed.low > 0.98);
      assert.ok(closed.ambience > 0.19 && closed.effects > 0.35);
      await page.getByLabel('Ambience volume', { exact: true }).fill('0', { force: true });
      await page.waitForTimeout(200);
      const quiet = await page.evaluate(sample);
      assert.ok(quiet.ambience < 0.001 && quiet.effects > 0.35);
      await page.getByLabel('Ambience volume', { exact: true }).fill('45', { force: true });
      await action('Park and exit (E)');
      await page.locator('.street-head span:text("Free roam")').waitFor();
      const outside = await page.evaluate(sample);
      console.log(small, ride, 'outside', outside);
      assert.ok(outside.high > 0.98 && outside.low > 0.98 && outside.filters === 1 && outside.inputs === 2);
    }
  },
  [false, true],
  { init: meters, firstPerson: true },
);
