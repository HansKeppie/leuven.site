import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { UnsignedByteType } from 'three';

const [origin = 'http://127.0.0.1:8787', out = 'shots/player-shadow', baseline] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [],
  all = {};
async function record(tier) {
  const page = await browser.newPage({ viewport: { width: 2048, height: 1200 } });
  page.setDefaultTimeout(75000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || /shader error|webgl.*invalid|texture units/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript((tier) => {
    localStorage.setItem('lb.quality', JSON.stringify(tier));
    localStorage.setItem('leuven.multiplayer', 'off');
    sessionStorage.setItem('lb.force', '1');
  }, tier);
  await page.goto(origin + '/?roam=400,116,-1.7', { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await page.evaluate(() => {
    const { post } = window.lb.e,
      render = post.render;
    post.render = function (scene, camera, ...args) {
      window.scene = scene;
      return render.call(this, scene, camera, ...args);
    };
  });
  await page.waitForFunction(
    () => window.scene?.getObjectByName('Local player')?.getObjectByName('ikfootR') && !window.lb.e.city.pending,
  );
  await page.keyboard.press('h');
  const size = await page.evaluate((type) => {
    const { e, U } = window.lb,
      { post, city, r, canvas } = e;
    const player = window.scene.getObjectByName('Local player');
    const shoe = ['ikfootL', 'ikfootR'].map((name) => player.getObjectByName(name));
    const film = document.createElement('canvas');
    film.width = 680;
    film.height = 580;
    const ctx = film.getContext('2d');
    // Sample the live shadow map using the actual surface shader on a 1 cm
    // grid following the player. The film itself comes from the game canvas.
    let fragment = '';
    window.scene.traverse((o) => {
      const s = o.material?.fragmentShader;
      if (!s?.includes('float actorShadowAt(')) return;
      const start = s.indexOf('precision highp sampler2DShadow;');
      const end = s.indexOf('\n}', s.indexOf('float actorShadowAt(')) + 2;
      if (start >= 0) fragment = s.slice(start, end);
    });
    if (!fragment) throw new Error('No actor shadow shader');
    const ground = player.position.clone();
    const probe = post.mat(
      fragment +
        '\nvarying vec2 vUv;uniform vec3 ground;void main(){ vec3 p=ground+vec3((vUv.x-.5)*2.56,0.,(vUv.y-.5)*2.56); gl_FragColor=vec4(vec3(1.-actorShadowAt(p,vec3(0.,1.,0.))),1.);}',
      { ground },
    );
    Object.assign(probe.uniforms, U);
    const target = new post.rt.constructor(256, 256, { type, depthBuffer: false });
    const pixels = new Uint8Array(256 * 256 * 4),
      previous = pixels.slice();
    const draw = r.render;
    let cast = false,
      neighbour,
      fresh = false;
    r.render = function (s, c, ...rest) {
      if (s.overrideMaterial?.isMeshDepthMaterial) {
        if (s.children.includes(player)) cast = true;
        const bystander = s.children.find((o) => {
          const distance = o.position.distanceTo(player.position);
          return o.name === 'walking' && distance > 3.5 && distance < 14;
        });
        if (bystander) {
          neighbour = bystander.position.clone();
          fresh = true;
        }
      }
      return draw.call(this, s, c, ...rest);
    };
    e.manual = true;
    let now = performance.now();
    window.step = () => {
      fresh = cast = false;
      e.frame(1 / 60, (now += 1000 / 60));
      if (!player.visible) throw new Error('Lost player');
      ctx.drawImage(canvas, 490, 620, 680, 580, 0, 0, 680, 580);
      const paving = ctx.getImageData(15, 410, 85, 80).data;
      let min = 255,
        max = 0;
      for (let i = 0; i < paving.length; i += 4) {
        min = Math.min(min, paving[i]);
        max = Math.max(max, paving[i]);
      }
      if (max - min < 20) throw new Error('Missing pavement');
      const jpg = film.toDataURL('image/jpeg', 0.91).split(',')[1];
      // Re-sample the last pedestrian at the same spot on skipped crowd
      // frames. A full clear of the atlas would wipe that shadow.
      let crowd;
      const mat = post.quad.material;
      if (e.quality === 'low' && neighbour) {
        ground.copy(neighbour);
        post.pass(probe, target);
        r.readRenderTargetPixels(target, 0, 0, 256, 256, pixels);
        let shade = 0;
        for (let i = 0; i < pixels.length; i += 4) shade += pixels[i];
        crowd = { fresh, area: shade / 255 / 10000 };
      }
      ground.copy(player.position);
      ground.y = city.height(ground.x, ground.z);
      post.pass(probe, target);
      r.readRenderTargetPixels(target, 0, 0, 256, 256, pixels);
      post.quad.material = mat;
      r.setRenderTarget(null);
      const feet = shoe.map((bone) => {
        const p = bone.getWorldPosition(ground.clone()).sub(ground);
        return {
          x: p.x + 0.1 * Math.sin(player.rotation.y),
          z: p.z + 0.1 * Math.cos(player.rotation.y),
          y: p.y,
          gap: 1,
        };
      });
      let area = 0,
        changed = 0,
        total = 0,
        cx = 0,
        cz = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const x = (((i / 4) % 256) - 127.5) * 0.01,
          z = ((i >> 10) - 127.5) * 0.01;
        if (Math.hypot(x, z) > 1.21) continue;
        const shade = pixels[i] / 255;
        area += shade;
        cx += shade * x;
        cz += shade * z;
        const delta = Math.abs(shade - previous[i] / 255);
        total += delta;
        if (delta > 0.4) changed++;
        if (shade > 0.22) for (const foot of feet) foot.gap = Math.min(foot.gap, Math.hypot(x - foot.x, z - foot.z));
      }
      previous.set(pixels);
      return {
        jpg,
        cast,
        crowd,
        area: area / 10000,
        changed: changed / area,
        total: total / area,
        cx: cx / area,
        cz: cz / area,
        pos: ground.toArray(),
        yaw: player.rotation.y,
        feet,
      };
    };
    return [post.w, post.h, canvas.width, canvas.height, U.uActorShadowMap.value.image.width];
  }, UnsignedByteType);
  const movie = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-r',
      '60',
      '-i',
      'pipe:0',
      '-an',
      '-vcodec',
      'libx264',
      '-threads',
      '2',
      '-preset',
      'veryfast',
      '-crf',
      '15',
      '-pix_fmt',
      'yuv420p',
      join(out, tier + '.mp4'),
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );
  const rows = [];
  try {
    await page.mouse.move(700, 400);
    for (const [phase, count] of [
      ['stand', 30],
      ['walk', 48],
      ['settle', 16],
      ['turn', 36],
    ]) {
      if (phase === 'walk') await page.keyboard.down('w');
      if (phase === 'settle') await page.keyboard.up('w');
      if (phase === 'turn') await page.mouse.down();
      for (let frame = 0; frame < count; frame++) {
        if (phase === 'turn') await page.mouse.move(700 + 2 * (frame + 1), 400);
        const { jpg, ...data } = await page.evaluate(() => window.step());
        rows.push({ phase, frame, ...data });
        const pic = Buffer.from(jpg, 'base64');
        if (!movie.stdin.write(pic)) await once(movie.stdin, 'drain');
        if (frame === 12) await writeFile(join(out, tier + '-' + phase + '.jpg'), pic);
      }
    }
    await page.mouse.up();
  } finally {
    movie.stdin.end();
    const [exit] = await once(movie, 'close');
    await page.close();
    assert.equal(exit, 0);
  }
  await writeFile(join(out, tier + '.json'), JSON.stringify(rows));
  const budget = { mini: 620000, low: 1200000, high: 2048 * 1200 }[tier];
  assert.ok(Math.abs(size[0] * size[1] - budget) < 1500);
  assert.ok(rows.at(-1).pos[0] > 401 && Math.abs(rows.at(-1).yaw - rows[1].yaw) > 0.17);
  const stats = { size };
  if (baseline !== 'record') assert.ok(rows.every((r) => r.cast));
  if (tier === 'low') {
    const held = rows.flatMap((r, i) => {
      const previous = rows[i - 1]?.crowd;
      if (!previous?.fresh || previous.area < 0.12 || !r.crowd || r.crowd.fresh) return [];
      return [Math.abs(previous.area - r.crowd.area)];
    });
    stats.crowd = { pairs: held.length, maxLoss: Math.max(...held) };
    assert.ok(held.length > 5 && stats.crowd.maxLoss < 0.005, JSON.stringify(stats.crowd));
  }
  for (const phase of ['stand', 'walk', 'turn']) {
    const frames = rows.filter((r) => r.phase === phase && r.frame > 1);
    const changes = frames.map((r, i) => (i ? Math.abs(r.area - frames[i - 1].area) : 0));
    const movement = frames.map((r, i) => (i ? Math.hypot(r.cx - frames[i - 1].cx, r.cz - frames[i - 1].cz) : 0));
    const p95 = (x) => x.sort((a, b) => a - b)[Math.floor(0.95 * x.length)];
    stats[phase] = {
      area: Math.min(...frames.map((r) => r.area)),
      jump: p95(changes),
      drift: p95(movement),
      flash: p95(frames.map((r) => r.changed)),
      variation: p95(frames.map((r) => r.total)),
      gap: Math.max(...frames.flatMap((r) => r.feet.filter((f) => f.y < 0.09).map((f) => f.gap))),
      missed: frames.filter((r) => !r.cast).length,
    };
  }
  console.log(tier, stats);
  return stats;
}
try {
  for (const tier of ['mini', 'low', 'high']) all[tier] = await record(tier);
  await writeFile(join(out, 'stats.json'), JSON.stringify(all, null, 2));
  assert.deepEqual(errors, []);
  if (baseline !== 'record') {
    const before = baseline ? JSON.parse(await readFile(join(baseline, 'stats.json'), 'utf8')) : null;
    for (const [tier, stats] of Object.entries(all)) {
      for (const phase of ['stand', 'walk', 'turn']) {
        const m = stats[phase];
        assert.equal(m.missed, 0);
        assert.ok(m.area > 0.26 && m.gap < 0.035);
        assert.ok(m.drift < (phase === 'walk' ? 0.027 : 0.005));
        assert.ok(m.flash < (phase === 'walk' ? 0.13 : 0.005));
      }
      if (tier === 'high') continue;
      assert.ok(Math.abs(stats.walk.flash - all.high.walk.flash) < 0.03);
      if (before) {
        assert.deepEqual(stats.size, before[tier].size);
        assert.ok(stats.walk.flash < 0.6 * before[tier].walk.flash);
        assert.ok(stats.turn.flash < 0.2 * before[tier].turn.flash);
      }
    }
  }
} finally {
  await browser.close();
}
