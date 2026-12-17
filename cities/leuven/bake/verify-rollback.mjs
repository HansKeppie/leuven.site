import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import { tilesDir } from '../../../server/src/core/load.ts';

const [port = '8798', out = 'shots/rollback'] = process.argv.slice(2);
assert.match(port, /^\d{1,5}$/);
const origin = 'http://127.0.0.1:' + port;
const map = JSON.parse(readFileSync(join(tilesDir(), 'meta.json'), 'utf8')).v;
const digest = data => createHash('sha256').update(data).digest('hex');
const history = JSON.parse(readFileSync('cities/leuven/bake/navigation-releases.json', 'utf8'));
const overlay = execFileSync('tar', ['-xOzf', 'cities/leuven/bake/market-overlay.tar.gz', 'meta.json']);
assert.equal(map, JSON.parse(overlay).v, 'Install the release map and overlay before checking rollback');
const env = {
  ...process.env, HOST: '127.0.0.1', PORT: port, DISABLE_ADAPTERS: '.', PUBLIC_URL: '',
  TILES_DIR: resolve(tilesDir(), '..'), DATA_DIR: 'test-storage',
};
mkdirSync(out, { recursive: true });
const staging = mkdtempSync(resolve(out, 'builds-'));
const errors = [], results = [];
let server, browser;

// Snapshot both commits in private directories. No checkout, reset or writes
// to the installed tiles, the active build, an existing database or a profile.
function build(ref) {
  const sha = execFileSync('git', ['rev-parse', '--verify', ref + '^{commit}'], { encoding: 'utf8' }).trim();
  const cwd = join(staging, sha);
  mkdirSync(cwd);
  const tar = cwd + '.tar';
  execFileSync('git', ['archive', '--output', tar, sha, '--', 'cities/leuven', 'registry', 'server', 'shared',
    'tests', 'tools', 'web', 'package.json', 'package-lock.json', 'tsconfig.json']);
  execFileSync('tar', ['-xf', tar, '-C', cwd]);
  rmSync(tar);
  // The baseline predates the screen-reader test package. Every dependency
  // used in the older build must still resolve to the original version.
  const packages = path => JSON.parse(readFileSync(join(path, 'package-lock.json'), 'utf8')).packages;
  const installed = packages('.');
  for (const [name, pkg] of Object.entries(packages(cwd))) {
    if (!name) continue;
    assert.equal(installed[name]?.version, pkg.version, 'Different dependency ' + name + ' in ' + sha);
    assert.equal(installed[name]?.integrity, pkg.integrity, 'Different package contents for ' + name);
  }
  const tiles = 'cities/leuven/tiles.env';
  // A repository rename changes the download URL. Keep comparing all file names and checksums.
  const mapPackage = path => readFileSync(path, 'utf8').replace(/^CITY_URL=.*$/m, '');
  assert.equal(mapPackage(join(cwd, tiles)), mapPackage(tiles), 'Different map package in ' + sha);
  symlinkSync(resolve('node_modules'), join(cwd, 'node_modules'), 'dir');
  console.log('Building', sha);
  execFileSync('npm', ['run', 'build'], { cwd, env, stdio: 'inherit' });
  const html = readFileSync(join(cwd, 'dist/index.html'), 'utf8').replaceAll('%PUBLIC_URL%', '');
  const entry = html.match(/\/assets\/index-[\w-]+\.js/)[0];
  const files = { [entry]: digest(readFileSync(join(cwd, 'dist', entry))) };
  for (const name of ['Begijnhof.glb', 'Survivor.glb', 'leuven.bin']) {
    const path = join(cwd, 'dist/game', name);
    const compressed = existsSync(path + '.gz');
    const data = readFileSync(compressed ? path + '.gz' : path);
    files['/game/' + name + '?v=' + digest(data).slice(0, 12)] = digest(compressed ? gunzipSync(data) : data);
  }
  for (const name of ['game-nav.json', 'walk-clearance.bin', 'footing.bin']) {
    files['/city/' + name + '?v=' + map] = history[map][name];
  }
  return { cwd, sha, html, entry, files };
}

async function start({ cwd }) {
  server = spawn(process.execPath, ['--import', 'tsx', 'server/src/main.ts'], {
    env: { ...env, NODE_ENV: 'production' }, cwd, stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Local server did not start')), 30000);
    server.once('exit', code => {
      clearTimeout(timer);
      reject(Error('Local server exited ' + code));
    });
    server.stdout.on('data', data => {
      if (data.toString().includes('server on http')) {
        clearTimeout(timer);
        resolve();
      }
    });
  });
}

async function stop() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const exited = once(server, 'exit');
  server.kill('SIGTERM');
  await exited;
  server = undefined;
}

