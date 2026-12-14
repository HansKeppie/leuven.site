import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { goalPoint, sportkotGoals } from '../../../shared/sportkot.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-infield'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  for (const [i, g] of sportkotGoals.entries()) {
    if (g.name === 'Hockeydoel' && i !== 1 && i !== 5) continue;
    const start = goalPoint(g, -6, 0);
    const quality = g.name === 'Voetbaldoel' ? 'medium' : 'mini';
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (m) => {
      if (/shader error|webgl.*invalid|Sportkot unavailable/i.test(m.text())) errors.push(m.text());
    });
    await page.addInitScript((level) => {
      localStorage.setItem('lb.quality', JSON.stringify(level));
      sessionStorage.setItem('lb.force', '1');
    }, quality);
    await page.goto(origin + '/?roam=' + [start.x, start.z, -Math.PI / 2 - g.angle].join(','), {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, ...args) {
        window.field = scene.getObjectByName('Sportcampus Arenberg');
        return draw.call(this, scene, ...args);
      };
    });
    await page.waitForFunction(
      () =>
        window.field?.visible &&
        window.field.getObjectByName('Voetbaldoel').count === 2 &&
        window.field.getObjectByName('Hockeydoel').count === 4,
    );
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(out, g.name + '-' + i + '.jpg'), quality: 92 });
    const depth = () =>
      page.evaluate(({ x, z, angle }) => {
        const p = window.lb.U.uTorch.value;
        return (p.x - x) * Math.cos(angle) + (p.z - z) * Math.sin(angle);
      }, g);
    assert.ok(Math.abs((await depth()) + 6) < 0.2);
    await page.keyboard.down('w');
    await page.waitForTimeout(4050);
    await page.keyboard.up('w');
    const reached = await depth();
    assert.ok(reached > g.depth - 0.7 && reached < g.depth, 'goal depth ' + reached);
    await page.keyboard.down('s');
    await page.waitForTimeout(1100);
    await page.keyboard.up('s');
    assert.ok((await depth()) < -0.4);
    console.log(g.name, i, quality, 'entered, stopped at the net and walked out');
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
