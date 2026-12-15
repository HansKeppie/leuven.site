import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

// Compare the seated rig with the actual tabletops and chairs on the
// sloping terrace, then use the visitor's own seat through the guide.
await streetWalk('den-allee', async ({ page, arrive, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive(
    { x: -82.5, z: 187.2 },
    { x: -87.7, z: 186.1 },
    () => window.scene.children.filter((o) => o.name === 'Terrace guest' && o.getObjectByName('manpants')).length >= 8,
  );
  await shot('den-allee');
  const stats = await page.evaluate(() => {
    const e = window.lb.e;
    e.manual = true;
    const post = e.post,
      render = post.render;
    post.render = () => {};
    const cam = window.cam;
    const centres = [
      [-87.858, 185.673],
      [-86.308, 188.201],
    ];
    const rows = centres.map(([x, z]) => {
      const distance = (p) => Math.hypot(p.x - x, p.z - z);
      const matches = window.scene.children.filter(
        (o) => o.name === 'Terrace guest' && o.visible && distance(o.position) < 0.75,
      );
      let tabletop;
      const chairs = [];
      for (const o of window.scene.getObjectByName('Leuven café terraces').children) {
        if (o.name !== 'Terrace wood' && o.name !== 'Terrace blue') continue;
        const m = cam.matrix.clone();
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m);
          const p = cam.position.clone().setFromMatrixPosition(m);
          if (o.name === 'Terrace wood' && distance(p) < 0.01) tabletop = p;
          if (o.name === 'Terrace blue' && distance(p) < 0.74) chairs.push(p);
        }
      }
      const row = { count: matches.length, under: 10, over: 10, seat: 0, shoe: 0, knee: 10, shin: 10 };
      for (const guest of matches) {
        row.seat = Math.max(row.seat, Math.min(...chairs.map((p) => p.distanceTo(guest.position))));
        const local = guest.position.clone();
        guest.updateMatrixWorld(true);
        for (const side of ['L', 'R']) {
          const knee = guest.getObjectByName('leglo' + side).getWorldPosition(local);
          row.shin = Math.min(row.shin, distance(knee) - 0.157);
          // The kneecap should project beyond the front slat of the chair.
          row.knee = Math.min(row.knee, guest.worldToLocal(knee).z - 0.197);
        }
      }
      return { row, matches, tabletop };
    });
    let clock = performance.now();
    for (let i = 0; i < 60; i++) {
      e.frame(0.1, (clock += 100));
      if (i % 3) continue;
      for (const { row, matches, tabletop } of rows) {
        for (const guest of matches) {
          guest.updateMatrixWorld(true);
          const v = guest.position.clone();
          let shoe = Infinity;
          for (const name of ['manpants', 'Hands', 'CanvasCourtShoes']) {
            const mesh = guest.getObjectByName(name);
            for (let index = 0; index < mesh.geometry.attributes.position.count; index++) {
              mesh.getVertexPosition(index, v).applyMatrix4(mesh.matrixWorld);
              if (name === 'CanvasCourtShoes') shoe = Math.min(shoe, v.y);
              else if (name === 'manpants') {
                // Exclude the waistband over the chair. Use a cylinder
                // enclosing all four corners of the square top.
                if (Math.hypot(v.x - tabletop.x, v.z - tabletop.z) < 0.4)
                  row.under = Math.min(row.under, tabletop.y + 0.7305 - v.y);
              } else row.over = Math.min(row.over, v.y - (tabletop.y + 0.774));
            }
          }
          row.shoe = Math.max(row.shoe, Math.abs(shoe - guest.position.y));
        }
      }
    }
    e.manual = false;
    post.render = render;
    return rows.map(({ row }) => row);
  });
  console.table(stats);
  await page.keyboard.press('h');
  await page.locator('.explore').click();
  await page.locator('.roam-guide').getByRole('button', { name: 'Sit on the Oude Markt terrace', exact: true }).click();
  await page.waitForSelector('.street-head span:text("Café terrace")');
  const start = await position();
  await shot('player-seat');
  await page.keyboard.press('e');
  await page.waitForSelector('.street-head span:text("Free roam")');
  const end = await position();
  assert.ok(Math.hypot(start.x + 84.13, start.z - 181.16) < 0.04);
  assert.ok(Math.hypot(start.x - end.x, start.z - end.z) > 0.4);
  for (const row of stats) {
    assert.equal(row.count, 2);
    assert.ok(row.seat < 0.001 && row.shoe < 0.004);
    assert.ok(row.knee > 0 && row.shin > 0 && row.under > 0 && row.under < 1 && row.over > 0);
  }
});
