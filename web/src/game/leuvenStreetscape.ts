import { bruulLamps, bruulPoint, replacesBruulLamp } from '../../../shared/bruul.ts';
import { crownHomes, crownSide } from '../../../shared/philipsBend.ts';
import { esplanadeHomes, esplanadeTwo } from '../../../shared/esplanade.ts';
import { southHomes } from '../../../shared/philipsSouth.ts';
import { westEndWall, railPassage } from './hoegaard.ts';
import { cornerPair, shop84 } from '../../../shared/hoegaard.ts';
import { philipsHomes } from '../../../shared/philipsHomes.ts';
import { philipsFront } from './philipsFront.ts';
import { accessFront } from './vengerhofCourt.ts';
import { accessHomes, courtX, courtZ, accessLamps } from '../../../shared/vengerhofCourt.ts';
import { islandHouse, northBungalow } from './rondelaan.ts';
import { loopX, loopZ, loopLamps } from '../../../shared/rondelaanLoop.ts';
import { roseX, roseZ, roseLamps } from '../../../shared/rozenCourt.ts';
import { kx, kz, courtHouses, courtPosts } from '../../../shared/korbeekhof.ts';
import { courtFront, courtLamp } from './korbeekhof.ts';
import { kouterHomes } from './kouterstraat.ts';
import { kouter } from '../../../shared/kouterstraat.ts';
import { oudebaanCorner } from './rozenlaan.ts';
import { bendX, bendZ, bendHouses } from '../../../shared/oudebaanBend.ts';
import { bendFront } from './oudebaanBend.ts';
import { centreFrontages } from '../../../shared/korbeekHomes.ts';
import { centrePosts } from '../../../shared/korbeekCentre.ts';
import { villageFront, kerbLamp, overheadCables } from './korbeekCentre.ts';
import { easternFronts, streetFronts } from './oudebaanFronts.ts';
import { westernShops, cycleShop } from './oudebaanShops.ts';
import { spanishCrown } from './spaanseKroon.ts';
import { bierbeekSignals } from './bierbeekstraat.ts';
import { modelFile } from './pedestrian.ts';
import { margaretha, freedomTree, margarethaSeats, platformSeats } from '../../../shared/margarethaplein.ts';
import * as THREE from 'three';
import { college, type CivicFurnishing, type CorridorFrontage } from '../../../shared/streetDetails.ts';
import { churchApseBay, churchBay, collegeFront, regaFront, sanctaMaria, stationFront, tafelrondFront } from './leuvenLandmarks.ts';
import { bench, fonske, kotmadam, marketLamp, marketPump, planter, retainingWall, schoolHedge, treeGrate } from './leuvenMarketFurnishings.ts';
import { leuvenCorridorFabric } from './leuvenCorridorFabric.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { busOffice, hallLighting, departureBoard, martelarenmonument, stationHall, trainShed } from './martelarenplein.ts';
import { universityLibrary, carillon, totem, libraryLight } from './ladeuzeplein.ts';
import { fonskeSite } from '../../../shared/groteMarkt.ts';
import { fountain } from './fonske.ts';
import { leuvenPaving } from './leuvenPaving.ts';

type Floor = (x: number, z: number) => number;
type Point = [number, number];
const grateRows: Point[][] = [
  [[-52.66, 135.98], [-55.47, 141.07], [-58.27, 146.15], [-61.07, 151.25], [-63.88, 156.35]],
  [[-71.16, 164.29], [-73.81, 169.73], [-76.47, 175.17], [-79.12, 180.61], [-81.77, 186.04],
    [-84.43, 191.48], [-87.08, 196.92], [-89.73, 202.36], [-92.39, 207.8], [-95.05, 213.24],
    [-97.7, 218.68], [-100.35, 224.12], [-103.01, 229.54], [-105.66, 234.98], [-108.31, 240.42], [-110.97, 245.86]],
  [[-48.58, 161.79], [-50.96, 167.17], [-52.95, 171.68], [-54.94, 176.18], [-56.93, 180.69],
    [-58.92, 185.19], [-60.91, 189.7], [-62.9, 194.2], [-64.89, 198.71], [-66.88, 203.21],
    [-68.87, 207.73], [-70.86, 212.24], [-72.85, 216.74], [-76.81, 225.71], [-78.88, 230.39], [-80.86, 234.86],
    [-82.84, 239.35], [-84.81, 243.82], [-86.79, 248.3]],
];
const flowerLamps = [[-17.78, 50.48, 190], [-16.05, 45.4, 195], [19.93, 58.65, 237], [4.77, 53.72, 241]] as const;

