import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { lightingWalk } from './lightingWalk.mjs';

const out = process.argv[3] ?? 'shots/pass-times';
const near = { x: 1005, z: -132 },
  stops = { x: 999.63, z: -143.35 };
function percentile(values, fraction) {
  if (!values.length) return null;
  return +values.sort((a, b) => a - b)[Math.ceil(values.length * fraction) - 1].toFixed(3);
}
function summary(report) {
  const { frames, gpuSupported, discardedQueries } = report;
  const labels = new Set(frames.flatMap((f) => Object.keys(f.passes)));
  const split = {};
  for (const label of labels) {
    const passes = frames.map((f) => f.passes[label]).filter(Boolean);
    const gpu = passes.map((p) => p.gpuMs).filter(Number.isFinite);
    split[label] = {
      frames: passes.length,
      cpuMedian: percentile(
        passes.map((p) => p.cpuMs),
        0.5,
      ),
      gpuMedian: percentile(gpu, 0.5),
      gpuFrames: gpu.length,
    };
  }
  const whole = frames.map((f) => f.gpuMs).filter(Number.isFinite);
  const gpuFrameMedian = percentile(whole, 0.5);
  const overlap =
    gpuFrameMedian !== null &&
    Object.values(split).reduce((sum, p) => sum + ((p.gpuMedian ?? 0) * p.frames) / frames.length, 0) >
      gpuFrameMedian * 1.15;
  const intervals = frames.map((f) => f.intervalMs);
  const slowest = frames
    .slice()
    .sort((a, b) => b.intervalMs - a.intervalMs)
    .slice(0, 5);
  return {
    gpuSupported,
    gpuTiming: report.gpuTiming,
    gpuFrameMedian,
    overlap,
    discardedQueries,
    median: percentile(intervals, 0.5),
    p95: percentile(intervals, 0.95),
    missed: intervals.filter((x) => x > 25).length,
    split,
    slowest,
  };
}

await lightingWalk('Station pass times', async ({ page, arrive, walk, shot, phone, select }) => {
  await page.setViewportSize({ width: 1120, height: 710 });
  let loaded = false;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.includes('/passTimings-')) loaded = true;
  });
  await arrive(near, stops);
  await select('Street lighting', 'dusk');
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  await walk({ x: 1004.3, z: -133.5 });
  assert.equal(loaded, false);
  await page.evaluate(async () => {
    const e = window.lb.e;
    window.original = { render: e.r.render, frame: e.frame };
    await e.timePasses(3);
  });
  assert.equal(loaded, true);
  async function turn(name, reflections) {
    await page.evaluate((refl) => {
      const e = window.lb.e;
      e.post.reflOn = refl;
      window.trace = e.timePasses(150);
    }, reflections);
    await page.waitForFunction(() => window.lb.e.r.render !== window.original.render);
    await page.mouse.move(510, 360);
    await page.mouse.down();
    await page.mouse.move(745, 360, { steps: 49 });
    await page.mouse.move(510, 360, { steps: 49 });
    await page.mouse.up();
    const report = await page.evaluate(() => window.trace);
    const result = summary(report);
    assert.ok(
      await page.evaluate(
        () => window.lb.e.r.render === window.original.render && window.lb.e.frame === window.original.frame,
      ),
    );
    assert.equal(report.frames.length, 150);
    for (const key of ['scene', 'occlusion', 'grade', 'bloom', 'output'])
      assert.ok(result.split[key]?.frames > 0, key);
    assert.ok(report.frames.every((f) => f.intervalMs > 0 && f.cpuMs >= 0));
    if (!report.gpuSupported) assert.ok(Object.values(result.split).every((p) => p.gpuMedian === null));
    const { slowest, ...stats } = result;
    console.log(
      name,
      stats,
      slowest.map((f) => [f.frame, +f.intervalMs.toFixed(2), +f.cpuMs.toFixed(2)]),
    );
    await writeFile(join(out, name + '.json'), JSON.stringify({ ...result, frames: report.frames }, null, 2));
    await shot(name);
  }
  await turn('rain', true);
  await turn('without-reflections-and-shafts', false);
  await phone(near, stops);
  const mini = await page.evaluate(async () => {
    const e = window.lb.e;
    const frame = e.frame,
      render = e.r.render;
    const trace = await e.timePasses(35);
    return { tier: e.tier, restored: e.frame === frame && e.r.render === render, trace };
  });
  assert.equal(mini.tier, 'mini');
  assert.equal(mini.restored, true);
  assert.equal(mini.trace.frames.length, 35);
  await writeFile(join(out, 'mini.json'), JSON.stringify(summary(mini.trace), null, 2));
});
