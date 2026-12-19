import { signSheet } from './signSheet.ts';
import { streetInstances, type Stamp } from './streetInstances.ts';
import { trafficSign } from './bierbeekstraat.ts';
import { rectorSeats, rectorSigns, rectorShelter } from '../../../shared/rector.ts';
import { platformBench, rectorCanopy } from './rectorShelter.ts';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shelterBack, type Poster, type Shelter, type StreetLayouts } from '../../../shared/streetDetails.ts';
import type { contactShadows } from './contact.ts';
import { streetModel } from './streetModel.ts';
import { bikeShelters, campusCrossings, campusSigns, clinicRoof, dropOff } from '../../../shared/gasthuisberg.ts';
import { bikeParking, bollard, fitCrossing, raisedCrossing, signFaces, wayfinder } from './campusDetails.ts';
import { crossingReturn } from '../engine/roadReturn.ts';
import { filterSlats } from './slats.ts';
import { clinicShelter } from './clinicShelter.ts';
import { streetPoster, binPrint, stopPrint, campusPrint, clinicPrint } from './streetPrint.ts';
import { beausiJoinery, beausiDisplay, beausiFasciaPrint } from './beausi.ts';
import { gameAsset } from './assets.ts';
import { receiveStreetSun } from './streetLighting.ts';

const rad = Math.PI / 180;
const steel = '#48545b',
  rim = '#242b30',
  alloy = '#899296';

function face(vertices: number[], indices: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function municipalBin() {
  const m = streetModel();
  // Folded enamel panels wrap around a recessed liner. Leave daylight
  // between the lip and the two uprights carrying the rolled rain hood.
  const corners = [
    [-0.16, 0.21],
    [0.16, 0.21],
    [0.235, 0.135],
    [0.235, -0.135],
    [0.16, -0.21],
    [-0.16, -0.21],
    [-0.235, -0.135],
    [-0.235, 0.135],
  ];
  m.box(0, 0.041, 0, 0.39, 0.082, 0.35, rim);
  m.box(0, 0.82, 0, 0.42, 0.04, 0.37, '#192024');
  for (let i = 0; i < corners.length; i++) {
    const [x, z] = corners[i],
      [u, v] = corners[(i + 1) % corners.length];
    m.paint(
      face(
        [x * 0.98, 0.055, z * 0.98, u * 0.98, 0.055, v * 0.98, u, 0.959, v, x, 0.959, z],
        [0, 1, 2, 0, 2, 3],
      ),
      i === 1 || i === 5 ? '#1c2023' : '#758690',
    );
    m.rod([x, 0.96, z], [u, 0.96, v], 0.009, rim);
  }
  for (const x of [-0.178, 0.178]) m.box(x, 1.035, 0, 0.043, 0.19, 0.108, rim);
  const roof: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 6 - 1,
      y = 1.197 - 0.068 * t * t;
    roof.push(-0.248, y, 0.233 * t, 0.248, y, 0.233 * t);
    if (i) {
      const j = i * 2;
      indices.push(j - 2, j, j - 1, j, j + 1, j - 1);
    }
  }
  m.paint(face(roof, indices), '#313b42');
  for (const x of [-0.248, 0.248])
    for (let i = 0; i < 12; i++) {
      const a = i / 6 - 1,
        b = (i + 1) / 6 - 1;
      m.rod([x, 1.197 - 0.068 * a * a, 0.233 * a], [x, 1.197 - 0.068 * b * b, 0.233 * b], 0.005, steel, 4);
    }
  // Tone-on-tone Leuven diamonds on the broad door, plus its barrel lock.
  for (const [x, y] of [
    [-0.092, 0.24],
    [0.055, 0.24],
    [-0.018, 0.12],
  ]) {
    m.paint(
      face(
        [x - 0.071, y, 0.214, x, y + 0.106, 0.214, x + 0.071, y, 0.214, x, y - 0.106, 0.214],
        [0, 2, 1, 0, 3, 2],
      ),
      '#929fa7',
    );
  }
  m.rod([-0.121, 0.882, 0.206], [-0.121, 0.882, 0.22], 0.018, rim, 10);
  return m.finish();
}

function pole() {
  const m = streetModel();
  m.disk(0, 0.043, 0, 0.07, 0.08, 0.086, steel);
  m.disk(0, 1.19, 0, 0.038, 0.045, 2.34, '#f2ba21');
  m.box(0, 2.54, 0, 0.53, 0.49, 0.038, '#edbb22');
  m.box(0, 1.48, 0, 0.257, 0.41, 0.068, alloy);
  m.box(0, 1.48, 0.036, 0.231, 0.378, 0.006, '#e1e3d3');
  for (let i = 0; i < 8; i++) m.box(0, 1.61 - i * 0.035, 0.04, 0.188, 0.004, 0.002, '#8e9894');
  return m.finish();
}

