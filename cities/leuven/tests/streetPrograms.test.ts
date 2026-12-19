import { expect, it } from 'vitest';
import * as T from 'three';
import type { StreetView } from '../../../web/src/game/roomVisibility.ts';
import { streetTurf } from '../../../web/src/game/streetTurf.ts';
import { estate } from '../../../web/src/game/estate.ts';
import { prepareCivicTurn, prepareLanding, prepareStationTraffic, streetPrograms, streetTileBudget } from '../../../web/src/game/streetPrograms.ts';

const door = { x: 0, z: 0, yaw: 0 };
type Program = { program: boolean; getUniforms(): void };
function fixture(
  creating: Program[] = [],
  city?: Parameters<typeof streetPrograms>[3],
  traffic?: Parameters<typeof streetPrograms>[4],
  rainwear?: Parameters<typeof streetPrograms>[5],
) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  const screen = new T.WebGLRenderTarget(),
    hdr = new T.WebGLRenderTarget();
  let active = screen;
  const calls: T.Object3D[][] = [];
  const uploads: T.Texture[] = [];
  const buffers: T.BufferGeometry[] = [];
  const compiled = new Set<T.Mesh['material'] | T.Texture>();
  const renderer = {
    info: { programs: [] as Program[] },
    render(mesh: T.Mesh) {
      expect(mesh.material).toEqual([]);
      expect(mesh.frustumCulled).toBe(false);
      expect(mesh.children.length).toBe(0);
      buffers.push(mesh.geometry);
    },
    properties: { has: (key: T.Material) => compiled.has(key) },
    initTexture: (map: T.Texture) => {
      expect(active).toBe(screen);
      uploads.push(map);
      compiled.add(map);
    },
    setRenderTarget: (target: T.WebGLRenderTarget) => {
      active = target;
    },
    getRenderTarget: () => active,
    compileAsync: (batch: T.Group, lens: T.Camera, lights: T.Scene) => {
      expect(active).toBe(hdr);
      expect(lights).toBe(scene);
      expect(lens).toBe(camera);
      calls.push([...batch.children]);
      renderer.info.programs.push(...creating.splice(0));
      for (const mesh of batch.children as T.Mesh[]) compiled.add(mesh.material);
      return Promise.resolve(batch);
    },
  };
  const prepare = streetPrograms(renderer as unknown as T.WebGLRenderer, scene, camera, city, traffic, rainwear);
  const step = (at: typeof door | undefined, aisle?: number, street?: StreetView, target = 0) => {
    scene.updateMatrixWorld();
    prepare(at, 1 / 60, hdr, aisle, street, target);
    expect(active).toBe(screen);
  };
  return { scene, step, calls, compiled, uploads, buffers };
}

it('prepares the existing station estate before the road graph arrives without detaching its parts', () => {
  const car = estate(() => 0);
  const drop = { x: 1005, z: -132 };
  const expected = car.streetMeshes();
  const parents = expected.map((m) => m.parent);
  const calls: T.Object3D[] = [];
  const link: ReturnType<typeof prepareLanding> = (m, resolve) => {
    expect(resolve).toBe('uniforms');
    calls.push(m);
    return Promise.resolve(m);
  };
  try {
    expect(prepareStationTraffic(door, [car], link)).toBe(false);
    expect(prepareStationTraffic(drop, [], link)).toBe(false);
    expect(calls).toEqual([]);
    expect(prepareStationTraffic(drop, new Set([car]), link)).toBe(true);
    expect(calls).toHaveLength(3);
    for (const [i, part] of expected.entries()) {
      expect(calls[i]).toBe(part);
      expect(part.parent).toBe(parents[i]);
    }
    expect(expected[0].geometry.getAttribute('color').itemSize).toBe(3);
    expect((expected[1].material as T.Material).transparent).toBe(true);
    expect(expected[2].name).toBe('Instrument needle');
  } finally {
    car.dispose();
  }
});

