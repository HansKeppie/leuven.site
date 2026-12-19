import { expect, it } from 'vitest';
import { MeshStandardMaterial, Mesh } from 'three';
import { campusCrossings } from '../../../shared/gasthuisberg.ts';
import { raisedCrossing } from '../../../web/src/game/campusDetails.ts';
import { crossingReturn } from '../../../web/src/engine/roadReturn.ts';
import { U } from '../../../web/src/engine/env.ts';
import { receiveStreetSun } from '../../../web/src/game/streetLighting.ts';

it('keeps the yellow tactile pads and red raised bed separate from the pale bars and arrows', () => {
  for (const site of campusCrossings) {
    const crossing = raisedCrossing(site);
    const { position, color } = crossing.attributes;
    const layers = new Map<number, boolean>();
    for (let i = 0; i < position.count; i++) {
      const mm = Math.round(position.getY(i) * 1000);
      const pale = color.getZ(i) > 0.48;
      if (layers.has(mm) && layers.get(mm) !== pale) throw new Error('colour mismatch at ' + mm);
      layers.set(mm, pale);
    }
    expect(layers).toEqual(
      new Map([
        [6, false],
        [10, true],
        [11, true],
        [14, false],
      ]),
    );
    crossing.dispose();
  }
});

it('shares the active lamp, dipped cut-off and wetness on the campus crossing', () => {
  const material = new MeshStandardMaterial({ vertexColors: true });
  const mesh = new Mesh(raisedCrossing(campusCrossings[0]), material);
  receiveStreetSun(mesh);
  crossingReturn(material);
  const shader = {
    uniforms: {},
    vertexShader: '#include <project_vertex>',
    fragmentShader: 'void main() {\n#include <opaque_fragment>\n}',
  };
  type Args = Parameters<typeof material.onBeforeCompile>;
  material.onBeforeCompile(shader as Args[0], {} as Args[1]);
  expect(shader.uniforms).toMatchObject({ uTorch: U.uTorch, uPaintWater: U.uWet, uDipped: U.uDipped });
  expect(shader.fragmentShader.match(/float streetBeam\(/g)).toHaveLength(1);
  expect(shader.fragmentShader).toContain('paintReturn(vStreetWorld');
  expect(shader.fragmentShader).toContain('diffuseColor.b>.48');
  mesh.geometry.dispose();
  material.dispose();
});
