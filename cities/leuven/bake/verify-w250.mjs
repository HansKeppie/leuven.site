import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import {
  deBlick,
  deBlickSide,
  frontPoint,
  harvestClub,
  harvestSquare,
  styleTime,
  immoGve,
  immoDirk,
  immoEntry,
  moochie,
  postKruidvat,
  postSide,
} from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
// Start inside the W236 walk. Cross the bend, follow the bookshop to
// Vaartstraat, then turn round to check both signs from the east.
const pt = (u, d) => frontPoint({ x: 41.67, z: -121.8, yaw: 0.4766 }, u, d);
const tea = (u, d) => frontPoint({ x: 78.68, z: -143.13, yaw: 0.5318 }, u, d);
const arch = pt(-2.97, 0),
  glass = pt(2.46, 0),
  gate = tea(-0.18, 0);

await streetWalk('w250', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:03:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Schrijnmakersstraat · Barboek')
    : () => window.scene?.getObjectByName('Barboek_Name');
  const square = [harvestClub, harvestSquare, styleTime, immoDirk, immoEntry, immoGve, moochie];
  const lane = [deBlick, deBlickSide, postKruidvat, postSide];
  async function checkWalls(faces) {
    const result = await page.evaluate((faces) => {
      const { uRooms, uRoomCount, uRoomSize } = window.lb.U;
      const oldWalls = faces.filter(({ x, z }) => {
        for (let i = 0; i < uRoomCount.value; i++) {
          const a = uRooms.value[i],
            b = uRoomSize.value[i];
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
  await arrive(
    pt(-54.34, 27.44),
    { x: 9, z: -65 },
    () => window.scene?.getObjectByName('DeBlick_Door'),
    process.env.SMALL === '1',
  );
  await look('junction', { x: 9, z: -65 }, 0.143);
  await page.waitForFunction(
    () => window.scene?.getObjectByName('HarvestClub_Door') && window.scene?.getObjectByName('Moochie_Door'),
  );
  await page.waitForFunction(ready);
  await checkWalls([...lane, ...square, ...(baseline ? [] : [arch])]);
  await walk(pt(-56.22, 30));
  await walk(pt(-43.82, 21.82));
  await look('turn', pt(-22, 5), 0.104);
  await walk(pt(-31.4, 13.55));
  await walk(pt(-20.85, 5.65));
  await page.waitForFunction(ready);
  await look('lane', pt(5.3, 1.8), 0.111);
  await walk(pt(-9.14, 4.52));
  await look('arrival', pt(1, 0.53), 0.172);
  await walk(pt(-6.48, 3.8));
  await look('blade', arch, 0.328);
  await walk(pt(-2.96, 5.92));
  await look('arch', arch, 0.124);
  await look('name', arch, 0.446);
  await walk(pt(-2.97, 2.52));
  await look('entrance', arch, 0.157);
  if (!baseline) {
    await walk(pt(-2.97, -0.8));
    await look('passage', pt(-2.97, -4.4), 0.012);
    await walk(pt(-2.97, -3.933));
    await look('threshold', pt(-2.81, -4.82), -0.212);
    await walk(pt(-2.97, 2.28));
    await look('rack', pt(-0.08, 1.159), -0.164);
  }
  await walk(pt(-1.5, 4.16));
  await look('front', pt(3.21, 1.53), 0.124);
  await walk(pt(0.26, 3.743));
  await look('spines', pt(0.45, 0), 0.052);
  await walk(pt(2.37, 6.12));
  await look('barboek', glass, 0.164);
  await look('lintels', glass, 0.582);
  await walk(pt(4.15, 3.12));
  await look('chairs', pt(4.22, 0.55), -0.144);
  await walk(pt(7.46, 4.478));
  await look('awning', pt(5.028, 0.051), 0.414);
  await walk(pt(11.9, 3.68));
  await look('east', pt(3.716, 0.32), 0.153);
  await walk(pt(15, 4.41));
  await look('return', pt(8, 0.33), 0.286);
  await walk(pt(25, 3.55));
  await look('distance', gate, 0.123);
  await walk(tea(-10.2, 4.46));
  await look('tea', gate, 0.142);
  await walk(tea(-6.13, 3.58));
  await look('cloth', gate, 0.091);
  await walk(tea(-3.16, 4.761));
  await look('pearls', tea(-1.24, 2.08), -0.043);
  await walk(tea(0.36, 6.248));
  await look('shop', gate, 0.19);
  await look('top', gate, 0.586);
  await walk(tea(0.48, 2.97));
  await look('door', gate, 0.082);
  if (!baseline) {
    await walk(tea(0.27, 0.876));
    await look('menu', tea(-0.504, -1.27), 0.022);
    await walk(tea(0.48, 2.98));
    await look('straw', tea(-1.24, 2.08), -0.201);
  }
  await walk(tea(4.34, 4.22));
  await look('cafe', tea(0.03, 1.2), 0.061);
  await walk(tea(8.43, 2.4));
  await look('corner', tea(2.322, 0.02), 0.176);
  await walk(tea(9.12, -6.14));
  await look('side', tea(4.29, -3.39), 0.282);
  await walk(tea(11.42, 0.825));
  await look('junctionTea', tea(3.56, -0.52), 0.104);
  await walk(tea(9.338, 4.132));
  await look('street', tea(-4.22, 1.74), 0.121);
  await walk(tea(3.98, 2.851));
  await look('sign', tea(3.191, 0.32), 0.756);
  await walk(tea(0.273, 4.083));
  await walk(tea(-6.406, 3.26));
  await look('both', pt(2, 0.72), 0.102);
  await walk(pt(17.91, 3.691));
  await look('books', pt(3.31, 0.84), 0.153);
  if (!baseline) await checkWalls([arch, glass, gate, tea(4.398, -3.412)]);
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      'Schrijnmakersstraat · Barboek',
      "Schrijnmakersstraat · Bubble Tea Shop T'more enjoy",
      'Barboek_Name',
      'Barboek_Entry',
      'TMore_Name',
      'TMore_Entry',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 1, 0, 0, 0, 0] : [0, 0, 1, 1, 1, 1]);
  await overhead(pt(21.33, 1.07), 76, -0.4766);
});
