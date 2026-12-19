import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { AnimationMixer, type SkinnedMesh, Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { audience, besideGuitar as at, guitarist, easel } from '../../../shared/groteMarkt.ts';
import { guitarLevel, guitarRange } from '../../../web/src/game/streetGuitar.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps walkers out of the guitar and easel and leaves a complete loop around them', () => {
  const nav = playableGrid();
  for (const p of [guitarist, easel, at(0.32, 0.54), at(0.49, 0.3), at(-0.23, 0.29), at(-1.22, 0.24)])
    expect(nav.positionOpen(p), JSON.stringify(p)).toBe(false);
  for (const aspect of [0.35, 390 / 844, 1, 1.6, 2.4]) {
    const view = audience(aspect);
    expect(nav.positionOpen(view)).toBe(true);
    expect(clearPath(nav, view, at(-0.425, 1.38))).toBe(true);
  }
  const route = [at(-2.2, -1), at(1.33, -1), at(1.33, 1.56), at(-2.2, 1.56)];
  for (const [i, p] of route.entries()) expect(clearPath(nav, p, route[(i + 1) % route.length])).toBe(true);
});

it('rests on a low stool, with fingertips on the G, B and high E strings of an open D', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Straatmuzikant.glb')).buffer,
    '',
  );
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.updateMatrixWorld(true);
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName(name)!);
  const seat = bounds('Kruk'),
    suit = bounds('BlauwPak'),
    face = bounds('Portret'),
    board = bounds('Schildersezel');
  expect(seat.max.y).toBeCloseTo(0.449, 3);
  expect(Math.abs(seat.min.y)).toBeLessThan(0.01);
  expect(Math.abs(suit.min.y)).toBeLessThan(0.01);
  expect(Math.abs(board.min.y)).toBeLessThan(0.014);
  expect(face.max.y).toBeGreaterThan(1.34);
  expect(board.max.x - 0.96).toBeLessThan(bounds('Gitaar').min.x - 0.05);
  const fret = (n: number) => -0.139 + 0.65 * 2 ** (-n / 12);
  for (const [f, x, y] of [
    [2, 0.46, -0.004],
    [3, 0.422, -0.012],
    [2, 0.445, -0.02],
  ]) {
    expect(x).toBeGreaterThan(fret(f));
    expect(x).toBeLessThan(fret(f - 1));
    const c = Math.cos(0.235),
      s = Math.sin(0.235);
    const ray = new Raycaster(new Vector3(-0.125 + x * c - y * s, 0.774 + x * s + y * c, 0.6), new Vector3(0, 0, -1));
    const hit = ray.intersectObject(scene.getObjectByName('OpenD')!);
    expect(hit.length).toBeGreaterThan(1);
    // The thumb lies on the back of the fingerboard. Only the pad touches the string.
    expect(Math.min(...hit.map((h) => Math.abs(h.point.z - 0.335)))).toBeLessThan(0.002);
  }
});

it('attenuates the guitar across the square, behind walls and beyond earshot', () => {
  expect(guitarLevel(2, false)).toBe(1);
  let previous = 1;
  for (let d = 4; d <= 23; d += 0.25) {
    const level = guitarLevel(d, false);
    expect(level).toBeLessThanOrEqual(previous);
    expect(guitarLevel(d, true)).toBeLessThanOrEqual(level * 0.1);
    previous = level;
  }
  expect(guitarLevel(23, false)).toBe(0);
  expect(guitarLevel(31, false)).toBe(0);
});

