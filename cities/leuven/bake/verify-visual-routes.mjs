import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';

const [origin = 'http://localhost:8787', engine = 'chrome', output = '/tmp/leuven-visual-routes', ...selected] = process.argv.slice(2);
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const scenes = [
  ['grote-markt', '53,91,520,5,40', '52,76,330,160,50'],
  ['town-hall', '49,77,520,155,40', '56,107,280,236,44', 105],
  ['oude-markt', '-77,195,520,160,40', '-77,195,306,160,50'],
  ['bondgenotenlaan', '274,36,520,100,40', '274,36,390,110,46'],
  ['rector-atrium', '158,51.8,520,180,40', '160,56,180,165,48'],
  ['ramberg', '-166.55,474.9,520,120,40', '-166.55,474.9,335,120,47'],
  ['ramberg-slope', '-146,443,520,87,40', '-128,443,335,120,47'],
];
const errors = [], reports = [];
const percentile = (samples, fraction) => samples[Math.ceil(samples.length * fraction) - 1];
await mkdir(output, { recursive: true });

async function load(page, hash) {
  const url = new URL(origin);
  url.hash = hash;
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.lb?.e?.city && !document.querySelector('.boot'));
  await page.evaluate(() => {
    window.lb.clock.weather = () => ({ wx: 'clear', visibilityM: 24000, cloud: .20, precipMmH: 0 });
  });
}

async function capture(page, site, mode, view) {
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await page.waitForTimeout(500);
  const frame = await page.evaluate(() => new Promise((resolve) => {
    const times = [];
    requestAnimationFrame((start) => {
      let prior = start;
      function record(now) {
        times.push(now - prior);
        prior = now;
        if (now - start < 2400 || times.length < 20) requestAnimationFrame(record);
        else {
          const { e } = window.lb;
          resolve({ times, version: e.city.version, gpu: e.gpu, quality: e.quality, renderSize: [e.post.w, e.post.h] });
        }
      }
      requestAnimationFrame(record);
    });
  }));
  frame.times.sort((a, b) => a - b);
  const summary = {
    site, mode, view, samples: frame.times.length, version: frame.version, gpu: frame.gpu, quality: frame.quality,
    renderSize: frame.renderSize,
    medianMs: +percentile(frame.times, .5).toFixed(2),
    p95Ms: +percentile(frame.times, .95).toFixed(2),
  };
  await page.screenshot({ path: join(output, `${engine}-${site}-${view}-${mode}.jpg`), quality: 92 });
  reports.push(summary);
  console.log(site, view, mode, { medianMs: summary.medianMs, p95Ms: summary.p95Ms, samples: summary.samples });
}

try {
  for (const [site, street, map, lookUp] of scenes) {
    if (selected.length && !selected.includes(site)) continue;
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(60_000);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (entry) => {
      if (entry.type() === 'error' && /shader error|webgl.*invalid|gltfloader/i.test(entry.text())) errors.push(entry.text());
    });
    await page.addInitScript(() => localStorage.setItem('lb.quality', '"medium"'));
    await load(page, street);
    await page.locator('.drop-in').click();
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.keyboard.press('v');
    if (lookUp) {
      await page.mouse.move(720, 452);
      await page.mouse.down({ button: 'right' });
      await page.mouse.move(720, 452 - lookUp);
      await page.mouse.up({ button: 'right' });
    }
    for (const [mode, hour] of [['day', 14.25], ['night', 0]]) {
      await page.locator('.roam-options>summary').click();
      await page.getByRole('combobox', { name: 'Street lighting' }).selectOption(mode);
      await page.locator('.roam-options>summary').click();
      await page.waitForFunction((hour) =>
        window.lb.U.uHour.value === hour && window.lb.U.uStreetMaterials.value === 1, hour);
      await capture(page, site, mode, 'street');
    }

    await page.getByRole('button', { name: 'Map', exact:true }).click();
    await load(page, map);
    const slider = page.getByRole('slider', { name: 'Time of day for lighting' });
    for (const [mode, hour] of [['day', 13], ['night', 0]]) {
      await page.keyboard.press('t');
      if (mode === 'day') await page.getByRole('button', { name: 'Summer', exact: true }).click();
      await slider.fill(String(hour));
      await page.keyboard.press('Escape');
      await page.waitForFunction((hour) => window.lb.U.uHour.value === hour, hour);
      await capture(page, site, mode, 'map');
    }
    await page.close();
  }
  await writeFile(join(output, `${engine}-frame-times.json`), JSON.stringify(reports, null, 2) + '\n');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
