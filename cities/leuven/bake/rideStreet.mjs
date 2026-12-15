import assert from 'node:assert/strict';

export async function rideStreet(
  { page, arrive, shot },
  points,
  name,
  ready,
  surface,
  mini = false,
  finish = 'street',
  pavement,
) {
  await arrive(points[0], points[1], ready, mini);
  await page.keyboard.press('v');
  await page.keyboard.press('c');
  await page.waitForFunction(() => window.scene.getObjectByName('Leuven · city bike')?.getObjectByName('Kader'));
  // Use the ordinary A/D and W inputs to follow the turn. Record both
  // wheel hubs from the rendered bike, including steering and lean.
  // Allow the same controls to cover a whole street in one go.
  const length = points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.z - points[i].z), 0);
  const limit = Math.max(44000, 15000 + length * 450);
  await page.evaluate(
    ({ points, limit }) => {
      const bike = window.scene.getObjectByName('Leuven · city bike');
      const hubs = bike.getObjectsByProperty('name', 'Wiel');
      // A banked wheel has a lower axle. Measure the actual lowest vertex
      // of each spinning tyre, including fork steering and road pitch.
      const vertex = bike.position.clone();
      const contact = bike.position.clone();
      const press = (code, on) =>
        document.activeElement.dispatchEvent(
          new KeyboardEvent(on ? 'keydown' : 'keyup', {
            bubbles: true,
            cancelable: true,
            code,
            key: code[3].toLowerCase(),
          }),
        );
      const keys = new Set();
      function set(code, on) {
        if (keys.has(code) === on) return;
        if (on) keys.add(code);
        else keys.delete(code);
        press(code, on);
      }
      window.rideLog = { rows: [], index: 1, done: false };
      const log = window.rideLog;
      const start = performance.now();
      let previous = bike.position.clone(),
        t0 = window.lb.e.time;
      function frame() {
        const pos = bike.position;
        const to = points[log.index],
          dx = pos.x - to.x,
          dz = pos.z - to.z;
        const delta = Math.atan2(dx, dz) - (bike.rotation.y - Math.PI);
        const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
        const elapsed = window.lb.e.time - t0;
        const speed = elapsed > 0 ? pos.distanceTo(previous) / elapsed : 0;
        previous.copy(pos);
        t0 = window.lb.e.time;
        log.rows.push(
          hubs.map((hub) => {
            const { x, y, z } = hub.getWorldPosition(pos.clone());
            const points = hub.geometry.attributes.position;
            contact.y = Infinity;
            for (let i = 0; i < points.count; i++) {
              vertex.fromBufferAttribute(points, i).applyMatrix4(hub.matrixWorld);
              if (vertex.y < contact.y) contact.copy(vertex);
            }
            return [x, z, y - window.lb.e.city.height(x, z), y, contact.x, contact.z, contact.y];
          }),
        );
        if (Math.hypot(dx, dz) < (log.index === points.length - 1 ? 0.74 : 2.33)) log.index++;
        if (log.index === points.length || performance.now() - start > limit) {
          for (const k of [...keys]) set(k, false);
          log.done = true;
          return;
        }
        set('KeyA', turn > 0.041);
        set('KeyD', turn < -0.041);
        set('KeyW', speed < 3.92);
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    },
    { points, limit },
  );
  await page.waitForFunction(() => window.rideLog.index >= 4 || window.rideLog.done, null, { timeout: 49000 });
  await shot(name);
  await page.waitForFunction(() => window.rideLog.done, null, { timeout: limit + 5000 });
  const { index, rows } = await page.evaluate(() => window.rideLog);
  assert.equal(index, points.length, name + ': ' + rows.at(-1));
  assert.equal(rows[0].length, 2);
  const off = rows.flat().filter(([x, z]) => surface(x, z) !== finish);
  const heights = rows.flat().map(([x, z, aboveTerrain, y]) =>
    pavement ? y - pavement.elevation(x, z) : aboveTerrain,
  );
  console.log(
    name,
    rows.length,
    'frames, hubs above street',
    Math.min(...heights),
    Math.max(...heights),
    'off ' + finish,
    off.length,
  );
  assert.equal(off.length, 0, String(off[0]));
  assert.ok(heights.every((h) => h > 0.31 && h < 0.38));
  return rows.flat();
}

export function checkTyres(mesh, samples) {
  let gap = 0,
    location;
  for (const [, , , , x, z, y] of samples) {
    const road = mesh.elevation(x, z);
    assert.ok(Number.isFinite(road), [x, z]);
    if (Math.abs(y - road) > gap) {
      gap = Math.abs(y - road);
      location = [x, z];
    }
  }
  console.log(samples.length, 'tyre samples, largest gap in mm', gap * 1000);
  assert.ok(gap < 0.007, String(location));
}