async function check(page, release, stage, count, ids) {
  const response = await page.goto(origin + '/?roam=-184.45,905.27,1.524', { waitUntil: 'domcontentloaded' });
  assert.equal(response.status(), 200);
  assert.equal(response.headers()['cache-control'], 'no-cache');
  assert.ok(await response.text() === release.html, 'Incorrect HTML for ' + stage);
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.waitForSelector('.roam-interact button:text("Take postcard")');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  assert.equal(await page.evaluate(() => window.lb.e.city.version), map);
  assert.equal(await page.evaluate(() => document.querySelector('script[type="module"]').src), origin + release.entry);

  // Check resources the game itself requested before looking up the decoded
  // response in the HTTP cache. A cache miss here cannot fetch from the network.
  const resources = await page.evaluate(async paths => {
    const entries = performance.getEntriesByType('resource');
    return await Promise.all(paths.map(async path => {
      const url = location.origin + path;
      const timing = entries.find(e => e.name === url);
      if (!timing?.decodedBodySize) throw Error('Game did not load ' + path);
      const response = await fetch(url, { cache: 'only-if-cached', mode: 'same-origin' });
      if (!response.ok) throw Error('Not cached ' + path);
      const bytes = await response.arrayBuffer();
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const sha = Array.from(hash, b => b.toString(16).padStart(2, '0')).join('');
      return { path, sha, bytes: bytes.byteLength, cached: timing.transferSize === 0 };
    }));
  }, Object.keys(release.files));
  const warmed = new Set(results.flatMap(run => run.resources.map(r => r.path)));
  for (const item of resources) {
    assert.equal(item.sha, release.files[item.path], stage + ' ' + item.path);
    assert.equal(item.cached, warmed.has(item.path), 'Unexpected cache state on ' + stage + ' ' + item.path);
  }
  const pos = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
  assert.ok(Math.hypot(pos[0] + 184.45, pos[2] - 905.27) < 0.01);
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(([x, , z]) => {
      const p = window.lb.U.uTorch.value;
      return Math.hypot(p.x - x, p.z - z) > 0.8;
    }, pos, { timeout: 5000 });
  } finally {
    await page.keyboard.up('w');
  }
  await page.screenshot({ path: join(out, stage + '.jpg'), quality: 90 });
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  const trail = page.getByRole('button', { name: 'Begijnhof photo walk', exact: true });
  assert.equal(await trail.textContent(), 'Begijnhof photo walk · ' + count + ' / 5');
  assert.equal(await page.locator('.roam-places .visited[aria-label="Station Leuven"]').count(), 1);
  assert.equal(await page.locator('.roam-shops .stamped[aria-label="Boekarest"]').count(), 1);
  const saves = await page.evaluate(() => ['visited', 'stamps', 'postcards', 'postcards.v1']
    .map(key => JSON.parse(localStorage.getItem('leuven.' + key))));
  const cards = ['Rechtestraat', 'Sint-Jan-de-Doperkerk'].slice(0, count);
  assert.deepEqual(saves, [['Station Leuven'], ['Boekarest'], cards, ids]);
  results.push({ stage, release: release.sha, html: digest(release.html), map, resources, saves });
  console.log(stage, release.entry, resources.filter(r => r.cached).length, 'cached', saves);
  if (stage === 'forward') {
    await trail.click();
    await page.getByRole('button', { name: 'Take postcard (P)', exact: true }).waitFor();
    await page.keyboard.press('p');
    const preview = page.locator('.postcard-preview[open]');
    assert.equal(await preview.locator('canvas').getAttribute('aria-label'), 'View of Sint-Jan-de-Doperkerk');
  }
}

try {
  const old = build('dd338cb74a0a4f7b336beac7b86828479f8dab83');
  const current = build('HEAD');
  assert.notEqual(old.entry, current.entry);
  const model = release => Object.keys(release.files).find(path => path.startsWith('/game/Begijnhof.glb'));
  assert.notEqual(model(old), model(current));
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
  const page = await browser.newPage({
    viewport: { width: 900, height: 610 },
    storageState: { cookies: [], origins: [{ origin, localStorage: [
      { name: 'lb.quality', value: '"mini"' },
      { name: 'leuven.multiplayer', value: 'off' },
      { name: 'leuven.visited', value: '["Station Leuven"]' },
      { name: 'leuven.stamps', value: '["Boekarest"]' },
      { name: 'leuven.postcards', value: '["Rechtestraat"]' },
    ] }] },
  });
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => {
    if (/shader error|webgl.*invalid|Begijnhof unavailable/i.test(msg.text())) errors.push(msg.text());
  });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.addInitScript(() => sessionStorage.setItem('lb.force', '1'));
  await start(old);
  await check(page, old, 'cold', 1, null);
  await check(page, old, 'warm', 1, null);
  await stop();
  await start(current);
  await check(page, current, 'forward', 1, ['rechtestraat']);
  await stop();
  await start(old);
  await check(page, old, 'rollback', 2, ['rechtestraat', 'kerk']);
  assert.deepEqual(errors, []);
  writeFileSync(join(out, 'result.json'), JSON.stringify({ browser: browser.version(), results }, null, 2) + '\n');
} finally {
  await browser?.close();
  await stop();
  rmSync(staging, { recursive: true, force: true });
}
