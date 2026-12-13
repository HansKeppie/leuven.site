// Run from the repository root with CITY=leuven node --import tsx and a running Leuven server.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';
import { readStreetFixtures, readStreetLayouts } from '../../../server/src/game/streetFixtures.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-central-storefronts', ...ids] = process.argv.slice(2);
const city = 'cities/leuven/static';
const shops = readStreetLayouts(city).details?.centralStorefronts ?? [];
const streets = ['Tiensestraat', 'Parijsstraat', 'Oude Markt', 'Grote Markt', 'Bondgenotenlaan'];
const nav = readWalkGrid(join(tilesDir(), 'game-nav.json'), readStreetFixtures(city));
assert.deepEqual(new Set(shops.map(s => s.street)), new Set(streets), 'Supply shop placements on all five streets');
assert.equal(new Set(shops.map(s => s.id)).size, shops.length, 'Duplicate storefront ID');

const terraceFixtures = [];
for (const shop of shops) {
  assert.ok(shop.id && shop.name && shop.address && shop.width > 2, `Missing named wall placement at ${shop.id}`);
  assert.match(shop.source, /^https?:\/\//, `Missing business reference for ${shop.id}`);
  assert.match(shop.panorama, /^https?:\/\//, `Missing panorama reference for ${shop.id}`);
  const a = shop.bearing * Math.PI / 180;
  function furniturePosition(along, outward) {
    return { x: shop.x - along * Math.cos(a) + outward * Math.sin(a), z: shop.z - along * Math.sin(a) - outward * Math.cos(a) };
  }
  for (const [along, outward] of shop.terrace?.tables ?? []) {
    const center = furniturePosition(along, outward);
    assert.ok(nav.fixtures.some(f => Math.hypot(f.x - center.x, f.z - center.z) < .02 && f.parts.some(p => p.bottom > .6 && p.top < 1)),
      `Missing table top at ${shop.id} (${along}, ${outward})`);
    assert.equal(nav.positionOpen(center), false, `Table centre is open at ${shop.id}`);
    terraceFixtures.push({ ...center, kind: 'table', shop: shop.id });
  }
  for (const [along, outward] of shop.terrace?.planters ?? []) {
    const center = furniturePosition(along, outward);
    assert.ok(nav.fixtures.some(f => Math.hypot(f.x - center.x, f.z - center.z) < .32 && f.parts.some(p => p.top > .4 && p.top < .7)),
      `Missing planter at ${shop.id} (${along}, ${outward})`);
    assert.equal(nav.positionOpen(center), false, `Planter centre is open at ${shop.id}`);
    terraceFixtures.push({ ...center, kind: 'planter', shop: shop.id });
  }
}

const underCanopies = ids.length === 1 && ids[0] === '--canopies';
const canopyIds = new Set(['notre-dame', 'gambrinus', 'moorinneken']);
function canopySpot(shop) {
  const a = shop.bearing * Math.PI / 180;
  // Start just inside the former roof footprint and walk parallel to the shopfront, between glazing and tables.
  const outward = 1.65, from = -1.35, to = 1.35;
  const location = along => ({
    x: shop.x - along * Math.cos(a) + outward * Math.sin(a),
    z: shop.z - along * Math.sin(a) - outward * Math.cos(a),
  });
  for (let d = from; d < to + .001; d += .1) {
    assert.ok(nav.positionOpen(location(d)), `${shop.name} pavement under the canopy blocked ${d.toFixed(2)} m along the wall`);
  }
  return { ...location(from), yaw: Math.atan2(Math.sin(a), -Math.cos(a)), dx: -Math.cos(a), dz: -Math.sin(a), key: 'KeyD' };
}

function viewingSpot(shop) {
  const angle = shop.bearing * Math.PI / 180;
  const nx = Math.sin(angle), nz = -Math.cos(angle);
  const front = Math.max(4.5, Math.min(12, shop.width * .93), (shop.terrace?.depth ?? 0) + 2.5);
  for (const distance of [front, front + 1, front - 1, 5, 4, 3.2, 7, 9, 12]) {
    for (const side of [0, -.7, .7, -1.5, 1.5, -2.3, 2.3]) {
      const x = shop.x + nx * distance - nz * side, z = shop.z + nz * distance + nx * side;
      if (!nav.positionOpen({ x, z })) continue;
      const yaw = Math.atan2(x - shop.x, z - shop.z);
      for (const sign of [1, -1]) {
        const dx = Math.cos(yaw) * sign, dz = -Math.sin(yaw) * sign;
        let clear = true;
        for (let d = .2; d <= 3.61; d += .2) {
          if (!nav.positionOpen({ x: x + dx * d, z: z + dz * d })) { clear = false; break; }
        }
        if (clear) return { x, z, yaw, dx, dz, key: sign === 1 ? 'KeyD' : 'KeyA' };
      }
    }
  }
  throw Error(`No pavement view and continuous approach at ${shop.street} ${shop.address} · ${shop.name}`);
}

function roamLink(spot) {
  const url = new URL(origin);
  url.searchParams.set('roam', [spot.x.toFixed(2), spot.z.toFixed(2), spot.yaw.toFixed(4)].join(','));
  return url.href;
}

const views = shops.map(shop => ({ shop, spot: viewingSpot(shop) }));
const canopyViews = underCanopies ? shops.filter(shop => canopyIds.has(shop.id)).map(shop => ({ shop, spot: canopySpot(shop) })) : [];
const selected = underCanopies ? canopyViews : ids.length === 1 && ids[0] === '--all' ? views : ids.length ? ids.map(id => {
  const view = views.find(v => v.shop.id === id);
  assert.ok(view, `Unknown storefront ID ${id}`);
  return view;
}) : streets.map(street => views.find(v => v.shop.street === street));
const errors = [], report = [];
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-renderer-backgrounding'] });
try {
  for (const { shop, spot } of selected) {
    const name = `${shop.street} ${shop.address} · ${shop.name}`;
    const url = roamLink(spot);
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.setDefaultTimeout(60000);
    page.on('pageerror', e => errors.push(`${name} ${e.message}`));
    page.on('console', e => { if (/shader error|webgl.*invalid|mergeGeometries.*failed/i.test(e.text())) errors.push(`${name} ${e.text()}`); });
    await page.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', '"medium"');
      localStorage.setItem('lb.met', 'true');
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.keyboard.press('v');
    await page.evaluate(() => {
      const post = window.lb.e.post, render = post.render;
      post.render = function (scene, camera, ...args) {
        window.storeReview = { scene, camera, draw: () => render.call(this, scene, camera, ...args) };
        return render.call(this, scene, camera, ...args);
      };
    });
    await page.locator('.boot').waitFor({ state: 'detached' });
    await page.waitForFunction(name => window.storeReview?.scene.getObjectByName('Core Leuven storefronts')?.getObjectByName(name) &&
      window.lb.U.uHour.value === 14.25 && window.lb.e.city.pending === 0, name);
    if (!report.length) {
      const missing = await page.evaluate(expected => {
        const { scene, camera } = window.storeReview;
        const instances = [], matrix = camera.matrixWorld.clone();
        scene.traverseVisible(object => {
          if (!object.isInstancedMesh || !/^Terrace (stone|cup|wood|coffee|trough)$/.test(object.name)) return;
          for (let i = 0; i < object.count; i++) {
            object.getMatrixAt(i, matrix);
            matrix.premultiply(object.matrixWorld);
            instances.push({ kind: object.name === 'Terrace trough' ? 'planter' : 'table', x: matrix.elements[12], z: matrix.elements[14] });
          }
        });
        return expected.filter(e => !instances.some(p => e.kind === p.kind && Math.hypot(e.x - p.x, e.z - p.z) < .02));
      }, terraceFixtures);
      assert.deepEqual(missing, [], 'Rendered terrace furniture must line up with the walk fixtures');
    }
    const model = await page.evaluate(name => {
      const { scene, camera, draw } = window.storeReview;
      const group = scene.getObjectByName('Core Leuven storefronts'), model = group.getObjectByName(name);
      const eye = camera.position, world = model.getWorldPosition(eye.clone());
      const center = world.clone(); center.y += 1.72;
      const aim = center.project(camera);
      const geometries = new Set();
      model.traverseVisible(o => { if (o.isMesh && o.geometry.getAttribute('position')?.count) geometries.add(o.geometry); });
      // Two draws of the same frozen scene distinguish an exposed facade from geometry buried behind a city wall.
      const sample = document.createElement('canvas'); sample.width = 180; sample.height = 112;
      const context = sample.getContext('2d', { willReadFrequently: true });
      function pixels() {
        draw();
        context.drawImage(document.querySelector('#city'), 0, 0, sample.width, sample.height);
        return context.getImageData(0, 0, sample.width, sample.height).data;
      }
      let background;
      try { model.visible = false; background = pixels(); } finally { model.visible = true; }
      const foreground = pixels();
      let changed = 0;
      for (let i = 0; i < background.length; i += 4) {
        const difference = Math.abs(foreground[i] - background[i]) + Math.abs(foreground[i+1] - background[i+1]) + Math.abs(foreground[i+2] - background[i+2]);
        if (difference > 15) changed++;
      }
      const cleanup = { group, disposed: 0 };
      for (const geometry of geometries) geometry.addEventListener('dispose', () => cleanup.disposed++);
      window.storeCleanup = cleanup;
      return { x: world.x, z: world.z, eyeX: eye.x, eyeY: eye.y, eyeZ: eye.z, meshes: geometries.size,
        clipX: aim.x, clipY: aim.y, clipZ: aim.z, visibleFraction: changed / (sample.width * sample.height) };
    }, name);
    await page.screenshot({ path: join(output, shop.id + (underCanopies ? '-canopy' : '') + '.jpg'), quality: 91 });
    assert.ok(Math.hypot(model.x - shop.x, model.z - shop.z) < .35, `${name} moved off its wall`);
    assert.ok(Math.hypot(model.eyeX - spot.x, model.eyeZ - spot.z) < .45, `${name} spawn moved off its pavement`);
    assert.ok(model.meshes > 1 && Math.abs(model.clipX) < (underCanopies ? 1 : .35) && Math.abs(model.clipY) < .95 && Math.abs(model.clipZ) <= 1,
      `${name} geometry out of view ${JSON.stringify(model)}`);
    assert.ok(model.visibleFraction > .007, `${name} covers only ${(model.visibleFraction * 100).toFixed(2)}% of the frame`);
    await page.keyboard.down(spot.key);
    try {
      await page.waitForFunction(({ dx, dz, eyeX, eyeZ }) => {
        const p = window.storeReview.camera.position;
        return (p.x - eyeX) * dx + (p.z - eyeZ) * dz > 2.2;
      }, { ...spot, ...model }, { timeout: 10000 });
    } finally { await page.keyboard.up(spot.key); }
    const walked = await page.evaluate(({ dx, dz, eyeX, eyeZ }) => {
      const p = window.storeReview.camera.position;
      return (p.x - eyeX) * dx + (p.z - eyeZ) * dz;
    }, { ...spot, ...model });
    await page.getByRole('button', { name: 'Map', exact:true }).click();
    await page.waitForFunction(() => !window.storeCleanup.group.parent && window.storeCleanup.disposed > 0);
    await page.close();
    report.push({ id: shop.id, name, url, walkMetres: +walked.toFixed(2), ...model });
    console.log(name, `${walked.toFixed(2)} m walked`, `${model.meshes} mesh geometries`);
  }
  assert.deepEqual(errors, []);
  await writeFile(join(output, 'verification.json'), JSON.stringify({ accessible: views.length, tables: terraceFixtures.filter(p => p.kind === 'table').length, planters: terraceFixtures.filter(p => p.kind === 'planter').length, views: views.map(({ shop, spot }) => ({ id: shop.id, url: roamLink(spot) })), captures: report }, null, 2) + '\n');
} finally { await browser.close(); }