function board(timber: boolean) {
  const m = streetModel();
  for (const x of [-0.44, 0.44]) m.box(x, 0.97, 0, 0.073, 1.94, 0.09, timber ? '#71543b' : steel);
  m.box(0, 1.252, 0, 1.16, 1.74, 0.092, timber ? '#846748' : rim);
  m.box(0, 2.127, 0, 1.21, 0.04, 0.14, timber ? '#644632' : alloy);
  return m.finish();
}

function pairOfPrints(width: number, height: number, y: number, offset: number) {
  const front = new THREE.PlaneGeometry(width, height).translate(0, y, offset);
  const back = new THREE.PlaneGeometry(width, height).rotateY(Math.PI).translate(0, y, -offset);
  const sheet = mergeGeometries([front, back])!;
  front.dispose();
  back.dispose();
  return sheet;
}

function shrub() {
  // Radiating leafy branch sprays, with shorter branches on the outside
  // and a crown above. The existing tree artwork has a transparent cutout.
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 29; i++) {
    const ring = i < 14 ? 0 : i < 24 ? 1 : 2;
    const a = i * 2.39996,
      h = [0.52, 0.68, 0.78][ring] * (0.89 + 0.13 * Math.sin(i * 37));
    const g = new THREE.PlaneGeometry(h * 0.83, h);
    g.translate(0, h / 2, 0)
      .rotateX([0.96, 0.68, 0.29][ring])
      .translate(0, 0.018, 0.046)
      .rotateY(a);
    parts.push(g);
  }
  const leaves = mergeGeometries(parts)!;
  parts.forEach((g) => g.dispose());
  return leaves;
}

function shelter(s: Shelter) {
  const [ox, oz] = s.supports[0];
  const m = streetModel();
  const edge = s.outline.map(([x, z]) => new THREE.Vector2(x - ox, z - oz));
  // Shallow bowed glass follows the surveyed canopy perimeter.
  const h = (x: number, z: number) => 2.62 + 0.055 * Math.cos(x * 0.23 + z * 0.18);
  const vertices = edge.flatMap((p) => [p.x, h(p.x, p.y), p.y]);
  const roof = face(vertices, THREE.ShapeUtils.triangulateShape(edge, []).flat());
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i],
      b = edge[(i + 1) % edge.length];
    m.rod([a.x, h(a.x, a.y), a.y], [b.x, h(b.x, b.y), b.y], 0.034, alloy);
  }
  for (const [px, pz] of s.supports) {
    const x = px - ox,
      z = pz - oz;
    const nearest = [...edge].sort((a, b) => Math.hypot(a.x - x, a.y - z) - Math.hypot(b.x - x, b.y - z))[0];
    m.rod([x, 2.38, z], [nearest.x, h(nearest.x, nearest.y), nearest.y], 0.034, alloy);
  }
  // The smaller shelters have tape between their uprights.
  if (s.way !== rectorShelter) for (let i = 1; i < s.supports.length; i++) {
    const [ax, az] = s.supports[i - 1], [bx, bz] = s.supports[i];
    const n = Math.ceil(Math.hypot(ax - bx, az - bz) * 7);
    for (const side of [-1, 1]) {
      function edge(t: number): [number, number, number] {
        return [ax - ox + (bx - ax) * t + side * .054,
          1.45 + side * .47 * (2 * t - 1) - .16 * Math.sin(t * Math.PI),
          az - oz + (bz - az) * t + side * .045];
      }
      for (let k = 0; k < n; k++) {
        const a = edge(k / n), b = edge((k + 1) / n);
        m.paint(face([...a, ...b, b[0], b[1] + .103, b[2], a[0], a[1] + .103, a[2]], [0,1,2,0,2,3]),
          k % 3 ? '#e5b441' : '#261e19');
      }
    }
  }
  let back = s.way === rectorShelter ? rectorCanopy(m, s, h) : undefined;
  if (s.bench) {
    const b = s.bench,
      yaw = (180 - b.facing) * rad;
    for (const [y, z, w, depth] of [
      [0.47, 0, b.width, 0.35],
      [0.76, -0.15, b.width, 0.045],
    ]) {
      const g = new THREE.BoxGeometry(w, y > 0.6 ? 0.14 : 0.05, depth);
      m.paint(
        g
          .translate(0, y, z)
          .rotateY(yaw)
          .translate(b.x - ox, 0, b.z - oz),
        '#90836c',
      );
    }
    for (const u of [-0.34, 0.34])
      m.disk(
        b.x - ox + u * b.width * Math.cos(yaw),
        0.22,
        b.z - oz - u * b.width * Math.sin(yaw),
        0.038,
        0.052,
        0.44,
        steel,
      );
    const [[ax, az], [bx, bz]] = s.supports;
    // Two narrow ceramic bands mark the glass between the back stanchions.
    for (const height of [1.01, 1.09])
      m.rod([ax - ox, height, az - oz], [bx - ox, height, bz - oz], 0.009, '#b7c3bb', 5);
    const { bottom, top } = shelterBack;
    back = face(
      [ax - ox, bottom, az - oz, bx - ox, bottom, bz - oz, bx - ox, top, bz - oz, ax - ox, top, az - oz],
      [0, 1, 2, 0, 2, 3],
    );
  }
  const glass = back ? mergeGeometries([roof, back])! : roof;
  if (back) {
    roof.dispose();
    back.dispose();
  }
  return { frame: m.finish(), glass };
}

