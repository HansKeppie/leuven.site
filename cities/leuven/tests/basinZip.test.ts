import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Box3, Mesh, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { clearPath } from '../../../shared/game.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { inBasin, landing, quay, waterline } from '../../../shared/vaartkom.ts';
import { basinZip, libraryZip, cableAt, cableY } from '../../../web/src/game/zipMotion.ts';
import { playableGrid } from './playableGrid.ts';

const dir = tilesDir();
const local = tilesCity() === 'leuven' && existsSync(join(dir, 'b/0_0.bin.gz'));
const { start, finish, point, heading } = basinZip;
const ground = local ? readStreetGround(dir) : undefined;
const endY = ground?.(finish.x, finish.z) ?? 18.8;
const model = async (name: string) => {
  const file = readFileSync('cities/leuven/static/game/' + name + '.glb');
  return (await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, '')).scene;
};

it('recovers both rides and the same trolley travel from the position sent to a spectator', () => {
  for (const ride of [basinZip, libraryZip]) {
    let last = 0;
    for (let i = 0; i <= 160; i++) {
      const t = ride.progress((ride.duration * i) / 160);
      const [x, , z] = ride.point(t, endY);
      const motion = cableAt(z).motion(x, z, endY);
      expect(cableAt(z)).toBe(ride);
      expect(motion.progress).toBeCloseTo(t, 7);
      if (i) expect(motion.travel).toBeGreaterThan(last);
      last = motion.travel;
    }
  }
});

it('supports the rear anchor on the tower and keeps the landing and walk to the boarding pier open', async () => {
  const tower = (await model('Kabeltoren')).getObjectByName('Kabeltoren') as Mesh;
  expect(tower.geometry.getAttribute('color')).toBeDefined();
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  for (const x of [-1.22, 1.22]) {
    ray.ray.origin.set(x, 5, (Math.hypot(start.x - finish.x, start.z - finish.z) * 3.5) / 96);
    expect(ray.intersectObject(tower)[0]?.point.y).toBeCloseTo(0, 4);
  }
  const nav = playableGrid();
  const route = [finish, quay(-13, 9.6), quay(-13, -3), quay(5, -3), landing];
  expect(nav.positionOpen(finish)).toBe(true);
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i])).toBe(true);
  for (const side of [-1, 1]) {
    const [x, , z] = point(1 + 1 / 96, endY);
    const foot = { x: x + side * 1.22 * Math.cos(heading), z: z - side * 1.22 * Math.sin(heading) };
    expect(inBasin(foot.x, foot.z)).toBe(false);
    expect(nav.positionOpen(foot)).toBe(true);
  }
});

it('clears the tallest exported mast anywhere over the playable water', async () => {
  const harbour = await model('Haven');
  const boats = harbour.children.filter((o) => /^(Jacht|Sloep|Vaarles|Dubbeltwee)/.test(o.name));
  expect(boats.length).toBeGreaterThanOrEqual(6);
  const mast = Math.max(...boats.map((o) => new Box3().setFromObject(o).max.y));
  expect(mast).toBeGreaterThan(14);
  let min = Infinity;
  for (let i = 0; i <= 1000; i++) {
    const [cx, y, cz] = point(i / 1000, endY);
    for (const offset of [-0.75, 0, 0.75]) {
      const x = cx + offset * Math.cos(heading),
        z = cz - offset * Math.sin(heading);
      if (inBasin(x, z)) min = Math.min(min, y - cableY - waterline - mast - 0.35);
    }
  }
  expect(Number.isFinite(min)).toBe(true);
  expect(min).toBeGreaterThan(4);
});

it.runIf(local)('stays clear of surveyed roofs and terrain down to the last metre', () => {
  const data = gunzipSync(readFileSync(join(dir, 'b/0_0.bin.gz')));
  const mesh = packedMesh(decodeTile(Uint8Array.from(data).buffer, true).s)!;
  let gap = Infinity;
  for (let i = 0; i <= 600; i++) {
    const [cx, y, cz] = point(i / 600, endY);
    for (const side of [-0.75, 0, 0.75]) {
      const x = cx + side * Math.cos(heading),
        z = cz - side * Math.sin(heading);
      const roof = tracePackedMesh(mesh, 500, -500, { x, y: 180, z }, { x: 0, y: -1, z: 0 }, 180)?.point.y ?? -Infinity;
      gap = Math.min(gap, y - cableY - Math.max(roof, ground!(x, z)));
    }
  }
  expect(gap).toBeGreaterThan(-0.02);
});
