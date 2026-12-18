import assert from 'node:assert/strict';
import { pizzaDoor, pizzeria } from '../../../shared/baracca.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = pizzeria.at;
await verifyWalkIn({
  name: 'Baracca',
  site: pizzaDoor,
  room: pizzeria,
  mesh: 'Baracca_Room',
  explore: 'pizzeria',
  enter: 'Enter Baracca (E)',
  exit: 'Back to Tiensestraat (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(0.38, -10.71),
  small: true,
  touchDepth: 1.65,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=209.70806,193.65144,1.86663&camera=first&pitch=0.16&light=dusk');
    await button('Back to Tiensestraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Tiensestraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-kitchen');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Baracca binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const foyer = pizzeria.entry;
    const turn = at(0.5,-2.16);
    await walk(foyer);
    assert.ok(await inside());
    await look('oven',at(-4.22,-4.12),-0.096);
    if (process.env.OVEN === '1') await verifyOven({ page, walk, look, lighting });
    await look('lounge',at(3.76,-4.524),-0.098);
    await walk(turn);
    await look('counter',at(-0.74,-8.71),-0.068);
    await walk(at(0.48,-6.76));
    await look('kitchen',at(-1.61,-6.49),-0.239);
    await frames('Kitchen');
    await walk(at(0.51,-11.72));
    await look('ribs',at(-0.13,-2.14),0.076);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await walk(turn);
    await look('dusk',at(0.5,-10.51),-0.063);
    await walk(at(2.69,-2.15));
    await walk(at(2.68,-7.76));
    await look('booths',at(4,-4.51),-0.09);
    await walk(at(2.68,-2.17));
    await walk(foyer);
    await look('door',pizzaDoor,-0.13);
    await walk(pizzeria.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
    await walk(foyer);
    assert.ok(await inside());
    await walk(turn);
    await look('third',at(-1.32,-7.21),-0.22);
    await walk(foyer);
    await walk(pizzeria.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});

async function verifyOven({ page, walk, look, lighting }) {
  await walk(at(-4.284, -2.94));
  const motion = (value) => page.getByLabel('Travel motion').selectOption(value, { force: true });
  const record = () =>
    page.evaluate(async () => {
      const { r } = window.lb.e;
      const lamps = window.scene.getObjectByName('Baracca_Led');
      const room = window.scene.getObjectByName('Baracca_Room');
      const { uHeat, uFlicker } = r.properties.get(lamps.material).uniforms;
      const shared = uHeat === r.properties.get(room.material).uniforms.uHeat;
      const draw = r.renderBufferDirect;
      let calls = 0;
      const times = new Set(),
        heat = new Set();
      r.renderBufferDirect = function (...args) {
        if (args[4] === room || args[4] === lamps) calls++;
        return draw.apply(this, args);
      };
      try {
        for (let i = 0; i < 60; i++) {
          await new Promise(requestAnimationFrame);
          times.add(uFlicker.value);
          heat.add(uHeat.value);
        }
        return { shared, phases: times.size, heat: heat.size, calls };
      } finally {
        r.renderBufferDirect = draw;
      }
    });
  const compare = () =>
    page.evaluate(
      () =>
        new Promise((resolve) => {
          const e = window.lb.e;
          const led = window.scene.getObjectByName('Baracca_Led');
          const { uFlicker, uHeat } = e.r.properties.get(led.material).uniforms;
          const draw = e.post.render;
          e.post.render = function (...args) {
            e.post.render = draw;
            const canvas = document.createElement('canvas');
            const w = (canvas.width = e.canvas.width),
              h = (canvas.height = e.canvas.height);
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            const time = uFlicker.value,
              heat = uHeat.value;
            function frame(phase, level) {
              uFlicker.value = phase;
              uHeat.value = level;
              draw.apply(e.post, args);
              ctx.drawImage(e.canvas, 0, 0);
              return ctx.getImageData(0, 0, w, h).data;
            }
            const low = frame(0, 0.78),
              lean = frame(0.52, 0.78),
              high = frame(0.52, 1.22);
            frame(time, heat);
            let moving = 0,
              spill = 0,
              pizza = 0,
              pendants = 0;
            for (let y = 0; y < h; y++)
              for (let x = 0; x < w; x++) {
                const i = (x + y * w) * 4;
                const motion = Math.abs(lean[i + 1] - low[i + 1]) > 12;
                const gain = high[i + 1] - lean[i + 1] > 6;
                if (motion) moving++;
                if (x > 0.78 * w && (motion || gain)) pendants++;
                if (gain && y < 0.37 * h) spill++;
                if (gain && y > 0.6 * h && y < 0.69 * h && x > 0.46 * w && x < 0.54 * w) pizza++;
              }
            resolve({ moving, spill, pizza, pendants });
          };
        }),
    );
  await motion('full');
  for (const light of ['day', 'dusk']) {
    await lighting(light);
    await look('oven-' + light, at(-4.284, -4.41), -0.16);
    const pixels = await compare();
    console.log(light, pixels);
    assert.ok(pixels.moving > 500 && pixels.spill > 80 && pixels.pizza > 50);
    assert.equal(pixels.pendants, 0);
  }
  const moving = await record();
  await motion('reduced');
  await page.waitForTimeout(300);
  const still = await record();
  console.log({ moving, still });
  assert.ok(moving.shared && moving.phases > 50 && moving.heat > 50);
  assert.equal(moving.calls, 120);
  assert.deepEqual(still, { shared: true, phases: 1, heat: 1, calls: 120 });
  await motion('system');
  await lighting('day');
  await walk(pizzeria.entry);
}
