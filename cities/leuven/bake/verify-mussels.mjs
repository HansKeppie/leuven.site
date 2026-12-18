import assert from 'node:assert/strict';
import { musselRoom, valck, valckPlan } from '../../../shared/valck.ts';
import { streetWalk } from './streetWalk.mjs';
const origin = process.argv[2] ?? 'http://127.0.0.1:8787';
await streetWalk('De Valck orders', async ({ page, shot, position }) => {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.language.v1', window.name === 'small' ? 'nl' : 'en');
    if (!sessionStorage.getItem('valckVisit')) {
      sessionStorage.setItem('valckVisit', '1');
      localStorage.setItem('leuven.stamps', '["Boekarest"]');
      localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    }
  });
  const straight = process.argv.includes('--straight');
  const button = (name) => page.getByRole('button', { name, exact: true });
  const panel = page.locator('.mussel-ticket[open]');
  const session = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  async function tap(b) {
    await b.waitFor();
    const box = await b.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= page.viewportSize().width, b.toString());
    await touch('touchStart', { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 });
    await touch('touchEnd');
  }
  for (const mobile of [false, true]) {
    const label = mobile ? 'phone' : 'keys';
    if (mobile) {
      await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      await page.setViewportSize({ width: 320, height: 640 });
      await page.evaluate(() => (window.name = 'small'));
    }
    await page.emulateMedia({ reducedMotion: mobile ? 'reduce' : 'no-preference' });
    const start = musselRoom.at(0.08, valckPlan.tables[1], -Math.atan(valckPlan.skew));
    const { x, z, yaw } = start;
    const link =
      '/?roam=' +
      [x, z, yaw].map((v) => v.toFixed(5)).join(',') +
      '&camera=first&pitch=-0.26&light=' +
      (mobile ? 'dusk' : 'day') +
      '&torch=off';
    await page.goto(origin + link, { waitUntil: 'domcontentloaded' });
    const order = button(mobile ? 'Bestelling opnemen (F)' : 'Take the order (F)');
    const bar = button(mobile ? 'Pot ophalen (F)' : 'Pick up the pot (F)');
    const serve = button(mobile ? 'Deze tafel bedienen (F)' : 'Serve this table (F)');
    const lift = button(mobile ? 'Deksel optillen (F)' : 'Lift the lid (F)');
    const done = lift.or(button(mobile ? 'Volgende bestelling (F)' : 'Another order (F)'));
    await order.waitFor({ timeout: 18000 });
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    const home = await position();
    assert.ok(Math.hypot(home.x - x, home.z - z) < 0.02);
    await page.evaluate(() => {
      const r = window.lb.e.post,
        render = r.render;
      r.render = function (s, c) {
        window.meal = s;
        return render.apply(this, arguments);
      };
    });
    await page.waitForFunction(
      () => window.meal?.children.filter((o) => o.name.startsWith('De Valck · ') && o.children.length).length === 4,
    );
    const close = button(mobile ? 'Sluiten' : 'Close');
    let flowers = mobile ? 'Twee gele tulpen' : 'Two yellow tulips';
    async function read(b) {
      await b.waitFor({ timeout: 4000 }).catch(async (error) => {
        console.error('Missing action at', musselRoom.local(await position()));
        await shot(label + '-stuck');
        throw error;
      });
      if (mobile) await tap(b);
      else await page.keyboard.press('f');
      await panel.waitFor({ timeout: 2000 });
      const size = await panel.evaluate((e) => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]);
      assert.ok(
        size.every((n) => n < 2),
        JSON.stringify(size),
      );
      assert.equal(await panel.locator('strong').innerText(), flowers);
    }
    const dismiss = async () => {
      if (mobile) await tap(close);
      else await page.keyboard.press('Escape');
      await panel.waitFor({ state: 'hidden', timeout: 2000 });
    };
    async function accept() {
      if (mobile) await tap(panel.locator(':scope > button'));
      else await page.keyboard.press('1');
    }
    async function move(forward, goal, destination = home) {
      const key = forward ? 'w' : 's';
      if (mobile) {
        const b = await page.locator('.street-pad').boundingBox();
        const finger = { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 };
        await touch('touchStart', finger);
        // Older builds need a steering correction after hitting the
        // counter. The straight run holds the stick on its vertical axis.
        const p = await position();
        const lateral = (x - p.x) * Math.cos(yaw) - (z - p.z) * Math.sin(yaw);
        const metres = goal
          ? Math.max(1, Math.abs(musselRoom.local(p).d - (forward ? -8.74 : -7.63)))
          : Math.max(0.7, Math.hypot(destination.x - p.x, destination.z - p.z));
        const dx = straight ? 0 : Math.max(-8, Math.min(8, (32 * lateral) / metres));
        await touch('touchMove', { ...finger, x: finger.x + dx, y: finger.y + (forward ? -32 : 32) });
      } else await page.keyboard.down(key);
      try {
        if (goal) {
          await goal.waitFor({ timeout: 6000 });
          if (straight && forward) {
            // Hold the stick or W against the bar well after first contact.
            await page.waitForTimeout(1450);
            const { u, d } = musselRoom.local(await position());
            const side = u + valckPlan.door + d * valckPlan.skew;
            console.log(label, 'against counter', side.toFixed(4), d.toFixed(4));
            assert.ok(Math.abs(d - valckPlan.counter - 0.46) < 0.003);
            assert.ok(Math.abs(side - 0.08) < 0.014);
          }
        } else
          await page.waitForFunction(
            ({ x, z, s, c }) => {
              const p = window.lb.U.uTorch.value;
              // Stop level with the bouquet. The ticket checks the actual table.
              return Math.abs((p.x - x) * s + (p.z - z) * c) < 0.224;
            },
            { ...destination, s: Math.sin(valck.yaw), c: Math.cos(valck.yaw) },
            { timeout: 5000 },
          );
      } catch (error) {
        console.error('Walk stopped at', await position(), 'towards', destination);
        await shot(label + '-stuck');
        throw error;
      } finally {
        if (mobile) await touch('touchEnd');
        else await page.keyboard.up(key);
      }
    }
    async function faceTable(back = false) {
      const first = [445, 418],
        last = [880, 456];
      const [a, b] = back ? [last, first] : [first, last];
      await page.mouse.move(a[0], a[1]);
      await page.mouse.down();
      await page.mouse.move(b[0], b[1]);
      await page.mouse.up();
      await page.waitForTimeout(330);
    }
    const pot = async () =>
      page.evaluate(() => {
        const dish = window.meal.getObjectByName('De Valck · Mosselen');
        if (!dish?.visible) return null;
        const { x, y, z } = dish.position;
        return {
          x,
          y,
          z,
          sleeves: window.meal.children.filter((c) => c.visible && c.name.startsWith('Handlebars ')).length,
        };
      });
    await shot(label + '-aisle');
    await read(order);
    await shot(label + '-ticket');
    await dismiss();
    await read(order);
    await accept();
    await move(true, bar);
    const counter = await position(),
      ready = await pot();
    assert.ok(ready && Math.hypot(ready.x - counter.x, ready.z - counter.z) < 2.24);
    await shot(label + '-bar');
    await read(bar);
    await accept();
    await panel.waitFor({ state: 'hidden', timeout: 2000 });
    await page.waitForTimeout(330);
    const held = await pot();
    assert.equal(held?.sleeves, 2);
    assert.ok(Math.hypot(ready.x - held.x, ready.z - held.z) > 0.19);
    await shot(label + '-hands');
    await move(false, serve);
    const other = await position();
    const wrong = musselRoom.local(other);
    assert.ok(Math.abs(wrong.d - valckPlan.tables[3]) < 0.66, JSON.stringify(wrong));
    if (!mobile) {
      // The room keeps the first-person view. Turn to see the guest
      // and the pot together, then restore the heading down the aisle.
      await faceTable();
      await shot('other-guest');
      await faceTable(true);
    }
    await read(serve);
    await accept();
    await panel
      .locator('[role=status]')
      .filter({ hasText: mobile ? 'iets anders' : 'something else' })
      .waitFor({ timeout: 2000 });
    assert.equal((await pot())?.sleeves, 2);
    await shot(label + '-wrong');
    await dismiss();
    await move(false);
    await read(serve);
    await accept();
    await done.waitFor({ timeout: 3000 });
    // A deployed build may still offer only the covered-pot game.
    const lifting = await lift.isVisible();
    if (new URL(origin).protocol !== 'https:' || process.argv.includes('--lid')) assert.ok(lifting);
    const served = await pot(),
      table = musselRoom.at(2.163, valckPlan.tables[1]);
    assert.ok(served && Math.hypot(served.x - table.x, served.z - table.z) < 0.03, JSON.stringify(served));
    assert.equal(served.sleeves, 0);
    if (!mobile) {
      await faceTable();
      await shot('place-setting');
    }
    await page.evaluate(() => {
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      window.lifts = [];
      CanvasRenderingContext2D.prototype.drawImage = function () {
        const result = draw.apply(this, arguments);
        if (this.canvas.closest('.mussel-ticket')) {
          const lid = window.meal.getObjectByName('De Valck · Lid');
          const steam = window.meal.getObjectByName('De Valck · Steam');
          const shells = window.meal.getObjectByName('De Valck · Open shells');
          window.lifts.push([lid.rotation.z, lid.material.roughness, steam.visible, shells.visible]);
        }
        return result;
      };
    });
    await read(done);
    if (lifting) {
      if (!mobile) {
        await page.waitForFunction(() => window.lifts.some((f) => f[0] > 0.24 && f[2]), undefined, { timeout: 3500 });
        await shot('steam');
      }
      await page.waitForFunction(() => window.lifts.at(-1)?.[0] === Math.PI && !window.lifts.at(-1)?.[2], undefined, {
        timeout: 6000,
      });
      const lifted = await page.evaluate(() => window.lifts);
      if (mobile) assert.equal(lifted.length, 1);
      else {
        assert.ok(lifted.some((f) => f[1] > 0.8 && f[2] && f[3]));
        assert.ok(lifted.length > 8);
      }
      assert.equal(lifted.at(-1)[3], true);
      console.log(label, lifted.length, 'exposures, shells clear, steam gone');
      await shot(label + '-open');
      await dismiss();
      await shot(label + '-side');
      if (mobile) await page.setViewportSize({ width: 720, height: 340 });
      await read(button(mobile ? 'Mosselen bekijken (F)' : 'See the mussels (F)'));
      await page.waitForFunction((n) => window.lifts.length > n, lifted.length, { timeout: 2000 });
      if (mobile) {
        await shot('landscape');
        await page.setViewportSize({ width: 320, height: 640 });
      }
    }
    await shot(label + '-served');
    if (process.argv.includes('--sides')) {
      const counter = button(mobile ? 'Bijgerecht kiezen (F)' : 'Choose a side (F)');
      const give = button(mobile ? 'Bijgerecht brengen (F)' : 'Serve the side (F)');
      const ticket = button(mobile ? 'Lees het bonnetje (F)' : 'Read the ticket (F)');
      const see = button(mobile ? 'Mosselen bekijken (F)' : 'See the mussels (F)');
      const ready = async () => panel.locator(':scope > button:enabled').waitFor({ timeout: 6500 });
      const pick = async (n) => {
        const choice = panel.locator('button:enabled').filter({ hasText: new RegExp('^' + n) });
        await choice.waitFor({ timeout: 6500 });
        if (mobile) await tap(choice);
        else await page.keyboard.press(String(n));
      };
      const finished = async () => panel.waitFor({ state: 'hidden', timeout: 2700 });
      await pick(2);
      await finished();
      if (!mobile) await faceTable(true);
      await read(ticket);
      await shot(label + '-request');
      await dismiss();
      await move(true, counter);
      await read(counter);
      await shot(label + '-choice');
      await pick(1);
      await finished();
      await move(false);
      await read(give);
      await pick(1);
      const status = panel.locator('[role=status]');
      await status.filter({ hasText: mobile ? 'om aan de bar' : 'Swap it' }).waitFor({ timeout: 2000 });
      await shot(label + '-exchange');
      await dismiss();
      await move(true, counter);
      await read(counter);
      await pick(2);
      await finished();
      await move(false, give);
      await read(give);
      await pick(1);
      await status.filter({ hasText: mobile ? 'andere tafel' : 'another table' }).waitFor({ timeout: 2000 });
      await dismiss();
      await move(false);
      await read(give);
      await pick(1);
      await finished();
      await read(see);
      await ready();
      const side = async (name) =>
        page.evaluate((n) => !!window.meal.getObjectByName('De Valck · Mosselen')?.getObjectByName(n)?.visible, name);
      assert.ok(await side('Lemon'));
      assert.deepEqual(await pot(), served);
      await shot(label + '-lemon');
      await accept();
      await finished();
      const next = musselRoom.at(0.08, valckPlan.tables[2]);
      await move(true, undefined, next);
      flowers = mobile ? 'Drie witte bloemen' : 'Three white blooms';
      for (const skip of [false, true]) {
        await read(order);
        await accept();
        await finished();
        await move(true, bar);
        await read(bar);
        await accept();
        await finished();
        await move(false, undefined, next);
        await read(serve);
        await accept();
        await finished();
        await read(lift);
        await pick(2);
        await finished();
        if (skip) {
          await read(ticket);
          await pick(3);
        } else {
          await move(true, counter);
          await read(counter);
          await pick(1);
          await finished();
          await move(false, undefined, next);
          await read(give);
          await pick(1);
        }
        await finished();
        await read(see);
        await ready();
        assert.equal(await side('Lemon'), false);
        assert.equal(await side('Bread'), !skip);
        assert.ok(await pot());
        await shot(label + (skip ? '-decline' : '-bread'));
        if (!skip) {
          await accept();
          await finished();
        }
      }
      console.log(label, 'lemon exchanged, wrong guest corrected, bread served, declined side kept the pot');
    }
    await accept();
    await order.waitFor({ timeout: 2200 });
    assert.equal(await pot(), null);
    await read(order);
    await accept();
    const leave = button(mobile ? 'Terug naar de Tiensestraat (E)' : 'Back to Tiensestraat (E)');
    if (mobile) await tap(leave);
    else await page.keyboard.press('e');
    await page.waitForFunction(() => !window.meal.children.some((c) => c.name.startsWith('De Valck · ')), undefined, {
      timeout: 4000,
    });
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    console.log(label, link, 'wrong guest retained pot, correct table served, reset and exit');
  }
});
