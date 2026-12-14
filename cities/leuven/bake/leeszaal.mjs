// Render the picture book in question order, with all player controls hidden.
// Run against a full build with tiles, then rebuild to version the new album.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { views } from '../../../web/src/game/leeszaal.ts';

const [origin = 'http://localhost:8787', directory = '/tmp/leuven-plates'] = process.argv.slice(2);
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 890 } });
const plates = [];
const failures = [];
page.on('pageerror', (e) => failures.push(e.message));
page.on('response', (r) => {
  if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) failures.push(r.url());
});
await page.addInitScript(() => {
  sessionStorage.setItem('lb.force', '1');
  localStorage.setItem('lb.quality', '"medium"');
});
try {
  for (const { name, x, z, yaw } of views) {
    await page.goto(origin + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
    await page.locator('.street-head span').waitFor();
    await page.waitForFunction(() => window.lb.U.uTorch?.value.y > 0 && window.lb.e.city.pending === 0);
    await page.waitForTimeout(820);
    await page.keyboard.press('v');
    await page.keyboard.press('h');
    await page.waitForTimeout(700);
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    const path = join(directory, String(plates.length + 1).padStart(2, '0') + '.jpg');
    await page.screenshot({ path, quality: 94 });
    if (failures.length) throw Error(failures.join('\n'));
    console.log(path, name);
    plates.push(path);
  }
} finally {
  await browser.close();
}
// Homebrew ImageMagick may require an explicit font even for an unlabelled montage.
const font = '/System/Library/Fonts/Supplemental/Arial.ttf';
execFileSync('magick', [
  'montage',
  ...(existsSync(font) ? ['-font', font] : []),
  ...plates,
  '-tile',
  '3x5',
  '-geometry',
  '720x445+0+0',
  '-background',
  '#f4e3ba',
  '-quality',
  '83',
  process.argv[4] ?? join(import.meta.dirname, '../static/game/leeszaal.webp'),
]);
