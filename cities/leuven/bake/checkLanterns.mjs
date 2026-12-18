import assert from 'node:assert/strict';

// Re-render the exact same moment on mini. Disable one receiver at a time
// so a glowing shade cannot make a dark coat or a missing cone pass.
export async function checkLanterns(page, shot, inside = false) {
  await page.evaluate(() => {
    const { r, post, canvas } = window.lb.e;
    const c = document.createElement('canvas');
    c.width = canvas.width;
    c.height = canvas.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const capture = (pier) => {
      ctx.drawImage(canvas, 0, 0);
      // The outside front edges of the brick piers remain visible through
      // the door and window. Sample the back of the central pier itself.
      if (pier) return ctx.getImageData(c.width*.41,c.height*.35,c.width*.16,c.height*.30).data;
      return ctx.getImageData(0, 0, c.width, c.height).data;
    };
    const draw = post.render;
    window.spill = ({ args, calls, names, pier }) => {
      const before = capture(pier);
      const result = { calls };
      for (const name of names) {
        const obj =
          !name.startsWith('Werf_')
            ? window.scene.getObjectByName('Noor').getObjectByName(name)
            : window.scene.getObjectByName(name);
        const uniforms = r.properties.get(obj.material).uniforms;
        if (!uniforms?.uCafeLanterns) throw Error('Missing light receiver ' + name);
        const uniform = uniforms.uCafeLanterns;
        const level = uniform.value.y;
        uniforms.uCafeLanterns = { value: uniform.value.clone().setY(0) };
        const start = r.info.render.calls;
        try {
          draw.apply(post, args);
        } finally {
          uniforms.uCafeLanterns = uniform;
        }
        const after = capture(pier);
        let pixels = 0,
          red = 0,
          blue = 0;
        for (let i = 0; i < before.length; i += 4) {
          const gain = before[i] - after[i];
          if (gain > 3) {
            pixels++;
            red += gain;
            blue += before[i + 2] - after[i + 2];
          }
        }
        result[name] = { level, pixels, red, blue, calls: r.info.render.calls - start };
      }
      return result;
    };
    window.lightPair = (names,pier=false) =>
      new Promise((resolve, reject) => {
        post.render = function (...args) {
          post.render = draw;
          const start = r.info.render.calls;
          // Expose the clay behind the interior plaster for one frame.
          const room = window.scene.getObjectByName('Werf_Room');
          const visible = room.visible;
          if (pier) room.visible = false;
          try {
            draw.apply(this,args);
            resolve(window.spill({ args, calls: r.info.render.calls - start, names, pier }));
          } catch (error) {
            reject(error);
          } finally {
            room.visible=visible;
          }
        };
      });
  });
  if (inside) {
    await page.getByLabel('Street lighting').selectOption('dusk', { force: true });
    await page.waitForTimeout(730);
    const pair = await page.evaluate(() => window.lightPair(['Werf_Brick'],true));
    await shot('brick-inside');
    console.log('Inside pier', pair);
    assert.ok(pair.Werf_Brick.level > 0.65);
    assert.equal(pair.Werf_Brick.pixels, 0);
    return;
  }
  const fixtures = ['Werf_Brick', 'Werf_Lanterns', 'shirt'];
  for (const light of ['day', 'dusk']) {
    await page.getByLabel('Street lighting').selectOption(light, { force: true });
    await page.waitForTimeout(730);
    await shot('canopy-' + light);
    const pair = await page.evaluate((names) => window.lightPair(names), fixtures);
    console.log(light, pair);
    for (const name of fixtures) {
      const row = pair[name];
      assert.equal(row.calls, pair.calls);
      if (light === 'day') assert.equal(row.pixels, 0);
      else assert.ok(row.red > row.blue && row.pixels > 20, name);
    }
  }
}

export async function checkHandoff(page) {
  const pair = await page.evaluate(() => window.lampHandoff);
  console.log('At the handoff', pair);
  for (const name of ['shirt', 'RunnerPortrait1', 'Noor’s fries']) {
    assert.equal(pair[name].calls, pair.calls);
    assert.ok(pair[name].red > pair[name].blue && pair[name].pixels > 40, name);
  }
}
