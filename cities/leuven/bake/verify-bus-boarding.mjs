import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('bus-boarding', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const panel = page.locator('.bus-planner');
  const status = page.locator('.street-head');
  const ready = () =>
    window.scene.getObjectByName('Station perron 4')?.children.filter((r) => r.children.length).length === 2;
  await arrive({ x: 983, z: -233 }, { x: 979.86, z: -239.05 }, ready, true);
  await shot('waiting');
  await page.keyboard.press('h');
  const parties = [];
  for (const lap of [1, 2]) {
    await page.waitForFunction(ready);
    await page.locator('.explore').click();
    if (!(await panel.evaluate((el) => el.open))) await panel.locator('summary').click();
    const line = panel.getByLabel('Line and direction');
    const option = await line.locator('option').filter({ hasText: 'Heverlee Toverberg' }).textContent();
    await line.selectOption({ label: option.replace(/ +/g, ' ') });
    await panel.getByLabel('Boarding stop').selectOption({ label: 'Station perron 4' });
    await page.evaluate(() => {
      const post = window.lb.e.post,
        render = post.render;
      const pair = [...window.scene.getObjectByName('Station perron 4').children];
      window.boardTrace = { ids: pair.map((r) => r.id), frames: [] };
      window.endTrace = () => {
        post.render = render;
      };
      post.render = function (scene, cam, ...args) {
        const result = render.call(this, scene, cam, ...args);
        const bus = scene.getObjectByName('Passengers')?.parent;
        if (bus && document.querySelector('.street-head').textContent.includes('Station perron 4')) {
          const points = pair.map((r) => bus.worldToLocal(r.getWorldPosition(cam.position.clone())).toArray());
          const gap = Math.min(
            -bus.getObjectByName('DoorFront').position.z,
            bus.getObjectByName('DoorBack').position.z,
          );
          const eye = bus.worldToLocal(cam.position.clone()).toArray();
          window.boardTrace.frames.push({ points, gap, eye });
        }
        return result;
      };
    });
    await panel.getByRole('button', { name: 'Board at this stop' }).click();
    await status.filter({ hasText: 'At Station perron 4' }).waitFor();
    await page.mouse.move(1110, 460);
    await page.mouse.down();
    await page.mouse.move(327, 460, { steps: 4 });
    await page.mouse.up();
    await page.waitForFunction(() => window.boardTrace.frames.some((r) => r.points[0][0] < 1.6));
    await shot('door-' + lap);
    await page.waitForFunction(() => window.boardTrace.frames.some((r) => r.points[1][0] < 0.35));
    await shot('aisle-' + lap);
    await status.filter({ hasText: 'Next stop J.Stasstraat' }).waitFor({ timeout: 60000 });
    const result = await page.evaluate(() => {
      window.endTrace();
      const bus = window.scene.getObjectByName('Passengers').parent;
      const seats = bus.children.filter((r) => r.name.startsWith('Perronreiziger '));
      return {
        ...window.boardTrace,
        idsAfter: seats.map((r) => r.id),
        seated: seats.map((r) => r.position.toArray()),
        others: bus.getObjectsByProperty('name', 'Reiziger').length,
      };
    });
    const { frames, ids, idsAfter, seated, others } = result;
    console.log(lap, { count: frames.length, ids, idsAfter, seated, others, first: frames[0], last: frames.at(-1) });
    assert.equal(ids.length, 2);
    assert.deepEqual(idsAfter, ids);
    assert.equal(others, 5);
    assert.ok(frames.every(({ eye }) => Math.abs(eye[0]) < 0.02 && Math.abs(eye[2] + 2.58) < 0.02));
    for (const i of [0, 1]) {
      const crossing = frames.filter(({ points }) => Math.abs(points[i][0] - 1.236) < 0.26);
      assert.ok(crossing.length >= 2);
      assert.ok(crossing.every(({ points, gap }) => gap > 0.56 && Math.abs(points[i][2] - 0.47) < 0.08));
      assert.ok(frames[0].points[i][0] > 2.3);
      assert.ok(frames.at(-1).gap < 0.02);
      assert.ok(Math.hypot(seated[i][0] - (i ? 0.518 : -0.518), seated[i][1] - 0.38, seated[i][2] - 1.979) < 0.01);
      assert.ok(
        frames.every((f, k) => !k || Math.hypot(...f.points[i].map((x, j) => x - frames[k - 1].points[i][j])) < 0.3),
      );
    }
    await shot('seats-' + lap);
    parties.push(ids);
    await page.waitForFunction(ready, undefined, { timeout: 60000 });
  }
  assert.equal(new Set(parties.flat()).size, 4);
});
