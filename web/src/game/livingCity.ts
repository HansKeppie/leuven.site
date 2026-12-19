import { dressingCells } from './dressingCells.ts';
import type { StreetParking } from './streetParking.ts';
import { parkVehicle } from './livingVehicles.ts';
import { kreatos } from '../../../shared/fittedFronts.ts';
import { rectorZebra } from '../../../shared/rector.ts';
import { museum } from '../../../shared/kunsten.ts';
import type { ShopSites } from './shopSites.ts';
import { livingActivity } from './livingActivity.ts';
import { soundscape } from './livingSound.ts';
import { district } from '../../../shared/livingCity.ts';
import type { MarketTerraces } from '../../../shared/marketTerraces.ts';
import { printLayer } from './livingPrint.ts';
import { streetObject } from './livingFurniture.ts';
import { streetDetail } from './livingDetails.ts';
import { gameAsset } from './assets.ts';
import type { Detail, DetailKind } from '../../../shared/livingCity.ts';
import * as THREE from 'three';
import { Neighbourhood, type Furniture, type Site } from '../../../shared/livingCity.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { propMaterial, propModel, finish as F } from './livingFinish.ts';

export function furniture(kind: Furniture, variant: number, near = true) {
  const { box, rod, disk, finish, paint } = propModel(near);
  const iron = '#38464a',
    wood = variant ? '#a77148' : '#835c43';
  switch (kind) {
    case 'seat':
      for (const x of [-0.61, 0.61]) {
        for (const z of [-0.21, 0.21]) box(x, 0.2, z, 0.06, 0.43, 0.06, iron);
        box(x, 0.4, 0, 0.07, 0.07, 0.56, iron);
        if (near) {
          rod([x, 0.4, 0.19], [x, 0.68, 0.19], 0.021, iron);
          rod([x, 0.68, 0.19], [x, 0.68, -0.25], 0.021, iron);
          for (let j = -2; j <= 2; j++) disk(x, 0.479, j * 0.102, 0.009, 0.012, 0.007, '#aaa99a', 8, F.chrome);
          for (let j = 0; j < 3; j++)
            rod([x, 0.61 + j * 0.12, -0.2 - j * 0.024], [x, 0.61 + j * 0.12, -0.178 - j * 0.024], 0.01, '#aaa99a');
        }
        rod([x, 0.4, -0.2], [x, 0.9, -0.3], 0.032, iron);
      }
      for (let i = 0; i < 5; i++) box(0, 0.456, i * 0.102 - 0.204, 1.64, 0.045, 0.089, wood, F.wood);
      for (let i = 0; i < 3; i++) box(0, 0.61 + i * 0.12, -0.205 - i * 0.024, 1.64, 0.1, 0.041, wood, F.wood);
      break;
    case 'planter':
      disk(0, 0.25, 0, 0.36, 0.25, 0.5, variant ? '#985239' : '#7b807c', 9);
      disk(0, 0.5, 0, 0.37, 0.37, 0.065, '#b48969', 9);
      disk(0, 0.536, 0, 0.34, 0.34, 0.012, '#493528');
      for (let i = 0; i < 13; i++) {
        const x = Math.sin(i * 2.4) * 0.07 * Math.sqrt(i),
          z = Math.cos(i * 2.4) * 0.07 * Math.sqrt(i);
        disk(x, 0.622, z, 0.11, 0.054, 0.21, i % 2 ? '#627d42' : '#3e623d', 5);
        if (near) {
          const y = 0.747 + 0.024 * Math.sin(i);
          for (let j = 0; j < 5; j++)
            paint(
              new THREE.SphereGeometry(1, 6, 4)
                .scale(0.022, 0.014, 0.033)
                .translate(0, 0, 0.026)
                .rotateY(j * 1.257 + i)
                .translate(x, y, z),
              variant ? '#ea9633' : '#eee0d5',
            );
          disk(x, y + 0.009, z, 0.019, 0.018, 0.019, '#ab6226', 8);
        } else disk(x, 0.737 + 0.024 * Math.sin(i), z, 0.043, 0.058, 0.06, variant ? '#e69b39' : '#e5d7c6', 6);
      }
  }
  if (kind !== 'seat' && kind !== 'planter') return streetObject(kind, variant, near);
  return finish();
}

