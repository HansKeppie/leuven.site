import { retiredPortraits } from '../../../web/src/game/portraitMaps.ts';
import { afterEach, expect, it, vi } from 'vitest';
import * as T from 'three';
import { prepareTurn, turnTextures } from '../../../web/src/game/turnPrograms.ts';

afterEach(() => vi.unstubAllGlobals());

function street() {
  let next: IdleRequestCallback | undefined,
    id = 0;
  vi.stubGlobal('requestIdleCallback', (fn: IdleRequestCallback) => {
    next = fn;
    return ++id;
  });
  vi.stubGlobal('cancelIdleCallback', (ticket: number) => {
    expect(ticket).toBe(id);
    next = undefined;
  });
  const idle = (ms: number) => {
    const callback = next;
    next = undefined;
    callback?.({ didTimeout: false, timeRemaining: () => ms });
  };
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  const rain = new T.Mesh(),
    sign = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshStandardMaterial(), 2);
  scene.add(rain, sign);
  const old = new T.WebGLRenderTarget();
  let active = old,
    hdr = new T.WebGLRenderTarget();
  const controller = new AbortController();
  const linked = new WeakSet<T.Material | T.Material[]>();
  const programs: T.Mesh[] = [];
  const uploads: T.Texture[] = [];
  const renderer = {
    getRenderTarget: () => active,
    setRenderTarget: (target: T.WebGLRenderTarget) => {
      active = target;
    },
    properties: linked,
    initTexture(map: T.Texture) {
      uploads.push(map);
    },
    compileAsync(obj: T.Mesh, cam: T.Camera, lights: T.Scene) {
      expect(active).toBe(hdr);
      expect(cam).toBe(camera);
      expect(lights).toBe(scene);
      programs.push(obj);
      linked.add(obj.material);
      return Promise.resolve(obj);
    },
  } as unknown as T.WebGLRenderer;
  const start = (portraits?: () => T.Texture[] | undefined) =>
    prepareTurn(renderer, scene, camera, () => hdr, controller.signal, [rain, rain, sign], portraits);
  const resize = () => {
    hdr = new T.WebGLRenderTarget();
  };
  const pending = () => Boolean(next);
  const restored = () => expect(active).toBe(old);
  return { start, uploads, pending, controller, resize, programs, idle, sign, rain, restored, linked };
}

it('links at most one new street mesh per idle slice after the first real draw', () => {
  const { start, idle, rain, sign, programs, restored, pending } = street();
  rain.visible = false;
  start();
  idle(1);
  expect(programs).toHaveLength(0);
  idle(8);
  restored();
  expect(programs).toEqual([rain]);
  expect(rain.visible).toBe(false);
  idle(8);
  restored();
  expect(programs).toEqual([rain, sign]);
  expect(pending()).toBe(false);
});

it.each(['exit', 'resize', 'material', 'detached', 'detached group', 'no idle time'])(
  'drops speculative work after %s',
  (why) => {
    const { start, pending, idle, controller, resize, programs, sign, rain, linked } = street();
    linked.add(rain.material);
    if (why === 'no idle time') vi.stubGlobal('requestIdleCallback', undefined);
    start();
    if (why === 'exit') controller.abort();
    if (why === 'resize') resize();
    if (why === 'material') linked.add(sign.material);
    if (why === 'detached') sign.removeFromParent();
    if (why === 'detached group') new T.Group().add(sign);
    idle(16);
    expect(programs).toHaveLength(0);
    expect(pending()).toBe(false);
  },
);

it('only queues visible skin maps in the nearby turn and shares cloned hand charts', () => {
  const camera = new T.PerspectiveCamera(72, 320 / 680);
  function actor(x: number, z: number, map = new T.Texture()) {
    const root = new T.Group();
    root.position.set(x, 0, z);
    root.add(new T.SkinnedMesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ map })));
    return { root };
  }
  const palms = new T.Texture();
  const waving = actor(-15, -10, palms);
  const hidden = actor(0, -12);
  hidden.root.children[0].visible = false;
  const outside = actor(24, -7);
  const distant = actor(0, -52);
  const list = [actor(1, 12), actor(0, -100), waving, hidden, actor(2, -7, palms.clone()), outside, distant];
  const maps = turnTextures(camera, list);
  expect(maps.map((m) => m.source)).toEqual([palms.source]);
  camera.aspect = 1.6;
  expect(turnTextures(camera, list)).toHaveLength(3);
});

it('waits for the rig and keeps each first texture upload in a separate idle interval', () => {
  const { start, idle, pending, controller, uploads } = street();
  const maps = [new T.Texture(), new T.Texture(), new T.Texture()];
  let ready = false;
  start(() => (ready ? [...maps] : undefined));
  idle(16);
  idle(16);
  idle(16);
  ready = true;
  idle(4);
  expect(uploads).toHaveLength(0);
  idle(8);
  expect(uploads).toEqual(maps.slice(0, 1));
  idle(12);
  expect(uploads).toEqual(maps.slice(0, 2));
  controller.abort();
  idle(16);
  expect(pending()).toBe(false);
  expect(uploads).toHaveLength(2);
});

it('skips a portrait that a nearer view has already replaced while waiting for idle time', () => {
  const { start, idle, uploads } = street();
  const maps = [new T.Texture(), new T.Texture(), new T.Texture()];
  start(() => [...maps]);
  idle(16);
  idle(16);
  idle(16);
  expect(uploads).toEqual([maps[0]]);
  retiredPortraits.add(maps[1]);
  idle(16);
  expect(uploads).toEqual([maps[0], maps[2]]);
});
