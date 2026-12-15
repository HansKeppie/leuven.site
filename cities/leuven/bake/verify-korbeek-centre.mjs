import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { boardStreet } from './boardStreet.mjs';
import { roadMesh } from './roadMesh.ts';
import { junctionGround } from '../../../web/src/engine/bierbeekstraat.ts';
import { wheelRadius } from '../../../web/src/game/longboard.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';

await streetWalk('korbeek-centre', async (controls) => {
  const { page, arrive, look, walk, overhead, position } = controls;
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectsByProperty('name', 'Oudebaan gardens').some((o) => o.visible) &&
    (window.scene.getObjectByName('Oudebaan · Korbeek-Lo')?.children.length > 0 ||
      window.scene.getObjectByName('Oudebaan · Rozenlaan to the field')?.children.length > 0);
  const west = { x: 4091, z: 2027 },
    bend = { x: 4283, z: 2015.23 },
    east = { x: 4350, z: 2006 };
  const point = (x, z) => ({ x, z });
  await arrive(east, west, ready);
  await look('junction-west', point(4310, 2011.36), 0.048);
  await look('junction-north', point(4353, 1981), 0.048);
  await arrive(point(4200.1, 2019.38), point(4100, 2026.01), ready);
  await look('here-west', point(4100, 2026.01), 0.039);
  await look('here-east', point(4300, 2012.75), 0.039);
  await look('here-north', point(4194.72, 1994.96), 0.039);
  await look('here-south', point(4207.14, 2043.39), 0.039);
  await overhead({ x: 4230, z: 2018 }, 210, 0);
  const road = roadMesh([4500], [2500], true);
  const junction = roadMesh([4500], [2500], true, junctionGround, 245);
  async function ride(a, b, name, small, stops) {
    const contacts = await boardStreet(controls, a, b, name, small, ready, stops);
    let largest = 0;
    for (const [x, z, height, y] of contacts) {
      const drawn = road.elevation(x, z) ?? junction.elevation(x, z);
      assert.ok(Number.isFinite(drawn), [x, z]);
      assert.ok(Math.abs(y - height - drawn) < 0.0001, [x, z]);
      largest = Math.max(largest, Math.abs(y - wheelRadius - drawn));
    }
    console.log(contacts.length, 'wheel samples, maximum gap in mm', 1000 * largest);
    assert.ok(largest < 0.012);
  }
  await ride(west, bend, 'east', false, [141, 86, 40, 9]);
  // The last 68 m bend more sharply towards Bierbeekstraat.
  await ride(east, bend, 'west', true, [52, 28, 10]);
  const route = [
    point(4101.8, 2022.28),
    point(4162, 2018.8),
    point(4202, 2016.34),
    point(4248, 2013.91),
    point(4280, 2011.68),
    point(4295, 2010.33),
    point(4318, 2007.25),
    point(4351.85, 2002.1),
  ];
  await arrive(route[0], route[1], ready);
  await look('east-end', east, 0.025);
  await page.evaluate(() => {
    window.trace = [];
    const old = window.lb.e.post.render;
    window.lb.e.post.render = function (...args) {
      const { x, z } = window.lb.U.uTorch.value;
      window.trace.push([x, z]);
      return old.apply(this, args);
    };
  });
  await page.keyboard.down('Shift');
  try {
    for (const [i, p] of route.entries()) {
      if (!i) continue;
      await walk(p);
      if (i === 2) await look('opposite', point(4203, 2032), 0.04);
      if (i === 4) await look('field', point(4259, 2044), 0.038);
      if (i === 6) await look('apartments', point(4322, 2002), -0.129);
    }
  } finally {
    await page.keyboard.up('Shift');
  }
  await look('return', west, 0.014);
  const points = await page.evaluate(() => window.trace);
  const off = points.filter(([x, z]) => oudebaanSurface(x, z) !== 'path');
  console.log('pavement', points.length, 'frames', off.length, 'off footway', await position());
  assert.equal(off.length, 0, String(off[0]));
});
