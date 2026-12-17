import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { acco, filosofia, frontPoint, iceMonki, kaminsky, lukemieke, mediterranee } from '../../../shared/fittedFronts.ts';

// Run with node --import tsx, the game origin, a capture directory and the shop file name.
const studies = [
  [mediterranee, 'Maria-Theresiastraat · Mediteranee', '779.22,185.73,0.8793'],
  [acco, 'Maria-Theresiastraat · Acco', '581.14,430.04,-2.2623'],
  [iceMonki, 'Martelarenlaan · Ice Monki', '1373.17,412.63,-1.4176'],
  [kaminsky, 'Léon Schreursvest · Kaminsky', '987.9,720.66,-2.1387'],
  [filosofia, 'Parkstraat · La Filosofia', '-25.71,627.58,-2.9986'],
  [lukemieke, 'Vlamingenstraat · Lukemieke', '172.95,544.84,-2.5952'],
];
const [site, original, link] = studies.find(([s]) => s.file === (process.argv[4] ?? 'Lukemieke')) ?? [];
assert.ok(site, 'Unknown elevation');
const at = (u, d) => frontPoint(site, u, d);
const origin = process.argv[2] ?? 'http://localhost:8787';
const baseline = process.env.BASELINE === '1';

await streetWalk(site.file, async ({ page, arrive, walk, look, overhead, position, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    if (sessionStorage.getItem('savedVisit')) return;
    sessionStorage.setItem('savedVisit', '1');
    localStorage.setItem('leuven.visited', '["Station Leuven"]');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
  });
  // Keep the public walk out of the multiplayer room and viewer count.
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', socket => socket.close());
  }
  const mid = (site.left + site.right) / 2;
  const centre = at(mid, 0);
  // Limit the setback on the long Acco block to stay on this side of the opposite wall.
  const setback = site === acco ? 11 : Math.max(6, (site.right - site.left) * 0.72);
  await arrive(at(mid, setback), centre);
  const name = baseline ? original : site.file + '_Sign';
  await page.waitForFunction(n => window.scene.getObjectByName(n), name);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const height = await page.evaluate(n => window.scene.getObjectByName(n).position.y, baseline ? original : site.file);
  await look('front', centre, 0.25);
  if (site === iceMonki && !baseline) {
    await walk(at(-1.85, 7.85));
    await look('cone', at(site.cone.u, site.cone.d), -0.24);
    await walk(at(-1.85, 4.1));
  }
  await walk(at(site.left - 1, 3.8));
  await look('left', centre, 0.29);
  await walk(at(site.door, 1.65));
  await look('door', at(site.door, 0), 0.12);
  await walk(at(site.right + 1, 1.85));
  await walk(at(site.right + 1, 3.8));
  await look('right', centre, 0.29);
  await walk(at(site.left - 1, 1.85));
  if (!baseline) {
    const counts = await page.evaluate(names =>
      names.map(n => window.scene.getObjectsByProperty('name', n).length), [original, site.file, name]);
    assert.deepEqual(counts, [0, 1, 1]);
  }
  await overhead(at(mid, -2.2), height + (site === acco ? 40 : 24), site.yaw);
  if (baseline) return;

  // Replay the old link with a narrow viewport and a real touch drag.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.evaluate(() => { window.name = 'small'; });
  await page.goto(origin + '/?roam=' + link, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-pad');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
  const start = await position();
  const [x, z] = link.split(',').map(Number);
  assert.ok(Math.hypot(start.x - x, start.z - z) < 0.1);
  const pad = await page.locator('.street-pad').boundingBox();
  const finger = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2, id: 1 };
  const drag = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await drag('touchStart', finger);
  await drag('touchMove', { ...finger, y: finger.y - 28 });
  await page.waitForFunction(({ x, z }) => {
    const p = window.lb.U.uTorch.value;
    return Math.hypot(p.x - x, p.z - z) >= 1;
  }, start);
  await drag('touchEnd');
  await shot('phone');
  const explore = await page.getByRole('button', { name: 'Explore', exact: true }).boundingBox();
  await drag('touchStart', { x: explore.x + explore.width / 2, y: explore.y + explore.height / 2, id: 2 });
  await drag('touchEnd');
  await page.waitForSelector('.roam-places');
  assert.equal(await page.locator('.roam-places .visited[aria-label="Station Leuven"]').count(), 1);
  assert.equal(await page.locator('.roam-shops .stamped[aria-label="Boekarest"]').count(), 1);
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('leuven.postcards'))), ['Rechtestraat']);
  console.log(site.file, 'verified both approaches, original link, touch and saved progress');
});