it('borrows one live traffic material at a time and stops after the first car', async () => {
  const metal = new T.MeshStandardMaterial(), glass = new T.MeshStandardMaterial(), gauge = new T.MeshBasicMaterial();
  let trips = 0, reads = 0;
  let car: T.Mesh[] | undefined;
  const { step, calls, compiled, buffers } = fixture([{ program: true, getUniforms() { reads++; } }], undefined, () => {
    trips++;
    return car;
  });
  for (let n = 0; n < 36; n++) step(undefined);
  expect(calls).toHaveLength(0);
  car = [metal, glass, gauge].map((m) => new T.Mesh(new T.BoxGeometry(), m));
  compiled.add(glass);
  for (let n = 0; n < 16 && !calls.length; n++) step(undefined);
  expect(calls).toHaveLength(1);
  expect(calls[0][0]).toBe(car[0]);
  expect(reads).toBe(0);
  await Promise.resolve();
  step(undefined);
  expect(reads).toBe(1);
  expect(calls).toHaveLength(1);
  step(undefined);
  expect(calls[1][0]).toBe(car[2]);
  step(undefined);
  const done = trips;
  for (let n = 0; n < 120; n++) step(undefined);
  expect(trips).toBe(done);
  expect(calls.map(c => c.length)).toEqual([1, 1]);
  expect(buffers).toHaveLength(0);
});

it('drops pending traffic work when a vehicle leaves and ignores a disposed program', async () => {
  let car: T.Mesh[] | undefined = [new T.Mesh(), new T.Mesh()];
  const program = { program: true, getUniforms() { throw new Error('disposed'); } };
  const { step, calls } = fixture([program], undefined, () => car);
  for (let n = 0; n < 30 && !calls.length; n++) step(undefined);
  program.program = false;
  car = undefined;
  await Promise.resolve();
  for (let n = 0; n < 60; n++) step(undefined);
  expect(calls).toHaveLength(1);
});

it('spreads street work over multiple frames without reparenting, drawing or touching the other side', () => {
  const { scene, step, calls, compiled } = fixture();
  const outside = Array.from({ length: 8 }, () => new T.Mesh(new T.BoxGeometry()));
  const behind = new T.Mesh(new T.BoxGeometry()),
    hidden = new T.Mesh(new T.BoxGeometry()),
    hot = new T.Mesh(new T.BoxGeometry());
  behind.position.z = -18;
  hidden.visible = false;
  compiled.add(hot.material);
  scene.add(behind, hidden, hot, ...outside);
  step(undefined);
  expect(calls).toHaveLength(0);
  step(door);
  expect(calls[0]).toHaveLength(3);
  outside.at(-1)!.removeFromParent();
  step(undefined);
  expect(calls).toHaveLength(1);
  for (let i = 0; i < 120; i++) step(door);
  expect(calls.map((c) => c.length)).toEqual([3, 3, 1]);
  expect(calls.flat()).toEqual(outside.slice(0, -1));
  expect(calls.flat().every((m) => m.parent === scene)).toBe(true);
});

it('catches late arrivals and prepares both variants of shared stone only once', () => {
  const { scene, step, calls } = fixture();
  step(door);
  const material = new T.MeshStandardMaterial(),
    geometry = new T.BoxGeometry();
  const front = new T.Mesh(geometry, material);
  const seats = new T.InstancedMesh(geometry, material, 12);
  scene.add(front, seats, new T.Mesh(geometry, material));
  for (let i = 0; i < 140; i++) step(door);
  expect(calls.flat()).toEqual([front, seats]);
  step(undefined);
  scene.add(new T.Mesh(geometry));
  for (let i = 0; i < 140; i++) step(door);
  expect(calls.flat()).toEqual([front, seats]);
});

it('also covers a perpendicular aisle leading back to the arch', () => {
  const { scene, step, calls } = fixture();
  const left = new T.Mesh(new T.BoxGeometry()),
    right = new T.Mesh(new T.BoxGeometry());
  left.position.x = -100;
  right.position.x = 100;
  scene.add(left, right);
  for (let i = 0; i < 110; i++) step(door, -Math.PI / 2);
  expect(calls.flat()).toEqual([left]);
});

