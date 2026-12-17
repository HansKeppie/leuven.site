import { expect, it } from 'vitest';
import * as T from 'three';
import { stationPrints } from '../../../web/src/game/stationPrints.ts';

function hall() {
  const scene = new T.Scene();
  const prints = stationPrints(scene, x => x / 35);
  const trail = scene.children[0];
  const visible = () => trail.children.filter(m => m.visible) as T.Mesh<T.PlaneGeometry,T.ShaderMaterial>[];
  function step(x: number, foot: 'left' | 'right', rain = 1, walking = true) {
    prints.update(.2, 1057.69 + x, -169.61, -Math.PI / 2, rain, walking, foot);
  }
  return { scene, prints, visible, step };
}

it('alternates and dries six prints, reuses the slots and fades them when stopped', () => {
  const { scene, prints, visible, step } = hall();
  step(-1, 'right');
  expect(visible()).toHaveLength(0);
  for (let i = 0; i < 9; i++) step(.35 + .8 * i, i % 2 ? 'right' : 'left');
  const soles = visible();
  expect(soles).toHaveLength(6);
  for (const [i, sole] of soles.entries()) {
    expect(sole.position.x).toBeCloseTo(1058.04 + .8 * i);
    expect(sole.position.y).toBeCloseTo(sole.position.x / 35 + .043);
    expect(sole.position.z).toBeCloseTo(-169.61 + (i % 2 ? .105 : -.105));
    expect(sole.material.uniforms.wet.value).toBeCloseTo(.76 - .1 * i);
  }
  step(-1, 'left');
  step(.5, 'right');
  expect(visible()[0]).toBe(soles[0]);
  expect(soles[0].position.z).toBeGreaterThan(-169.61);
  prints.update(5, 1059, -170, 0, 1, true);
  expect(soles[0].material.uniforms.wet.value).toBeLessThan(.6);
  prints.update(5, 1059, -170, 0, 1, true);
  step(2, 'left');
  expect(visible()).toHaveLength(0);
  prints.dispose();
  expect(scene.children).toHaveLength(0);
});

it('requires a wet approach on foot through the arch', () => {
  const { prints, visible, step } = hall();
  step(.4, 'left');
  step(-1, 'right', 0);
  step(.4, 'left', 0);
  step(-1, 'right');
  step(.4, 'left', 1, false);
  step(1.2, 'right');
  step(-1, 'right');
  prints.update(.2, 1060, -156, 0, 1, true, 'left');
  expect(visible()).toHaveLength(0);
});

it('uses the planted ankle once per stance while the player model is visible', () => {
  const { prints, visible, step } = hall();
  const root = new T.Group(), ankle = new T.Object3D();
  ankle.name = 'ikfootL';
  ankle.position.set(1059, 30, -170);
  root.add(ankle);
  step(-1, 'right');
  for (let i = 0; i < 8; i++) {
    prints.update(.015, 1058.8, -169.9, -Math.PI / 2, 1, true, 'right', { root, footfall: 'left' });
  }
  expect(visible()).toHaveLength(1);
  expect(visible()[0].position.x).toBeCloseTo(1059.06);
  expect(visible()[0].position.z).toBeCloseTo(-170);
});
