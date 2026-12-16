import { terminusCorridor, boutiqueCorridor, squareCorridor, stationCorridor, galleryCorridor, arcadesCorridor, bondCorridor, crossingCorridor, theatreCorridor } from './bondWest.ts';
import { nearVenue } from './venues.ts';
import type { CorridorFrontage, CorridorSpan } from '../../../shared/streetDetails.ts';
import * as THREE from 'three';
import { streetModel } from './streetModel.ts';

type Floor = (x: number, z: number) => number;

const house = [
  ['#986b57', '#b0a694', '#e3d8c6', '#5a453c'],
  ['#ad9f8d', '#888580', '#d2ccba', '#4b4c46'],
  ['#9a6957', '#9c9788', '#cdc6b5', '#56504b'],
  ['#b2a183', '#878981', '#645f55', '#494c46'],
];
const stores = [
  ['#998575', '#958c80', '#3e4745', '#4e4a43'],
  ['#ac9c89', '#a5a096', '#66655e', '#495151'],
  ['#9d7160', '#9c9385', '#514c49', '#62524a'],
];

function frontageModel(style: number, bays: number) {
  const m = streetModel();
  const isShop = style >= house.length;
  const [wall, stone, frame, door] = isShop ? stores[style - house.length] : house[style];
  const base = isShop ? .40 : .70;
  const top = isShop ? 3.22 : 2.95;
  m.box(0, 1.51, .096, .99, 3.19, .135, wall);
  m.box(0, (base - .13) / 2, .169, 1, base, .14, stone);
  // Panel joints and lintels follow each building's span. The canopy-width
  // gaps between buildings retain the original building shell.
  for (let i = 0; i <= bays; i++) {
    const x = i / bays - .5;
    m.box(x, 1.71, .18, .028, 3.29, .11, stone);
  }
  for (const y of [base / 2 + .05, base]) m.box(0, y, .247, .99, .022, .017, '#80786a');
  const doorIndex = style % 2 ? bays - 1 : 0;
  for (let i = 0; i < bays; i++) {
    const x = (i + .5) / bays - .5;
    const entry = i === doorIndex;
    const w = (entry ? (isShop ? .73 : .70) : isShop ? .87 : .75) / bays;
    const bottom = entry ? .10 : base + .16;
    const height = top - bottom - .29;
    const y = bottom + height / 2;
    m.box(x, y, .203, w + .032, height + .16, .109, stone);
    m.box(x, y, .276, w, height, .072, frame);
    if (entry) {
      m.box(x, bottom + height * .37, .321, w * .83, height * .69, .03, door);
      m.box(x, bottom + height * .85, .324, w * .83, height * .19, .030, '#5e6868');
      m.box(x, .05, .228, w + .026, .115, .40, '#858376');
      m.box(x + w * .24, 1.035, .363, w * .075, .032, .046, '#a69a7f');
      if (!isShop) m.box(x, .81, .343, w * .46, .025, .02, '#8f8676');
    } else {
      m.box(x, y, .32, w * .88, height * .91, .027, isShop ? '#536666' : '#59615b');
      m.box(x - w * .25, y - .11, .339, w * .36, height * .64, .011, isShop ? '#62716e' : '#6c695b');
      m.box(x + w * .26, y + .09, .339, w * .31, height * .64, .01, isShop ? '#4e5e5f' : '#555f5d');
      m.box(x, y, .35, w * .028, height, .044, frame);
      m.box(x, y + height * .28, .36, w, .056, .038, frame);
      m.box(x, bottom, .30, w + .036, .081, .19, stone);
      if (isShop) {
        m.box(x, bottom + .19, .342, w * .84, .06, .016, ['#ab9478', '#6c5a51', '#928776'][style - house.length]);
        for (let j = -1; j <= 1; j++)
          m.box(x + j * w * .24, bottom + .27 + (j + 1) * .056, .344, w * .11, .14 + (j + 1) * .055, .014,
            ['#868378', '#af947b', '#a39c8b'][j + 1]);
      } else {
        for (const dx of [-.26, .26]) m.box(x + w * dx, .28, .25, w * .27, .16, .042, '#555753');
      }
    }
  }
  if (isShop) {
    m.box(0, 3.04, .233, .915, .37, .22, door);
    m.box(0, 3.25, .237, .997, .14, .30, stone);
  } else {
    m.box(0, 3.06, .184, .995, .088, .22, stone);
  }
  return m.finish();
}

export function leuvenCorridorFabric(parent: THREE.Group, material: THREE.Material, floor: Floor, frontage: CorridorFrontage) {
  const group = new THREE.Group();
  group.name = 'Surveyed street frontage';
  parent.add(group);
  const variants = new Map<string, THREE.BufferGeometry>();
  const entries = new Map<string, { geometry: THREE.BufferGeometry; spans: CorridorSpan[]; centre: [number, number] }>();
  for (const [street, values] of Object.entries(frontage)) {
    for (const span of values) {
      const [x, z, , width, style] = span;
      if (nearVenue({x,z}) || bondCorridor(street, x, z) || theatreCorridor(street, x, z) || crossingCorridor(street, x, z) || arcadesCorridor(street, x, z) || galleryCorridor(street, x, z) || stationCorridor(street, x, z) || squareCorridor(street, x, z) || boutiqueCorridor(street, x, z) || terminusCorridor(street, x, z)) continue;
      const bays = width < 5.1 ? 2 : width < 8.6 ? 3 : width < 16 ? 4 : 6;
      const variant = `${style}/${bays}`;
      const key = `${street}/${Math.floor(x / 60)}/${Math.floor(z / 60)}/${variant}`;
      let entry = entries.get(key);
      if (!entry) {
        let geometry = variants.get(variant);
        if (!geometry) {
          geometry = frontageModel(style, bays);
          variants.set(variant, geometry);
        }
        entry = { geometry, spans: [], centre: [x, z] };
        entries.set(key, entry);
      }
      entry.spans.push(span);
    }
  }
  const batches = [...entries.values()].map(({ geometry, spans, centre }) => {
    const mesh = new THREE.InstancedMesh(geometry, material, spans.length);
    mesh.name = 'Street-facing joinery and masonry';
    mesh.visible = false;
    group.add(mesh);
    return { mesh, spans, centre, revision: -1 };
  });
  const stamp = new THREE.Object3D();
  let lastX = Infinity, lastZ = Infinity, lastRevision = -1;
  return {
    update(x: number, z: number, revision: number) {
      if (lastRevision === revision && Math.hypot(x - lastX, z - lastZ) < 9) return;
      lastX = x;
      lastZ = z;
      lastRevision = revision;
      for (const batch of batches) {
        const { mesh, spans, centre } = batch;
        mesh.visible = Math.hypot(x - centre[0], z - centre[1]) < 125;
        if (!mesh.visible || batch.revision === revision) continue;
        spans.forEach(([px, pz, bearing, width], i) => {
          const angle = bearing * Math.PI / 180;
          const nx = Math.sin(angle), nz = -Math.cos(angle);
          stamp.position.set(px, floor(px + .45 * nx, pz + .45 * nz), pz);
          stamp.rotation.y = Math.PI - angle;
          stamp.scale.set(width, 1, 1);
          stamp.updateMatrix();
          mesh.setMatrixAt(i, stamp.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
        batch.revision = revision;
      }
    },
    dispose() {
      group.removeFromParent();
      for (const { mesh } of batches) mesh.dispose();
      for (const geometry of variants.values()) geometry.dispose();
    },
  };
}
