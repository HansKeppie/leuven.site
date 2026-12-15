import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { libraryArrival } from '../../../shared/bibliotheek.ts';

const [origin = 'http://127.0.0.1:8787', out = 'shots/resolution-parity'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1360, height: 820 }, deviceScaleFactor: 2 });
page.setDefaultTimeout(75000);
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
page.on('console', (m) => {
  if (/shader error|webgl.*invalid|unavailable/i.test(m.text())) errors.push(m.text());
});
const button = (name) => page.getByRole('button', { name, exact: true });
const report = {};

async function compare(key, required, interaction) {
  await button(interaction).waitFor();
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await page.waitForTimeout(600);
  // No animation time or input between renders. Run the normal resolution
  // handler and street update, including culling, for each tier.
  const [mini, high] = await page.evaluate(() => {
    const { e } = window.lb;
    const { scene, cam } = window.probe;
    const resolution = document.querySelector('.roam-options select[aria-label="Resolution"]');
    const now = performance.now();
    const select = (value) => {
      resolution.value = value;
      resolution.dispatchEvent(new Event('change'));
    };
    function frame(tier) {
      select(tier);
      const rendered = new Set();
      const hooks = new Map();
      scene.traverse((object) => {
        if (!object.geometry) return;
        const previous = object.onAfterRender;
        hooks.set(object, previous);
        object.onAfterRender = function (renderer, subject, camera, ...args) {
          if (camera === cam) rendered.add(object.id);
          return previous.call(this, renderer, subject, camera, ...args);
        };
      });
      try {
        e.frame(0, now);
      } finally {
        for (const [object, previous] of hooks) object.onAfterRender = previous;
      }
      const named = [], people = [], drawn = [], doors = [];
      scene.traverseVisible((object) => {
        const name = object.name;
        const part = name + '#' + object.id + ' × ' + (object.count ?? 1);
        if (name) named.push(part);
        if (name === 'Portaal') doors.push(part);
        // Each person has one pelvis. Other animated meshes also have rigs.
        if (object.name === 'pelvis') people.push(object.id);
        if (rendered.has(object.id) && (name || object.isSkinnedMesh)) drawn.push(part);
      });
      const targets = [...document.querySelectorAll('.roam-interact button, .street-actions button')]
        .filter((button) => button.getClientRects().length)
        .map((button) => [button.textContent, button.disabled]);
      return {
        tier: e.tier,
        size: [e.post.w, e.post.h],
        pose: [...cam.matrixWorld.elements, cam.fov, cam.aspect],
        named: named.sort(),
        people: people.sort(),
        drawnPeople: drawn.filter((item) => item.startsWith('Hands#')).sort(),
        doors: doors.sort(),
        drawn: drawn.sort(),
        targets,
        capture: e.canvas.toDataURL('image/jpeg', 0.9),
      };
    }
    e.manual = true;
    try {
      e.frame(0, now);
      return [frame('mini'), frame('high')];
    } finally {
      select('mini');
      e.manual = false;
    }
  });
  assert.equal(mini.tier, 'mini');
  assert.equal(high.tier, 'high');
  assert.ok(Math.abs(mini.size[0] * mini.size[1] - 620000) < 2000);
  assert.ok(Math.abs(high.size[0] * high.size[1] - 4200000) < 3000);
  for (const state of [mini, high]) {
    const { capture, ...data } = state;
    await writeFile(join(out, key + '-' + state.tier + '.jpg'), Buffer.from(capture.split(',')[1], 'base64'));
    await writeFile(join(out, key + '-' + state.tier + '.json'), JSON.stringify(data, null, 2));
  }
  console.log(key, mini.size, high.size, mini.named.length, 'named,', mini.people.length, 'people,',
    mini.drawnPeople.length, 'people drawn,', mini.doors, mini.drawn.length, 'drawn,', mini.targets);
  assert.deepEqual(mini.pose, high.pose, key + ' camera moved');
  assert.deepEqual(mini.targets, high.targets);
  for (const field of ['named', 'drawn', 'people', 'drawnPeople', 'doors']) {
    const only = (a, b) => {
      const seen = new Set(b[field]);
      return a[field].filter((v) => !seen.has(v)).slice(0, 10);
    };
    assert.deepEqual(only(mini, high), [], key + ' only on mini · ' + field);
    assert.deepEqual(only(high, mini), [], key + ' only on high · ' + field);
  }
  assert.ok(mini.targets.some(([name, disabled]) => name === interaction && !disabled));
  assert.ok(mini.people.length && mini.drawnPeople.length, key + ' must include people and rendered characters');
  for (const name of required) assert.ok(mini.drawn.some((v) => v.startsWith(name + '#')), key + ' missing ' + name);
  if (key === 'square') assert.ok(mini.doors.some((door) => door.endsWith('× 17')));
  if (key === 'reading-room') {
    assert.equal(mini.named.filter((name) => name.startsWith('Reader#')).length, 12);
    assert.equal(mini.drawnPeople.length, 12);
  }
  report[key] = { sizes: [mini.size, high.size], named: mini.named.length, people: mini.people.length,
    drawnPeople: mini.drawnPeople.length, doors: mini.doors, drawn: mini.drawn.length, targets: mini.targets };
}
try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  const { x, z, yaw } = libraryArrival;
  await page.goto(origin + '/?roam=' + [x, z, yaw], { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.evaluate(() => {
    const post = window.lb.e.post, draw = post.render;
    post.render = function (scene, cam, ...args) {
      window.probe = { scene, cam };
      return draw.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(() => window.probe?.scene.getObjectByName('Portaal')?.count === 17);
  await compare('square', ['Portaal', 'Arcade'], 'Enter reading room (E)');
  await page.keyboard.press('e');
  await compare('reading-room', ['Studietafel', 'Luchter'], 'Picture quiz (F)');
  await page.keyboard.press('e');
  await button('Explore').click();
  await button('Balloon flight · Arenberg').click();
  await button('Fly balloon (E)').waitFor();
  const floor = await page.evaluate(() => window.probe.scene.getObjectByName('Luchtballon').position.y);
  await page.keyboard.press('e');
  await page.waitForFunction((y) => window.probe.scene.getObjectByName('Luchtballon').position.y > y + 12, floor);
  await page.keyboard.press('f');
  await compare('flight', ['Mand'], 'Resume (F)');
  assert.deepEqual(errors, []);
  await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
