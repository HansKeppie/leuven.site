import { expect, it } from 'vitest';
import { Group, Scene, Vector3, type WebGLRenderer, WebGLRenderTarget } from 'three';
import { U } from '../../../web/src/engine/env.ts';
import { streetActorShadows } from '../../../web/src/game/streetLighting.ts';

it('casts the player every frame, independent of camera motion and the crowd budget', () => {
  const player = new Group(),
    camera = new Vector3(400, 34, 116);
  const crowd = Array.from({ length: 20 }, () => new Group());
  for (const root of crowd) root.position.copy(camera);
  player.position.set(404, 32, 116);
  const scene = new Scene();
  scene.add(player, ...crowd);
  const capture = new WebGLRenderTarget(),
    passes: number[] = [];
  let active = capture;
  const renderer = {
    getRenderTarget: () => active,
    setRenderTarget: (map: WebGLRenderTarget) => {
      active = map;
    },
    clear() {},
    render(shadow: Scene) {
      expect(active).not.toBe(capture);
      expect(active.scissorTest).toBe(true);
      expect(active.viewport).toEqual(active.scissor);
      if (shadow.children.includes(player)) {
        expect(shadow.children).toHaveLength(1);
        expect(active.viewport.toArray()).toEqual([0, active.width, 128, 128]);
      } else {
        expect(active.viewport.toArray()).toEqual([0, 0, active.width, active.width]);
      }
      passes.push(shadow.children.length);
    },
  };
  const lighting = streetActorShadows(renderer as unknown as WebGLRenderer, player);
  const position = () => player.position.clone().applyMatrix4(U.uPlayerShadowMat.value);
  try {
    lighting.draw(camera, scene.children, 'low', 0);
    expect(passes).toEqual([1, 15]);
    const from = position();
    player.position.x += 0.053;
    camera.z += 0.11;
    lighting.draw(camera, scene.children, 'low', 16);
    expect(position().distanceTo(from)).toBeLessThan(1e-8);
    expect(passes).toEqual([1, 15, 1]);
    expect(active).toBe(capture);
    expect(player.parent).toBe(scene);
    lighting.draw(camera, scene.children, 'low', 32);
    expect(passes).toEqual([1, 15, 1, 1, 15]);
    for (const tier of ['mini', 'medium', 'high'] as const) {
      lighting.draw(camera, [player], tier, 50);
      expect(U.uPlayerTile.value.x * (U.uActorShadowMap.value!.image as { width: number }).width).toBeCloseTo(128);
      expect(U.uPlayerShadowTexel.value).toBeGreaterThan(0);
      expect(U.uActorShadowTexel.value).toBe(0);
    }
    player.visible = false;
    lighting.draw(camera, scene.children, 'mini', 65);
    expect(U.uPlayerShadowTexel.value).toBe(0);
    expect(U.uActorShadowTexel.value).toBeGreaterThan(0);
  } finally {
    lighting.dispose();
    capture.dispose();
  }
  expect(U.uPlayerTile.value.length()).toBe(0);
  expect(U.uActorShadowMap.value).toBeNull();
});