export function addStreetDetails(
  scene: THREE.Scene,
  floor: (x: number, z: number) => number,
  { details: layout, terraces: market }: StreetLayouts,
) {
  const group = new THREE.Group();
  group.name = 'Leuven street details';
  scene.add(group);
  const batches: { mesh: THREE.InstancedMesh; place: (x: number, z: number) => void; solid: boolean }[] = [];
  const roots: Stamp[] = [], localRoots: Stamp[] = [];
  const casters: THREE.Mesh[] = [];
  let buildCampus: (() => void) | undefined;
  const crossings: ((revision: number) => void)[] = [];
  const clinicLights: { x: number; z: number }[] = [];
  const solidMeshes: THREE.Mesh[] = [];
  const firstTurn: THREE.InstancedMesh[] = [];
  const campusTurn: THREE.InstancedMesh[] = [];
  const materials: THREE.MeshStandardMaterial[] = [];
  let lastX = Infinity,
    lastZ = Infinity,
    lastRevision = -1;
  if (layout || market) {
    function material(options: THREE.MeshStandardMaterialParameters) {
      const m = new THREE.MeshStandardMaterial(options);
      materials.push(m);
      return m;
    }
    const finish = material({ vertexColors: true, roughness: 0.74, metalness: 0.16, side: THREE.DoubleSide });
    function batch(
      name: string,
      g: THREE.BufferGeometry,
      m: THREE.MeshStandardMaterial,
      stamps: Stamp[],
      solid = true,
      roofAnchor?: [number, number],
    ) {
      if (!stamps.length) {
        g.dispose();
        return;
      }
      const mesh = new THREE.InstancedMesh(g, m, stamps.length);
      mesh.name = name;
      mesh.castShadow = solid && !m.transparent;
      mesh.count = 0;
      mesh.visible = false;
      batches.push({ mesh, place: streetInstances(mesh, stamps, floor, roofAnchor), solid });
      group.add(mesh);
      return mesh;
    }
    // The first station and Tiensestraat turns expose these materials
    // just outside the original view. Keep the actual instance layouts.
    function turnBatch(...args: Parameters<typeof batch>) {
      const mesh = batch(...args);
      if (mesh) firstTurn.push(mesh);
    }
    const bins: Stamp[] = [...(layout?.bins ?? []), ...(market?.baskets ?? [])].map(([x, z, id]) => [
      x,
      z,
      ((id % 12) * Math.PI) / 6,
    ]);
    turnBatch('Municipal bin', municipalBin(), finish, bins);
    const stripe = new THREE.PlaneGeometry(0.099, 0.89).rotateY(Math.PI / 4).translate(0.199, 0.507, 0.174);
    turnBatch('Bin lettering', stripe, material({ map: binPrint() }), bins, false);
    if (layout) {
      const signs: Stamp[] = rectorSigns.map(([x, z, yaw]) => [x, z, yaw]);
      const post = streetModel();
      post.disk(0, 1.28, 0, 0.038, 0.045, 2.56, alloy);
      post.box(0, 2.31, 0.056, 0.68, 0.68, 0.03, steel);
      batch('Rector crossing posts', post.finish(), finish, signs);
      const sign = trafficSign('zebra');
      materials.push(sign.material);
      turnBatch('Rector crossing signs', sign.geometry.translate(0, 2.31, 0.073), sign.material, signs, false);
      const paper = (map: THREE.Texture) => material({ map, roughness: 0.89 });
      batch(
        'De Lijn pole',
        pole(),
        finish,
        layout.stops.map((s) => [s.x, s.z, -s.bearing * rad]),
      );
      for (const s of layout.stops)
        batch(
          'Halte ' + s.id,
          pairOfPrints(0.51, 0.468, 2.54, 0.021),
          paper(stopPrint(s)),
          [[s.x, s.z, -s.bearing * rad]],
          false,
        );
      const frames = { metal: [] as Stamp[], timber: [] as Stamp[], wall: [] as Stamp[] };
      const prints = new Map<Poster, Stamp[]>();
      for (const b of layout.boards) {
        const stamp: Stamp = [b.x, b.z, (180 - b.facing) * rad];
        frames[b.mount ?? (b.poster === 'barboek' ? 'timber' : 'metal')].push(stamp);
        const copies = prints.get(b.poster) ?? [];
        copies.push(stamp);
        prints.set(b.poster, copies);
      }
      batch('Metal poster boards', board(false), finish, frames.metal);
      batch('Timber poster boards', board(true), finish, frames.timber);
      const wallFrame = streetModel();
      wallFrame.box(0, 1.254, 0, 1.14, 1.68, 0.092, rim);
      for (const x of [-.43, .43]) {
        for (const y of [.53, 1.98]) wallFrame.box(x, y, -.12, .09, .11, .19, rim);
      }
      batch('Wall poster frames', wallFrame.finish(), finish, frames.wall);
      for (const [poster, stamps] of prints) {
        batch('Affiche ' + poster, pairOfPrints(1.075, 1.612, 1.254, 0.049),
          paper(streetPoster(poster)), stamps, false);
      }
      if (layout.beausi) {
        const { x, z, facing } = layout.beausi;
        const pos: Stamp[] = [[x, z, (180 - facing) * rad]];
        batch('BEAUSI shopfront', beausiJoinery(),
          material({ vertexColors: true, roughness: .59, metalness: .08, emissive: '#102419' }), pos);
        const interior = new THREE.TextureLoader().load(gameAsset('materials/beausi-atelier.webp'));
        interior.colorSpace = THREE.SRGBColorSpace;
        batch('BEAUSI atelier', new THREE.PlaneGeometry(2.94, 1.84).translate(-.55, 1.44, .116),
          material({ map: interior, emissiveMap: interior, emissive: '#ffffff', emissiveIntensity: .65 }), pos, false);
        batch('BEAUSI jewellery', beausiDisplay(),
          material({ vertexColors: true, roughness: .36, metalness: .18, emissive: '#382a1c' }), pos);
        const lettering = beausiFasciaPrint();
        batch('BEAUSI gilded lettering', new THREE.PlaneGeometry(1.95, .60).translate(0, 2.81, .474),
          material({ map: lettering, alphaTest: .35, emissiveMap: lettering, emissive: '#ffffff', emissiveIntensity: .46 }), pos, false);
        batch('BEAUSI plate glass', new THREE.PlaneGeometry(2.92, 1.80).translate(-.55, 1.44, .62),
          material({ color: '#b5c8c0', transparent: true, opacity: .09, roughness: .12, depthWrite: false }), pos, false);
      }
      const glazing = material({
        color: '#a9c7c7',
        transparent: true,
        opacity: 0.33,
        roughness: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const clinic = clinicShelter();
      const platform: Stamp[] = [[clinicRoof.x, clinicRoof.z, clinicRoof.yaw]];
      const fascia = material({ vertexColors: true, roughness: .74, metalness: .16, side: THREE.DoubleSide });
      filterSlats(fascia, 'timber');
      batch('Gasthuisberg platform', clinic.frame, fascia, platform);
      batch('Gasthuisberg windscreen', clinic.glass, glazing, platform);
      batch('Gasthuisberg ceiling lights', clinic.strips,
        material({ vertexColors: true, emissive: '#ffefd0', emissiveIntensity: 1.85 }), platform, false);
      clinicLights.push(...clinic.lights);
      // Keep campus-only canvas drawing and mesh generation away from
      // the initial frame in the centre. Reuse these batches on return.
      buildCampus = () => {
        const signs = campusPrint();
        const lettering = material({ map: signs, roughness: .69 });
        batch('Campus wayfinders', wayfinder(), finish, campusSigns.map(s => [s.x, s.z, s.yaw]));
        campusSigns.forEach(({ x, z, yaw, name }, i) => {
          const board = batch('Campus ' + name, signFaces(i), lettering, [[x, z, yaw]], false)!;
          campusTurn.push(board);
          // All four boards share this finish. The campus is built
          // after the normal pass that applies the street lighting.
          if (i === 0) {
            receiveStreetSun(board);
            signSheet(lettering);
          }
        });
        batch('Spoed drop-off', bollard(), finish, dropOff.map(p => [p.x, p.z, 0]));
        const paint = material({ vertexColors: true, roughness: .74, metalness: .16, side: THREE.DoubleSide });
        for (const at of campusCrossings) {
          const mesh = batch('Gasthuisberg crossing', raisedCrossing(at), paint, [[at.x, at.z, at.yaw]], false)!;
          if (at === campusCrossings[0]) {
            receiveStreetSun(mesh);
            crossingReturn(paint);
          }
          campusTurn.push(mesh);
          crossings.push(fitCrossing(mesh, at, floor));
        }
        bikeShelters.forEach(({ x, z, yaw }, i) => {
          batch('Fietsenparking ' + (i ? 'West' : 'Oost'), bikeParking(!!i), finish, [[x, z, yaw]]);
        });
      };
      const boards = mergeGeometries(clinic.boards)!;
      for (const board of clinic.boards) board.dispose();
      const platformSign = clinicPrint();
      batch('Gasthuisberg line 11', boards,
        material({ map: platformSign, emissiveMap: platformSign, emissive: '#ffffff', emissiveIntensity: .56 }), platform, false);
      for (const s of layout.shelters) {
        const model = shelter(s),
          [x, z] = s.supports[0];
        if (s.way === rectorShelter) {
          batch('Platform A · benches', platformBench(), finish, rectorSeats.map(({x,z,yaw})=>[x,z,yaw]));
        }
        batch('Shelter ' + s.way, model.frame, finish, [[x, z, 0]]);
        turnBatch('Shelter glazing ' + s.way, model.glass, glazing, [[x, z, 0]], !!s.bench || s.way === rectorShelter);
        // A unit column stretches between each footing and the common roof level.
        const post = streetModel();
        post.disk(0, 0.5, 0, 0.047, 0.061, 1, alloy);
        batch('Shelter supports ' + s.way, post.finish(), finish, s.supports.map(([x, z]) => [x, z, 0]), true, s.supports[0]);
      }
      for (const [x, z, scale] of layout.shrubs) roots.push([x, z, 0, scale]);
      const spray = new THREE.TextureLoader().load(gameAsset('materials/leaf-spray.webp'));
      spray.colorSpace = THREE.SRGBColorSpace;
      turnBatch(
        'Shrub planting',
        shrub(),
        material({ map: spray, color: '#e5e9c2', alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.96 }),
        layout.shrubs.map(([x, z, scale, soil]): Stamp => [x, z, (x + z) * 1.47, scale, soil]),
        false,
      );
    }
    receiveStreetSun(group);
  }
  return {
    solidMeshes,
    casters,
    clinicLights,
    campusTurn: () => campusTurn.filter(mesh => mesh.visible),
    turnMeshes: () => firstTurn.filter(mesh => mesh.visible),
    shadePlants(contacts: ReturnType<typeof contactShadows>) {
      for (const [x, z, , scale = 1, y = 0] of localRoots)
        contacts.add(x, y, z, 0, true, 2.45, scale * 2.55, scale * 2.55);
    },
    update(x: number, z: number, heightRevision: number) {
      if (Math.hypot(x - lastX, z - lastZ) < 7 && heightRevision === lastRevision) return;
      lastX = x;
      lastZ = z;
      lastRevision = heightRevision;
      localRoots.length = 0;
      for (const [px, pz, yaw, size] of roots) {
        if ((px - x) ** 2 + (pz - z) ** 2 < 27 ** 2) localRoots.push([px, pz, yaw, size, floor(px, pz)]);
      }
      if (buildCampus && x < -1430 && x > -2410 && z > -130 && z < 530) {
        buildCampus();
        buildCampus = undefined;
      }
      solidMeshes.length = 0;
      casters.length = 0;
      for (const { mesh, place, solid } of batches) {
        place(x, z);
        if (mesh.visible && solid) {
          solidMeshes.push(mesh);
          if (mesh.castShadow) casters.push(mesh);
        }
      }
      for (const fit of crossings) fit(heightRevision);
    },
    dispose() {
      group.removeFromParent();
      for (const { mesh } of batches) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      for (const m of materials) {
        m.map?.dispose();
        m.dispose();
      }
    },
  };
}
