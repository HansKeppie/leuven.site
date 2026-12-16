import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { maes, fikaLab, interBikes, frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
const visits = [
  [maes, 'Maes Verwarming & Sanitair', async ({ front, arrive, walk, look }) => {
    await arrive(front(-16.127, 1.813), front(-2.482, -0.72));
    await look('m-west', front(-7.529, -0.741), 0.097);
    await walk(front(-11.911, 1.593));
    await look('m-drive', front(-9.453, -1.582), 0.123);
    if (!baseline) {
      await walk(front(-9.618, 0.721));
      await walk(front(-9.66, -10.129));
      await look('m-yard', front(-9.215, -0.143), 0.041);
      await walk(front(-9.592, 0.991));
    }
    await walk(front(-8.111, 1.22));
    await look('m-piers', front(-3.625, -1.576), 0.043);
    await walk(front(-6.099, 1.183));
    await look('m-name', front(-4.099, -1.662), 0.035);
    if (!baseline) {
      await walk(front(-3.937, 0.892));
      await walk(front(-3.936, -0.522));
      await look('m-lettering', front(-3.18, -1.729), -0.113);
      await walk(front(-3.901, 0.853));
    }
    await walk(front(-3.067, 1.187));
    await look('m-door', front(-2.275, -1.617), -0.051);
    await walk(front(-0.15, 1.133));
    await look('m-shop', front(-3.371, -1.658), -0.048);
    await walk(front(3.192, 1.188));
    await look('m-glass', front(2.431, -1.611), -0.017);
    await walk(front(6.141, 1.241));
    await look('m-corner', front(3.968, -1.553), 0.07);
    await walk(front(9.859, 2.691));
    await look('m-east', front(-1.568, -0.462), 0.153);
    await walk(front(5.832, 6.871));
    await look('m-return', front(-1.613, -0.858), 0.309);
    await walk(front(0.415, 7.535));
    await look('m-front', front(-1.415, -0.291), 0.219);
    await walk(front(-3.561, 8.316));
    await look('m-upper', front(-3.524, -0.021), 0.531);
    await walk(front(-6.512, 6.994));
    await look('m-join', front(-7.555, -0.114), 0.191);
  }],
  [fikaLab, 'FIKA LAB', async ({ front, arrive, walk, look }) => {
    await arrive(front(-13.056, 1.781), front(-1.622, -0.08));
    await look('f-west', front(-5.854, -0.114), 0.141);
    await walk(front(-10.199, 1.893));
    await look('f-corner', front(-8.024, -0.171), 0.313);
    await walk(front(-7.321, 1.787));
    await look('f-display', front(-5.754, -0.086), 0.116);
    await walk(front(-4.258, 1.541));
    await look('f-letters', front(-2.132, -0.067), 0.324);
    await walk(front(-1.848, 1.374));
    await look('f-westdoor', front(-1.962, -0.039), 0.031);
    await walk(front(-0.497, 1.242));
    await look('f-window', front(0.027, -0.03), -0.061);
    await walk(front(1.307, 1.391));
    await look('f-door', front(2.496, -0.041), -0.034);
    await walk(front(3.746, 1.675));
    await look('f-post', front(1.271, -0.046), 0.129);
    await walk(front(7.823, 1.536));
    await look('f-east', front(2.162, -0.101), 0.158);
    await walk(front(6.328, 5.592));
    await look('f-step', front(2.378, -0.114), 0.256);
    await walk(front(1.175, 7.656));
    await look('f-front', front(-0.758, -0.015), 0.165);
    await look('f-upper', front(-1.524, -0.042), 0.595);
    await walk(front(-3.21, 5.366));
    await look('f-name', front(-0.131, 0), 0.076);
    await walk(front(-7.432, 7.748));
    await look('f-join', front(-4.22, -0.12), 0.332);
  }],
  [interBikes, 'InterBikes Leuven', async ({ front, arrive, walk, look }) => {
    await arrive(front(-18.241, 2.32), front(-5.593, 0.291));
    await look('i-west', front(-10.648, 0.472), 0.124);
    await walk(front(-14.516, 1.974));
    await look('i-left', front(-11.024, 0.468), 0.071);
    if (!baseline) {
      await walk(front(-14.351, -7.366));
      await look('i-arch', front(-14.368, 0.621), 0.041);
      await walk(front(-14.446, 1.953));
    }
    await walk(front(-10.478, 1.946));
    await look('i-display', front(-9.617, 0.451), 0.002);
    await walk(front(-6.723, 1.856));
    await look('i-neon', front(-3.518, -0.015), 0.211);
    await walk(front(-4.246, 1.542));
    await look('i-cycles', front(-3.276, -0.051), -0.171);
    await walk(front(-1.662, 1.503));
    await look('i-door', front(-1.848, -0.042), -0.011);
    await walk(front(1.51, 1.477));
    await look('i-right', front(0.928, -0.031), -0.105);
    await walk(front(4.821, 1.445));
    await look('i-walk', front(-1.764, -0.038), 0.141);
    await walk(front(9.614, 1.813));
    await look('i-east', front(1.133, -0.138), 0.114);
    await walk(front(6.183, 6.831));
    await look('i-join', front(2.156, -0.041), 0.231);
    await walk(front(1.315, 7.817));
    await look('i-front', front(-1.191, -0.064), 0.192);
    await walk(front(-3.169, 5.079));
    await look('i-name', front(-2.347, -0.046), 0.066);
    await walk(front(-5.214, 8.032));
    await look('i-upper', front(-4.476, 0.246), 0.487);
    await walk(front(-9.921, 6.166));
    await look('i-window', front(-9.111, 0.451), 0.103);
  }],
];
for (const [site, name, visit] of visits) {
  await streetWalk('w027', async ({ page, arrive, walk, look }) => {
    await page.setViewportSize({ width: 1152, height: 720 });
    await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
    await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
    const old = 'Brusselsestraat · ' + name;
    const target = baseline ? old : site.file + '_Letters';
    await visit({
      front: (u, d) => frontPoint(site, u, d),
      arrive: async (start, end) => {
        await arrive(start, end, undefined, small);
        await page.waitForFunction((id) => window.scene?.getObjectByName(id), target);
      },
      walk, look,
    });
    if (!baseline) {
      const count = (id) => page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, id);
      for (const n of ['Doors', 'Letters', 'Upper']) assert.equal(await count(site.file + '_' + n), 1);
      assert.equal(await count(old), 0);
    }
  });
}
