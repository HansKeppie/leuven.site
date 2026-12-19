import { expect, it } from 'vitest';
import * as T from 'three';
import { mirrorMount, mirrorSize, rearLens, rearMirror } from '../../../web/src/game/rearMirror.ts';

it('clips at the angled glass and sends each corner to its reflected edge, even on a slope', () => {
  const view = new T.PerspectiveCamera();
  for (const pitch of [0, -0.119, 0.076]) {
    const body = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.04, 1.34, pitch, 'YXZ'));
    body.setPosition(967, 29, -152);
    const glass = body.clone().multiply(mirrorMount);
    const eye = new T.Vector3(0.07, 1.427, -0.432).applyMatrix4(body);
    expect(rearLens(view, eye, glass)).toBe(true);
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        const corner = new T.Vector3((x * mirrorSize.x) / 2, (y * mirrorSize.y) / 2, 0).applyMatrix4(glass);
        const screen = corner.clone().project(view);
        expect(screen.x).toBeCloseTo(-x, 5);
        expect(screen.y).toBeCloseTo(y, 5);
        expect(screen.z).toBeCloseTo(-1, 5);
      }
    const depth = (z: number) => new T.Vector3(0, 0, z).applyMatrix4(glass).project(view).z;
    expect(depth(-0.02)).toBeLessThan(-1);
    expect(depth(0.02)).toBeGreaterThan(-1);
    expect(rearLens(view, new T.Vector3(0, 0, -0.05).applyMatrix4(glass), glass)).toBe(false);
  }
});

it('centres the view through the rear window and keeps a passing bicycle on the correct side', () => {
  const view = new T.PerspectiveCamera();
  rearLens(view, new T.Vector3(0.07, 1.427, -0.432), mirrorMount);
  const a = new T.Vector3(-3.95, 1.18, -0.52).project(view);
  const b = new T.Vector3(-3.95, 1.18, 0.52).project(view);
  expect(a.x).toBeGreaterThan(0.3);
  expect(b.x).toBeLessThan(-0.3);
  expect(Math.max(...a.toArray().map(Math.abs), ...b.toArray().map(Math.abs))).toBeLessThan(1);
});

it('renders only while visible, limits mini updates and restores the main camera even if a draw fails', () => {
  const scene = new T.Scene();
  const body = new T.Group();
  scene.add(body);
  const batch = new T.InstancedMesh(new T.SphereGeometry(0.31, 48, 32), new T.MeshBasicMaterial(), 4);
  for (let i = 0; i < 4; i++) batch.setMatrixAt(i, new T.Matrix4().makeTranslation(5, 1.3, i));
  batch.computeBoundingSphere();
  scene.add(batch);
  const eye = new T.PerspectiveCamera(72, 1.7, 0.06, 200);
  eye.position.set(0.07, 1.427, -0.432);
  eye.lookAt(3, 1.42, -0.432);
  eye.updateMatrixWorld(true);
  let target: T.WebGLRenderTarget | null = null;
  let frames = 0,
    fail = false;
  const renderer = {
    getRenderTarget: () => target,
    setRenderTarget: (t: T.WebGLRenderTarget | null) => {
      target = t;
    },
    clear() {},
    render() {
      frames++;
      expect(batch.visible).toBe(false);
      expect(scene.getObjectByName('Rear mirror')?.visible).toBe(false);
      if (fail) throw Error('interrupted');
    },
  };
  const mirror = rearMirror(renderer as unknown as T.WebGLRenderer, scene);
  mirror.draw(eye, undefined, true, 0);
  expect(frames).toBe(0);
  for (const ms of [5, 23, 42, 60, 72]) mirror.draw(eye, body, true, ms);
  expect(frames).toBe(2);
  expect(batch.visible).toBe(true);
  expect(target).toBe(null);
  eye.rotateY(Math.PI);
  eye.updateMatrixWorld(true);
  mirror.draw(eye, body, false, 125);
  expect(frames).toBe(2);
  eye.rotateY(-Math.PI);
  eye.updateMatrixWorld(true);
  fail = true;
  expect(() => mirror.draw(eye, body, false, 160)).toThrow('interrupted');
  expect(batch.visible).toBe(true);
  expect(target).toBe(null);
  mirror.dispose();
  expect(scene.getObjectByName('Rear mirror')).toBeUndefined();
  batch.dispose();
  batch.geometry.dispose();
  batch.material.dispose();
});
