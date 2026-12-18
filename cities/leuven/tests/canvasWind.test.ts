import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Mesh, MeshStandardMaterial, type WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { streetWind } from '../../../web/src/engine/streetWind.ts';
import { canopies, canvasWind } from '../../../web/src/game/canvasWind.ts';
import { marketWindows } from '../../../web/src/game/marketWindows.ts';

it.each(['Otomat', 'Madmum'] as const)(
  'pins the full width of the %s valance above its lower hem, clear of the arms',
  async (shop) => {
    const { scene } = await new GLTFLoader().parseAsync(
      Uint8Array.from(readFileSync('cities/leuven/static/game/' + shop + '.glb')).buffer,
      '',
    );
    const label = shop === 'Otomat' ? '_Front' : '_Awning';
    const model = scene.getObjectByName(shop + label) as Mesh;
    const { top, height, turn, reach, start, span, centre } = canopies[shop];
    const p = model.geometry.getAttribute('position');
    const rows = new Map<number, Set<number>>();
    let type = 0,
      struts = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - start,
        y = p.getY(i),
        z = p.getZ(i);
      const u = x * Math.cos(turn) - z * Math.sin(turn);
      const d = x * Math.sin(turn) + z * Math.cos(turn);
      if (y < top - height - 0.0001 || y > top + 0.0001) continue;
      if (d < reach - 0.0003) {
        if (d > reach - 0.085) struts++;
        continue;
      }
      if (d > reach + 0.0003) {
        type++;
        expect(d - reach).toBeLessThan(0.013);
        continue;
      }
      const key = Math.round((1000 * (top - y)) / height);
      if (!rows.has(key)) rows.set(key, new Set());
      rows.get(key)!.add(Math.round(((u - centre) / span) * 76));
    }
    expect([...rows.keys()].sort((a, b) => a - b)).toEqual([0, 200, 400, 600, 800, 940, 1000]);
    for (const row of rows.values()) {
      expect(row.size).toBe(77);
      expect(Math.min(...row)).toBe(-38);
      expect(Math.max(...row)).toBe(38);
    }
    expect(type).toBeGreaterThan(45);
    expect(struts).toBeGreaterThan(12);
  },
);
it('keeps the heavier cloth behind the lighter cloth on the same street wind, preserving window reflections', () => {
  const a = canopies.Otomat,
    b = canopies.Madmum;
  expect(Math.cos(a.origin.yaw - b.origin.yaw)).toBeLessThan(-0.99);
  expect(a.lag).toBeGreaterThan(b.lag);
  const keys = new Set<string>();
  for (const shop of ['Otomat', 'Madmum'] as const) {
    for (const glass of [false, true]) {
      const material = glass ? marketWindows() : new MeshStandardMaterial();
      canvasWind(material, shop, glass);
      keys.add(material.customProgramCacheKey());
      const program = {
        vertexShader: '#include <beginnormal_vertex>\n#include <begin_vertex>',
        fragmentShader: '#include <opaque_fragment>',
        uniforms: {},
      } as Parameters<typeof material.onBeforeCompile>[0];
      material.onBeforeCompile(program, {} as WebGLRenderer);
      expect(program.uniforms.uCanvasWind).toBe(streetWind);
      if (glass) {
        expect(program.fragmentShader).toContain('skyline');
        expect(program.fragmentShader).toContain('arcOffset(bendAt(');
      } else expect(program.vertexShader).toContain('bend=arcOffset(');
    }
  }
  expect(keys.size).toBe(4);
});
