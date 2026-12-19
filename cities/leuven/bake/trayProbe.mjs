import assert from 'node:assert/strict';

// Render actual receivers in plan at 1 mm per pixel. Compare the game
// shader (red) with a permanent soft ellipse painted on the metal (green).
function measure() {
  const {
    e: { r, post },
  } = window.lb;
  const previous = r.getRenderTarget(),
    clear = r.getClearColor(window.scene.getObjectByName('Pepas_Room').material.color.clone()),
    alpha = r.getClearAlpha();
  const target = post.ldr.clone(),
    cam = window.cam.clone();
  target.depthBuffer = true;
  const result = {};
  function draw(name, x, z, width, height, eye) {
    const mesh = window.scene.getObjectByName(name);
    if (!mesh) return;
    const old = mesh.material,
      probe = old.clone();
    const room = name === 'Pepas_Room';
    probe.customProgramCacheKey = () => old.customProgramCacheKey() + ' contact comparison';
    probe.onBeforeCompile = (shader, renderer) => {
      old.onBeforeCompile.call(old, shader, renderer);
      const output = room
        ? 'gl_FragColor=vec4(tableContact(vShop),0.,1.,1.);'
        : `
        float ellipse=1.-smoothstep(.72,1.14,length(vec2(abs(vMeal.x)-.108,vMeal.z)/vec2(.107,.145)));
        gl_FragColor=vec4(mealContact(vMeal),.68*ellipse,1.,1.);`;
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', output + 'return;');
    };
    try {
      mesh.updateWorldMatrix(true, false);
      mesh.localToWorld(cam.position.set(x, eye, z));
      mesh.getWorldQuaternion(cam.quaternion);
      cam.rotateX(-Math.PI / 2);
      cam.projectionMatrix.makeOrthographic(
        -width / 2000,
        width / 2000,
        height / 2000,
        -height / 2000,
        0.001,
        eye + 0.04,
      );
      cam.updateMatrixWorld(true);
      target.setSize(width, height);
      r.setRenderTarget(target);
      r.clear();
      mesh.material = probe;
      r.render(mesh, cam);
      const data = new Uint8Array(width * height * 4);
      r.readRenderTargetPixels(target, 0, 0, width, height, data);
      return (x, z) => {
        const offset = 4 * ((height / 2 - 1 - z) * width + width / 2 + x);
        if (data[offset + 2] !== 255) throw new Error('No surface at ' + [name, x, z]);
        return [data[offset], data[offset + 1]];
      };
    } finally {
      mesh.material = old;
      probe.dispose();
    }
  }
  try {
    r.setClearColor(0, 0);
    const tray = draw('Pepas tray base', 0, 0, 460, 300, 0.2);
    for (const [name, sign, z] of [
      ['Kit', -1, -2.39],
      ['Lou', 1, -0.95],
    ]) {
      const table = draw('Pepas_Room', 1.974, z, 400, 400, 0.99);
      const box = draw('Pepas order · ' + name, 0, 0, 200, 256, 0.25);
      result[name] = {
        table: [0, 130, 155, 195].map((x) => table(x, 0)[0]),
        metal: tray?.(108 * sign, 0),
        grip: tray?.(219 * sign, 0),
        paper: box && [39, 46, 60].map((x) => box(-12 + x, -80)[0]),
      };
    }
    return result;
  } finally {
    r.setRenderTarget(previous);
    r.setClearColor(clear, alpha);
    target.dispose();
  }
}

export async function trayProbe(page, tag, delivered) {
  const values = await page.evaluate(measure);
  console.log(tag, delivered, JSON.stringify(values));
  for (const [index, name] of ['Kit', 'Lou'].entries()) {
    const { table, metal, grip, paper } = values[name];
    const served = index < delivered;
    if (served) {
      assert.ok(table[0] > table[1] && table[1] > table[2] && table[2] > 0);
      assert.equal(table[3], 0);
    } else assert.deepEqual(table, [0, 0, 0, 0]);
    if (delivered < 0) continue;
    assert.ok(paper[0] > paper[1] && paper[1] > paper[2]);
    if (delivered < 2) {
      assert.ok(metal[1] > 150);
      if (served) assert.equal(metal[0], 0);
      else assert.ok(metal[0] > 155);
      assert.ok(grip[0] > 100 && grip[0] > grip[1]);
    }
  }
}
