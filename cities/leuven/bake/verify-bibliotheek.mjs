import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

import {
  front,
  belfry,
  hallEntrance,
  libraryArrival,
  localLibrary,
  balconyY,
  launch,
} from '../../../shared/bibliotheek.ts';
import { views, rounds } from '../../../web/src/game/leeszaal.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-bibliotheek'] = process.argv.slice(2);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const issues = [];
async function setup(touch = false) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 890 },
    isMobile: touch,
    hasTouch: touch,
  });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('console', (m) => {
    if (/invalid operation|shader error|unavailable|could not load pedestrian|webgl.*error/i.test(m.text()))
      issues.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) issues.push(r.url());
  });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const { x, z, yaw } = touch ? libraryArrival : { x: 401, z: 104, yaw: -2.46 };
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  await page.locator('.street-head span').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post;
    const render = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.camera = cam;
      return render.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(
    () => window.scene?.getObjectByName('Universiteitsbibliotheek')?.getObjectByName('Arcade')?.count === 17,
  );
  return page;
}
const button = (p, name) => p.getByRole('button', { name, exact: true });
const position = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
async function shot(p, name) {
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  await p.waitForTimeout(475);
  console.log(name, await position(p), await p.locator('.street-head').innerText());
  await p.screenshot({ path: join(output, name + '.jpg'), quality: 94 });
}

async function near(p, point) {
  await p.waitForFunction(({ x, z }) => {
    const loc = window.lb.U.uTorch.value;
    return Math.hypot(x - loc.x, z - loc.z) < 0.15;
  }, point);
}

