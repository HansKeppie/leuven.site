// Take each preview in the actual game at the heading used by Jump to a place.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { landmarks } from '../../../web/src/game/guide.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  await page.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  for (const [name, x, z, yaw, , preview] of landmarks) {
    if (!preview || (process.argv[3] && process.argv[3] !== preview.file)) continue;
    await page.goto(origin + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    await page.keyboard.press('h');
    await page.waitForTimeout(1000);
    const path = join(import.meta.dirname, '../static/game', preview.file);
    execFileSync('magick', ['png:-', '-resize', '384x216', '-strip', '-quality', '87', path], {
      input: await page.screenshot(),
    });
    console.log(name, preview.file);
  }
} finally {
  await browser.close();
}
