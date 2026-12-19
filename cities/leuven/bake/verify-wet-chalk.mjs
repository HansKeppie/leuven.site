import { lightingWalk } from './lightingWalk.mjs';
import { OneFactor } from 'three';
import assert from 'node:assert/strict';
import { garageVisit, garages } from '../../../web/src/game/motorcycles.ts';
import { ChalkRun, chalkPoint } from '../../../web/src/game/chalkRun.ts';

// The pavement stores water film in alpha. Start with a uniform layer of
// water and measure the remaining film without moving people or exposure.
function measure({ gates, back, wet, one }) {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
      U,
    },
  } = window;
  const marks = scene.getObjectByName('Grote Markt · chalk gates');
  const mat = marks.material;
  const camera = cam.clone(),
    clear = r.getClearColor(mat.color.clone());
  const old = r.getRenderTarget(),
    alpha = r.getClearAlpha(),
    prior = U.uWet.value;
  const target = post.mips[0].clone();
  const w = 320,
    h = 240;
  target.setSize(w, h);
  const film = mat.clone();
  film.customProgramCacheKey = () => 'smooth film';
  film.onBeforeCompile = (shader, renderer) => {
    mat.onBeforeCompile.call(film, shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace(/float wear=.+?;/, 'float wear=0.;')
      .replace(/float gaps=.+?;/, 'float gaps=1.;');
  };
  // OneFactor leaves the existing puddle untouched by the smooth coating.
  film.blendDstAlpha = one;
  const points = marks.geometry.getAttribute('position');
  const y = points.getY(0);
  camera.aspect = w / h;
  camera.fov = 49;
  camera.updateProjectionMatrix();
  const half = (v) => (v < 1024 ? v / 16777216 : ((v % 1024) + 1024) * 2 ** ((v >> 10) - 25));
  function draw(scale = 1) {
    const sw = w * scale,
      sh = h * scale;
    target.setSize(sw, sh);
    r.setRenderTarget(target);
    r.clear();
    r.render(marks, camera);
    const pixels = new Uint16Array(sw * sh * 4);
    r.readRenderTargetPixels(target, 0, 0, sw, sh, pixels);
    const values = new Float32Array(w * h);
    for (let j = 0; j < sh; j++)
      for (let i = 0; i < sw; i++) {
        values[Math.floor(j / scale) * w + Math.floor(i / scale)] +=
          (1 - half(pixels[(j * sw + i) * 4 + 3])) / (scale * scale);
      }
    return values;
  }
  const sum = (image) => image.reduce((a, b) => a + b, 0);
  const results = [];
  try {
    r.setClearColor(0, 1);
    U.uWet.value = wet ? 1 : 0;
    for (const { point, start, bars } of gates) {
      camera.position.set(start.x, y + 1.6, start.z);
      camera.lookAt(point.x, y, point.z);
      camera.updateMatrixWorld(true);
      const image = draw();
      r.setClearColor(0, 0);
      const added = w * h - sum(draw());
      r.setClearColor(0, 1);
      const taps = bars.map(({ x, z }) => {
        // Project the middle of the stroke on its actual slope.
        let hit;
        for (let n = 0; n < points.count; n += 6) {
          const a = (points.getX(n) + points.getX(n + 2)) / 2,
            b = (points.getZ(n) + points.getZ(n + 2)) / 2;
          if (Math.hypot(x - a, z - b) < 0.002) {
            hit = (points.getY(n) + points.getY(n + 2)) / 2;
            break;
          }
        }
        if (hit === undefined) throw Error('Missing gate stroke');
        const p = camera.position.clone().set(x, hit, z).project(camera);
        const i = Math.round(((p.x + 1) * w) / 2 - 0.5),
          j = Math.round(((p.y + 1) * h) / 2 - 0.5);
        if (i < 1 || j < 1 || i >= w - 1 || j >= h - 1) throw Error('Stroke outside view');
        let amount = 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) amount += image[(j + dz) * w + i + dx];
        return amount / 9;
      });
      marks.material = film;
      const glossy = sum(draw());
      marks.material = mat;
      results.push({ bars: taps.length, weakest: Math.min(...taps), chalk: sum(image), glossy, added });
    }
    const focus = gates[0].point;
    camera.position.set(back.x, y + 0.56, back.z);
    camera.lookAt(focus.x, y, focus.z);
    let error = 0,
      energy = 0,
      previous,
      reference;
    const area = [];
    for (let i = 0; i < 6; i++) {
      camera.position.x += 0.013;
      camera.updateMatrixWorld(true);
      const frame = draw(),
        fine = draw(3);
      if (previous) {
        for (let j = 0; j < frame.length; j++) {
          const delta = frame[j] - previous[j] - (fine[j] - reference[j]);
          energy += fine[j];
          error += delta * delta;
        }
      }
      area.push(sum(frame) / sum(fine));
      previous = frame;
      reference = fine;
    }
    return { results, area, error: error / energy };
  } finally {
    marks.material = mat;
    r.setRenderTarget(old);
    r.setClearColor(clear, alpha);
    U.uWet.value = prior;
    target.dispose();
    film.dispose();
  }
}
await lightingWalk('Chalk on the Grote Markt setts', async ({ page, arrive, shot, phone, select }) => {
  const i = garages.findIndex((b) => b.square === 'Grote Markt');
  const button = (name) => page.getByRole('button', { name, exact: true });
  const gates = new ChalkRun(1).gates.map(({ d, side }, index) => ({
    point: chalkPoint(d, side, 1),
    start: chalkPoint(d - 2.1, side, 1),
    bars: [-1, 1].flatMap((sign) =>
      Array.from({ length: index + 1 }, (_, j) => chalkPoint(d - 0.1195 - j * 0.137, side + sign * 0.95, 1)),
    ),
  }));
  let dry;
  for (const mini of [false, true]) {
    if (mini) await phone(garageVisit(i), garages[i]);
    else {
      await arrive(garageVisit(i), garages[i]);
      await page.keyboard.press('h');
    }
    await select('Street lighting', mini ? 'night' : 'day');
    await select('Weather', mini ? 'rain' : 'clear');
    await button('Ride motorcycle (E)').click();
    await button('Dismount').waitFor();
    if (await button('First person').isVisible()) await button('First person').click();
    await button('Chalk run (G)').click({ timeout: 26000 });
    await button('End chalk run (G)').waitFor();
    await page.waitForFunction(
      (wet) => window.lb.U.uStreetMaterials.value && (!wet || window.lb.U.uWet.value > 0.82),
      mini,
    );
    await shot(mini ? 'rain' : 'noon');
    const data = await page.evaluate(measure, { gates, back: chalkPoint(0, 0, 1), wet: mini, one: OneFactor });
    console.log(mini ? 'rain' : 'noon', JSON.stringify(data));
    for (const entry of data.results) {
      assert.ok(entry.weakest > 0.65);
      assert.equal(entry.glossy, 0);
      assert.equal(entry.added, 0);
      assert.ok(entry.chalk > 500);
    }
    assert.ok(data.area.every((x) => x > 0.9 && x < 1.1));
    assert.ok(data.error < 0.015);
    if (!mini) dry = data.results;
    else
      for (const [j, test] of data.results.entries()) {
        const ratio = test.chalk / dry[j].chalk;
        assert.ok(ratio > 0.8 && ratio < 0.99);
      }
  }
});