export function livingCity(
  scene: THREE.Scene,
  floor: (x: number, z: number) => number,
  sites: Site[],
  compact: boolean,
  signal: AbortSignal,
  terraces: MarketTerraces | undefined,
  water: (x: number, z: number) => Iterable<Float32Array>,
  frontage: ShopSites,
  parking?: StreetParking,
) {
  function waterLevel(x: number, z: number) {
    let best = 12,
      level: number | undefined;
    for (const patches of water(x, z))
      for (let i = 0; i < patches.length; i += 4) {
        const d = Math.hypot(x - patches[i], z - patches[i + 2]);
        if (d < best) {
          best = d;
          level = patches[i + 1];
        }
      }
    return level;
  }
  const sound = soundscape(floor);
  for (const s of sites) sound.add(s);
  for (const [x, z] of terraces?.tables ?? []) sound.cafe(x, z);
  const activity = livingActivity(scene, floor, compact, sites, terraces);
  const prints = printLayer(scene, floor, compact);
  for (const s of sites) prints.add(s);
  const reach = compact ? 43 : 74;
  const index = new Neighbourhood<Site | Detail>();
  for (const site of sites) index.add(site[1], site[2], site);
  for (const [x, z, yaw, id] of terraces?.tables ?? []) {
    if (id % 3 === 0) index.add(x, z, ['ends', x + 0.58 * Math.cos(yaw), z - 0.58 * Math.sin(yaw), yaw, id]);
  }
  for (const [kind, x, z, yaw, seed] of sites) {
    if (kind === 'table' || kind === 'menu')
      index.add(x, z, ['ends', x + 0.54 * Math.cos(yaw), z - 0.54 * Math.sin(yaw), yaw, seed]);
  }
  const variants = (kind: Furniture | DetailKind) =>
    kind === 'scraps' || kind === 'hardware' || kind === 'wall' || kind === 'paving' || kind === 'car' ? 4 : 2;
  const decorations = new Set<DetailKind>([
    'bank',
    'river',
    'lantern',
    'dock',
    'suitcase',
    'bags',
    'toy',
    'niche',
    'ends',
    'scraps',
    'leaves',
    'hardware',
    'paving',
    'wall',
    'crossing',
    'bump',
    'signal',
    'tree',
  ]);
  let visit: ReturnType<typeof dressingCells> | undefined;
  void Promise.all([fetch(gameAsset('dressing.json'), { signal }).then((r): Promise<Detail[]> => r.json()), frontage])
    .then(([items, sites]) => {
      if (signal.aborted) return;
      visit = dressingCells(items, (block) => {
        for (const item of block) {
          // The seated musician and his easel replace the loose guitar case.
          if (item[0] === 'busker' && item[1] === 69 && item[2] === 89) continue;
          // OSM crossing 3100609086 has no road markings. The landing stones
          // on either side of the bend belong to the graded paving mesh.
          if (item[0] === 'crossing' && item[1] === 117.95 && item[2] === 62.3) continue;
          // A second zebra on IJzerenwegstraat would put its tactile
          // landing inside the corner window. Keep the one by the N2 sign.
          if (
            item[0] === 'crossing' &&
            item[1] === kreatos.duplicateCrossing.x &&
            item[2] === kreatos.duplicateCrossing.z
          )
            continue;
          // The signed crossing follows the road grade in rectorPaint.
          if (item[0] === 'crossing' && item[1] === rectorZebra.x && item[2] === rectorZebra.z) continue;
          // Keep the prefabricated railings clear of the two sluice crossings.
          if (item[0] === 'bank' && item[1] > -104 && item[1] < -89 && item[2] > -724 && item[2] < -708) continue;
          // The two parapets replace loose sections of bank on the covered Dijle.
          if (item[0] === 'bank' && item[1] > -160 && item[1] < -132 && item[2] > -30 && item[2] < 7) continue;
          // Canal walls, ironwork and street doors are built into the Begijnhof model.
          if (
            item[1] > -395 &&
            item[1] < -177 &&
            item[2] > 808 &&
            item[2] < 974 &&
            (item[0] === 'wall' || (item[0] === 'bank' && item[2] < 912))
          )
            continue;
          if (['scraps', 'bags', 'suitcase'].includes(item[0])) continue;
          // Keep generic address plates off the customised brewery walls.
          if (item[0] === 'wall' && item[1] > -80 && item[1] < -26.9 && item[2] > -846.2 && item[2] < -806.2) continue;
          // The new threshold under the Doc's Bar canopy replaces this tuft.
          if (item[0] === 'paving' && item[1] === -847.6 && item[2] === -246.47) continue;
          // The loose slab and tuft at Janseniusstraat 10 intersect Nectar's inset doormat.
          if (item[0] === 'paving' && item[1] === -461.93 && item[2] === 502.74) continue;
          // The procedural market awning would otherwise cross the museum doorway.
          if (item[0] === 'wall' && Math.hypot(item[1] - museum.x, item[2] - museum.z) < 7.3) continue;
          if (item[0] === 'wall' && sites.hasDisplay(item[1], item[2])) continue;
          sound.add(item);
          activity.add(item);
          prints.add(item);
          const [type, a, b, yaw, seed] = item;
          const extra = (k: DetailKind, out: number) =>
            index.add(a, b, [k, a + out * Math.sin(yaw), b + out * Math.cos(yaw), yaw, seed]);
          const area = district(a, b);
          if (type === 'wall' && area === 'vaart' && seed % 7 === 0) continue;
          if (type === 'river' && seed % 19) continue;
          if (type === 'wall') {
            if (seed % 173 === 0) extra('niche', 0);
            if (area === 'kessel' && seed % 6 === 0) extra('toy', 0.43);
          }
          if (type === 'paving') {
            // The paving runs right up to the doors at Noordoever.
            // Keep the post and chain out of fitted shop entrances.
            if (
              area === 'vaart' &&
              seed % 11 === 0 &&
              !sites.hasDisplay(a - 0.28 * Math.sin(yaw), b - 0.28 * Math.cos(yaw))
            )
              extra('dock', -0.28);
            if (area === 'grote') {
              if (seed % 19 === 0) extra('lantern', -0.14);
              continue;
            }
          }
          if (type === 'wall') {
            if (seed % 3 === 0) extra('hardware', 0);
          }
          if (type === 'paving' && seed % 5 === 0) extra('leaves', 0);
          if (!decorations.has(item[0]) || (item[0] === 'tree' && item[4] % 7)) continue;
          index.add(item[1], item[2], item);
        }
      }, signal);
      lastX = Infinity;
    })
    .catch((e) => {
      if (!signal.aborted) console.warn('Street details unavailable', e);
    });
  const material = propMaterial(reach);
  const batches = new Map<string, THREE.InstancedMesh>();
  const parkedBikes: THREE.InstancedMesh[] = [];
  const matrix = new THREE.Matrix4(),
    tint = new THREE.Color();
  let day = -1,
    vacancies: number | undefined;
  let lastX = Infinity,
    lastZ = Infinity,
    lastRevision = -1;
  function update(x: number, z: number, revision: number, date = Math.floor(Date.now() / 86400000)) {
    if (date !== day || vacancies !== parking?.revision) {
      vacancies = parking?.revision;
      day = date;
      lastX = Infinity;
    }
    if ((x - lastX) ** 2 + (z - lastZ) ** 2 < 9 && revision === lastRevision) return;
    lastX = x;
    lastZ = z;
    lastRevision = revision;
    prints.update(x, z);
    const groups = new Map<string, (Site | Detail)[]>();
    for (const site of index.near(x, z, reach + 4)) {
      const [kind, px, pz, , seed] = site;
      const missing = parking?.mask(site as Site) ?? 0;
      if (missing && kind !== 'rack') continue;
      if (Math.hypot(px - x, pz - z) > (kind === 'scraps' || kind === 'ends' || kind === 'leaves' ? 24 : reach + 4))
        continue;
      if (kind === 'bags' && (day + 4) % 7 !== 2) continue;
      if (kind === 'scraps' && (seed + day) % 3 === 0) continue;
      const near = !decorations.has(kind as DetailKind) && Math.hypot(px - x, pz - z) < (compact ? 11 : 19);
      const key =
        (near ? 'close-' : '') +
        kind +
        ((seed + (kind === 'scraps' ? day : 0)) % variants(kind)) +
        (missing ? '-' + missing : '');
      const group = groups.get(key);
      if (group) group.push(site);
      else groups.set(key, [site]);
    }
    parkedBikes.length = 0;
    for (const batch of batches.values()) batch.visible = false;
    for (const [key, items] of groups) {
      let batch = batches.get(key);
      if (!batch || batch.instanceMatrix.count < items.length) {
        if (batch) {
          scene.remove(batch);
          batch.dispose();
        }
        const [kind, , , , seed] = items[0],
          variant = (seed + (kind === 'scraps' ? day : 0)) % variants(kind);
        const geometry =
          batch?.geometry ??
          (decorations.has(kind as DetailKind)
            ? streetDetail(kind as DetailKind, variant)
            : kind === 'rack'
              ? streetObject(kind, variant, key.startsWith('close-'), parking?.mask(items[0] as Site))
              : furniture(kind as Furniture, variant, key.startsWith('close-')));
        batch = new THREE.InstancedMesh(geometry, material, Math.max(8, items.length * 2));
        batch.name = 'Leuven ' + key;
        receiveStreetSun(batch, true);
        batches.set(key, batch);
        scene.add(batch);
      }
      batch.visible = true;
      batch.count = items.length;
      for (const [i, [kind, px, pz, yaw, seed]] of items.entries()) {
        if (kind === 'car' || kind === 'van') parkVehicle(matrix, kind, seed % variants(kind), px, pz, yaw, floor);
        else
          matrix
            .makeRotationY(yaw)
            .setPosition(px, kind === 'river' ? (waterLevel(px, pz) ?? -500) : floor(px, pz), pz);
        batch.setMatrixAt(i, matrix);
        batch.setColorAt(i, tint.setScalar(0.78 + (seed % 43) / 100));
      }
      batch.instanceMatrix.needsUpdate = true;
      batch.instanceColor!.needsUpdate = true;
      batch.computeBoundingSphere();
      const kind = items[0][0];
      if (key.startsWith('close-') && (kind === 'bike' || kind === 'rack' || kind === 'cargo' || kind === 'fallen'))
        parkedBikes.push(batch);
    }
    return parkedBikes;
  }
  return {
    prepare(x: number, z: number) {
      visit?.(x, z);
    },
    activity,
    sound,
    update,
    dispose() {
      for (const batch of batches.values()) {
        scene.remove(batch);
        batch.dispose();
        batch.geometry.dispose();
      }
      activity.dispose();
      prints.dispose();
      material.dispose();
    },
  };
}
