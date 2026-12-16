import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import {
  deBlick, deBlickSide, frontPoint, harvestClub, harvestSquare, styleTime,
  immoGve, immoDirk, immoEntry, moochie, postKruidvat, postSide,
} from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';

await streetWalk('layensplein', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Mathieu de Layensplein · Steps dresses')
    : () => window.scene.getObjectByName('HarvestClub_Door');
  async function threshold(door, name) {
    const p = await position();
    assert.ok(Math.hypot(p.x - door.x, p.z - door.z) < 1.16, 'reach ' + name);
    await look(name, door, -0.318);
  }
  const square = [harvestClub, harvestSquare, styleTime, immoDirk, immoEntry, immoGve, moochie];
  const lane = [deBlick, deBlickSide, postKruidvat, postSide];
  async function checkWalls(faces) {
    const result = await page.evaluate((faces) => {
      const { uRooms, uRoomCount, uRoomSize } = window.lb.U;
      const oldWalls = faces.filter(({ x, z }) => {
        for (let i = 0; i < uRoomCount.value; i++) {
          const a = uRooms.value[i], b = uRoomSize.value[i];
          const u = (x - a.x) * a.w - (z - a.y) * a.z;
          const d = (x - a.x) * a.z + (z - a.y) * a.w;
          if (Math.abs(u) < b.x && d < 0.44 && d > -b.w && b.y < 24 && b.z > 24) return false;
        }
        return true;
      });
      return { oldWalls, count: uRoomCount.value };
    }, faces);
    console.log('Active wall openings', result.count);
    assert.deepEqual(result.oldWalls, []);
  }
  await arrive(frontPoint(styleTime, 5.971, 5.189), frontPoint(styleTime, -1.11, 0), ready, process.env.SMALL === '1');
  await look('approach', frontPoint(styleTime, -1.11, 0), 0.178);
  await walk(frontPoint(styleTime, 2.141, 4.729));
  await look('style', frontPoint(styleTime, 0.113, 0), 0.138);
  await walk(frontPoint(styleTime, 0.129, 4.921));
  await look('salon', frontPoint(styleTime, -0.31, 0), 0.181);
  await walk(frontPoint(styleTime, 0.016, 5.119));
  await look('balcony', frontPoint(styleTime, -0.19, 0), 0.884);
  await walk(frontPoint(harvestClub, 5.918, 4.622));
  await look('seam', frontPoint(harvestClub, 5.667, 0), 0.144);
  await walk(frontPoint(harvestClub, 3.804, 4.295));
  await look('third', frontPoint(harvestClub, 4.673, 0), 0.168);
  await walk(frontPoint(harvestClub, 0.378, 4.011));
  await look('window', frontPoint(harvestClub, 0.487, 0), 0.193);
  await walk(frontPoint(harvestClub, -3.618, 4.731));
  await look('bay', frontPoint(harvestClub, -4.053, 0), 0.218);
  await walk(frontPoint(harvestClub, -4.418, 5.198));
  await look('iron', frontPoint(harvestClub, -3.922, 0), 0.836);
  await walk(frontPoint(harvestClub, -8.437, 5.628));
  await look('road', frontPoint(harvestClub, -2.835, 0), 0.193);
  await walk(frontPoint(harvestClub, -11.831, 6.682));
  await look('crossing', frontPoint(harvestClub, -5.988, 0), 0.283);
  await walk(frontPoint(harvestSquare, 8.893, 6.929));
  await look('corner', frontPoint(harvestSquare, 3.934, 0), 0.226);
  await walk(frontPoint(harvestSquare, 5.853, 6.492));
  await look('awning', frontPoint(harvestSquare, 1.437, 0), 0.143);
  await walk(frontPoint(harvestSquare, 1.321, 5.889));
  await look('harvest', frontPoint(harvestSquare, 0.678, 0), 0.186);
  await walk(frontPoint(harvestSquare, 0.087, 6.113));
  await look('apartments', frontPoint(harvestSquare, 0.279, 0), 0.778);
  await walk(frontPoint(harvestSquare, -3.247, 5.471));
  await look('flat', frontPoint(harvestSquare, -2.069, 0), 0.162);
  await walk(frontPoint(harvestSquare, -7.634, 4.694));
  await look('pens', frontPoint(harvestSquare, 0.673, 0), 0.124);
  await walk(frontPoint(harvestSquare, -4.743, 1.665));
  await look('along', frontPoint(harvestSquare, 2.232, 0), 0.101);
  await walk(frontPoint(harvestSquare, -0.021, 1.639));
  await look('name', frontPoint(harvestSquare, 0.832, 0), 0.036);
  await walk(frontPoint(harvestSquare, 2.769, 1.612));
  await look('entry', frontPoint(harvestSquare, 2.701, 0), 0.051);
  if (!baseline) {
    await walk(frontPoint(harvestSquare, harvestClub.door, 0.126));
    await threshold(frontPoint(harvestSquare, harvestClub.door, -0.624), 'threshold');
    await walk(frontPoint(harvestSquare, harvestClub.door, 1.687));
  }
  await walk(frontPoint(harvestSquare, 5.716, 1.725));
  await look('turn', frontPoint(harvestSquare, 1.977, 0), 0.163);
  await walk(frontPoint(harvestClub, -4.71, 1.632));
  await look('rack', frontPoint(harvestClub, -4.417, 0), 0.031);
  await walk(frontPoint(harvestClub, -0.089, 1.788));
  await look('arch', frontPoint(harvestClub, 0.065, 0), 0.271);
  await walk(frontPoint(harvestClub, 4.954, 1.693));
  await look('light', frontPoint(harvestClub, 4.887, 0), 0.034);
  await walk(frontPoint(styleTime, -0.918, 1.705));
  await look('time', frontPoint(styleTime, 0.212, 0), 0.319);
  await walk(frontPoint(harvestClub, 1.241, 2.411));
  await walk(frontPoint(harvestClub, -5.721, 2.956));
  await walk(frontPoint(harvestClub, -8.311, 2.324));
  await walk(frontPoint(immoEntry, -0.167, 8.118));
  await look('opposite', frontPoint(immoEntry, 0.01, 0), 0.285);
  if (!baseline) await checkWalls([...square, ...lane]);
  await walk(frontPoint(immoDirk, -5.744, 5.424));
  await look('bouts', frontPoint(immoDirk, -0.996, 0), 0.269);
  await walk(frontPoint(immoDirk, -0.629, 4.64));
  await look('links', frontPoint(immoDirk, 0.54, 0), 0.169);
  await walk(frontPoint(immoDirk, 3.416, 3.966));
  await look('screens', frontPoint(immoDirk, 2.449, 0), 0.271);
  await walk(frontPoint(immoEntry, -0.274, 4.265));
  await look('diagonal', frontPoint(immoEntry, -0.09, 0), 0.163);
  await walk(frontPoint(immoEntry, -0.429, 2.149));
  await look('office', frontPoint(immoEntry, -0.118, 0), 0.196);
  await walk(frontPoint(immoGve, -3.459, 1.731));
  await look('cards', frontPoint(immoGve, -0.391, 0), 0.064);
  await walk(frontPoint(immoGve, -3.091, 5.884));
  await look('gve', frontPoint(immoGve, -1.927, 0), 0.135);
  await walk(frontPoint(immoGve, -1.228, 7.284));
  await look('high', frontPoint(immoGve, 0.019, 0), 0.961);
  await walk(frontPoint(immoGve, -0.192, 4.118));
  await look('black', frontPoint(immoGve, 0.109, 0), 0.141);
  await walk(frontPoint(immoGve, 1.385, 4.976));
  await look('past', frontPoint(immoGve, 5.507, -0.437), 0.168);
  await walk(frontPoint(moochie, -3.744, 5.306));
  await look('join', frontPoint(moochie, -3.084, 0), 0.238);
  await walk(frontPoint(moochie, -0.178, 5.086));
  await look('moochie', frontPoint(moochie, -0.182, 0), 0.107);
  await walk(frontPoint(moochie, 0.117, 5.916));
  await look('roof', frontPoint(moochie, 0.071, 0), 0.938);
  await walk(frontPoint(moochie, 3.611, 4.873));
  await look('right', frontPoint(moochie, 2.517, 0), 0.169);
  await walk(frontPoint(moochie, 6.292, 5.114));
  await look('reverse', frontPoint(moochie, -0.214, 0), 0.189);
  await walk(frontPoint(moochie, 7.465, 3.572));
  await look('north', frontPoint(moochie, 0.523, 0), 0.219);
  await walk(frontPoint(moochie, 4.294, 1.901));
  await look('letter', frontPoint(moochie, 2.894, 0), 0.181);
  await walk(frontPoint(moochie, 1.915, 1.959));
  await look('board', frontPoint(moochie, 1.403, 0), -0.064);
  await walk(frontPoint(moochie, -0.206, 1.973));
  await look('sign', frontPoint(moochie, -0.079, 0), 0.621);
  await walk(frontPoint(moochie, -0.343, 1.615));
  await look('yogurt', frontPoint(moochie, -0.351, 0), 0.087);
  if (!baseline) {
    await walk(frontPoint(moochie, moochie.door, 0.717));
    await threshold(frontPoint(moochie, moochie.door, -0.083), 'frozen');
    await walk(frontPoint(moochie, moochie.door, 1.682));
  }
  await walk(frontPoint(moochie, -2.616, 1.721));
  await look('counter', frontPoint(moochie, -2.625, 0), 0.008);
  await walk(frontPoint(immoGve, 0.123, 1.635));
  await look('listings', frontPoint(immoGve, -0.348, 0), 0.093);
  await walk(frontPoint(immoGve, -3.719, 1.652));
  await look('south', frontPoint(immoGve, 1.719, 0), 0.137);
  if (!baseline) {
    const count = await page.evaluate(() => ['Mathieu de Layensplein · Steps dresses', 'Mathieu de Layensplein · moochi',
      'Dirk Boutslaan · Harvest Club', 'Dirk Boutslaan · Gasia Fashion',
      'HarvestClub', 'HarvestClub_Door', 'StyleTime', 'ImmoGve', 'Moochie', 'Moochie_Door', 'Moochie_Sign']
      .map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1]);
    // Visit the post office, continue beyond the 92 m eviction radius
    // and repeat the same approach in reverse. Load order changes here.
    const route = [
      [-16.92, -41.866], [-0.797, -62.41], [10.414, -55.833], [28.232, -41.993],
      [32.641, -36.689], [63.937, -65.27], [76.22, -68.017],
    ].map(([x, z]) => ({ x, z }));
    for (const [i, p] of route.entries()) {
      await walk(p);
      if (i === 2) {
        await checkWalls([...square, ...lane]);
        await look('blick', frontPoint(deBlick, deBlick.door, 0), 0.162);
      }
      if (i === 3) {
        await checkWalls(lane);
        await look('post', frontPoint(postKruidvat, postKruidvat.door, 0), 0.184);
      }
    }
    assert.ok(await page.evaluate(() => !window.scene.getObjectByName('HarvestClub')));
    for (const p of route.slice(0, -1).reverse()) await walk(p);
    await page.waitForFunction(() => window.scene.getObjectByName('HarvestClub_Door'));
    await checkWalls([...square, ...lane]);
    await look('returned', frontPoint(moochie, moochie.door, 0), 0.119);
    await walk(frontPoint(immoEntry, -0.167, 8.118));
    await walk(frontPoint(harvestSquare, 1.321, 5.889));
    await checkWalls([...square, ...lane]);
    await look('back', frontPoint(harvestSquare, harvestClub.door, 0), 0.153);
  }
  await overhead(frontPoint(harvestClub, -4.121, 7.741), 75, -harvestClub.yaw);
  if (!baseline) {
    // Force the rain shader to link too. The full-program uniform count
    // is a conservative upper bound for the fragment shader alone.
    await page.keyboard.press('r');
    await page.keyboard.press('r');
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.1);
    const counts = await page.evaluate(() => {
      const renderer = window.lb.e.r;
      const gl = renderer.getContext();
      const columns = new Map([
        [gl.FLOAT_MAT2, 2], [gl.FLOAT_MAT3, 3], [gl.FLOAT_MAT4, 4], [gl.FLOAT_MAT2x3, 3],
        [gl.FLOAT_MAT2x4, 4], [gl.FLOAT_MAT3x2, 3], [gl.FLOAT_MAT3x4, 4], [gl.FLOAT_MAT4x2, 4], [gl.FLOAT_MAT4x3, 4],
      ]);
      const used = [];
      for (const { program } of renderer.info.programs) {
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
        if (gl.getUniformLocation(program, 'uRooms[0]') === null) continue;
        let vectors = 0;
        for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
          const u = gl.getActiveUniform(program, i);
          vectors += (columns.get(u.type) ?? 1) * u.size;
        }
        used.push(vectors);
      }
      return used;
    });
    console.log('WebGL 2 uniform vectors per program with shop openings', counts);
    assert.ok(counts.length >= 2 && Math.max(...counts) <= 224);
  }
});
