import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('rubens', async ({ page, arrive, walk, look, overhead }) => {
  const corner = { x: 4.44, z: 52.23 },
    side = { x: 3.74, z: 47.4 };
  await arrive({ x: -5.1, z: 37.5 }, side, () => window.scene.getObjectByName('Rubens · Mechelsestraat'));
  const alignment = await page.evaluate(() => {
    const addresses = ['Rubens · Grote Markt', 'Rubens · Mechelsestraat'];
    return addresses.map((name) => {
      const face = window.scene.getObjectByName(name);
      const sign = face.children.find((o) => o.position.y === 3.94);
      const point = sign.getWorldPosition(sign.position.clone());
      const glass = face.children.find((o) => o.material?.transparent && o.material.opacity === 0.1);
      return { y: point.y, panes: glass.geometry.attributes.position.count / 4 };
    });
  });
  assert.ok(Math.abs(alignment[0].y - alignment[1].y) < 0.003);
  for (const a of alignment) assert.equal(a.panes, 4);
  console.log('Fascia and glazing', alignment);
  await look('approach', side, 0.31);
  await walk({ x: -5.8, z: 47 });
  await look('side', side, 0.39);
  await walk({ x: -4, z: 59 });
  await look('corner', corner, 0.33);
  await walk({ x: 1.6, z: 43.86 });
  await look('recess', corner, 0.109);
  await walk({ x: 2.83, z: 51.56 });
  await look('awning', { x: 4.17, z: 51.1 }, 0.33);
  await walk({ x: 2.73, z: 53.4 });
  await walk({ x: 5.28, z: 53.92 });
  await walk({ x: 13.59, z: 56.49 });
  await look('terrace', corner, 0.133);
  await overhead({ x: 7, z: 50 }, 56);
});
