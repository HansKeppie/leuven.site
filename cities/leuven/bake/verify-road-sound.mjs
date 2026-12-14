import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-road-sound'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  async function enter(drop) {
    const p = await browser.newPage({ viewport: { width: 960, height: 680 } });
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('lb.quality', '"medium"');
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('leuven.street.audio.v1', JSON.stringify({ effects: 0, ambience: 0.45 }));
      const t = (window.road = { tracks: [] });
      const nodes = new WeakMap(),
        engines = new WeakMap();
      const connect = AudioNode.prototype.connect,
        start = AudioBufferSourceNode.prototype.start;
      AudioNode.prototype.connect = function (node, ...args) {
        nodes.set(this, node);
        if (this instanceof OscillatorNode) engines.set(node, this);
        if (engines.has(this)) engines.set(node, engines.get(this));
        return connect.call(this, node, ...args);
      };
      AudioBufferSourceNode.prototype.start = function (...args) {
        const tyre = nodes.get(nodes.get(this)),
          filter = nodes.get(tyre),
          pan = nodes.get(filter);
        if (this.loop && pan instanceof PannerNode && engines.has(filter)) {
          const ctx = this.context,
            split = ctx.createChannelSplitter(2);
          connect.call(pan, split);
          const meters = [0, 1].map((side) => {
            const meter = ctx.createAnalyser();
            meter.fftSize = 1024;
            split.connect(meter, side);
            return meter;
          });
          const data = new Float32Array(1024);
          const level = (m) => {
            m.getFloatTimeDomainData(data);
            return Math.sqrt(data.reduce((s, n) => s + n * n, 0) / data.length);
          };
          const motor = engines.get(filter);
          const rows = [];
          t.tracks.push(rows);
          const timer = setInterval(() => {
            const x = pan.positionX.value,
              z = pan.positionZ.value;
            const car = t.scene?.children
              .filter((c) => c.visible && (c.name === 'driving' || c.name.startsWith('Bus ')))
              .map((c) => ({ id: c.id, name: c.name, d: Math.hypot(c.position.x - x, c.position.z - z) }))
              .sort((a, b) => a.d - b.d)[0];
            rows.push({
              time: ctx.currentTime,
              x,
              z,
              tyre: tyre.gain.value,
              motor: nodes.get(motor).gain.value,
              hz: motor.frequency.value,
              ...car,
              left: level(meters[0]),
              right: level(meters[1]),
            });
          }, 65);
          this.addEventListener('ended', () => {
            clearInterval(timer);
            split.disconnect();
          });
        }
        return start.apply(this, args);
      };
    });
    await p.goto(origin + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.street-head span:text("Free roam")');
    await p.keyboard.press('h');
    await p.evaluate(() => {
      const { post } = window.lb.e,
        draw = post.render;
      post.render = function (scene, ...args) {
        window.road.scene = scene;
        return draw.call(this, scene, ...args);
      };
    });
    return p;
  }
  const [p, square] = await Promise.all([enter('832.04,-109.45,.35'), enter('419,122,1.82')]);
  await p.waitForTimeout(9950);
  await p.keyboard.down('s');
  await p.waitForTimeout(1700);
  await p.keyboard.up('s');
  await p.screenshot({ path: join(out, 'avenue.jpg') });
  await p.waitForTimeout(7600);
  const tracks = await p.evaluate(() => window.road.tracks);
  const distant = await square.evaluate(() => window.road.tracks.flat());
  await writeFile(join(out, 'sound.json'), JSON.stringify(tracks));
  const max = (rows, k) => Math.max(...rows.map((r) => r[k]));
  let pass = false,
    start = false;
  for (const rows of tracks) {
    const seen = rows.filter((r) => r.d < 1.6);
    if (seen.length < 4) continue;
    const near = seen.filter((r) => r.d < 1.6 && r.x > 816 && r.x < 848);
    const idle = seen.findIndex((r) => r.tyre < 0.003 && r.motor > 0.003 && r.hz < 40);
    const restart = idle >= 0 && seen.slice(idle).some((r) => r.tyre > 0.05 && r.hz > 47);
    const crossing =
      near.some((r) => r.left > r.right * 1.6 && r.left > 0.002) &&
      near.some((r) => r.right > r.left * 1.6 && r.right > 0.002);
    pass ||= crossing;
    start ||= restart;
    console.log(
      seen[0].name,
      seen.length,
      'samples, peak tyre',
      max(seen, 'tyre'),
      'left/right',
      max(seen, 'left'),
      max(seen, 'right'),
      { crossing, restart },
    );
  }
  console.log('Road samples on Ladeuzeplein', distant.length);
  assert.ok(pass && start);
  assert.equal(distant.length, 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
