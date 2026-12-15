import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { tilesDir } from '../../../server/src/core/load.ts';

// Pair the current navigation assets with an older map descriptor in a disposable tree.
const [port = '8797', output = 'shots/navigation-release'] = process.argv.slice(2);
const source = tilesDir();
const map = JSON.parse(readFileSync(join(source, 'meta.json'), 'utf8')).v;
const versions = JSON.parse(readFileSync('cities/leuven/bake/navigation-releases.json', 'utf8'));
const previous = 'e692ea30c3';
assert.ok(versions[map] && versions[previous], 'Install the release map before running this check');
assert.notEqual(map, previous);
mkdirSync(output, { recursive: true });
const staging = mkdtempSync(join(output, 'navigation-'));
const city = join(staging, 'city');
mkdirSync(city);
const env = {
  ...process.env, HOST: '127.0.0.1', PORT: port, NODE_ENV: 'production',
  TILES_DIR: staging, DATA_DIR: join(staging, 'data'), DISABLE_ADAPTERS: '.',
};
const args = ['--import', 'tsx', 'server/src/main.ts'];
const descriptors = ['meta.json', 'meta.json.gz'];
let server, browser;
try {
  for (const name of readdirSync(source)) {
    if (!descriptors.includes(name)) symlinkSync(join(source, name), join(city, name));
  }
  writeFileSync(join(city, 'meta.json'), JSON.stringify({ v: previous }));
  const startup = spawnSync(process.execPath, args, { env, encoding: 'utf8', timeout: 20000 });
  assert.ifError(startup.error);
  assert.equal(startup.status, 1, startup.stderr + startup.stdout);
  assert.doesNotMatch(startup.stdout, /server on http/);
  const report = startup.stderr.split('\n').find((line) => line.includes('Map ' + previous + ' has incompatible'));
  assert.ok(report, startup.stderr);
  for (const file of ['game-nav.json', 'walk-clearance.bin', 'footing.bin']) {
    assert.ok(report.includes(file + ' from ' + map), report);
  }
  console.log('Blocked before listening', report);

  rmSync(join(city, 'meta.json'));
  for (const name of readdirSync(source)) {
    if (descriptors.includes(name)) symlinkSync(join(source, name), join(city, name));
  }
  server = spawn(process.execPath, args, { env, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Local server did not start')), 30000);
    server.once('exit', (code) => {
      clearTimeout(timer);
      reject(Error('Unexpected server exit ' + code));
    });
    server.stdout.on('data', (data) => {
      if (data.toString().includes('server on http')) {
        clearTimeout(timer);
        resolve();
      }
    });
  });
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
  const page = await browser.newPage({ viewport: { width: 900, height: 610 } });
  page.setDefaultTimeout(75000);
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  await page.goto('http://127.0.0.1:' + port + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  assert.equal(await page.evaluate(() => window.lb.e.city.version), map);
  const start = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
  await page.keyboard.down('w');
  await page.waitForFunction(([x, , z]) => {
    const p = window.lb.U.uTorch.value;
    return Math.hypot(p.x - x, p.z - z) > 1;
  }, start);
  await page.keyboard.up('w');
  await page.screenshot({ path: join(output, 'matched.jpg'), quality: 90 });
  assert.deepEqual(errors, []);
  console.log('Walked at Grote Markt with matching map and overlay', map);
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    const exited = once(server, 'exit');
    server.kill('SIGTERM');
    await exited;
  }
  rmSync(staging, { recursive: true, force: true });
}