export function addLeuvenStreetscape(scene: THREE.Scene, floor: Floor, frontage?: CorridorFrontage, furnishings: readonly CivicFurnishing[] = []) {
  const lamps: THREE.Vector3[] = [];
  if (!frontage) return { group: undefined, lamps, civic: [], casters: [], replacesLamp: () => false, update() {}, dispose() {} };
  const root = new THREE.Group();
  root.name = 'Leuven street furnishings';
  const architecture = new THREE.Group();
  architecture.name = 'Leuven civic façades';
  root.add(architecture);
  scene.add(root);
  const surface = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
  const fixtures = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: .065 });
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  const scenery = leuvenCorridorFabric(root, surface, floor, frontage);
  const paving = leuvenPaving(root, floor, surface);
  const geometries = new Set<THREE.BufferGeometry>();
  const items: { mesh: THREE.Mesh; heightAt: Point; lift: number }[] = [];
  const casters: THREE.Mesh[] = [];
  const turns = (['Rozenlaan', 'Rondelaan', 'Vengerstraat', 'Vengerhof', 'Philipslaan', 'Hoegaardsestraat', 'Spaanse-Burchtlaan', 'Esplanadelaan', 'Spaanse-Kroonlaan', 'Tiensesteenweg'] as const).map(name => oudebaanCorner(name, root, floor, casters, depth));
  const houses = [
    streetFronts(root, casters, depth, 'Philipslaan · southern corners', 1714, 1658, () => [shop84,...cornerPair].map(westEndWall)),
    streetFronts(root, casters, depth, 'Norbertijnerweg · underpass', 1690, 1684, () => [railPassage(floor)]),
    streetFronts(root, casters, depth, 'Philipslaan · Spaanse-Burchtlaan', 1781, 1624, () => southHomes.filter(h=>h.x<1855).map(philipsFront)),
    streetFronts(root, casters, depth, 'Philipslaan · terraces', 1921, 1557, () => southHomes.filter(h=>h.x>=1855).map(philipsFront)),
    streetFronts(root, casters, depth, 'Philipslaan · Esplanadelaan', 2017, 1514, () => esplanadeHomes.map(philipsFront)),
    streetFronts(root, casters, depth, 'Esplanadelaan · corner', 2017, 1514, () => [philipsFront(esplanadeTwo)]),
    streetFronts(root, casters, depth, 'Philipslaan · Spaanse-Kroonlaan', 2119, 1463, () => crownHomes.map(philipsFront)),
    streetFronts(root, casters, depth, 'Spaanse-Kroonlaan · corner', 2093, 1450, () => crownSide.map(philipsFront)),
    streetFronts(root, casters, depth, 'Philipslaan · villas', 2255, 1290, () => philipsHomes.map(philipsFront)),
    streetFronts(root, casters, depth, 'Oudebaan · Apotheek Spaanse Kroon', 1811, 1246, spanishCrown),
    streetFronts(root, casters, depth, 'Oudebaan · 300 and 308', 2430, 1475, westernShops),
    streetFronts(root, casters, depth, 'Oudebaan · 89', 3768, 2054, cycleShop),
    streetFronts(root, casters, depth, 'Oudebaan · Rozenlaan to the field', 4173, 2022, () => centreFrontages.filter(h => h.x < 4228).map(villageFront)),
    streetFronts(root, casters, depth, 'Oudebaan · Korbeek-Lo', 4290, 2012, () => centreFrontages.filter(h => h.x >= 4228).map(villageFront)),
    easternFronts(root, casters, depth),
    streetFronts(root, casters, depth, 'Vengerhof · homes', courtX, courtZ, () => accessHomes.map(accessFront)),
    streetFronts(root, casters, depth, 'Rondelaan · island', loopX, loopZ, () => [islandHouse(), northBungalow()]),
    streetFronts(root, casters, depth, 'Korbeekhof · courtyard', kx, kz + 26, () => courtHouses.map(courtFront)),
    streetFronts(root, casters, depth, 'Oudebaan · 70–78', bendX, bendZ, () => bendHouses.map(bendFront)),
    streetFronts(root, casters, depth, 'Kouterstraat · 31 and 33', kouter.x, kouter.z, kouterHomes),
  ];
  const crossings = bierbeekSignals(root, floor, fixtures, casters, depth);
  function place(
    name: string, geometry: THREE.BufferGeometry, x: number, z: number, bearing: number,
    parent = architecture, lift = 0, shadow = false,
  ) {
    geometries.add(geometry);
    const object = new THREE.Mesh(geometry, parent === architecture ? surface : fixtures);
    const angle = bearing * Math.PI / 180;
    const foot: Point = parent === architecture ? [x + .55 * Math.sin(angle), z - .55 * Math.cos(angle)] : [x, z];
    object.name = name;
    object.position.set(x, floor(...foot) + lift, z);
    object.rotation.y = Math.PI - angle;
    parent.add(object);
    items.push({ mesh: object, heightAt: foot, lift });
    if (shadow) {
      object.userData.depth = depth;
      casters.push(object);
    }
    return object;
  }

  const roadside = kerbLamp(true), concrete = kerbLamp(false);
  const poles = centrePosts.map(([x, z], i) =>
    place(i % 2 ? 'Oudebaan · pole' : 'Oudebaan · street lamp', i % 2 ? concrete : roadside, x, z, -3.4, root, 0, true));
  const cables = overheadCables(poles);
  root.add(cables.lines);
  const lantern = courtLamp();
  for (const [x, z] of accessLamps) place('Vengerhof · lantern', lantern, courtX + x, courtZ + z, 0, root, 0, true);
  for (const [x, z] of loopLamps) place('Rondelaan · lantern', lantern, loopX + x, loopZ + z, 0, root, 0, true);
  for (const [x, z] of roseLamps) place('Rozenlaan · lantern', lantern, roseX + x, roseZ + z, 0, root, 0, true);
  for (const [x, z] of courtPosts) place('Korbeekhof · lantern', lantern, kx + x, kz + z, 0, root, 0, true);
  const bay = churchBay();
  for (const [x, z, bearing] of [[54.79, 50.44, 214.23], [59.36, 53.57, 214.35],
    [63.9, 56.67, 214.49], [68.34, 59.71, 214.2]])
    place('Sint-Pieterskerk · choir lancets', bay, x, z, bearing);
  const apse = churchApseBay();
  for (const [x, z, bearing] of [[74.60, 65.28, 155.88], [79.32, 67.44, 185.18], [84.32, 65.85, 211.09],
    [87.28, 65.94, 153.10], [93.44, 60.68, 124.66], [96.15, 53.01, 99.62],
    [94.75, 44.94, 64.38], [89.46, 38.72, 34.74]])
    place('Sint-Pieterskerk · apse chapels', apse, x, z, bearing);

  const tafelrond = [
    place('Tafelrond · Grote Markt', tafelrondFront(26.45, true), 99.04, 91.14, 290.07),
    place('Tafelrond · Rector De Somerplein', tafelrondFront(14.20), 110.92, 81.2, 21),
  ];
  place('Heilige Drievuldigheidscollege', collegeFront(college.width), college.x, college.z, college.bearing, architecture, 0, true);
  place('Universiteitshal · Regavleugel', regaFront(25.64), -56.34, 190.41, 293.19);
  place('Sancta Maria', sanctaMaria(12.88), 292, 305.01, 16.74);
  // The station recipe and all its details use the same local axes.
  const station = (name: string, model: THREE.BufferGeometry) =>
    place(name, model, 1057.69, -169.61, 255.71, architecture, 0, true);
  station('Station Leuven · central pavilion', stationFront(22.32, 2, 3, true));
  for (const [x, depth, width, levels] of [
    [-34.94, 4.61, 14.5, 2], [-19.43, 6.61, 16.54, 1],
    [19.42, 6.58, 16.4, 1], [34.43, 4.4, 13.65, 2],
  ]) station('Station Leuven · wings', stationFront(width, levels, levels === 2 ? 3 : 4).translate(x, 0, -depth));
  const shed = station('Station Leuven · train shed', trainShed());
  place('De Lijn · Martelarenplein',busOffice(),1008.785,-209.285,165.52,architecture,0,true);
  const hall = station('Station Leuven · stationshal', stationHall());
  const hallLight=hallLighting();
  hall.material=hallLight;
  const board = departureBoard();
  hall.add(board, ...board.hands);
  place('Martelarenmonument', martelarenmonument(), 1010.74, -155.52, 180, root, 0, true);

  const flood = libraryLight();
  const library = [
    place('Universiteitsbibliotheek · Ladeuzeplein', universityLibrary(), 472.35, 185.81, 311, architecture, 0, true),
    place('Universiteitsbibliotheek · beiaard', carillon(), 493.5, 189, 311, architecture, 0, true),
  ];
  for (const mesh of library) mesh.material = flood;
  place('Totem · Ladeuzeplein', totem(), 411.64, 133.68, 293, root, 0, true);

  const statue = place('Fonske', fonske(), fonskeSite.x, fonskeSite.z, 124, root, .08, true);
  const jets = fountain(statue);
  const grate = treeGrate(), basketLamp = marketLamp();
  const commonFixtures = new Map<string, THREE.BufferGeometry>([
    ['Sint-Janspomp', marketPump()],
    ['Collegepomp', marketPump(true)],
    ['De Kotmadam', kotmadam()],
    ['De Gulden Fonteyne', marketPump(true)],
    ['Timber bench', bench()],
    ['Rust steel planter', planter()],
  ]);
  for (const seat of [...margarethaSeats, ...platformSeats])
    place('Margarethaplein · bench', commonFixtures.get('Timber bench')!, seat.x, seat.z, 180 - seat.yaw * 180 / Math.PI, root, 0, true);
  place('Margarethaplein · Vrijheidsboom', grate, freedomTree.x, freedomTree.z, 215.7, root, .041);
  for (const geometry of commonFixtures.values()) geometries.add(geometry);
  const walls = new Map<number, THREE.BufferGeometry>();
  const hedgeLength = furnishings.find(([name]) => name === 'Parijsstraat school hedge')?.[4];
  if (hedgeLength) {
    const hedge = schoolHedge(hedgeLength);
    commonFixtures.set('Parijsstraat school hedge', hedge);
    geometries.add(hedge);
  }
  for (const [name, x, z, bearing, width] of furnishings) {
    let model = commonFixtures.get(name);
    if (name === 'Capped brick wall') {
      model = walls.get(width);
      if (!model) walls.set(width, model = retainingWall(width));
    }
    if (model) place(name, model, x, z, bearing, root, 0, true);
  }
  for (const row of grateRows) for (const [x, z] of row)
    place('Oude Markt · tree grate', grate, x, z, 294, root, .025);
  for (const [x, z, bearing] of flowerLamps)
    place('Grote Markt · lamp and flower baskets', basketLamp, x, z, bearing, root, 0, true);

  const shelter = new THREE.Group();
  shelter.name = 'Margarethaplein';
  shelter.position.set(margaretha.x, floor(margaretha.x, margaretha.z), margaretha.z);
  shelter.rotation.y = margaretha.yaw;
  root.add(shelter);
  const canopy = new THREE.MeshStandardMaterial({
    vertexColors: true, transparent: true, opacity: .31, roughness: .19, side: THREE.DoubleSide, depthWrite: false,
  });
  const steel = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .32, roughness: .39 });
  let requested = false, disposed = false;
  async function loadShelter() {
    requested = true;
    const asset = await modelFile('Margarethaplein');
    if (disposed) return;
    const parts = asset.scene.clone();
    parts.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.material = o.name === 'Windscherm' ? canopy : o.name === 'Luifel' ? steel : fixtures;
      if (o.material !== canopy) {
        o.userData.depth = depth;
        casters.push(o);
      }
    });
    receiveStreetSun(parts);
    shelter.add(parts);
    shelter.updateMatrixWorld(true);
  }
  receiveStreetSun(root);
  let previousRevision = -1;
  return {
    group: root, lamps, casters, board, tafelrond, library, shed, civic: [tafelrond[0], library[0], statue],
    replacesLamp: (x: number, z: number) => replacesBruulLamp(x, z) || flowerLamps.some(([px, pz]) => Math.hypot(x - px, z - pz) < .35),
    update(x: number, z: number, revision: number) {
      scenery.update(x, z, revision);
      for (const turn of turns) turn.update(x, z);
      for (const row of houses) row.update(x, z);
      crossings.update(x, z, revision);
      jets.update(x, z);
      shelter.visible = Math.hypot(x - margaretha.x, z - margaretha.z) < 165;
      if (shelter.visible && !requested) void loadShelter().catch(e => console.warn('Margarethaplein unavailable', e));
      if (revision === previousRevision) return;
      previousRevision = revision;
      paving.regrade();
      shelter.position.y = floor(margaretha.x, margaretha.z);
      for (const { mesh, heightAt, lift } of items) mesh.position.y = floor(...heightAt) + lift;
      lamps.length = 0;
      cables.regrade();
      for (const [i, pole] of poles.entries()) {
        if (i % 2 === 0) lamps.push(pole.position.clone().add(new THREE.Vector3(-.1, 7.05, -1.68)));
      }
      for (const [u, v] of accessLamps) lamps.push(new THREE.Vector3(courtX + u, floor(courtX + u, courtZ + v) + 4.3, courtZ + v));
      for (const [u, v] of loopLamps) lamps.push(new THREE.Vector3(loopX + u, floor(loopX + u, loopZ + v) + 4.3, loopZ + v));
      for (const [u, v] of roseLamps) lamps.push(new THREE.Vector3(roseX + u, floor(roseX + u, roseZ + v) + 4.3, roseZ + v));
      for (const [u, v] of courtPosts) lamps.push(new THREE.Vector3(kx + u, floor(kx + u, kz + v) + 4.3, kz + v));
      for (const [u, d] of bruulLamps) {
        const p = bruulPoint(u - .562, d);
        lamps.push(new THREE.Vector3(p.x, floor(p.x, p.z) + 3.97, p.z));
      }
      for (const [px, pz, bearing] of flowerLamps) {
        const a = bearing * Math.PI / 180;
        lamps.push(new THREE.Vector3(px - 1.14 * Math.cos(a), floor(px, pz) + 3.34, pz - 1.14 * Math.sin(a)));
      }
    },
    dispose() {
      disposed = true;
      cables.lines.geometry.dispose();
      cables.lines.material.dispose();
      canopy.dispose();
      steel.dispose();
      for (const turn of turns) turn.dispose();
      for (const row of houses) row.dispose();
      crossings.dispose();
      jets.dispose();
      scenery.dispose();
      paving.dispose();
      hallLight.dispose();
      flood.dispose();
      board.dispose();
      root.removeFromParent();
      for (const geometry of geometries) geometry.dispose();
      surface.dispose();
      fixtures.dispose();
      depth.dispose();
    },
  };
}
