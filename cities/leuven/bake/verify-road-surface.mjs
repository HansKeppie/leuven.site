import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

// Check the actual meshes sent to WebGL as well as the decoded map.
// The first position reproduces the westward view in the clipping report.
await streetWalk('road-surface', async ({ page, arrive, shot, walk }) => {
  for (const [x, z, u, v, small] of [
    [4200.1, 2019.38, 4100, 2026, false],
    [4120, 2025, 4070, 2028, true],
    [3967, 2062, 3895, 2101, false],
  ]) {
    await arrive({ x, z }, { x: u, z: v }, undefined, small);
    const result = await page.evaluate(
      ({ x, z }) => {
        const city = window.lb.e.city;
        const tile = city.tiles.get('g' + Math.floor(x / 1000) + '_' + Math.floor(-z / 1000));
        const mesh = tile.objs.find((o) => o.renderOrder === 1 && o.material === city.mats.overlay);
        const positions = mesh.geometry.attributes.pos4;
        return { ...city.stats(), visible: mesh.visible, normalized: positions.normalized, uploaded: !positions.array };
      },
      { x, z },
    );
    console.log(x, z, result);
    assert.ok(result.visible && result.uploaded);
    // Draped vertices are float positions. Raw road ribbons are normalized int16.
    assert.equal(result.normalized, false);
    await page.keyboard.press('v');
    await shot('west-' + x);
    if (x === 4200.1) {
      await walk({ x: 4186, z: 2020.35 });
      await shot('across');
    }
  }
});