it('stages one large photo per frame including the market windows and leaves cold or detached maps alone', () => {
  const { scene, step, calls, compiled, uploads } = fixture();
  const image = (size = 1024) =>
    new T.Texture({ src: '/shop', complete: true, width: size, height: size } as HTMLImageElement);
  const brick = image(),
    atelier = image(),
    removed = image(),
    windows = image(),
    small = image(64);
  const add = (map: T.Texture) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(), new T.MeshStandardMaterial({ map }));
    scene.add(mesh);
    return mesh;
  };
  compiled.add(add(brick).material);
  add(brick);
  const gone = add(removed);
  add(atelier);
  add(small);
  scene.add(new T.Mesh(new T.PlaneGeometry(), new T.ShaderMaterial({ uniforms: { interior: { value: windows } } })));
  step(door);
  expect(calls[0]).toHaveLength(3);
  gone.removeFromParent();
  expect(uploads).toHaveLength(0);
  step(door);
  step(door);
  expect(uploads).toEqual([brick]);
  step(undefined);
  for (let i = 0; i < 120; i++) {
    const before = uploads.length;
    step(door);
    expect(uploads.length - before).toBeLessThanOrEqual(1);
  }
  expect(uploads).toEqual([brick, atelier, windows]);
});

it('stages only the projected window, light map and passing rider while both rooms stay hidden', () => {
  const { scene, step, calls, compiled, uploads } = fixture();
  const geometry = new T.BoxGeometry();
  const cold = Array.from({ length: 5 }, () => new T.Mesh(geometry));
  const other = new T.Mesh(geometry);
  const known = new T.Mesh(geometry);
  compiled.add(known.material);
  const rider = new T.SkinnedMesh(geometry);
  rider.boundingSphere = new T.Sphere(new T.Vector3(0, 0.92, 0), 1.42);
  rider.add(new T.Bone());
  for (const mesh of [...cold, known, rider, other]) {
    mesh.position.z = mesh === other ? 5 : -5;
    mesh.visible = mesh === rider;
    scene.add(mesh);
  }
  const contact = new T.Texture({ src: '/floor', complete: true, width: 768, height: 384 } as HTMLImageElement);
  const street: StreetView = {
    eye: { x: 0, z: 0 },
    frustum: new T.Frustum(),
    hiddenWindows: [
      { target: { x: 0, z: -2 }, meshes: [...cold, known], contact },
      { target: { x: 0, z: 8 }, meshes: [other] },
    ],
  };
  const face = (z: number) => {
    street.frustum.planes[5].normal.set(0, 0, z);
    step(undefined, undefined, street);
  };
  face(-1);
  expect(calls.flat()).toEqual(cold.slice(0, 3));
  face(1);
  face(1);
  expect(calls).toHaveLength(1);
  expect(uploads).toHaveLength(0);
  for (let i = 0; i < 140; i++) face(-1);
  expect(calls.flat().slice(0, 5)).toEqual(cold);
  expect(calls.flat()).toHaveLength(6);
  const bike = calls.flat().at(-1) as T.SkinnedMesh;
  expect(bike.isSkinnedMesh).toBe(true);
  expect(bike.material).toBe(rider.material);
  expect(bike.children).toHaveLength(0);
  expect(rider.children).toHaveLength(1);
  expect(cold.every((m) => !m.visible && m.parent === scene)).toBe(true);
  expect(uploads).toEqual([contact]);
});

