import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://127.0.0.1:8787';
const rooms = [
  ['Taste', '-19.26986,443.61657,0.0859', 'Naamsestraat'],
  ['Otomat', '237.75958,199.16112,-1.14618', 'Tiensestraat'],
  ['Trente', '-709.69387,340.16660,-2.52807', 'Grasmushof'],
  ['Nosh', '10.10565,146.45980,1.29974', 'Naamsestraat'],
];
await streetWalk('Room grain', async ({ page, shot, position }) => {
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
    if (!sessionStorage.getItem('grainWalk')) {
      sessionStorage.setItem('grainWalk', '1');
      localStorage.setItem('leuven.stamps', '["Boekarest"]');
      localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    }
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [name, link, street] of rooms) {
    const pitch = name === 'Nosh' ? -0.16 : -0.68;
    await page.goto(origin + '/?roam=' + link + '&camera=first&pitch=' + pitch + '&light=day&torch=off');
    await button('Back to ' + street + ' (E)').waitFor();
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    const [x, z] = link.split(',').map(Number);
    const here = await position();
    assert.ok(Math.hypot(x - here.x, z - here.z) < 0.01);
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    const result = await page.evaluate(async (room) => {
      const r = window.lb.e.r,
        draw = r.renderBufferDirect;
      const submissions = [];
      let frames = 0,
        grain;
      r.renderBufferDirect = function (camera, scene, g, m, o) {
        if (o.name === room + '_Room' && !m.isMeshDepthMaterial) {
          const material = r.properties.get(m);
          grain = material.uniforms?.uGrain?.value;
          submissions[frames] = (submissions[frames] ?? 0) + 1;
        }
        return draw.apply(this, arguments);
      };
      try {
        for (let i = 0; i < 12; i++) {
          await new Promise((resolve) => requestAnimationFrame(resolve));
          frames++;
        }
        return { draws: submissions.filter(Boolean), format: grain?.format, bytes: grain?.image?.data?.length };
      } finally {
        r.renderBufferDirect = draw;
      }
    }, name);
    console.log(name, here, result);
    assert.ok(result.draws.length >= 10 && result.draws.every((n) => n === 1));
    assert.equal(result.bytes, 256 * 256);
    if (name !== 'Nosh') {
      await page.keyboard.press('h');
      await page.waitForTimeout(330);
      await shot(name);
      continue;
    }
    await page.keyboard.press('f');
    await button('Take ticket').click();
    await page.keyboard.down('w');
    try {
      await button('Build a bagel (F)').waitFor({ timeout: 8000 });
    } finally {
      await page.keyboard.up('w');
    }
    await page.keyboard.press('f');
    await button('Sesame').click();
    const board = page.locator('.bagel-counter canvas');
    await page.waitForTimeout(200);
    await shot('sliced');
    for (const choice of ['Cream cheese', 'Cucumber', 'Tomato', 'Wrap the bagel']) await button(choice).click();
    await page.waitForTimeout(200);
    assert.match(await board.getAttribute('aria-label'), /★ 01/);
    await shot('paper');
    await page.keyboard.press('Escape');
  }
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
});
