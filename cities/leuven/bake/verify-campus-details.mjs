import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { campusSigns, bikeShelters, campusPoint, campusCrossings, dropOff } from '../../../shared/gasthuisberg.ts';

await lightingWalk(
  'Gasthuisberg approaches',
  async ({ page, arrive, walk, aim, look, select, shot, position, phone }) => {
    const [ring, east, west, spoed] = campusSigns;
    const [bus, zebra] = campusCrossings;
    const [oostRack, westRack] = bikeShelters;
    async function check(here, face, label, name, light = 'day', pitch = -0.04) {
      await arrive(here, face);
      await select('Street lighting', light);
      await select('Weather', light === 'night' ? 'rain' : 'clear');
      const p = await position();
      assert.ok(Math.hypot(p.x - here.x, p.z - here.z) < 0.2, label + ' ' + JSON.stringify(p));
      await page.waitForFunction((name) => window.scene.getObjectByName(name)?.visible, name, { timeout: 5000 });
      await look(label, face, pitch);
      console.log(label, [p.x, p.z, Math.atan2(p.x - face.x, p.z - face.z)].map((t) => t.toFixed(5)).join(','));
    }
    await check({ x: -1568, z: 29.9 }, ring, 'ring', 'Campus Ring Zuid');
    await check({ x: -2280, z: 344 }, west, 'west', 'Campus West', 'night', -0.09);
    await check(campusPoint(oostRack, 4, 4.2), oostRack, 'rack-east', 'Fietsenparking Oost', 'day', -0.17);
    await check({ x: -2236, z: 363 }, westRack, 'rack-west', 'Fietsenparking West', 'day', -0.12);
    await check({ x: -2032, z: 376 }, dropOff[0], 'drop', 'Spoed drop-off', 'day', -0.17);
    await check({ x: -1680, z: 59 }, east, 'east', 'Campus Oost');
    await check(campusPoint(bus, 0, 7.36), campusPoint(bus, 0, -7), 'table', 'Gasthuisberg crossing', 'day', -0.39);
    await walk(campusPoint(bus, 0, -7));
    await look('table-back', bus, -0.33);
    await walk(campusPoint(bus, 0, 7.36));
    const start = campusPoint(zebra, 21, 0),
      end = campusPoint(zebra, -19, 0);
    await check(start, spoed, 'approach', 'Campus Spoed', 'day', -0.07);
    await aim(end, -0.09);
    await page.keyboard.press('c');
    await page.waitForTimeout(460);
    const frames = [];
    const began = Date.now();
    await page.keyboard.down('w');
    try {
      let saved = false;
      while (Date.now() - began < 14000) {
        const { x, z } = await position();
        const t = (x - zebra.x) * zebra.cos - (z - zebra.z) * zebra.sin;
        frames.push(t);
        if (!saved && t < 5) {
          await shot('moving');
          saved = true;
        }
        if (t < -12) break;
        await page.waitForTimeout(43);
      }
      console.log('Ride', frames[0], frames.at(-1), Date.now() - began);
      assert.ok(saved && frames.at(-1) < -12 && Date.now() - began < 11500);
    } finally {
      await page.keyboard.up('w');
    }
    await phone({ x: -1680, z: 59 }, east);
  },
);