it('stages one static geometry per frame and drops a queued upload on turning away', () => {
  const { scene, step, buffers, compiled } = fixture();
  const material = new T.MeshStandardMaterial();
  compiled.add(material);
  function model(packed = false, moving = false) {
    const geometry = new T.BufferGeometry();
    const attribute = new T.BufferAttribute(new Float32Array(4096 * 3), 3);
    if (moving) attribute.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(packed ? 'pos4' : 'position', attribute);
    geometry.boundingSphere = new T.Sphere(new T.Vector3(), 0.5);
    const mesh = new T.Mesh(geometry, material);
    mesh.position.z = -4;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  }
  const room = model(),
    tile = model(true),
    removed = model(),
    actor = model(false, true);
  // Inside the wide shader margin but outside the camera's narrower view.
  const beyond = model();
  beyond.position.x = 3;
  const copy = room.clone();
  scene.add(copy);
  const street: StreetView = {
    eye: { x: 0, z: 0 },
    frustum: new T.Frustum(),
    hiddenWindows: [{ target: { x: 0, z: -2 }, meshes: [room, copy, removed, actor, beyond, tile] }],
  };
  const face = (z: number) => {
    street.frustum.planes[5].normal.set(0, 0, z);
    step(undefined, undefined, street);
  };
  face(-1);
  expect(buffers).toEqual([room.geometry]);
  removed.removeFromParent();
  face(1);
  expect(buffers).toHaveLength(1);
  face(-1);
  expect(buffers).toEqual([room.geometry, tile.geometry]);
  for (let i = 0; i < 120; i++) face(-1);
  expect(buffers).toHaveLength(2);
  expect(room.parent).toBe(scene);
  expect(room.visible).toBe(false);
  expect(room.material).toBe(material);
});

it('waits for linking, resolves one live program per frame and ignores late arrivals after a turn', async () => {
  const resolved: number[] = [];
  const programs = [0, 1, 2, 3].map((id) => ({
    program: id !== 1,
    getUniforms() {
      resolved.push(id);
    },
  }));
  const { scene, step } = fixture(programs);
  const mesh = new T.Mesh(new T.BoxGeometry());
  mesh.visible = false;
  mesh.position.z = -4;
  scene.add(mesh);
  const street: StreetView = {
    eye: { x: 0, z: 0 },
    frustum: new T.Frustum(),
    hiddenWindows: [{ target: { x: 0, z: -2 }, meshes: [mesh] }],
  };
  const face = (z: number) => {
    street.frustum.planes[5].normal.set(0, 0, z);
    step(undefined, undefined, street);
  };
  face(-1);
  face(-1);
  expect(resolved).toEqual([]);
  await Promise.resolve();
  face(-1);
  expect(resolved).toEqual([0]);
  face(-1);
  expect(resolved).toEqual([0, 2]);
  face(1);
  face(-1);
  expect(resolved).toEqual([0, 2]);
  const late = mesh.clone();
  late.material = new T.MeshStandardMaterial();
  scene.add(late);
  street.hiddenWindows![0].meshes.push(late);
  programs.push({ program: true, getUniforms: () => resolved.push(4) });
  face(1);
  face(-1);
  expect(programs).toHaveLength(0);
  face(1);
  await Promise.resolve();
  face(-1);
  expect(resolved).toEqual([0, 2]);
});

it('prepares distant roads before the first tile, with no mesh upload, draw or repeat', () => {
  const material = new T.ShaderMaterial();
  const { step, calls, uploads, buffers, scene } = fixture([], () => ({ materials: [[material]], images: [] }));
  for (let i = 0; i < 10; i++) step(undefined);
  expect(calls.map((c) => c.length)).toEqual([1]);
  const mesh = calls[0][0] as T.Mesh;
  expect(mesh.material).toBe(material);
  expect(mesh.geometry.attributes).toEqual({});
  expect(scene.children).toEqual([]);
  expect(uploads).toEqual([]);
  expect(buffers).toEqual([]);
  const warm = fixture([], () => ({ materials: [[material]], images: [] }));
  warm.compiled.add(material);
  warm.step(undefined);
  expect(warm.calls).toEqual([]);
});

it.each([30, 60, 120])('keeps processing tiles after the first turn frame at %i fps', (fps) => {
  const budget = streetTileBudget(),
    dt = 1 / fps;
  expect(budget.next(dt)).toBe(2);
  budget.turn();
  budget.turn();
  expect(budget.next(dt)).toBe(0);
  for (let i = 0; i < fps; i++) {
    budget.turn();
    expect(budget.next(dt)).toBe(0.4);
  }
  expect(budget.next(dt)).toBe(0.4);
  expect(budget.next(0.1)).toBe(2);
  budget.turn();
  expect(budget.next(0.1)).toBe(0);
  expect(budget.next(0.1)).toBe(2);
});