const enter = 'Enter reading room (E)';
const album = 'Picture quiz (F)';
async function frame(p, origin = front) {
  const [x, y, z] = await position(p);
  return { ...localLibrary({ x, z }, origin), y };
}
async function travel(p, key, condition, origin = front, sprint = false) {
  if (sprint) await p.keyboard.down('Shift');
  await p.keyboard.down(key);
  try {
    await p.waitForFunction(condition, origin, { timeout: 16000 });
  } finally {
    await p.keyboard.up(key);
    if (sprint) await p.keyboard.up('Shift');
  }
}
async function layout(p) {
  const panel = p.locator('.picture-quiz[open]');
  await panel.waitFor();
  await p.waitForFunction(() => document.querySelector('.quiz-print img')?.naturalWidth > 0);
  assert.ok(
    await panel.evaluate((el) => {
      const print = el.querySelector('.quiz-print');
      return (
        print.offsetWidth > 160 &&
        Math.abs(print.offsetWidth / print.offsetHeight - 720 / 445) < 0.02 &&
        el.scrollWidth <= el.clientWidth + 1 &&
        el.scrollHeight <= el.clientHeight + 1
      );
    }),
    'The entire page should fit, with the original photo proportions',
  );
}
async function question(p) {
  const clue = await p.locator('.picture-quiz h2').innerText();
  const view = views.find((q) => q.clue === clue);
  assert.ok(view, clue);
  const choices = await p.locator('.quiz-choices button').allTextContents();
  assert.equal(choices.length, 3);
  const index = choices.findIndex((a) => a.slice(1) === view.name);
  assert.ok(index >= 0, clue);
  return { index, view };
}
try {
  const p = await setup();
  await p.keyboard.press('v');
  await shot(p, 'square');
  const hands = () =>
    p.evaluate(() =>
      ['Uur', 'Minuut'].map(
        (id) => window.scene.getObjectByName('Beiaard').getObjectByName(id).instanceMatrix.array[0],
      ),
    );
  const day = await hands();
  await p.keyboard.press('l');
  await p.keyboard.press('l');
  await shot(p, 'night');
  const night = await hands();
  for (let i = 0; i < 2; i++) assert.notEqual(night[i], day[i]);
  await p.keyboard.press('l');
  await p.keyboard.press('l');
  await p.keyboard.press('m');
  await button(p, 'Reading room · KU Leuven').click();
  await near(p, libraryArrival);
  await button(p, enter).waitFor();
  await shot(p, 'entry');
  await p.keyboard.press('e');
  await near(p, hallEntrance);
  await button(p, album).waitFor();
  assert.equal(
    await p.evaluate(
      () => window.scene.getObjectByName('GroteLeeszaal').children.filter((q) => q.name === 'Reader').length,
    ),
    12,
  );
  await shot(p, 'entrance');
  await travel(p, 'd', (f) => {
    const { x, z } = window.lb.U.uTorch.value;
    return (x - f.x) * Math.sin(f.yaw) + (z - f.z) * Math.cos(f.yaw) < -5.7;
  });
  await shot(p, 'hall');
  await p.keyboard.press('e');
  await near(p, libraryArrival);
  await button(p, enter).waitFor();
  await p.keyboard.press('e');
  await near(p, hallEntrance);
  await travel(
    p,
    'w',
    (f) => {
      const { x, z } = window.lb.U.uTorch.value;
      return (x - f.x) * Math.cos(f.yaw) - (z - f.z) * Math.sin(f.yaw) < -23.76;
    },
    front,
    true,
  );
  await shot(p, 'stairs');
  assert.ok(Math.abs((await frame(p)).u + 24) < 0.75);
  await travel(p, 'd', () => window.lb.U.uTorch.value.y > 47.57);
  await p.keyboard.down('d');
  await p.waitForTimeout(500);
  await p.keyboard.up('d');
  await travel(
    p,
    's',
    (f) => {
      const { x, z } = window.lb.U.uTorch.value;
      return (x - f.x) * Math.cos(f.yaw) - (z - f.z) * Math.sin(f.yaw) > 17;
    },
    front,
    true,
  );
  await p.mouse.move(823, 355);
  await p.mouse.down();
  await p.mouse.move(656, 471, { steps: 6 });
  await p.mouse.up();
  await shot(p, 'gallery');
  assert.ok((await frame(p)).y > 47.57);
  await p.keyboard.press('e');
  await near(p, libraryArrival);
  await button(p, 'Library tower (Z)').waitFor();
  await p.keyboard.press('z');
  await near(p, launch);
  await shot(p, 'launch');
  await travel(
    p,
    's',
    (f) => {
      const { x, z } = window.lb.U.uTorch.value;
      return (x - f.x) * Math.sin(f.yaw) + (z - f.z) * Math.cos(f.yaw) < 5.25;
    },
    { ...belfry, yaw: front.yaw },
  );
  await travel(
    p,
    'a',
    (f) => {
      const { x, z } = window.lb.U.uTorch.value;
      return (x - f.x) * Math.cos(f.yaw) - (z - f.z) * Math.sin(f.yaw) > 4.4;
    },
    { ...belfry, yaw: front.yaw },
  );
  await shot(p, 'balcony');
  assert.ok(Math.abs((await frame(p, belfry)).y - balconyY - 1.43) < 0.01);
  await p.keyboard.press('f');
  await near(p, hallEntrance);
  await button(p, album).waitFor();
  await p.keyboard.press('f');
  await layout(p);
  await shot(p, 'book');
  for (let j = 0; j < rounds; j++) {
    const { index, view } = await question(p);
    await p.keyboard.press(String(index + 1));
    assert.equal(await p.locator('.picture-quiz h2').innerText(), view.name);
    await button(p, j === rounds - 1 ? 'See results' : 'Next picture').click();
  }
  assert.equal(await p.evaluate(() => localStorage.getItem('leuven.pictureQuiz')), String(rounds));
  await shot(p, 'score');
  await button(p, 'Play again').click();
  const { index, view } = await question(p);
  await p.keyboard.press(String(((index + 1) % 3) + 1));
  assert.equal(await p.locator('.picture-quiz h2').innerText(), view.name);
  await button(p, 'Visit this spot').click();
  await near(p, view);
  await shot(p, 'visit');
  assert.equal(await p.evaluate(() => window.camera.layers.mask), 1);
  await p.close();
  const phone = await setup(true);
  await button(phone, enter).tap();
  await near(phone, hallEntrance);
  await shot(phone, 'mobile');
  await button(phone, album).tap();
  for (const [name, width, height] of [
    ['portrait', 390, 844],
    ['compact', 320, 568],
    ['landscape', 844, 390],
  ]) {
    await phone.setViewportSize({ width, height });
    await layout(phone);
    await shot(phone, name);
  }
  await phone.locator('.quiz-choices button').first().tap();
  await button(phone, 'Next picture').tap();
  await button(phone, 'Close book').tap();
  await near(phone, hallEntrance);
  await button(phone, 'Library tower (Z)').tap();
  await near(phone, launch);
  await shot(phone, 'tower');
  await phone.close();
  assert.deepEqual(issues, []);
  console.log('Library clock, gallery, tower walk, picture quiz, travel and touch controls passed');
} finally {
  await browser.close();
}
