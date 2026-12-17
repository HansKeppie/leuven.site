import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Box3, Vector3, BoxGeometry, Float32BufferAttribute, Group, Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';

it('checks the electric longboard kit before the game instances its wheels and trucks', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Longboard.glb')).buffer,
    '',
  );
  // The wheel sits at the origin until mounted, 55 mm below the street.
  checkBlender(scene, {
    metres: [0.268, 0.223, 1.02],
    tolerance: 0.003,
    parts: { Deck: 1, Tail: 1, Headlight: 1, Truck: 1, Wheel: 1, Motors: 1 },
  });
  for (const [part, sign] of [['Tail', -1], ['Headlight', 1]] as const) {
    const lens = new Box3().setFromObject(scene.getObjectByName(part)!);
    const centre = lens.getCenter(new Vector3());
    expect(centre.x).toBeCloseTo(0);
    expect(centre.z * sign).toBeCloseTo(0.497);
    expect(lens.min.y).toBeGreaterThan(0.11);
    expect(lens.max.y).toBeLessThan(0.14);
    expect(lens.min.x).toBeLessThan(-0.06);
    expect(lens.max.x).toBeGreaterThan(0.06);
  }
});

function fixture() {
  const scene = new Group();
  const geometry = new BoxGeometry(1, 2, 3);
  const position = geometry.getAttribute('position');
  geometry.setAttribute('color', new Float32BufferAttribute(new Float32Array(3 * position.count).fill(0.5), 3));
  const mesh = new Mesh(geometry);
  mesh.name = 'Orgelkas';
  scene.add(mesh);
  const spec: BlenderSpec = { metres: [1, 2, 3], tolerance: 0.01, parts: { Orgelkas: 1 } };
  return { scene, geometry, mesh, spec };
}

it('reports the missing part by name on an incomplete export', () => {
  const { scene, spec } = fixture();
  expect(() => checkBlender(scene, spec)).not.toThrow();
  spec.parts.Pijpwerk = 102;
  expect(() => checkBlender(scene, spec)).toThrow('Missing Blender mesh Pijpwerk');
});

it('checks colour, scale, vertices and the transform of every instance', () => {
  const { scene, geometry, mesh, spec } = fixture();
  const second = mesh.clone();
  second.name = 'Second';
  scene.add(second);
  expect(() => checkBlender(scene, spec)).toThrow('Orgelkas expected 1 instances');
  spec.parts.Orgelkas = 2;
  second.position.x = NaN;
  expect(() => checkBlender(scene, spec)).toThrow('Second has invalid bounds');
  second.position.x = 0;
  scene.scale.setScalar(1000);
  expect(() => checkBlender(scene, spec)).toThrow('Expected 1 × 2 × 3 m');
  scene.scale.setScalar(1);
  geometry.deleteAttribute('color');
  expect(() => checkBlender(scene, spec)).toThrow('Orgelkas needs a finite RGB colour');
  geometry.getAttribute('position').setX(0, Infinity);
  expect(() => checkBlender(scene, spec)).toThrow('Orgelkas has missing or non-finite vertices');
});

it('checks the two coloured Sportkot goal frames and nets before placement', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Sportkot.glb')).buffer,
    '',
  );
  for (const [name, metres] of [
    ['Voetbaldoel', [1.95, 2.568, 7.48]],
    ['Hockeydoel', [1.247, 2.253, 3.82]],
  ] as const) {
    checkBlender(scene.getObjectByName(name)!, { metres, tolerance: 0.003, parts: { [name]: 1 } });
  }
});

it('checks the Gymnasium, campus signs, covered passage and hall before placement', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Sportcampus.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [38.49, 15.465, 19.381],
    tolerance: 0.003,
    parts: { Gymnasium: 1, Sportcentrum: 1, Topsporthal: 1, Verbindingsgang: 1, Wegwijzer: 1 },
  });
});

it('keeps the stand, seat and clubhouse in metres before placing them at Gaston Roelants', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Roelants.glb')).buffer,
    '',
  );
  for (const [name, metres] of [
    ['Tribune', [84.48, 12.02, 14.954]],
    ['Kuipstoel', [0.448, 0.114, 0.373]],
    ['Elfkamper', [24.481, 4.106, 12.726]],
  ] as const) {
    checkBlender(scene.getObjectByName(name)!, { metres, tolerance: 0.003, parts: { [name]: 1 } });
  }
});

it('checks the landing mats and net geometry at Kessel-Lo', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Atletiekveld.glb')).buffer,
    '',
  );
  for (const [name, metres] of [
    ['Hoogspringen', [7.28, 2.31, 5.369]],
    ['Polsstok', [5.8, 5.46, 10.009]],
    ['Werpkooi', [7.422, 7.162, 8.494]],
  ] as const) {
    checkBlender(scene.getObjectByName(name)!, { metres, tolerance: 0.003, parts: { [name]: 1 } });
  }
});

it('checks the signs, sports hall entrance and open gates on Sportpleinpad', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Sportpleinpad.glb')).buffer,
    '',
  );
  for (const [name, metres] of [
    ['Sportpleinpad', [2.18, 2.85, 0.19]],
    ['Wegwijzer', [1.88, 2.777, 0.219]],
    ['Atletiekarena', [2.38, 2.982, 0.205]],
    ['Sporthal', [7.98, 4.648, 1.178]],
    ['Toegangshek', [0.173, 2.239, 2.924]],
  ] as const) {
    checkBlender(scene.getObjectByName(name)!, { metres, tolerance: 0.003, parts: { [name]: 1 } });
  }
});

