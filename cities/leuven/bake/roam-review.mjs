/** Use a normal deep link and the in-game camera toggle in visual checks. */
export async function streetReview(page, origin, x, z, yaw, pitch = 0.035) {
  const url = new URL(origin);
  url.searchParams.set('roam', [x, z, yaw].join(','));
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")', { timeout: 60000 });
  await page.keyboard.press('v');
  if (pitch !== 0.035) {
    await page.mouse.move(640, 400);
    await page.mouse.down();
    await page.mouse.move(640, 400 + (0.035 - pitch) / 0.0036);
    await page.mouse.up();
  }
  await page.waitForFunction(() => window.lb.U.uShadowOn.value && window.lb.e.city.pending === 0);
}
export const position = (page) =>
  page.evaluate(() => {
    const { x, z } = window.lb.U.uTorch.value;
    return { x, z };
  });
