import assert from 'node:assert/strict';
import { jazzRoom as room, kater } from '../../../shared/kater.ts';
import { lightingWalk } from './lightingWalk.mjs';

await lightingWalk('Bar exposure', async ({ page, arrive, walk, aim, select, shot, phone }) => {
  const bar = room.at(-2.61, -6.6),
    aisle = room.at(0, -3.756);
  await page.setViewportSize({ width: 1120, height: 710 });
  await arrive(room.approach, kater, () => window.scene.getObjectByName('Kater_Room'));
  await select('Street lighting', 'day');
  await select('Weather', 'clear');
  await select('Travel motion', 'reduced');
  await page.evaluate(() => {
    const post = window.lb.e.post,
      render = post.render;
    window.gains = [];
    post.render = function (scene, camera, options) {
      window.gains.push(options.expo / (1.44 + 0.24 * options.night));
      return render.call(this, scene, camera, options);
    };
  });
  async function frame(label, wait = 1300) {
    await page.waitForTimeout(wait);
    await shot(label);
    const value = await page.evaluate(() => window.gains.at(-1));
    console.log(label, value);
    return value;
  }
  const outside = await frame('outside', 320);
  assert.ok(Math.abs(outside - 1) < 0.001);
  for (let i = 0; i < 2; i++) {
    await walk(room.at(0, -1.23));
    await walk(room.at(0, 0.92));
  }
  await walk(aisle);
  await aim(bar, -0.15);
  const day = await frame('counter');
  await aim(room.at(0, -7.12), 0.565);
  const lamp = await frame('lamp');
  await aim(bar, -0.15);
  const back = await frame('counter-again');
  assert.ok(day > 1.3 && day < 1.38);
  assert.ok(Math.abs(lamp - day) < 0.01 && Math.abs(back - lamp) < 0.01);
  await select('Weather', 'rain');
  const rain = await frame('rain', 2200);
  assert.ok(rain > 1.1 && rain < day - 0.09);
  await select('Street lighting', 'night');
  const night = await frame('night', 1600);
  assert.ok(night > 0.91 && night < 0.98);
  await select('Weather', 'clear');
  await select('Street lighting', 'day');
  await aim(room.approach, 0.02);
  await walk(room.at(0, -1.19));
  const door = await frame('door');
  assert.ok(Math.abs(door - 1) < 0.012);
  await walk(room.approach);
  const end = await frame('outside-again');
  const step = await page.evaluate(() =>
    Math.max(...window.gains.slice(1).map((v, i) => Math.abs(v - window.gains[i]))),
  );
  console.log('largest gain step', step);
  assert.ok(step < 0.065 && Math.abs(end - 1) < 0.001);
  const origin = process.argv[2] ?? 'http://127.0.0.1:8787';
  await page.goto(origin + '/?roam=-85.24632,-188.20870,1.96816&camera=first&pitch=-0.16&light=day&torch=off');
  await page.getByRole('button', { name: 'Back to Mechelsestraat (E)', exact: true }).waitFor({ timeout: 15000 });
  await select('Street lighting', 'day');
  await select('Weather', 'clear');
  await page.waitForFunction(() => window.lb.e.post.mGrade.uniforms.expo.value > 1.44 * 1.3);
  await shot('restored');
  await phone(room.at(0, 1.7), room.at(0, -7.12));
  await page.keyboard.press('h');
  await walk(aisle);
  await page.waitForFunction(() => window.lb.e.post.mGrade.uniforms.expo.value > 1.44 * 1.3);
  await shot('phone-bar');
});
