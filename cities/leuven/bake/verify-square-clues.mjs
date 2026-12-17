import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { playableGrid } from '../tests/playableGrid.ts';
import { walkingRoute } from '../../../web/src/game/walkingRoute.ts';
import { squareStart } from '../../../web/src/game/squareClues.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const tabs = process.argv.includes('--tabs');
const grid = playableGrid();
const column = { x: 1019, z: -161 }, office = { x: 1010, z: -204 }, clock = { x: 1055, z: -169 };
await streetWalk('Station square clues', async ({ page, arrive, walk, aim, shot, position, syncAim }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', socket => socket.close());
  }
  const button = name => page.getByRole('button', { name, exact: true });
  const marker = page.locator('.roam-marker');
  const clue = page.locator('.square-clue');
  const cdp = await page.context().newCDPSession(page);
  async function tap(name) {
    const item = button(name);
    await item.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await item.boundingBox();
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  async function follow(goal, final = false) {
    const route = walkingRoute(grid, await position(), goal);
    let next = route.next();
    while (!next.done) next = route.next();
    assert.ok(next.value);
    await page.keyboard.down('Shift');
    try {
      for (const point of next.value.slice(1)) {
        if (final && Math.hypot(point.x-goal.x,point.z-goal.z) < 4) {
          // Correct the bearing after the turn around the posts at the
          // front of the square. The finish dialog pauses the last step.
          const replay = button('Opnieuw spelen');
          for (let i = 0; i < 10 && !await replay.isVisible(); i++) {
            await syncAim();
            await aim(point);
            await page.keyboard.down('w');
            await page.waitForTimeout(730);
            await page.keyboard.up('w');
            console.log('Clock approach', await position());
          }
          await replay.waitFor({ timeout: 3000 });
          break;
        }
        await walk(point);
      }
    } finally {
      await page.keyboard.up('w');
      await page.keyboard.up('Shift');
    }
  }
  async function start(dutch) {
    const press = dutch ? tap : name => button(name).click();
    await press(dutch ? 'Verken' : 'Explore');
    await page.getByRole('searchbox').fill('martelarenplein');
    await press(dutch ? 'Zoek drie herkenningspunten' : 'Find three landmarks');
    await press(dutch ? 'Begin de wandeling' : 'Start the walk');
    await clue.filter({ hasText: '1 / 3' }).waitFor();
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    await syncAim();
  }
  try {
    await arrive(squareStart, column);
    await page.keyboard.press('h');
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await start(false);
    await marker.waitFor({ state: 'hidden' });
    if (tabs) {
      await button('Hide clue 1 / 3').focus();
      await page.keyboard.press('Enter');
      await clue.waitFor({ state: 'hidden' });
      await button('Show clue 1 / 3').press('Enter');
      await clue.waitFor();
    }
    await shot('start');
    await follow(clock);
    assert.match(await clue.innerText(), /1 \/ 3/);
    await button('Show gold route').click();
    await marker.filter({ hasText: /Martelarenmonument.*m on foot/ }).waitFor();
    await shot('route');
    await button('Cancel').click();
    await clue.waitFor({ state: 'hidden' });
    await marker.waitFor({ state: 'hidden' });
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.setViewportSize({ width: 375, height: 760 });
    await arrive(squareStart, column, undefined, true);
    await page.keyboard.press('h');
    await page.waitForSelector('.street-pad');
    await page.locator('.roam-options > summary').click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await page.locator('.roam-options > summary').click();
    if (tabs) {
      await page.locator('.roam-options > summary').click();
      await page.getByLabel('Grotere tekst').check();
      await page.locator('.roam-options > summary').click();
    }
    await start(true);
    assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
    await shot('phone');
    if (tabs) {
      await tap('Aanwijzing verbergen 1 / 3');
      const tab = button('Aanwijzing tonen 1 / 3');
      assert.equal(await tab.getAttribute('aria-expanded'), 'false');
      const rect = await tab.boundingBox();
      assert.ok(rect.height >= 44 && rect.width < 144);
      await shot('phone-folded');
    }
    await follow(column);
    await clue.filter({ hasText: '2 / 3' }).waitFor();
    await tap('Toon gouden route');
    await marker.filter({ hasText: 'De Lijn' }).waitFor();
    await shot('phone-hint');
    if (tabs) {
      await page.setViewportSize({ width: 760, height: 375 });
      await page.waitForTimeout(450);
      await shot('sideways');
      const pad = await page.locator('.street-pad').boundingBox();
      const notice = await page.locator('.street-transit').boundingBox();
      if (notice) assert.ok(notice.x > pad.x + pad.width || notice.y + notice.height <= pad.y);
      await tap('Aanwijzing verbergen 2 / 3');
      await clue.waitFor({ state: 'hidden' });
      await marker.filter({ hasText: 'De Lijn' }).waitFor();
      await shot('sideways-folded');
      await tap('Aanwijzing tonen 2 / 3');
      assert.equal(await button('Toon gouden route').count(), 0);
      await tap('Aanwijzing verbergen 2 / 3');
      await page.setViewportSize({ width: 375, height: 760 });
    }
    await follow(office);
    await clue.filter({ hasText: '3 / 3' }).waitFor();
    await marker.waitFor({ state: 'hidden' });
    if (tabs) assert.equal(await button('Aanwijzing verbergen 3 / 3').getAttribute('aria-expanded'), 'true');
    await shot('phone-office');
    await follow(clock, true);
    await page.getByText('Gouden routes gebruikt · 1 / 3').waitFor();
    await shot('complete');
    await tap('Opnieuw spelen');
    await clue.filter({ hasText: '1 / 3' }).waitFor();
    await tap('Annuleren');
    await clue.waitFor({ state: 'hidden' });
    await marker.waitFor({ state: 'hidden' });
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.shopfronts.v1']]),
      ['["Boekarest"]', '["acco"]']);
    console.log('Out-of-order stop, optional route, cancel, Dutch walk, replay and saved progress passed');
  } catch (error) {
    await shot('error');
    throw error;
  }
});
