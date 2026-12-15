import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { heverleeDoor } from '../../../shared/spoorlijn.ts';
await streetWalk('train-arrival', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const button = (name) => page.getByRole('button', { name, exact: true });
  await arrive(heverleeDoor, { x: -385, z: 1943 }, () => !!window.scene.getObjectByName('Platform queue 1'), true);
  await page.keyboard.press('h');
  const press = async (name, key) => {
    await button(name).waitFor({ timeout: 90000 });
    await page.keyboard.press(key);
  };
  await press('Platform 2 (E)', 'e');
  await press('Ride to Leuven (E)', 'e');
  await press('Walk aisle (F)', 'f');
  await button('Window seat (F)').waitFor();
  await page.evaluate(() => {
    const car = window.scene.getObjectByName('Coach 2');
    const station = window.scene.getObjectByName('Leuven · station');
    const people = ['Alighting 1', 'Alighting 2', 'Platform queue 1', 'Platform queue 2'].map((n) =>
      window.scene.getObjectByName(n),
    );
    const panels = car.children.filter((m) => m.name.startsWith('Schuifdeur') && m.position.z > 0 && m.position.x < 0);
    const post = window.lb.e.post,
      render = post.render;
    window.platformFrames = [];
    post.render = function (scene, cam, ...args) {
      const result = render.call(this, scene, cam, ...args);
      const local = (frame, obj) => frame.worldToLocal(obj.getWorldPosition(cam.position.clone())).toArray();
      const eye = local(car, cam);
      const offsets = people.map((r) => local(station, r));
      const points = people.map((r) => local(car, r));
      const gap = Math.min(...panels.map((m) => Math.abs(m.position.x + 7.318)));
      window.platformFrames.push({
        eye,
        points,
        offsets,
        gap,
        x: local(station, car)[0],
        ready: people.every((r) => r.visible && r.children.length),
        aisle: !!document.querySelector('.street-ui.on-bus') === false && Math.abs(eye[2]) < 0.05,
      });
      return result;
    };
  });
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(() => window.platformFrames.at(-1)?.eye[0] < -7.22, undefined, { timeout: 60000 });
  } finally {
    await page.keyboard.up('w');
  }
  await page.mouse.move(900, 400);
  await page.mouse.down();
  await page.mouse.move(507, 480, { steps: 4 });
  await page.mouse.up();
  await shot('aisle');
  await press('Next station (Z)', 'z');
  await page.waitForFunction(() => window.platformFrames.at(-1).gap > 0.18, undefined, { timeout: 90000 });
  await shot('open');
  await press('Step off (E)', 'e');
  await press('Ride to Heverlee (E)', 'e');
  await page.locator('.street-head').filter({ hasText: 'Passengers stepping off' }).waitFor({ timeout: 10000 });
  await page.waitForFunction(
    () => window.platformFrames.at(-1).x > 2 && window.platformFrames.at(-1).gap < 0.05,
    undefined,
    { timeout: 60000 },
  );
  await shot('departed');
  const frames = await page.evaluate(() => window.platformFrames);
  const first = frames.findIndex((f) => f.gap > 0.9);
  const boarded = frames.slice(0, first).filter((f) => f.aisle && f.ready);
  const closing = frames.findIndex((f, i) => i > first && f.gap < 0.88);
  assert.ok(first > 0 && closing > first);
  assert.ok(boarded.length > 20);
  assert.ok(boarded.some((f) => Math.abs(f.eye[0] + 7.318) < 0.28));
  const nearest = Math.min(
    ...boarded.flatMap((f) => f.points.slice(0, 2).map(([x, , z]) => Math.hypot(x - f.eye[0], z - f.eye[2]))),
  );
  assert.ok(nearest > 0.84);
  const step = frames.slice(first, closing);
  for (const i of [0, 1]) {
    const across = step.filter((f) => f.offsets[i][2] > 1.35 && f.offsets[i][2] < 2.32);
    assert.ok(across.length >= 4);
    assert.ok(across.every((f) => f.gap > 0.9 && Math.abs(f.offsets[i][0] + 7.318) < 0.6));
    assert.ok(step.at(-1).offsets[i + 2][2] - step[0].offsets[i + 2][2] > 0.5);
  }
  for (const f of frames.slice(closing))
    assert.ok(f.offsets.every(([, y, z]) => Math.abs(y - 0.742) < 0.01 && z > 2.31));
  console.log({
    aisleFrames: boarded.length,
    nearest,
    openFrames: step.length,
    closing: frames[closing].offsets,
    departed: frames.at(-1).x,
  });
});
