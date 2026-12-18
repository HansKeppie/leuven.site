import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Mesh, DoubleSide, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { comicPlan, comicShop } from '../../../shared/comics.ts';
import { comicRacks, ReadingList, reachRack, issueName } from '../../../web/src/game/readingList.ts';

const spot = (x: number, d: number) => ({ ...comicShop.local(comicShop.at(x, d)), height: 0 });
const till = spot(-0.34, -7.47);
it('matches each slot to the real cover, orientation, series and printed issue number', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Besloten.glb')).buffer,
    '',
  );
  scene.updateMatrixWorld(true);
  const room = scene.getObjectByName('Besloten_Room') as Mesh;
  room.material = new MeshBasicMaterial({ side: DoubleSide });
  for (const rack of comicRacks) {
    const { u, d } = comicShop.local(rack.lens);
    expect(reachRack({ u, d, height: 0 })).toBe(rack);
    expect(comicShop.access(u, d)).toBe(true);
    for (const [i, book] of rack.books.entries()) {
      const eye = new Vector3(u + comicPlan.door, comicPlan.floor + 1.436, d);
      const target = new Vector3(rack.side * 2.588, eye.y, rack.centre + (0.248 * i - 0.372) * rack.side);
      const hit = new Raycaster(eye, target.clone().sub(eye).normalize()).intersectObject(room)[0];
      expect(hit.point.z).toBeCloseTo(book.z, 4);
      expect(hit.point.x).toBeCloseTo(book.x - 0.07 * rack.side, 4);
      expect(Math.floor(hit.uv!.y * 4) * 8 + Math.floor(hit.uv!.x * 8)).toBe(book.id);
    }
  }
  expect(issueName(31)).toBe('Nachtbus № 4');
  expect(issueName(9)).toBe('Orbiet № 2');
});
it('rotates both aisles, rejects another issue in the same series and hands in only at the register', () => {
  const list = new ReadingList();
  expect(list.action(till)).toBe('The missing issue');
  const volumes = [];
  for (const rack of [comicRacks[0], comicRacks[1], comicRacks[0], comicRacks[1]]) {
    const p = spot(1.47 * rack.side, rack.centre);
    expect(list.action(p)).toBe('');
    list.begin();
    expect(list.wanted!.rack).toBe(rack);
    expect(list.action(p)).toBe('Browse the shelf');
    expect(list.take(till, 1)).toBeUndefined();
    expect(list.take(p, 0)).toBe('title');
    const i = rack.books.findIndex((b) => b.id === list.wanted!.id);
    expect(list.take(p, 3 - i)).toBe('number');
    expect(list.held).toBeUndefined();
    expect(list.take(p, i)).toBe('taken');
    volumes.push(list.held!.id);
    expect(list.take(p, i)).toBeUndefined();
    expect(list.returnBook(p)).toBe(false);
    expect(list.action(till)).toBe('Hand in the comic');
    expect(list.returnBook(till)).toBe(true);
    expect(list.held).toBeUndefined();
    expect(list.returnBook(till)).toBe(false);
  }
  expect(volumes).toEqual([31, 9, 15, 17]);
});
it('keeps the opposite aisle and a cancelled search out of reach', () => {
  const list = new ReadingList();
  list.begin();
  expect(list.take(spot(1.6, -3.137), 1)).toBeUndefined();
  expect(list.take(spot(-1.6, -3.137), 1)).toBe('taken');
  list.clear();
  expect(list.wanted).toBeUndefined();
  expect(list.held).toBeUndefined();
  expect(list.returnBook(till)).toBe(false);
});
