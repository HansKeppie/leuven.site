import assert from 'node:assert/strict';
import { lunchDoor, lunchRoom } from '../../../shared/lukemieke.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = lunchRoom.at;
await verifyWalkIn({
  name: 'Lukemieke',
  site: lunchDoor,
  room: lunchRoom,
  mesh: 'Lukemieke_Room',
  explore: 'groenten',
  enter: 'Enter Lukemieke (E)',
  exit: 'Back to Vlamingenstraat (E)',
  old: { x: 172.95, z: 544.84, yaw: -2.5952 },
  lookAt: at(0.78, -4.13),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=176.00606,549.86677,-2.5957&camera=first&pitch=0.05&light=dusk');
    await button('Back to Vlamingenstraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Vlamingenstraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-aisle');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Lukemieke binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting, aim, shot }) {
    if (process.env.HINGE === '1') await checkHinge({ page, aim, shot });
    if (process.env.GLASS === '1') await checkGlass({ page, walk, look, lighting });
    await walk(lunchRoom.point(0, -2.16));
    assert.ok(await inside());
    await walk(at(0.21, -1.92));
    await look('aisle', at(0, -8), 0.05);
    await walk(at(0.1, -5.24));
    await look('tables', at(-1.63, -6.21), -0.092);
    await walk(at(0.38, -9.41));
    await look('buffet', at(1.81, -9.48), -0.2);
    await frames('Buffet');
    if (process.env.BUFFET === '1') {
      await walk(at(1.075, -9.32));
      await look('food', at(1.938, -9.3), -0.54);
      const data = await page.evaluate(async () => {
        const { r } = window.lb.e;
        const draw = r.renderBufferDirect;
        let calls = 0,
          triangles = 0;
        r.renderBufferDirect = function (...args) {
          if (args[4]?.name === 'Lukemieke_Room') {
            calls++;
            triangles += args[2].index.count / 3;
          }
          return draw.apply(this, args);
        };
        try {
          for (let i = 0; i < 30; i++) await new Promise(requestAnimationFrame);
          return { calls, triangles };
        } finally {
          r.renderBufferDirect = draw;
        }
      });
      console.log('Room and serving dishes over 30 frames', data);
      assert.ok(data.calls === 30 && data.triangles < 30 * 75000);
      await lighting('dusk');
      await look('beets', at(1.938, -10.16), -0.475);
      await look('squash', at(1.938, -8.88), -0.51);
      await walk(at(0.38, -9.41));
      await look('bowls', at(1.938, -9.3), -0.29);
    }
    await look('shelves', at(-1.51, -5.1), -0.14);
    await lighting('night');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await walk(at(0, -5.14));
    await look('night', at(-0.4, -1.22), -0.044);
    await walk(at(0, -1.88));
    await look('door', lunchDoor, -0.131);
    await walk(at(-2.14, -1.88));
    await walk(lunchRoom.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
    await walk(lunchRoom.point(0, -2.05));
    assert.ok(await inside());
    await look('third', at(1.2, -4.41), -0.22);
    await walk(lunchRoom.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});

async function checkGlass({ page, walk, look, lighting }) {
  // Compare identical frames with and without the two lighting terms.
  await page.evaluate(() => {
    const pane = window.scene.getObjectByName('Lukemieke_Pane');
    const room = window.scene.getObjectByName('Lukemieke_Room');
    const { e } = window.lb;
    function omit(mesh, term, substitute) {
      const material = mesh.material;
      const flat = material.clone();
      flat.customProgramCacheKey = () => 'Without ' + term;
      flat.onBeforeCompile = function (shader, renderer) {
        material.onBeforeCompile.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(term, substitute);
      };
      return { mesh, material, flat };
    }
    const surfaces = [omit(pane, 'float gleam = ', 'float gleam = 0.*'), omit(room, /shade\s*\*=.*castRail.*;/, '')];
    window.compareDoor = () =>
      new Promise((resolve) => {
        const draw = e.post.render;
        e.post.render = function (...args) {
          e.post.render = draw;
          const canvas = document.createElement('canvas');
          canvas.width = e.canvas.width;
          canvas.height = e.canvas.height;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          function frame(flat) {
            for (const s of surfaces) s.mesh.material = flat ? s.flat : s.material;
            draw.apply(e.post, args);
            ctx.drawImage(e.canvas, 0, 0);
            return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          }
          const flat = frame(true),
            lit = frame(false);
          let bright = 0,
            shade = 0;
          for (let i = 0; i < lit.length; i += 4) {
            const gain = lit[i] - flat[i];
            if (gain > 14) bright++;
            if (gain < -7) shade++;
          }
          resolve({ bright, shade, angle: pane.parent.rotation.y });
        };
      });
    window.releaseDoor = () => surfaces.forEach((s) => s.flat.dispose());
  });
  const point = lunchRoom.point;
  const compare = async (label, d, pitch) => {
    await walk(point(0, d));
    await look(label, point(0.24, -0.26), pitch);
    const data = await page.evaluate(() => window.compareDoor());
    console.log(label, data);
    return data;
  };
  for (const light of ['day', 'night']) {
    await lighting(light);
    const outside = await compare(light + '-out', 1.91, -0.21);
    const reverse = await compare(light + '-back', 2.93, -0.14);
    const inside = await compare(light + '-in', -2.37, -0.27);
    const rail = await compare(light + '-rail', -1.42, -0.77);
    assert.ok(reverse.angle > outside.angle && outside.angle < -0.15);
    assert.ok(rail.angle < inside.angle);
    assert.ok(outside.bright > 75 && inside.bright > 75);
    assert.ok(rail.shade > 70);
    await walk(lunchRoom.approach);
  }
  await page.evaluate(() => window.releaseDoor());
  await lighting('day');
}

async function checkHinge({ page, aim, shot }) {
  await aim(lunchDoor, -0.16);
  await page.evaluate(({ x, z, yaw }) => {
    const door = window.scene.getObjectByName('Lukemieke hinge');
    window.motion = [];
    window.sampleDoor = () => {
      const p = window.lb.U.uTorch.value;
      const d = (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw);
      window.motion.push({ d, angle: door.rotation.y, t: performance.now() });
      window.tick = requestAnimationFrame(window.sampleDoor);
    };
    window.sampleDoor();
  }, lunchDoor);
  const approach = async (key, d) => {
    await page.keyboard.down(key);
    try {
      await page.waitForFunction(
        ({ key, d }) =>
          window.motion.length > 0 && (key === 'w' ? window.motion.at(-1).d <= d : window.motion.at(-1).d >= d),
        { key, d },
        { timeout: 4200 },
      );
    } finally {
      await page.keyboard.up(key);
    }
  };
  await approach('w', 2.32);
  await page.waitForTimeout(540);
  await shot('hinge-rest');
  await approach('s', 3.92);
  await page.waitForTimeout(670);
  const turning = await page.evaluate(() => window.motion.splice(0));
  const stop = turning.findIndex((p, i) => i && p.d < 2.45 && Math.abs(turning[i - 1].d - p.d) < 1e-4);
  assert.ok(stop > 1);
  // The first repeated position confirms the previous frame was the
  // last one with movement. Count the hinge travel since that frame.
  const angle = turning[stop - 1].angle;
  const coast = angle - Math.min(...turning.slice(stop).map((p) => p.angle));
  const drift = turning.at(-1).angle;
  console.log('After stopping', { d: turning[stop].d, angle, coast, drift });
  await page.keyboard.down('Shift');
  try {
    await approach('w', -1.87);
    await approach('s', 3.62);
  } finally {
    await page.keyboard.up('Shift');
  }
  const sprint = await page.evaluate(() => {
    cancelAnimationFrame(window.tick);
    return window.motion;
  });
  const clear = sprint.filter((p) => Math.abs(p.d) < 1.26);
  const shut = Math.max(...clear.map((p) => p.angle));
  console.log('Sprint through and back', clear.length, 'frames, minimum angle', -shut);
  assert.ok(clear.length > 5 && shut < -1.54);
  assert.ok(coast > 0.012 && Math.abs(drift) < 0.01);
}