it('matches the skatepark transitions, court panels and roof to their metre-scale placements', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Sportpleinpark.glb')).buffer,
    '',
  );
  for (const [name, metres] of [
    ['Quarterpipe', [2.276, 2.421, 2.96]],
    ['Bank', [3.166, 2.376, 4.36]],
    ['Funbox', [5.856, 0.53, 4.056]],
    ['Grindrail', [5.523, 0.596, 0.177]],
    ['Ledge', [3.49, 0.501, 0.656]],
    ['Haag', [2.197, 0.917, 0.798]],
    ['Gaas', [2.019, 3.252, 0.123]],
    ['Winddoek', [2.019, 3.252, 0.123]],
    ['Tennisnet', [12.616, 1.362, 0.108]],
    ['Padelnet', [9.916, 1.215, 0.108]],
    ['Padelwand', [2.019, 4.172, 0.123]],
    ['Glas', [1.954, 2.89, 0.016]],
    ['Lichtmast', [0.891, 8.311, 1.03]],
    ['Tennishal', [36.637, 9.975, 34.153]],
  ] as const)
    checkBlender(scene.getObjectByName(name)!, { metres, tolerance: 0.003, parts: { [name]: 1 } });
});

it('matches the gates, fences, signs and fixtures along Désiré Mellaertspad', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Boudewijn.glb')).buffer,
    '',
  );
  for (const [name, metres] of [
    ['DCLA', [2.182, 2.48, 0.138]],
    ['KVC', [2.182, 2.48, 0.138]],
    ['Haag', [3.179, 1.891, 0.774]],
    ['Hek', [3.04, 1.985, 0.07]],
    ['Leuning', [3.04, 1.269, 0.07]],
    ['Poort', [0.203, 2.01, 2.069]],
    ['Hoekvlag', [0.407, 1.624, 0.096]],
    ['Lichttoren', [0.902, 16.906, 3.36]],
    ['Vangnet', [3.054, 5.902, 0.096]],
  ] as const)
    checkBlender(scene.getObjectByName(name)!, { metres, tolerance: 0.003, parts: { [name]: 1 } });
});

it('fits the open Heilig Hart canopy, supports and planters to the track', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/HeiligHart.glb')).buffer,
    '',
  );
  for (const [name, metres] of [
    ['Luifel', [53.79, 4.49, 31.88]],
    ['Spant', [0.47, 7.68, 28.71]],
    ['Plantvak', [1.25, 1.274, 6.79]],
  ] as const) {
    checkBlender(scene.getObjectByName(name)!, { metres, tolerance: 0.003, parts: { [name]: 1 } });
  }
});

it('matches the school gate, brick repeat and covered bike stands to their measured footprints', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Hertogstraat.glb')).buffer,
    '',
  );
  for (const [name, metres] of [
    ['Hertogpoort', [9.333, 3.364, 4.353]],
    ['Kloostermuur', [3.548, 2.845, 0.54]],
    ['Stalling', [4.126, 2.89, 4.549]],
  ] as const) {
    checkBlender(scene.getObjectByName(name)!, { metres, tolerance: 0.003, parts: { [name]: 1 } });
  }
});

it('matches the slatted hall and the radial seating sections to their footprints', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Indoor.glb')).buffer,
    '',
  );
  for (const [name, metres] of [
    ['Atletiekhal', [87.91, 10.957, 26.37]],
    ['Zitboog', [2.639, 2.993, 5.545]],
    ['Theaterlicht', [1.69, 8.776, 0.302]],
  ] as const) {
    checkBlender(scene.getObjectByName(name)!, { metres, tolerance: 0.003, parts: { [name]: 1 } });
  }
});

it('matches Sporthal De Nayer and the hedges beside the bike racks to the forecourt', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/DeNayer.glb')).buffer,
    '',
  );
  for (const [name, metres] of [
    ['Sporthal', [77.374, 11.825, 68.097]],
    ['Haag', [9.719, 1.583, 0.844]],
  ] as const) {
    checkBlender(scene.getObjectByName(name)!, { metres, tolerance: 0.003, parts: { [name]: 1 } });
  }
});

it('matches the low modernist chapel to the taper of the mapped parcel', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Kapel.glb')).buffer,
    '',
  );
  checkBlender(scene.getObjectByName('Kapel')!, {
    metres: [13.819, 4.496, 12.701],
    tolerance: 0.003,
    parts: { Kapel: 1 },
  });
});

it('matches the two uprights and crossbar to the rugby pitch', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Rugby.glb')).buffer,
    '',
  );
  checkBlender(scene.getObjectByName('Rugbydoel')!, {
    metres: [5.816, 8.852, 0.211],
    tolerance: 0.003,
    parts: { Rugbydoel: 1 },
  });
});

it('matches a two-metre railing bay to the bridge grade', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Dijle.glb')).buffer,
    '',
  );
  checkBlender(scene.getObjectByName('Leuning')!, {
    metres: [2.006, 1.246, 0.17],
    tolerance: 0.003,
    parts: { Leuning: 1 },
  });
});