it('stages loaded bark and leaves one per frame while an unavailable texture falls back to drawing normally', () => {
  const ready = new T.Texture(),
    leaf = new T.Texture(),
    bark = new T.Texture(),
    late = new T.Texture();
  const normals: T.IUniform<T.Texture | null> = { value: null };
  const { step, uploads, compiled } = fixture([], () => ({
    materials: [],
    images: [normals, { value: ready }, { value: leaf }, { value: bark }],
  }));
  compiled.add(ready);
  step(undefined);
  expect(uploads).toEqual([leaf]);
  step(undefined);
  expect(uploads).toEqual([leaf, bark]);
  for (let i = 0; i < 180; i++) step(undefined);
  normals.value = late;
  step(undefined);
  expect(uploads).toEqual([leaf, bark]);
});

it('preserves the position and normal variants of tree programs during early compilation', () => {
  const tree = new T.Mesh(new T.BoxGeometry(), new T.ShaderMaterial());
  const { step, calls, buffers } = fixture([], () => ({ materials: [[tree.material, tree.geometry]], images: [] }));
  step(undefined);
  const compiled = calls[0][0] as T.Mesh;
  expect(compiled.geometry).toBe(tree.geometry);
  expect(compiled.material).toBe(tree.material);
  expect(buffers).toHaveLength(0);
  expect(tree.parent).toBeNull();
});

it('gives a brief glance through a pane priority over preparing the return', () => {
  const { scene, step, calls } = fixture();
  const roofs = new T.Mesh(new T.BoxGeometry());
  roofs.position.z = -5;
  scene.add(roofs);
  const street: StreetView = {
    eye: { x: 0, z: 0 },
    frustum: new T.Frustum(),
    hiddenWindows: [],
    returnView: { x: 0, z: -2 },
  };
  for (let glance = 0; glance < 3; glance++) {
    for (let i = 0; i < 9; i++) step(undefined, undefined, street);
    expect(calls).toHaveLength(0);
    step(undefined);
  }
  for (let i = 0; i < 150; i++) step(undefined, undefined, street);
  expect(calls.flat()).toEqual([roofs]);
});

it('links the liquid, uploads it and resolves uniforms separately only while making espresso', async () => {
  let queries = 0;
  const { scene, step, calls, buffers } = fixture([
    {
      program: true,
      getUniforms() {
        queries++;
      },
    },
  ]);
  const mesh = new T.Mesh(new T.BoxGeometry());
  scene.add(mesh);
  mesh.visible = false;
  const view: StreetView = { eye: door, frustum: new T.Frustum() };
  const frame = () => step(undefined, undefined, view);
  frame();
  expect(calls).toHaveLength(0);
  view.wetting = mesh;
  frame();
  await Promise.resolve();
  expect(calls).toEqual([[mesh]]);
  expect(buffers).toHaveLength(0);
  frame();
  expect(buffers).toEqual([mesh.geometry]);
  expect(queries).toBe(0);
  frame();
  expect(queries).toBe(1);
  view.wetting = undefined;
  frame();
  view.wetting = mesh;
  for (let i = 0; i < 60; i++) frame();
  expect(calls).toHaveLength(1);
  expect(buffers).toHaveLength(1);
  expect(mesh.visible).toBe(false);
  expect(mesh.parent).toBe(scene);
});

it('cancels the upload on an interrupted shot and stages a fresh copy on return', () => {
  const { scene, step, calls, buffers } = fixture();
  const geometry = new T.BoxGeometry();
  const first = new T.Mesh(geometry);
  const next = new T.Mesh(geometry);
  first.visible = next.visible = false;
  scene.add(first);
  const pump = (wetting?: T.Mesh) => step(undefined, undefined, { eye: door, frustum: new T.Frustum(), wetting });
  pump(first);
  first.removeFromParent();
  pump();
  expect(buffers).toHaveLength(0);
  scene.add(next);
  pump(next);
  pump(next);
  expect(calls).toEqual([[first], [next]]);
  expect(buffers).toEqual([geometry]);
});