it('plays the fingerstyle part on the strings, shifts at the bridge and repeats with both feet planted', async () => {
  const { scene, animations } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Straatmuzikant.glb')).buffer,
    '',
  );
  expect(animations).toHaveLength(1);
  const clip = animations[0];
  expect(clip.duration).toBe(72);
  for (const track of clip.tracks) {
    const n = track.getValueSize();
    expect(track.times[0]).toBe(0);
    expect(track.times.at(-1)).toBe(72);
    for (let k = 0; k < n; k++) expect(track.values[k]).toBeCloseTo(track.values.at(k - n)!, 5);
  }
  const mixer = new AnimationMixer(scene);
  mixer.clipAction(clip).play();
  const part = (name: string) => scene.getObjectByName(name)!;
  const suit = part('BlauwPak') as SkinnedMesh;
  const hands = part('OpenD') as SkinnedMesh;
  const point = new Vector3();
  const soles = Array.from({ length: suit.geometry.attributes.position.count }, (_, i) => i)
    .filter((i) => suit.getVertexPosition(i, point).y < 0.035)
    .map((i) => ({ i, position: suit.getVertexPosition(i, new Vector3()) }));
  expect(soles.length).toBeGreaterThan(30);
  function pose(t: number) {
    mixer.setTime(t);
    scene.updateMatrixWorld(true);
    for (const { i, position } of soles)
      expect(suit.getVertexPosition(i, point).distanceTo(position)).toBeLessThan(0.0001);
  }
  function finger(name: string) {
    // Undo the animated rotation about the thigh, then measure from the
    // soundhole in the plane of the guitar. Bone axes in Blender are Z up.
    return part(name)
      .position.clone()
      .applyAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2)
      .sub(new Vector3(0.001, 0.197, 0.114))
      .applyAxisAngle(new Vector3(0, 0, 1), -0.235);
  }
  scene.updateMatrixWorld(true);
  const rest = Array.from({ length: hands.geometry.attributes.position.count }, (_, i) =>
    hands.getVertexPosition(i, new Vector3()),
  );
  // Low D and high E in the rolled chord, then G, B and the second bass.
  for (const [time, digit, string] of [
    [0.03491, 'Thumb', 0],
    [0.058, 'Ring', 5],
    [0.3304, 'Index', 3],
    [0.6666, 'Middle', 4],
    [0.99669, 'Thumb', 2],
  ] as const) {
    pose(time);
    const p = finger(digit);
    const y = (2.5 - string) * (0.0104 - (0.0025 * (0.139 + p.x)) / 0.65);
    expect(Math.abs(p.y - y)).toBeLessThan(0.002);
    expect(p.z).toBeLessThan(0.022);
  }
  pose(0.058);
  const head = part('Gaze').quaternion.clone();
  const wrist = part('Pick').position.clone();
  const left = part('Fret').position.clone();
  pose(0.37);
  expect(part('Pick').position.distanceTo(wrist)).toBeGreaterThan(0.024);
  pose(44.6971);
  expect(part('Gaze').quaternion.angleTo(head)).toBeGreaterThan(0.28);
  expect(part('Fret').position.x - left.x).toBeLessThan(-0.125);
  const little = finger('Little');
  // The high E stops immediately behind the tenth fret.
  expect(little.x).toBeGreaterThan(0.65 * 2 ** (-10 / 12) - 0.139);
  expect(little.x).toBeLessThan(0.65 * 2 ** (-9 / 12) - 0.139);
  expect(little.y).toBeCloseTo(-0.022, 2);
  // Check that the exported skin actually follows the bones.
  expect(rest.filter((v, i) => hands.getVertexPosition(i, point).distanceTo(v) > 0.1).length).toBeGreaterThan(250);
  pose(72.058);
  expect(part('Fret').position.distanceTo(left)).toBeLessThan(0.00001);
  expect(part('Pick').position.distanceTo(wrist)).toBeLessThan(0.00001);
});

it('preloads the square before the side streets open up and keeps audio local', () => {
  expect(guitarRange(170).preload).toBe(false);
  expect(guitarRange(150)).toEqual({ preload: true, visible: false, close: false });
  for (const metres of [53, 72, 78, 105, 124]) {
    expect(guitarRange(metres)).toEqual({ preload: true, visible: true, close: false });
    expect(guitarLevel(metres, false)).toBe(0);
  }
  expect(guitarRange(5).close).toBe(true);
});
