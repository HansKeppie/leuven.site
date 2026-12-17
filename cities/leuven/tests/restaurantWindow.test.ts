import * as T from 'three';
import { paneBounds, reflectedPeople, reflectionStrength, shopMirror } from '../../../web/src/game/shopMirror.ts';
import { expect, it } from 'vitest';
import { restaurantLight, restaurantWindow } from '../../../web/src/game/restaurantWindow.ts';
import { marketWindows } from '../../../web/src/game/marketWindows.ts';
import { frontPoint, filosofia } from '../../../shared/fittedFronts.ts';
import { playableGrid } from './playableGrid.ts';

it('lights the settings at dusk, dims over the last hour and switches off overnight', () => {
  expect(restaurantLight(14, 0)).toBe(0);
  expect(restaurantLight(16.2, 0.83)).toBeCloseTo(0.83);
  expect(restaurantLight(21, 1)).toBe(1);
  expect(restaurantLight(23, 1)).toBeCloseTo(0.5);
  expect(restaurantLight(23.5, 1)).toBe(0);
  expect(restaurantLight(0, 1)).toBe(0);
  expect(restaurantLight(6, 1)).toBe(0);
});

it('keeps the dining room local to the restaurant glass and both approaches open', () => {
  const ordinary = marketWindows(), restaurant = marketWindows();
  restaurantWindow(restaurant);
  expect(restaurant.customProgramCacheKey()).toBe('filosofia-tables');
  expect(ordinary.customProgramCacheKey()).toBe('market-windows');
  const grid = playableGrid();
  for (const u of [-3.3, -1.78, filosofia.door, 1.46, 3.08]) {
    expect(grid.positionOpen(frontPoint(filosofia, u, 2.2))).toBe(true);
  }
  restaurant.dispose();
  ordinary.dispose();
});

function pavement(u: number, d: number, y: number) {
  const { x, z } = frontPoint(filosofia, u, d + .134);
  return new T.Vector3(x, y, z);
}

function glassScene() {
  const eye = new T.PerspectiveCamera();
  eye.rotation.y = filosofia.yaw;
  eye.position.copy(pavement(1, 2, 1.65));
  const actor = new T.Group(), street = new T.Scene();
  actor.name = 'walking';
  actor.position.copy(pavement(1, 2, 0));
  street.add(actor);
  const old = new T.WebGLRenderTarget();
  let active = old, opacity = .6;
  const cameras: T.Camera[] = [];
  const mirror = shopMirror({
    getClearAlpha: () => opacity,
    getClearColor: () => new T.Color(),
    setClearColor: (_: unknown, a: number) => { opacity = a; },
    getRenderTarget: () => active,
    setRenderTarget: (target: T.WebGLRenderTarget) => { active = target; },
    clear() {},
    render(scene: T.Scene, camera: T.Camera) {
      expect(scene.children).toEqual([actor]);
      expect(actor.parent).toBe(street);
      expect(opacity).toBe(0);
      expect([active.width, active.height]).toEqual([256, 96]);
      cameras.push(camera.clone());
    },
  } as unknown as T.WebGLRenderer, new T.Group());
  return { eye, actor, mirror, cameras, restored: () => active === old && opacity === .6 };
}

it('maps a head onto the same pane as a geometric mirror from either approach', () => {
  const { eye, actor, mirror, cameras, restored } = glassScene();
  const { x: left, y: bottom, z: right, w: top } = paneBounds;
  for (const u of [-4, 3]) {
    eye.position.copy(pavement(u, 3, 1.8));
    mirror.draw(eye, 0, [actor], 1);
    const head = pavement(1, 2, 1.6).project(cameras.at(-1)!);
    // The projected head is 3/5 of the way from the eye to the person.
    expect(right - (head.x + 1) / 2 * (right - left)).toBeCloseTo(u + .6 * (1 - u));
    expect(bottom + (head.y + 1) / 2 * (top - bottom)).toBeCloseTo(1.68);
    expect(reflectionStrength.value).toBeGreaterThan(0);
    expect(restored()).toBe(true);
  }
  expect(cameras).toHaveLength(2);
  mirror.dispose();
  expect(reflectedPeople.value).toBeNull();
});

it('skips empty, rear, daylight and hidden views and clears the last reflection', () => {
  const { eye, actor, mirror, cameras } = glassScene();
  mirror.draw(eye, 0, [actor], 1);
  mirror.draw(eye, 0, [], 1);
  expect(reflectionStrength.value).toBe(0);
  mirror.draw(eye, undefined, [actor], 1);
  mirror.draw(eye, 0, [actor], 0);
  eye.rotation.y += Math.PI;
  mirror.draw(eye, 0, [actor], 1);
  eye.rotation.y = filosofia.yaw;
  for (const [u, d] of [[22, 1], [1, -2], [1, 8]]) {
    actor.position.copy(pavement(u, d, 0));
    mirror.draw(eye, 0, [actor], 1);
  }
  expect(cameras).toHaveLength(1);
  mirror.dispose();
});