it('keeps walkers dry through a cancelled shower and prepares the remaining variant on the next shower', async () => {
  const view: StreetView = { eye: door, frustum: new T.Frustum() };
  const hood = new T.Mesh(new T.BoxGeometry());
  const coat = new T.SkinnedMesh(new T.BoxGeometry());
  hood.visible = false;
  const requests: string[] = [];
  let queries = 0;
  const { step, calls, scene, buffers } = fixture(
    [{ program: true, getUniforms() { queries++; } }],
    undefined,
    undefined,
    (frustum, part) => {
      expect(frustum).toBe(view.frustum);
      requests.push(part);
      return part === 'hood' ? hood : coat;
    },
  );
  scene.add(hood);
  const frame = (rain: number) => step(undefined, undefined, view, rain);
  frame(0);
  frame(0.16);
  expect(requests).toEqual([]);
  frame(1);
  expect(calls).toEqual([[hood]]);
  expect(queries).toBe(0);
  expect(hood.parent).toBe(scene);
  expect(hood.visible).toBe(false);
  hood.removeFromParent();
  await Promise.resolve();
  for (let i = 0; i < 10; i++) frame(0);
  expect(calls).toHaveLength(1);
  expect(queries).toBe(1);
  frame(0.31);
  frame(0);
  for (let i = 0; i < 120; i++) frame(1);
  expect(requests).toEqual(['hood', 'coat']);
  expect(calls).toEqual([[hood], [coat]]);
  expect(buffers).toHaveLength(0);
  expect(coat.parent).toBeNull();
});

it('waits for a visible walker, avoids a per-frame crowd scan and skips a hood already drawn', () => {
  let walker = false, tries = 0;
  const hood = new T.Mesh(), coat = new T.SkinnedMesh();
  const { step, calls, compiled } = fixture([], undefined, undefined, (_, part) => {
    tries++;
    if (walker) return part === 'hood' ? hood : coat;
  });
  const frame = () => step(undefined, undefined, { eye: door, frustum: new T.Frustum() }, 1);
  for (let i = 0; i < 60; i++) frame();
  expect(tries).toBeLessThan(7);
  expect(calls).toHaveLength(0);
  compiled.add(hood.material);
  walker = true;
  for (let i = 0; i < 30; i++) frame();
  expect(calls).toEqual([[coat]]);
});

it('links the packed ground and the first complete rig during loading, restoring the live target', () => {
  const renderer = new T.WebGLRenderTarget(), hdr = new T.WebGLRenderTarget();
  let active = renderer, current = hdr;
  const scene = new T.Scene(), player = new T.Group(), camera = new T.PerspectiveCamera();
  const base = new T.ShaderMaterial(), road = new T.ShaderMaterial();
  const calls: T.Object3D[] = [];
  const driver = {
    getRenderTarget: () => active,
    setRenderTarget: (target: T.WebGLRenderTarget) => { active = target; },
    properties: { has: (material: T.Material) => material === road },
    compileAsync(object: T.Object3D, cam: T.Camera, lights: T.Scene) {
      expect(active).toBe(current);
      expect(cam).toBe(camera);
      expect(lights).toBe(scene);
      calls.push(object);
      return Promise.resolve(object);
    },
  } as unknown as T.WebGLRenderer;
  const controller = new AbortController();
  const prepare = prepareLanding(driver, scene, camera, () => current, [base, road], player, controller.signal);
  expect(active).toBe(renderer);
  expect(calls).toHaveLength(1);
  expect((calls[0] as T.Mesh).material).toEqual([base]);
  expect((calls[0] as T.Mesh).geometry.attributes).toEqual({});
  const turf = streetTurf(scene, () => 0, () => true);
  turf.update(0, 0, false);
  prepare(turf.mesh);
  expect(calls[1]).toBe(turf.mesh);
  expect(turf.mesh.geometry.isInstancedBufferGeometry).toBe(true);
  expect(turf.mesh.visible).toBe(false);
  turf.dispose();
  current = new T.WebGLRenderTarget();
  const rig = new T.Group();
  rig.add(new T.SkinnedMesh());
  player.add(rig);
  player.add(new T.Mesh());
  expect(calls).toHaveLength(3);
  expect(calls[2]).toBe(rig);
  expect(rig.parent).toBe(player);
  expect(active).toBe(renderer);

  const returning = new T.Group();
  prepareLanding(driver, scene, camera, () => current, [road], returning, controller.signal);
  controller.abort();
  returning.add(new T.Group());
  expect(calls).toHaveLength(3);
});

