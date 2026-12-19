import { expect, it, vi } from 'vitest';
import { DepthTexture, PerspectiveCamera, Texture, type WebGLRenderer } from 'three';
import { estate } from '../../../web/src/game/estate.ts';
import { U } from '../../../web/src/engine/env.ts';

it('restricts refraction to the actual large beads left on each windscreen', () => {
  const car = estate(() => 0);
  const old = U.uShower.value;
  const { mesh: film, lens, update } = car.screen!;
  const render = vi.fn();
  const r = { render } as unknown as WebGLRenderer;
  const cam = new PerspectiveCamera(),
    tex = new Texture(),
    depth = new DepthTexture(591, 347);
  const draw = () => lens.draw(r, cam, tex, depth, 1);
  try {
    U.uShower.value = 1;
    car.root.rotation.y = 1.48;
    car.root.updateMatrixWorld(true);
    for (const mini of [false, true]) {
      update(0.25, true, false, mini, true);
      draw();
      expect(lens.mesh.matrix.equals(film.matrixWorld)).toBe(true);
      const beads = film.geometry.attributes.bead;
      const expected = [];
      for (let i = 2; i < film.geometry.instanceCount; i++)
        if (beads.getZ(i) >= 0.004) expected.push(beads.getX(i), beads.getY(i), beads.getZ(i), beads.getW(i));
      const n = lens.mesh.geometry.instanceCount;
      expect(n).toBeGreaterThan(60);
      expect(n).toBeLessThan(film.geometry.instanceCount / 4);
      expect([...lens.mesh.geometry.attributes.bead.array.slice(0, n * 4)]).toEqual(expected);
      expect(lens.mesh.material.uniforms.clock).toBe(film.material.uniforms.clock);
    }
    expect(render).toHaveBeenCalledTimes(2);
    update(0.25, false, false, false, true);
    draw();
    update(0.25, true, true, false, true);
    draw();
    update(0.25, true, false, false, false);
    draw();
    U.uShower.value = 0;
    update(0.25, true, false, false, true);
    draw();
    expect(render).toHaveBeenCalledTimes(2);
  } finally {
    U.uShower.value = old;
    const dispose = vi.fn();
    lens.mesh.geometry.addEventListener('dispose', dispose);
    lens.mesh.material.addEventListener('dispose', dispose);
    car.dispose();
    expect(dispose).toHaveBeenCalledTimes(2);
  }
});
