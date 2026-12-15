import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/travel-memory'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 820, height: 540 } });
page.setDefaultTimeout(75000);
const tools = await page.context().newCDPSession(page);
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
page.on('console', (m) => {
  if (/shader error|webgl.*invalid|unavailable/i.test(m.text())) errors.push(m.text());
});
const button = (name) => page.getByRole('button', { name, exact: true });
const rows = [];
async function travel(name, target) {
  await button('Explore').click();
  await button(name).click();
  await button(target).waitFor();
}
async function ready(id) {
  await page.waitForFunction((id) =>
    window.travelScene?.getObjectByName(id)?.visible && window.lb.e.city.pending === 0, id);
}
async function record(loop) {
  // Always sample from the same reading-room doorway after the last tile
  // has loaded. Let Chrome reclaim detached listeners before counting them.
  await page.waitForTimeout(300);
  await tools.send('HeapProfiler.collectGarbage');
  const { jsEventListeners: listeners, nodes } = await tools.send('Memory.getDOMCounters');
  const resources = await page.evaluate(() => {
    const { r, city } = window.lb.e;
    const { geometries, textures } = r.info.memory;
    const tiles = [...city.tiles.values()].filter((tile) => tile.state === 2);
    return { geometries, textures, tiles: tiles.length, programs: r.info.programs.length };
  });
  const result = { loop, ...resources, listeners, nodes };
  rows.push(result);
  console.log(new Date().toISOString(), JSON.stringify(result));
  await writeFile(join(out, 'loops.json'), JSON.stringify(rows, null, 2));
}
try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  await page.goto(origin + '/?roam=401,104,-2.46', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.evaluate(() => {
    const post = window.lb.e.post, render = post.render;
    post.render = function (scene, ...args) {
      window.travelScene = scene;
      return render.call(this, scene, ...args);
    };
  });
  console.log('Started ten circuits in one tab', new Date().toISOString());
  for (let loop = 1; loop <= 10; loop++) {
    await travel('Den Dreef', 'Enter stadium (E)');
    await page.keyboard.press('e');
    await ready('Voetbal');
    await travel('Kessel-Lo', 'Make bouquet (E)');
    await ready('De Becker Remyplein');
    await travel('Vaartkom', 'Pilot boat (E)');
    await page.keyboard.press('e');
    await button('Return to quay (E)').waitFor();
    await ready('Vaartkom');
    await travel('Sint-Michielskerk', 'Enter church (E)');
    await page.keyboard.press('e');
    await button('Exit church (Z)').waitFor();
    await ready('Vredeskerk');
    await travel('Reading room · KU Leuven', 'Enter reading room (E)');
    await page.keyboard.press('e');
    await button('Picture quiz (F)').waitFor();
    await ready('GroteLeeszaal');
    await record(loop);
  }
  // Exclude the first load. Traffic can move counts up and down between
  // frames, so flag a sustained climb across three non-overlapping ranges.
  for (const resource of ['textures', 'geometries', 'listeners']) {
    const windows = [1, 4, 7].map((start) => rows.slice(start, start + 3).map((row) => row[resource]));
    const growing = Math.max(...windows[0]) < Math.min(...windows[1]) &&
      Math.max(...windows[1]) < Math.min(...windows[2]);
    assert.ok(!growing, resource + ' kept growing across circuits 2–10: ' + JSON.stringify(windows));
  }
  assert.deepEqual(errors, []);
} catch (error) {
  console.error(await page.locator('.street-head').innerText());
  await page.screenshot({ path: join(out, 'failed.jpg') });
  throw error;
} finally {
  await browser.close();
}