it('hides empty pavement and restores the exact same grass when the camera returns', () => {
  const turf = streetTurf(new T.Scene(), () => 0, (x) => x > 12);
  const mesh = turf.mesh;
  expect(mesh.visible).toBe(false);
  turf.update(0, 0, true);
  expect(mesh.geometry.instanceCount).toBe(0);
  expect(mesh.visible).toBe(false);
  turf.update(0.5, 0, true);
  expect(mesh.visible).toBe(false);
  turf.update(24, 0, true);
  expect(mesh.visible).toBe(true);
  const blades = mesh.geometry.instanceCount;
  const roots = mesh.geometry.getAttribute('tuft') as T.InstancedBufferAttribute;
  const version = roots.version;
  expect(blades).toBeGreaterThan(1000);
  turf.update(24, 0, false);
  expect(mesh.visible).toBe(false);
  turf.update(24, 0, true);
  expect(mesh.visible).toBe(true);
  expect(mesh.geometry.instanceCount).toBe(blades);
  expect(roots.version).toBe(version);
  turf.update(0, 0, true);
  expect(mesh.visible).toBe(false);
  expect(mesh.geometry.instanceCount).toBe(0);
  turf.dispose();
});

it('resolves new turf uniforms only after linking and only while the scene and program live', async () => {
  for (const mode of ['live', 'cached', 'disposed', 'aborted']) {
    const controller = new AbortController();
    const scene = new T.Scene();
    let reads = 0;
    const program = { program: true, getUniforms() { reads++; } };
    const programs = mode === 'cached' ? [program] : [];
    let complete!: () => void;
    const ready = new Promise<void>(resolve => { complete = resolve; });
    const driver = {
      getRenderTarget: () => null,
      setRenderTarget() {},
      info: { programs },
      compileAsync() {
        if (!programs.length) programs.push(program);
        return ready;
      },
    } as unknown as T.WebGLRenderer;
    const prepare = prepareLanding(driver, scene, new T.PerspectiveCamera(), () => new T.WebGLRenderTarget(),
      [], new T.Group(), controller.signal);
    prepare(new T.Mesh(), 'uniforms');
    expect(reads).toBe(0);
    if (mode === 'aborted') controller.abort();
    if (mode === 'disposed') program.program = false;
    complete();
    await ready;
    expect(reads).toBe(mode === 'live' ? 1 : 0);
    controller.abort();
  }
});

it('links just one mesh per civic or terrace finish without moving the real fountain or its water', () => {
  const parent = new T.Group(), water = new T.Mesh();
  const stone = new T.MeshStandardMaterial(), cover = new T.MeshStandardMaterial();
  const facade = new T.Mesh(new T.BoxGeometry(), stone), fountain = new T.Mesh();
  fountain.add(water);
  const seat = new T.InstancedMesh(facade.geometry, stone, 1);
  const shade = new T.InstancedMesh(facade.geometry, cover, 2);
  parent.add(facade, fountain, seat, shade);
  const calls: T.Mesh[] = [];
  const link: ReturnType<typeof prepareLanding> = (group, resolve) => {
    expect(resolve).toBeUndefined();
    group.traverse(o => { if (o instanceof T.Mesh) calls.push(o); });
    return new Promise(() => {});
  };
  prepareCivicTurn([], [], link);
  expect(calls).toHaveLength(0);
  prepareCivicTurn([facade, fountain], [seat, seat, shade], link);
  expect(calls.map(o => o.material)).toEqual([stone, fountain.material, stone, cover]);
  expect(calls.map(o => o instanceof T.InstancedMesh)).toEqual([false, false, true, true]);
  expect(calls[0].geometry).toBe(facade.geometry);
  expect(parent.children).toEqual([facade, fountain, seat, shade]);
  for (const mesh of parent.children) expect(mesh.parent).toBe(parent);
  expect(water.parent).toBe(fountain);
});
