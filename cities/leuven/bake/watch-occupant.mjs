import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

// Continue the four-angle capture from the takeover without changing
// game time, navigation, input or the density of traffic.
export async function watchOccupant(page) {
  await page.evaluate(() => {
    const view = window.film,
      draw = view.subject;
    const history = (window.recovery = []);
    const traffic = new Map();
    const seen = new Set();
    let start, original, focus, frame;
    view.subject = (scene) => {
      const centre = draw(scene);
      const bike = window.take?.bike;
      const actor = bike?.getObjectByName('Torso') ?? window.carTrial?.driver;
      if (!actor) return centre;
      original ??= actor;
      const active = /^(Driving|Cycling)/.test(document.querySelector('.street-head span').textContent);
      if (start === undefined && !active) return centre;
      const now = window.lb.e.time;
      start ??= now;
      const t = now - start;
      const location = (n) => n.getWorldPosition(actor.position.clone());
      const point = location(actor);
      const rig = bike ?? actor;
      const get = (name) => rig.getObjectByName(name);
      const head = get(bike ? 'Head' : 'head');
      const limbs = (name, other) => (bike ? ['-1', '1'] : ['L', 'R']).map((s) => get((bike ? name : other) + s));
      const hands = limbs('Forearm ', 'armlo').map((n, i) =>
        n
          .localToWorld(
            n.position
              .clone()
              .set(...(bike ? [0, -0.255, 0] : i ? [0.03943, 0.58793, 0.01044] : [-0.05271, 0.53703, -0.03821])),
          )
          .toArray(),
      );
      let gap = 100,
        moved = 0,
        nearest;
      for (const o of scene.children) {
        if (!o.visible || o === actor || o === bike) continue;
        const d = Math.hypot(o.position.x - point.x, o.position.z - point.z);
        if (o.name === 'walking' && d < gap) {
          gap = d;
          nearest = o.id;
        }
        if (!['driving', 'cycling'].includes(o.name) || d > 55) continue;
        const old = traffic.get(o.id);
        traffic.set(o.id, o.position.clone());
        if (!old) continue;
        const travel = o.position.distanceTo(old);
        if (travel > 0.001 && travel < 1.15) {
          moved += travel;
          seen.add(o.id);
        }
      }
      history.push({
        t,
        wall: performance.now(),
        same: original === actor && scene.getObjectById(original.id) === original,
        visible: rig.visible && original.visible && head.visible,
        point: point.toArray(),
        head: location(head).toArray(),
        turn: head.getWorldQuaternion(head.quaternion.clone()).toArray(),
        hands,
        feet: limbs('Shoe ', 'ikfoot').map((n) => location(n).toArray()),
        gap,
        nearest,
        moved,
        vehicles: seen.size,
      });
      focus ??= centre.clone(false);
      frame ??= { distance: view.distance, height: view.height, rise: view.rise, fov: view.fov };
      const u = Math.min(1, t / 1.82),
        blend = u * u * (3 - 2 * u);
      const lerp = (a, b) => a + (b - a) * blend;
      if (bike) point.y -= 0.9;
      focus.position.copy(centre.position).lerp(point, blend);
      view.distance = lerp(frame.distance, 3.17);
      view.height = lerp(frame.height, 0.94);
      view.rise = lerp(frame.rise, 0.35);
      view.fov = lerp(frame.fov, 45);
      view.clearance = lerp(bike ? 3.25 : 3.7, 1.73);
      return focus;
    };
  });
  return async (out, label) => {
    await page.waitForFunction(() => window.recovery.at(-1)?.t >= 60, null, { timeout: 99000 });
    const rows = await page.evaluate(() => window.recovery);
    await writeFile(join(out, label + '-walk.json'), JSON.stringify(rows));
    const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
    const opening = rows.filter((r) => r.t < 1.53);
    const hand = Math.max(...opening.flatMap((r) => r.hands.map((p, i) => dist(p, rows[0].hands[i]))));
    const glance = Math.max(
      ...opening.map((r) =>
        Math.min(
          dist(r.turn, rows[0].turn),
          dist(
            r.turn,
            rows[0].turn.map((n) => -n),
          ),
        ),
      ),
    );
    let length = 0,
      peak = 0;
    for (let i = 1; i < rows.length; i++) {
      const d = dist(rows[i].point, rows[i - 1].point);
      length += d;
      peak = Math.max(peak, d);
    }
    const traffic = Array.from({ length: 6 }, (_, i) =>
      rows.filter((r) => r.t >= 10 * i && r.t < 10 * i + 10).reduce((sum, r) => sum + r.moved, 0),
    );
    const gap = Math.min(...rows.map((r) => r.gap));
    console.log(label, 'recovery', { hand, glance, length, peak, vehicles: rows.at(-1).vehicles, gap, traffic });
    return () => {
      assert.ok(rows.every((r) => r.same && r.visible));
      assert.ok(hand > 0.25 && glance > 0.18);
      assert.ok(length > 20 && peak < 0.43);
      assert.ok(
        rows.filter((r) => r.t < 1.38).every((r) => r.feet.every((p, i) => dist(p, rows[0].feet[i]) < 0.015)),
        'A planted foot moved during the gesture',
      );
      assert.ok(gap > 0.39 && gap < 2.2, 'Check the passing pedestrian');
      assert.ok(traffic.every((n) => n > 1.5));
    };
  };
}
