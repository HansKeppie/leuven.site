import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';

await playerViews('gait', async ({ enter, views }) => {
  const page = await enter();
  await page.evaluate(() => {
    const t = window.trial,
      p = t.player;
    const world = (name) => p.getObjectByName(name).getWorldPosition(p.position.clone());
    t.rows = [];
    t.phase = 'idle';
    t.sample = () => {
      const point = (name) => p.worldToLocal(world(name)).toArray();
      t.rows.push({
        phase: t.phase,
        x: p.position.x,
        z: p.position.z,
        yaw: p.rotation.y,
        left: point('ikfootL'),
        right: point('ikfootR'),
        wrist: point('ikhandL'),
        chest: point('torso'),
        anchor: world('ikfootL').toArray(),
      });
    };
  });
  const keys = page.keyboard;
  async function sample(name) {
    await page.waitForTimeout(330);
    await page.evaluate((label) => {
      window.trial.phase = label;
    }, name);
    await views(page, name);
    await page.waitForFunction(() => {
      const { rows, phase } = window.trial;
      const frames = rows.filter((r) => r.phase === phase);
      if (frames.length < 15) return false;
      if (phase === 'stop') return true;
      const a = frames[0],
        b = frames.at(-1);
      return Math.hypot(a.x - b.x, a.z - b.z) > (phase === 'sprint' ? 4.25 : 1.9);
    });
    await page.evaluate(() => {
      window.trial.phase = 'transition';
    });
  }
  await keys.down('w');
  await sample('walk');
  await keys.down('Shift');
  await sample('sprint');
  await keys.up('Shift');
  await sample('slow');
  await keys.up('w');
  await keys.down('d');
  await sample('side');
  await keys.up('d');
  await keys.down('s');
  await sample('reverse');
  await keys.up('s');
  await keys.down('w');
  await keys.down('ArrowLeft');
  await sample('turn');
  await keys.up('ArrowLeft');
  await keys.up('w');
  await sample('stop');
  const data = await page.evaluate(() => window.trial.rows);
  const rows = (label) => data.filter((r) => r.phase === label);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const span = (xs) => Math.max(...xs) - Math.min(...xs);
  for (const name of ['walk', 'sprint', 'slow', 'side', 'reverse', 'turn', 'stop']) {
    const frames = rows(name),
      a = frames[0],
      b = frames.at(-1),
      d = distance(a, b);
    const swing = span(frames.map((f) => f.wrist[2]));
    const direction = d ? (Math.sin(b.yaw) * (b.x - a.x) + Math.cos(b.yaw) * (b.z - a.z)) / d : 0;
    console.log(
      name,
      frames.length,
      'frames',
      d.toFixed(2),
      'm, wrist travel',
      swing.toFixed(3),
      'm, facing dot',
      direction.toFixed(2),
    );
    if (name === 'stop') {
      assert.ok(d < 0.003 && swing < 0.03);
      continue;
    }
    assert.ok(d > 0.45);
    if (name === 'turn') {
      assert.ok(span(frames.map((f) => f.yaw)) > 0.24);
      continue;
    }
    assert.ok(name === 'reverse' ? direction < -0.98 : direction > 0.98);
    assert.ok(swing > (name === 'sprint' ? 0.46 : 0.3));
    if (name === 'sprint') continue;
    const drift = [];
    for (const [i, row] of frames.entries()) {
      // The centre portion of stance has a flat sole. Measure actual
      // horizontal slip with respect to the street, including reverse.
      if (!i || ![frames[i - 1], row].every((f) => f.left[1] < 0.039 && Math.abs(f.left[2]) < 0.16)) continue;
      const prev = frames[i - 1].anchor;
      drift.push(Math.hypot(row.anchor[0] - prev[0], row.anchor[2] - prev[2]));
    }
    console.log('flat stance', drift.length, 'samples, peak drift', Math.max(...drift).toFixed(5));
    assert.ok(drift.length > 0 && Math.max(...drift) < 0.01);
  }
  assert.equal(await page.evaluate(() => window.trial.detached), 0);
});
