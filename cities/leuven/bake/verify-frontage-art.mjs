// From the repository root: node cities/leuven/bake/verify-frontage-art.mjs [output directory] [catalogue|--civic|--fabric|--corners].
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const output = resolve(process.argv[2] ?? '/tmp/leuven-frontage-art');
await mkdir(output, { recursive: true });
const defaultCatalogue = 'cities/leuven/static/game/street-details.json';
const catalogue = process.argv[3] ?? defaultCatalogue;
const fabricSamples = [];
for (let style = 0; style < 7; style++) {
  for (const width of [4, 7, 12, 18]) {
    fabricSamples.push({ id: `fabric-${style}-${width}`, name: `Palette ${style + 1}, ${width} m specimen`,
      street: style < 4 ? 'Residential windows' : 'Shop windows', width, style });
  }
}
// Dimensions below suit a specimen strip. These are isolated architectural studies.
const input = catalogue === '--civic' ? [
  {id: 'church-portal', name: 'Sint-Pieterskerk, clock and portal', width: 12},
  {id: 'church-bay', name: 'Sint-Pieterskerk, tracery bay', width: 4.8},
  {id: 'college-front', name: 'Heilige Drievuldigheidscollege', width: 48.05},
  {id: 'rega-front', name: 'Rega wing', width: 22},
  {id: 'tafelrond-main', name: 'Tafelrond, main bays', width: 24},
  {id: 'tafelrond-side', name: 'Tafelrond, side bays', width: 15},
  {id: 'station-centre', name: 'Leuven station, central pavilion', width: 24},
  {id: 'sancta-maria', name: 'Sancta Maria', width: 10},
].map(item => ({ ...item, street: 'Civic architecture' })) :
  catalogue === '--fabric' ? fabricSamples : JSON.parse(await readFile(catalogue === '--corners' ? defaultCatalogue : catalogue, 'utf8'));
const centralStorefronts = catalogue === '--corners'
  ? input.centralStorefronts.filter(item => item.corner).map(item => ({ ...item, id: 'corner-' + item.id,
      sourceId: item.id, name: item.name + ' · return', width: item.corner.width }))
  : Array.isArray(input) ? input : input.centralStorefronts;
