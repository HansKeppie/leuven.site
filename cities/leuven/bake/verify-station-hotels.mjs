import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { hotels, squareRoof } from '../../../shared/martelarenplein.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesDir } from '../../../server/src/core/load.ts';

await streetWalk('station-hotels', async ({ page, arrive, look, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Martelarenplein · Industriekoepel')?.count === 1 &&
    window.scene.getObjectByName('Chauffeur');
  const row = { x: 955, z: -142 };
  await arrive({ x: 1052, z: -168 }, row, ready);
  await look('doors', row, 0.044);
  const tops = await page.evaluate(() => {
    const row = window.scene.getObjectByName('Martelarenplein · hotels');
    const point = row.position.clone(),
      matrix = row.matrix.clone();
    const results = [];
    // Measure the highest vertex of every instanced roof part after
    // scaling and rotating the street model at each entrance.
    for (const part of row.children) {
      if (!/· (Koepel|Industriekoepel|Dakkapel|Royale|Nering|Kolommen|Fronton)$/.test(part.name)) continue;
      const positions = part.geometry.attributes.position;
      for (let i = 0; i < part.count; i++) {
        part.getMatrixAt(i, matrix);
        matrix.premultiply(part.matrixWorld);
        const top = point.clone();
        top.y = -Infinity;
        for (let j = 0; j < positions.count; j++) {
          point.fromBufferAttribute(positions, j).applyMatrix4(matrix);
          if (point.y > top.y) top.copy(point);
        }
        results.push({ part: part.name.split(' · ')[1], ...top });
      }
    }
    return results;
  });
  const floor = readStreetGround(tilesDir());
  for (const { part, x, y, z } of tops) {
    const high = floor(x, z) + squareRoof(x, z);
    console.log(part, y.toFixed(2), high.toFixed(2));
    assert.ok(high >= y, [part, x, y, z, high].join(','));
  }
  assert.equal(tops.filter((p) => p.part === 'Dakkapel').length, 5);
  assert.equal(tops.filter((p) => p.part === 'Fronton').length, 2);
  assert.ok(Math.abs(tops.find((p) => p.part === 'Koepel').y - 54.5) < 0.2);
  assert.ok(Math.abs(tops.find((p) => p.part === 'Industriekoepel').y - 52.2) < 0.2);

  await arrive({ x: 998, z: -151 }, row, ready);
  await look('avenue', row, 0.18);
  // Stand off the bus lane. A passing vehicle can briefly obscure a
  // window, but no sign or texture should drop out of the render list.
  async function checkSigns(malon = false) {
    const departures = await page.evaluate((malon) => {
      const engine = window.lb.e,
        now = performance.now();
      const scene = window.scene;
      const signs = [];
      const row = scene.getObjectByName('Martelarenplein · hotels');
      row.traverse((o) => {
        const names = malon
          ? /windows · gare$|lettering · HÔTEL/
          : /windows · (klimop|royale|industrie)$|lettering · (AUX|BIÈRES)/;
        if (names.test(o.name)) signs.push(o);
      });
      const tracks = {},
        missing = [];
      const rendered = new Set();
      for (const obj of signs) obj.onAfterRender = () => rendered.add(obj.id);
      engine.manual = true;
      try {
        for (let frame = 0; frame < 280; frame++) {
          rendered.clear();
          engine.frame(0.1, now + 100 * frame);
          for (const obj of signs)
            if (!rendered.has(obj.id) || !obj.material.map.image.width) {
              if (missing.length < 5) missing.push([frame, obj.name]);
            }
          for (const bus of scene.children) {
            if (!bus.visible || !bus.name.startsWith('Bus ')) continue;
            const { x, z } = bus.position;
            if (Math.abs(x - 1005) > 75 || Math.abs(z + 155) > 60) continue;
            const track = (tracks[bus.id] ??= { name: bus.name, x, z, distance: 0, frames: 0 });
            track.distance = Math.max(track.distance, Math.hypot(x - track.x, z - track.z));
            track.frames++;
          }
        }
      } finally {
        engine.manual = false;
      }
      return { tracks: Object.values(tracks), missing, signs: signs.map((o) => o.name) };
    }, malon);
    console.log(departures);
    assert.equal(departures.signs.length, malon ? 2 : 5);
    assert.deepEqual(departures.missing, []);
    assert.ok(departures.tracks.some((t) => t.distance > 28 && t.frames > 35));
  }
  await arrive({ x: 1010, z: -153 }, row, ready);
  await look('roadside', row, 0.117);
  await checkSigns();
  await shot('departed');
  const malon = hotels.find((h) => h.id === 'gare');
  await arrive({ x: 981, z: -159 }, malon, ready, true);
  await look('malon', malon, 0.237);
  await checkSigns(true);
  await shot('malon-departed');
  await arrive({ x: 990, z: -116 }, row, ready);
  await look('corners', { x: 953, z: -144 }, 0.247);

  const leftWindow = { x: 956.91, z: -189.01 };
  await arrive({ x: 956.22, z: -186.82 }, leftWindow, () => window.scene.getObjectByName('Affiche NatteLore')?.visible);
  const print = await page.evaluate(() => {
    const posters = window.scene.getObjectsByProperty('name', 'Affiche NatteLore');
    const poster = posters[0];
    const sport = window.scene.getObjectByName('Martelarenplein · windows · sport');
    const { width, height } = poster.material.map.image;
    return { count: posters.length, atSport: poster.parent === sport.parent, left: poster.position.x < 0, width, height };
  });
  assert.deepEqual(print, { count: 1, atSport: true, left: true, width: 512, height: 768 });
  await look('nattelore', leftWindow, -0.036);
});
