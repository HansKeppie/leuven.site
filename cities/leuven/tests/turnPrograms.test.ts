import { afterEach, expect, it, vi } from 'vitest';
import * as T from 'three';
import { prepareTurn } from '../../../web/src/game/turnPrograms.ts';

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
  const renderer = {
    getRenderTarget: () => active,
    setRenderTarget: (target: T.WebGLRenderTarget) => {
      active = target;
    },
    properties: linked,
    compileAsync(obj: T.Mesh, cam: T.Camera, lights: T.Scene) {
      expect(active).toBe(hdr);
      expect(cam).toBe(camera);
      expect(lights).toBe(scene);
      programs.push(obj);
      linked.add(obj.material);
      return Promise.resolve(obj);
    },
  } as unknown as T.WebGLRenderer;
  const start = () => prepareTurn(renderer, scene, camera, () => hdr, controller.signal, [rain, rain, sign]);
  const resize = () => {
    hdr = new T.WebGLRenderTarget();
  };
  const pending = () => Boolean(next);
  const restored = () => expect(active).toBe(old);
  return { start, pending, controller, resize, programs, idle, sign, rain, restored, linked };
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

it.each(['exit', 'resize', 'material', 'detached', 'detached group', 'no idle time'])('drops speculative work after %s', (why) => {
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
});
