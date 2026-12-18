import { expect, it } from 'vitest';
import * as T from 'three';
import { streetPrograms } from '../../../web/src/game/streetPrograms.ts';

const door = { x: 0, z: 0, yaw: 0 };
function fixture() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  const screen = new T.WebGLRenderTarget(),
    hdr = new T.WebGLRenderTarget();
  let active = screen;
  const calls: T.Object3D[][] = [];
  const uploads: T.Texture[] = [];
  const compiled = new Set<T.Mesh['material'] | T.Texture>();
  const renderer = {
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
      for (const mesh of batch.children as T.Mesh[]) compiled.add(mesh.material);
      return Promise.resolve(batch);
    },
  };
  const prepare = streetPrograms(renderer as unknown as T.WebGLRenderer, scene, camera);
  const step = (at: typeof door | undefined, aisle?: number) => {
    scene.updateMatrixWorld();
    prepare(at, 1 / 60, hdr, aisle);
    expect(active).toBe(screen);
  };
  return { scene, step, calls, compiled, uploads };
}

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
