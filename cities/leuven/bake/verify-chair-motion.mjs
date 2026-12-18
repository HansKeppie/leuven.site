import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { deWerf } from '../../../shared/werf.ts';
import { windowSeats } from '../../../shared/werfSeats.ts';

// Never send a synthetic presence to the public game. On a release,
// check the link, keyboard and touch controls in solo mode.
const url = new URL(process.argv[2] ?? 'http://localhost:8787');
const local = ['127.0.0.1', 'localhost'].includes(url.hostname);
const seat = windowSeats[5];
const aisle = deWerf.point(-0.67, -1.86);
const observe = deWerf.point(-1.41, -3.39);
const yaw = (p) => Math.atan2(p.x - seat.x, p.z - seat.z);

if (local)
  await streetWalk('Moving into a window seat', async ({ page, shot }) => {
    await page.evaluate(() => (window.name = 'small'));
    await page.goto(
      url.origin + '/?roam=' + [observe.x, observe.z, yaw(observe)] + '&camera=first&pitch=-0.42&light=day',
    );
    await page.waitForFunction(() => window.lb?.e?.streetFrame);
    await page.evaluate(() => {
      const post = window.lb.e.post,
        render = post.render;
      post.render = function (scene, ...args) {
        window.scene = scene;
        return render.call(this, scene, ...args);
      };
    });
    await page.waitForFunction(() => window.scene?.getObjectByName('Werf_Room'), null, { timeout: 8500 });
    await page.keyboard.press('h');
    const a = await page
      .context()
      .browser()
      .newPage({ viewport: { width: 520, height: 620 } });
    await a.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', '"mini"');
    });
    await a.goto(url.origin + '/?roam=' + [aisle.x, aisle.z, yaw(aisle)] + '&camera=first');
    const prompt = (name) => a.getByRole('button', { name: name + ' (E)', exact: true });
    await prompt('Window seat').waitFor();
    await a.waitForFunction(() => Number(document.querySelector('.roam-presence')?.dataset.player) > 0);
    const id = await a.locator('.roam-presence').getAttribute('data-player');
    await page.waitForFunction(
      (id) => window.scene.getObjectByName('Player ' + id)?.getObjectByName('CanvasCourtShoes'),
      id,
    );
    await page.waitForTimeout(500);
    await page.evaluate((id) => {
      const actor = window.scene.getObjectByName('Player ' + id),
        e = window.lb.e;
      const shoes = actor.getObjectByName('CanvasCourtShoes');
      const vertex = actor.position.clone();
      const world = (name) => actor.getObjectByName(name).getWorldPosition(vertex.clone());
      e.manual = true;
      let now = performance.now();
      window.capture = (fps, n) => {
        const rows = [];
        for (let f = 0; f < n; f++) {
          e.frame(1 / fps, (now += 1000 / fps));
          const hip = world('legupL').lerp(world('legupR'), 0.5);
          const feet = [world('ikfootL'), world('ikfootR')];
          const gap = [2, 2];
          for (let i = 0; i < shoes.geometry.attributes.position.count; i++) {
            shoes.getVertexPosition(i, vertex).applyMatrix4(shoes.matrixWorld);
            const j = vertex.distanceToSquared(feet[0]) < vertex.distanceToSquared(feet[1]) ? 0 : 1;
            gap[j] = Math.min(gap[j], vertex.y - actor.position.y);
          }
          rows.push({
            visible: actor.visible,
            hip: hip.toArray(),
            y: hip.y - actor.position.y,
            feet: feet.map((f) => f.toArray()),
            gap,
          });
        }
        return rows;
      };
    }, id);
    const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    const capture = (fps, n) => page.evaluate(([fps, n]) => window.capture(fps, n), [fps, n]);
    for (const fps of [30, 60, 120])
      for (const sit of [true, false]) {
        const rows = await capture(fps, 2);
        await a.keyboard.press('e');
        await prompt(sit ? 'Stand up' : 'Window seat').waitFor({ timeout: 4000 });
        // Let the next broadcast arrive before advancing the observer.
        await page.waitForTimeout(fps === 60 ? 740 : 450);
        rows.push(...(await capture(fps, Math.round(0.8 * fps))));
        if (fps === 60) await shot(sit ? 'pivot' : 'rise');
        rows.push(...(await capture(fps, Math.round(0.95 * fps))));
        if (fps === 60) await shot(sit ? 'seated' : 'standing');
        let step = 0,
          slide = 0,
          gap = 0,
          through = 0;
        for (const [i, r] of rows.entries()) {
          assert.ok(r.visible);
          if (!i) continue;
          const p = rows[i - 1];
          step = Math.max(step, dist(p.hip, r.hip));
          gap = Math.max(gap, Math.min(...r.gap));
          through = Math.min(through, ...r.gap);
          slide = Math.max(slide, Math.min(...r.feet.map((f, j) => dist(f, p.feet[j]))));
        }
        const last = rows.at(-1);
        const lowest = Math.min(
          ...rows.slice(sit ? 0 : Math.ceil(0.99 * fps), sit ? Math.floor(0.74 * fps) : undefined).map((r) => r.y),
        );
        console.log({ fps, sit, step, slide, gap, through, lowest, hip: last.y, end: last.hip, sole: last.gap });
        if (process.env.BASELINE) continue;
        assert.ok(step < 2.8 / fps);
        assert.ok(lowest > 0.70);
        assert.ok(slide < 0.003);
        assert.ok(gap < 0.012 && through > -0.01);
        if (sit) {
          assert.ok(Math.hypot(last.hip[0] - seat.x, last.hip[2] - seat.z) < 0.06);
          assert.ok(Math.abs(last.y - 0.55) < 0.02);
        } else assert.ok(last.y > 0.76);
      }
    await a.close();
  });
await import('./verify-window-seat.mjs');
