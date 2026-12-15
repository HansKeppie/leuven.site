import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { hallPoint } from '../../../shared/stadhuis.ts';
import { belfry } from '../../../shared/bibliotheek.ts';
import { church, churchPoint } from '../../../shared/sintMichiel.ts';

const [base = 'http://localhost:8787', out = '/tmp/leuven-low-roofs'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
// Axes and tip heights from stadhuis.py, sintMichiel.ts and bibliotheek.ts.
const landmarks = [
  {
    name: 'Stadhuis',
    centre: hallPoint(0, 0),
    approach: hallPoint(111, 0),
    high: 75.5,
    peaks: [
      { ...hallPoint(16.61, -0.1), y: 71.7 },
      { ...hallPoint(-16.8, 0.02), y: 75.5 },
    ],
  },
  {
    name: 'Sint-Michielskerk',
    centre: church,
    approach: churchPoint(0, 121),
    high: church.y + 33.6,
    peaks: [
      { ...church, y: church.y + 33.6 },
      { ...churchPoint(0, -38.78), y: church.y + 28.6 },
    ],
  },
  {
    name: 'Library',
    centre: belfry,
    approach: { x: belfry.x - 110, z: belfry.z },
    high: belfry.y + 80.14,
    peaks: [{ ...belfry, y: belfry.y + 80.14 }],
  },
];
const route = landmarks.flatMap((place) =>
  [1, -1].map((sign) => {
    const dx = place.centre.x - place.approach.x,
      dz = place.centre.z - place.approach.z;
    const length = Math.hypot(dx, dz);
    return { ...place, dx: (sign * dx) / length, dz: (sign * dz) / length, length, sign };
  }),
);
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 950, height: 600 } });
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
page.setDefaultTimeout(105000);
try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.motion.v1', 'full');
    localStorage.setItem('leuven.flightTips.v1', 'seen');
  });
  await page.goto(base + '/?roam=401,104,-2.46', { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await page.evaluate((route) => {
    const { e, U } = window.lb;
    const buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
    const pad = { index: 0, connected: true, mapping: 'standard', buttons, axes: [0, 0, 0, 0] };
    const flight = (window.testFlight = { rows: [], leg: 0, along: -1000 });
    const clamp = (n) => Math.min(1, Math.max(-1, n));
    let last = e.time,
      heading = 1.31,
      established = false;
    // Feed the standard gamepad API. All motion and all clearance checks run
    // in the normal controller. Sample the player position on each frame.
    navigator.getGamepads = () => {
      const dt = e.time - last;
      last = e.time;
      const goal = route[flight.leg];
      if (!goal || document.querySelector('.glide-rate')?.hidden || !document.hasFocus()) return [pad];
      const { x, y: eye, z } = U.uTorch.value;
      const y = eye - 1.43;
      const { dx, dz, centre, high, length } = goal;
      const along = (flight.along = (x - centre.x) * dx + (z - centre.z) * dz);
      const side = (z - centre.z) * dx - (x - centre.x) * dz;
      if (!established && Math.hypot(along + length, side) < 22) established = true;
      const ahead = established ? 15 : -length - along;
      const yaw = Math.atan2(-dx * ahead - dz * side, -dz * ahead + dx * side);
      const turn = clamp(Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw)) * 3);
      pad.axes[2] = turn ? Math.sign(turn) * (0.18 + 0.82 * Math.abs(turn)) : 0;
      heading -= turn * 1.68 * dt;
      pad.axes[1] = -1;
      const near = established && along > -55 && along < 52;
      // Enter low. Release the vertical controls for the crossing.
      buttons[2].pressed = !near && y < high - 3.8;
      buttons[4].pressed = !near && y > high + 0.6;
      flight.rows.push({ leg: flight.leg, x, y, z, along, side, time: e.time, established, near });
      if (established && along > 102) {
        flight.leg++;
        flight.along = -1000;
        established = false;
      }
      return [pad];
    };
  }, route);
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.getByRole('button', { name: 'Paraglide', exact: true }).click();
  await page.locator('.glide-rate').waitFor();
  for (let i = 0; i < route.length; i++) {
    const name = route[i].name + (route[i].sign === 1 ? '-out' : '-back');
    await page.waitForFunction((i) => window.testFlight.rows.some((r) => r.leg === i && r.near && r.along > -35), i);
    await page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });
    await page.waitForFunction((i) => window.testFlight.leg > i, i);
    const rows = await page.evaluate((i) => window.testFlight.rows.filter((r) => r.leg === i && r.near), i);
    await writeFile(join(out, name + '.json'), JSON.stringify(rows));
    const peaks = route[i].peaks.map((peak) => {
      const distance = (p) => Math.hypot(p.x - peak.x, p.z - peak.z);
      const closest = rows.reduce((a, b) => (distance(a) < distance(b) ? a : b));
      return { offset: distance(closest), gap: closest.y - peak.y };
    });
    const entry = rows[0].y - route[i].high;
    console.log(name, { peaks, entry, frames: rows.length });
    if (entry > 2.5) errors.push(name + ' started too high');
    for (const { offset, gap } of peaks) {
      if (offset > 1.2) errors.push(name + ' missed a peak by ' + offset + ' m');
      if (gap < 2.6 || gap > 9) errors.push(name + ' crossed a peak with ' + gap + ' m of clearance');
    }
  }
  assert.deepEqual(errors, []);
} finally {
  const track = await page.evaluate(() => window.testFlight?.rows).catch(() => null);
  if (track?.length) {
    console.log('Final sample', track.at(-1));
    await writeFile(join(out, 'track.json'), JSON.stringify(track));
  }
  await browser.close();
}
