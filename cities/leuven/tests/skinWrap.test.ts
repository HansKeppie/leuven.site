import { readFileSync } from 'node:fs';
import { Mesh, MeshStandardMaterial, ShaderLib, type WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { receiveStreetSun } from '../../../web/src/game/streetLighting.ts';
import { visitorHead, visitorLight } from '../../../web/src/game/spoedProbes.ts';
import { U } from '../../../web/src/engine/env.ts';

function compile(material: MeshStandardMaterial) {
  const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0];
  material.onBeforeCompile(shader, {} as WebGLRenderer);
  return shader;
}

it.each([
  'Runner 0 photographed skin',
  'Runner 3 photographed skin',
  'Cotton work coat',
  'cap',
  'Working hands',
  'Combed black hair',
  '',
])('changes only the diffuse term on photographed faces (%s)', (name) => {
  const material = new MeshStandardMaterial();
  material.name = name;
  const mesh = new Mesh(undefined, material);
  try {
    receiveStreetSun(mesh, true);
    const { fragmentShader: s } = compile(material);
    if (name.startsWith('Runner')) {
      expect(s).toContain('vec3 skinWrap(');
      expect(s).toContain('streetVisibility=streetSunVisibility');
      expect(s).toContain('directLight.color *= streetVisibility;');
      expect(s).toContain('irradiance * specularBRDF');
      expect(s).toContain('skinWrap( dot( geometryNormal, directLight.direction ) )');
      expect(s).toContain('#include <map_fragment>');
      expect(s).toContain('#include <normal_fragment_maps>');
      expect(material.defines).toHaveProperty('LEUVEN_PORTRAIT');
    } else expect(s).not.toContain('skinWrap(');
  } finally {
    mesh.geometry.dispose();
    material.dispose();
  }
});

it.each(['SpoedVisitors', 'SpoedTransfer'])(
  'marks only the cheeks, ears and nose swatch on the actual %s heads',
  async (file) => {
    const { scene } = await new GLTFLoader().parseAsync(
      Uint8Array.from(readFileSync('cities/leuven/static/game/' + file + '.glb')).buffer,
      '',
    );
    let n = 0;
    scene.traverse((m) => {
      if (!(m instanceof Mesh)) return;
      const head = visitorHead(m);
      expect(head).toBe(m.name.endsWith('Head_Visitor'));
      if (!head) return;
      n++;
      const mask = m.geometry.getAttribute('faceSkin');
      expect(mask.count).toBe(m.geometry.getAttribute('position').count);
      const tagged = Array.from(mask.array).filter((x) => x === 1).length;
      expect(tagged).toBe(m.name.includes('Staff') ? 396 : 324);
      visitorHead(m);
      expect(m.geometry.getAttribute('faceSkin')).toBe(mask);
    });
    expect(n).toBe(file === 'SpoedVisitors' ? 4 : 2);
  },
);

it('does not alter hospital uniforms or clothes outside the tagged heads', () => {
  const keys = [];
  for (const face of [false, true]) {
    const m = new MeshStandardMaterial({ vertexColors: true });
    visitorLight(m, U, face);
    keys.push(m.customProgramCacheKey());
    const s = compile(m);
    expect(s.vertexShader.includes('skinWrap(')).toBe(face);
    expect(s.uniforms.visitorSky).toBe(U.uSkyCol);
    m.dispose();
  }
  expect(new Set(keys).size).toBe(2);
});
