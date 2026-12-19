import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';

// Keep identity references to the original images decoded from Survivor.
// A face is close enough only when an actual lens draws it at that size.
function originals() {
  const decode = window.createImageBitmap;
  window.originalFaces = new Set();
  window.closedFaces = 0;
  window.createImageBitmap = async (...args) => {
    const image = await decode(...args);
    if (args[0] instanceof Blob && image.width === 1376 && image.height === 1472) window.originalFaces.add(image);
    return image;
  };
  const close = ImageBitmap.prototype.close;
  ImageBitmap.prototype.close = function () {
    if (this.width === 344 && this.height === 368) window.closedFaces++;
    return close.call(this);
  };
}
async function check() {
  const {
    scene,
    cam,
    lb: {
      e: { r, post },
    },
  } = window;
  const actors = new Map(),
    copies = new Map();
  scene.traverse((o) => {
    const m = o.material;
    if (!/^Runner [0-3] photographed skin$/.test(m?.name)) return;
    actors.set(m.name, o);
    let group = copies.get(m.name);
    if (!group) copies.set(m.name, (group = new Set()));
    group.add(m);
  });
  const sizes = () => [...actors.values()].map((o) => o.material.map.image.width).sort();
  const full = () =>
    [...actors.values()].every((o) =>
      [o.material.map, o.material.normalMap].every((t) => window.originalFaces.has(t.image)),
    );
  const before = r.getRenderTarget();
  const target = post.rt.clone();
  target.depthTexture = null;
  target.setSize(256, 256);
  const lens = cam.clone();
  lens.aspect = 1;
  lens.fov = 65;
  lens.updateProjectionMatrix();
  // Use the ordinary renderer with just the portrait in the draw. Keep
  // the actor's current pose, the shared material and the city light state.
  async function draw(distance) {
    for (const o of actors.values()) {
      const visible = o.visible,
        cull = o.frustumCulled;
      o.visible = true;
      o.frustumCulled = false;
      try {
        lens.position.setFromMatrixPosition(o.matrixWorld);
        lens.position.y += 1.51;
        lens.position.z += distance;
        lens.rotation.set(0, 0, 0);
        lens.updateMatrixWorld();
        r.render(o, lens);
      } finally {
        o.visible = visible;
        o.frustumCulled = cull;
      }
    }
    await Promise.resolve();
  }
  try {
    r.setRenderTarget(target);
    const start = sizes();
    await draw(40);
    const far = sizes();
    const at = performance.now();
    await draw(2);
    r.setRenderTarget(before);
    while (!full() && performance.now() - at < 3000) await new Promise(requestAnimationFrame);
    const decoded = performance.now() - at;
    r.setRenderTarget(target);
    await draw(2);
    const near = sizes();
    await draw(40);
    return {
      start,
      decoded,
      far,
      near,
      end: sizes(),
      shared: [...copies.values()].every((g) => g.size === 1),
      full: full(),
      disposed: window.closedFaces,
    };
  } finally {
    r.setRenderTarget(before);
    target.dispose();
  }
}
await lightingWalk('Faces on a turn from K1', async ({ page, arrive, phone, shot }) => {
  await page.addInitScript(originals);
  const here = { x: -1972.61316, z: 344.61557 },
    look = { x: -1963.61, z: 348.96 };
  for (const small of [false, true]) {
    if (small) await phone(here, look);
    else await arrive(here, look);
    await page.waitForFunction(() => window.scene.getObjectByName('RunnerPortrait1'), null, { timeout: 8500 });
    await shot(small ? 'mini' : 'street');
    const result = await page.evaluate(check);
    console.log(small, result);
    assert.ok(result.shared && result.full);
    assert.ok(result.start.includes(344));
    assert.deepEqual(result.start, result.far);
    assert.deepEqual(result.near, [1376, 1376, 1376, 1376]);
    assert.deepEqual(result.near, result.end);
    assert.equal(result.disposed, 8);
  }
});