assert.ok(centralStorefronts?.length, 'Supply a storefront catalogue');
// The specimen stage needs only names and dimensions; façades stand beside one another in catalogue order.
const specimens = centralStorefronts.map(({ id, name, street, width, sourceId }) => ({ id, name, street, width, sourceId }));
assert.equal(new Set(specimens.map(s => s.id)).size, specimens.length, 'Duplicate storefront ID');
const collections = new Map();
for (const specimen of specimens) {
  assert.match(specimen.id, /^[\w-]+$/, 'The storefront ID must be usable as an image filename');
  assert.ok(specimen.name && specimen.street && Number.isFinite(specimen.width) && specimen.width > 0,
    `Incomplete catalogue row for ${specimen.id}`);
  if (!collections.has(specimen.street)) collections.set(specimen.street, []);
  collections.get(specimen.street).push(specimen);
}
const server = await createServer({
  configFile: false, root: resolve('web'), logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, fs: { allow: [resolve('.')] } },
  plugins: [{
    name: 'frontage-specimen-stage',
    configureServer(vite) {
      if (catalogue === '--civic') vite.middlewares.use('/portal.glb', async (_, res) => {
        res.end(await readFile('cities/leuven/static/game/Pietersportaal.glb'));
      });
      vite.middlewares.use('/frontage-preview', (_, res) => {
        res.setHeader('content-type', 'text/html');
        res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#e4e3df}canvas{display:block}</style><main></main>');
      });
    },
    resolveId(id) {
      if (id === '/frontage-builders.js') return '\0frontage-builders';
    },
    load(id) {
      if (id !== '\0frontage-builders') return;
      return `export * as THREE from 'three';
        export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
        export { buildLeuvenMarketFront, buildLeuvenMarketCorner } from '/src/game/leuvenMarketFronts.ts';
        export { buildLeuvenShopfront } from '/src/game/leuvenShopfronts.ts';
        export * as landmarks from '/src/game/leuvenLandmarks.ts';
        ${catalogue === '--fabric' ? "export { leuvenCorridorFabric } from '/src/game/leuvenCorridorFabric.ts';" : 'export const leuvenCorridorFabric = undefined;'}`;
    },
  }],
});
await server.listen();
const browser = await chromium.launch({ channel: 'chrome' });
const report = [], joins = [], errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 720 } });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (/shader error|webgl.*invalid|mergeGeometries.*fail/i.test(e.text())) errors.push(e.text()); });
  await page.goto(new URL('/frontage-preview', server.resolvedUrls.local[0]).href);
  await page.evaluate(async ({ fabricSpans, civicPreview }) => {
    const { THREE: T, GLTFLoader, buildLeuvenMarketFront, buildLeuvenMarketCorner, buildLeuvenShopfront, landmarks, leuvenCorridorFabric } = await import('/frontage-builders.js');
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(1080, 720); document.querySelector('main').append(renderer.domElement);
    const scene = new T.Scene(); scene.background = new T.Color('#dedcd5');
    scene.add(new T.HemisphereLight('#fff8e9', '#b6b1a6', 1.8));
    const sun = new T.DirectionalLight('#fff5d9', 1.5); sun.position.set(-6, 12, 9); scene.add(sun);
    const camera = new T.PerspectiveCamera(42, 1.5, .05, 200);
    const row = new T.Group(); scene.add(row);
    const fabric = new Map();
    const portal = civicPreview && (await new GLTFLoader().loadAsync('/portal.glb')).scene;
    if (portal) portal.traverse(o => {
      if (o.isMesh) o.material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
    });
    if (leuvenCorridorFabric) {
      const root = new T.Group(), material = new T.MeshStandardMaterial({ vertexColors: true });
      let floor = 0;
      const runtime = leuvenCorridorFabric(root, material, () => floor, { Specimens: fabricSpans });
      runtime.update(0, 0, 1);
      const batches = root.getObjectByName('Surveyed street frontage').children;
      if (batches.length !== 28 || batches.some(mesh => !mesh.visible || mesh.count !== 1)) {
        throw Error('Expected 28 visible fabric specimens, found ' + batches.length + ' batches');
      }
      const matrix = new T.Matrix4();
      batches.forEach((mesh, i) => {
        mesh.getMatrixAt(0, matrix);
        const width = Math.round(matrix.elements[0]);
        const id = 'fabric-' + Math.floor(i / 4) + '-' + width;
        fabric.set(id, mesh.geometry.clone().applyMatrix4(matrix));
      });
      runtime.update(500, 500, 1);
      if (batches.some(mesh => mesh.visible)) throw Error('Fabric failed distance culling');
      floor = 1.25;
      runtime.update(0, 0, 2);
      for (const mesh of batches) {
        mesh.getMatrixAt(0, matrix);
        if (!mesh.visible || matrix.elements[13] !== floor) throw Error('Fabric failed updated ground height');
      }
      runtime.dispose();
      if (root.children.length) throw Error('Fabric root retained after disposal');
      material.dispose();
    }
    function clear() {
      const meshes = new Set(), materials = new Set(), textures = new Set();
      row.traverse(o => {
        if (!o.isMesh) return;
        meshes.add(o.geometry);
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          materials.add(m);
          for (const t of Object.values(m)) if (t?.isTexture) textures.add(t);
        }
      });
      row.clear(); meshes.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
    }
    function setRow(specimens) {
      clear();
      let left = 0;
      const civic = new Map([
        ['church-bay', landmarks.churchBay],
        ['college-front', landmarks.collegeFront], ['rega-front', landmarks.regaFront],
        ['tafelrond-main', w => landmarks.tafelrondFront(w, true)], ['tafelrond-side', landmarks.tafelrondFront],
        ['station-centre', w => landmarks.stationFront(w, 2, 3, true)], ['sancta-maria', landmarks.sanctaMaria],
      ]);
      return specimens.map(s => {
        const mesh = geometry => new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true }));
        const corner = s.sourceId && buildLeuvenMarketCorner(s.sourceId, s.width);
        const source = s.sourceId ?? s.id;
        const group = s.id === 'church-portal' && portal ? portal : fabric.has(s.id) ? mesh(fabric.get(s.id).clone()) : civic.has(s.id) ? mesh(civic.get(s.id)(s.width))
          : corner ?? buildLeuvenMarketFront(source, s.width) ?? buildLeuvenShopfront(source, s.width);
        group.name = s.id; group.position.x = left + s.width / 2; left += s.width;
        row.add(group); group.updateMatrixWorld(true);
        let meshes = 0, triangles = 0;
        group.traverse(o => {
          if (!o.isMesh) return;
          const materials = Array.isArray(o.material) ? o.material : [o.material];
          if (!materials.length || materials.some(m => !m?.isMaterial)) throw Error('Invalid material on ' + s.id);
          const positions = o.geometry.getAttribute('position');
          for (const value of positions.array) if (!Number.isFinite(value)) throw Error('Invalid vertex on ' + s.id);
          triangles += (o.geometry.index?.count ?? positions.count) / 3; meshes++;
        });
        const bounds = new T.Box3().setFromObject(group);
        return { id: s.id, specializedCorner: s.sourceId ? Boolean(corner) : undefined, x: group.position.x, clearWidth: s.width, meshes, triangles,
          low: bounds.min.toArray(), high: bounds.max.toArray() };
      });
    }
    function frame(id, angle, shopLevel) {
      const g = row.getObjectByName(id), b = new T.Box3().setFromObject(g), center = b.getCenter(new T.Vector3());
      const size = b.getSize(new T.Vector3());
      const d = shopLevel ? Math.min(7.5, Math.max(4.8, size.x * .9)) : Math.max(size.x * .91, size.y * 1.57, 4.8);
      if (shopLevel) center.y = 2.1;
      camera.position.set(center.x + d * Math.sin(angle), shopLevel ? 1.7 : 2.45, center.z + d * Math.cos(angle));
      camera.lookAt(center.x, center.y, center.z); renderer.render(scene, camera);
      // Compare the same camera and light with only the target hidden. A neighboring shell can mask a valid mesh.
      const scratch = document.createElement('canvas'); scratch.width = 120; scratch.height = 80;
      const ctx = scratch.getContext('2d', { willReadFrequently: true });
      function pixels() { renderer.render(scene, camera); ctx.drawImage(renderer.domElement, 0, 0, 120, 80); return ctx.getImageData(0, 0, 120, 80).data; }
      let back; try { g.visible = false; back = pixels(); } finally { g.visible = true; }
      const front = pixels(); let changed = 0;
      for (let i = 0; i < front.length; i += 4) {
        const delta = Math.abs(front[i] - back[i]) + Math.abs(front[i+1] - back[i+1]) + Math.abs(front[i+2] - back[i+2]);
        if (delta > 16) changed++;
      }
      // Isolate the shop silhouette so a near-identical front can be reviewed even when its neighbours differ.
      const silhouette = [], palette = [];
      for (let by = 0; by < 8; by++) for (let bx = 0; bx < 12; bx++) {
        let count = 0;
        const rgb = [0, 0, 0];
        for (let sy = 0; sy < 10; sy += 2) for (let sx = 0; sx < 10; sx += 2) {
          const i = ((by * 10 + sy) * 120 + bx * 10 + sx) * 4;
          if (Math.abs(front[i] - back[i]) + Math.abs(front[i+1] - back[i+1]) + Math.abs(front[i+2] - back[i+2]) > 16) {
            count++;
            for (let channel = 0; channel < 3; channel++) rgb[channel] += front[i + channel];
          }
        }
        silhouette.push(count >= 13 ? 1 : 0);
        palette.push(...rgb.map(channel => count >= 13 ? Math.round(channel / count) : 0));
      }
      return { fraction: changed / (120 * 80), silhouette: silhouette.join(''), palette };
    }
    function joint(x) {
      camera.position.set(x, 2.4, 6.3);
      camera.lookAt(x, 1.75, .1);
      renderer.render(scene, camera);
    }
    window.frontageStage = { setRow, frame, joint, clear() { clear(); for (const geometry of fabric.values()) geometry.dispose(); } };
  }, { fabricSpans: fabricSamples.map(({ width, style }) => [0, 0, 180, width, style]), civicPreview: catalogue === '--civic' });
  async function captureModel(street, p) {
    assert.ok(p.meshes > 0 && p.triangles > 0, `${p.id} has no renderable mesh`);
    assert.ok(p.high[1] > 2 && p.high[2] - p.low[2] > .2, `${p.id} has a flat or incomplete envelope`);
    const views = [];
    for (const [label, angle] of [['left', -.48], ['front', 0], ['right', .48]]) {
      const { fraction, silhouette, palette } = await page.evaluate(([id, a]) => window.frontageStage.frame(id, a), [p.id, angle]);
      await page.screenshot({path: join(output, `${p.id}-${label}.jpg`), quality: 81});
      assert.ok(fraction > .012, `${p.id} has no visible detail in the ${label} view`);
      views.push({ view: label, fraction: +fraction.toFixed(4), silhouette, palette });
    }
    const shopLevel = p.high[1] > 6;
    if (shopLevel) {
      const { fraction } = await page.evaluate(id => window.frontageStage.frame(id, 0, true), p.id);
      await page.screenshot({path: join(output, `${p.id}-shop-level.jpg`), quality: 81});
      assert.ok(fraction > .012, `${p.id} has no visible ground-floor detail`);
    }
    report.push({ street, ...p, views, shopLevel });
  }
  for (const [street, pieces] of collections) {
    for (let first = 0; first < pieces.length; first += 6) {
      // Keep at most eight detailed models alive while preserving both neighbours at every batch boundary.
      const start = Math.max(0, first - 1), end = Math.min(first + 6, pieces.length);
      const batch = pieces.slice(start, end + 1);
      const row = await page.evaluate(p => window.frontageStage.setRow(p), batch);
      for (let i = first; i < end; i++) {
        const p = row[i - start];
        await captureModel(street, p);
        if (i === 0) continue;
        const left = row[i - start - 1];
        await page.evaluate(x => window.frontageStage.joint(x), p.x - p.clearWidth / 2);
        const file = `${left.id}--${p.id}.jpg`;
        await page.screenshot({path: join(output, file), quality: 81});
        joins.push({ street, left: left.id, right: p.id, file });
      }
    }
    console.log(street, `${pieces.length} models, ${pieces.length * 3} single-model views and ${pieces.length - 1} specimen joins`);
  }
  await page.evaluate(() => window.frontageStage.clear());
  assert.deepEqual(errors, []);
  const similar = [];
  for (let i = 0; i < report.length; i++) for (let j = i + 1; j < report.length; j++) {
    const a = report[i], b = report[j];
    const changed = a.views.reduce((n, view, k) => n + [...view.silhouette].filter((bit, at) => bit !== b.views[k].silhouette[at]).length, 0);
    if (changed > 8) continue;
    let difference = 0, samples = 0;
    for (const [k, view] of a.views.entries()) {
      const other = b.views[k];
      for (let j = 0; j < view.silhouette.length; j++) {
        if (view.silhouette[j] !== '1' || other.silhouette[j] !== '1') continue;
        for (let c = 0; c < 3; c++) difference += Math.abs(view.palette[j*3+c] - other.palette[j*3+c]);
        samples += 3;
      }
    }
    similar.push({ a: a.id, b: b.id, changedBits: changed, meanColourDifference: +(difference / Math.max(1, samples)).toFixed(1) });
  }
  similar.sort((a, b) => a.meanColourDifference - b.meanColourDifference);
  const models = report.map(model => ({ ...model, views: model.views.map(({ palette, ...view }) => view) }));
  await writeFile(join(output, 'frontage-art.json'), JSON.stringify({ models, joins, similar }, null, 2) + '\n');
  function escapeText(value) {
    return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  }
  function thumbnail(file, label) {
    return `<a href="${file}" title="${escapeText(label)}"><img loading="lazy" src="${file}" alt="${escapeText(label)}"></a>`;
  }
  const sections = [];
  for (const [street, pieces] of collections) {
    const cards = pieces.map(({ id, name }) => {
      const views = ['left', 'front', 'right'].map(view => thumbnail(`${id}-${view}.jpg`, `${name}, ${view} view`));
      const joint = joins.find(item => item.right === id);
      const jointLink = joint ? ` <a href="${joint.file}">View join with previous model</a>` : '';
      const shopLevelLink = models.find(model => model.id === id)?.shopLevel
        ? ` <a href="${id}-shop-level.jpg">View ground floor</a>` : '';
      return `<figure><figcaption>${escapeText(name)}</figcaption><div>${views.join('')}</div>${shopLevelLink}${jointLink}</figure>`;
    });
    sections.push(`<section><h2>${escapeText(street)}</h2>${cards.join('\n')}</section>`);
  }
  const index = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <title>Leuven frontage art review</title><style>
    body{font:16px/1.45 system-ui,sans-serif;max-width:84rem;margin:2rem auto;padding:0 1rem}
    figure{margin:0 0 2rem}figcaption{font-weight:600}figure div{display:flex;gap:.3rem}
    figure div a{width:33.33%}img{width:100%;height:auto}figure>a{font-size:.875rem}
    </style><h1>Leuven frontage art review</h1>${sections.join('\n')}\n`;
  await writeFile(join(output, 'index.html'), index);
} finally { await browser.close(); await server.close(); }
