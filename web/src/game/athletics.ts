import { abbeySites, pondSites, abbeyTower, abbeyView } from '../../../shared/parkabdij.ts';
import { sluiceSites } from '../../../shared/sluispark.ts';
import { engelsPoint, engelsAngle } from '../../../shared/engelsPlein.ts';
import { provinceSites, tower } from '../../../shared/provincieplein.ts';
import { entrance as eastStation } from '../../../shared/benedenplein.ts';
import { eastRow } from '../../../shared/ladeuzeRoof.ts';
import { roofClearance } from './roofClearance.ts';
import { hooverSites, fountainCentre } from '../../../shared/hooverplein.ts';
import { schoolSites } from '../../../shared/hogeschoolplein.ts';
import { lakenhal } from '../../../shared/lakenhal.ts';
import { limestoneMaterial } from './limestone.ts';
import { jacob } from '../../../shared/jacobsplein.ts';
import { bruul, bruulSites } from '../../../shared/bruul.ts';
import { brusselsestraatRails, dijleRails, sluiceRails } from '../../../shared/dijle.ts';
import { rugby, rugbyGoals, tennis, southernClay } from '../../../shared/southernGrounds.ts';
import { kapel, riversidePadel, chapelDetails } from '../../../shared/kapel.ts';
import { denayer, denayerDetails } from '../../../shared/denayer.ts';
import { hall, hallDetails, hallPark } from '../../../shared/indoor.ts';
import { hertogGate, hertogSites } from '../../../shared/hertogstraat.ts';
import { hart, hartSites, hartPadel } from '../../../shared/heiligHart.ts';
import { stadiumGoals, stadiumSites, pitchPoint } from '../../../shared/boudewijn.ts';
import { parkSites, skate } from '../../../shared/sportpleinpark.ts';
import { driveSites } from '../../../shared/sportpleinpad.ts';
import { fieldSites } from '../../../shared/arenaField.ts';
import * as T from 'three';
import { arenaSeats, grandstand } from '../../../shared/arenaStand.ts';
import { arena } from '../../../shared/roelants.ts';
import { oval, sportkotGoals } from '../../../shared/sportkot.ts';
import { campusDetails, campusPoint } from '../../../shared/sportcampus.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';

interface Placement {
  name: string;
  x: number;
  z: number;
  y?: number;
  rotation: number;
  stretch?: number;
  rise?: number;
  drop?: number;
}

export function athletics(scene: T.Scene, floor: (x: number, z: number) => number, changed: () => void) {
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: T.DoubleSide });
  const limestone = limestoneMaterial();
  const cladding = limestoneMaterial(true);
  const glass = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.19,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
    side: T.DoubleSide,
  });
  let disposed = false;
  let abbeyDetails: ((x: number, z: number) => number) | undefined;
  let eastDetails: ((x: number, z: number) => number) | undefined;

  function group(
    file: string,
    label: string,
    center: { x: number; z: number },
    radius: number,
    sites: () => Placement[],
  ) {
    const root = new T.Group();
    root.name = label;
    const meshes: T.InstancedMesh[] = [];
    const casters: T.InstancedMesh[] = [];
    let loading = false,
      retry = 0;

    async function load() {
      loading = true;
      try {
        const { scene: kit } = await modelFile(file);
        if (disposed) return;
        const parts = new Map<T.Mesh, Placement[]>();
        for (const site of sites()) {
          const source = kit.getObjectByName(site.name);
          if (!(source instanceof T.Mesh)) throw Error('Missing ' + site.name);
          const list = parts.get(source) ?? [];
          list.push(site);
          parts.set(source, list);
        }
        for (const [source, items] of parts) {
          const stone = source.name === 'Parkabdij' || source.name === 'SintJacob' || source.name === 'Lakenhal';
          const finish = source.name === 'Glas' ? glass : source.name === 'Provinciehuis' ? cladding : stone ? limestone : material;
          const mesh = new T.InstancedMesh(source.geometry, finish, items.length);
          mesh.name = source.name;
          for (const [i, g] of items.entries()) {
            const matrix = new T.Matrix4().makeRotationY(g.rotation);
            if (g.stretch) matrix.scale(new T.Vector3(g.stretch, 1, 1));
            // Shear the local two-metre span while keeping the posts plumb.
            if (g.rise) matrix.elements[1] = g.rise / 2;
            matrix.setPosition(g.x, g.y ?? floor(g.x, g.z) - (g.drop ?? 0), g.z);
            mesh.setMatrixAt(i, matrix);
            if (source.name === 'LadeuzeDaken' || source.name === 'Parkabdij') {
              const roof = roofClearance();
              roof.add(source.geometry, matrix);
              if (source.name === 'Parkabdij') abbeyDetails = roof.finish();
              else eastDetails = roof.finish();
            }
          }
          root.add(mesh);
          meshes.push(mesh);
          if (mesh.material !== glass) casters.push(mesh);
        }
        receiveStreetSun(root);
        scene.add(root);
        changed();
      } catch (error) {
        retry = performance.now() + 15000;
        if (!disposed) console.warn(file + ' unavailable', error);
      } finally {
        loading = false;
      }
    }
    return {
      update(x: number, z: number) {
        root.visible = Math.hypot(x - center.x, z - center.z) < radius;
        if (root.visible && !root.parent && !loading && performance.now() > retry) void load();
      },
      get casters() {
        return root.visible && root.parent ? casters : [];
      },
      dispose() {
        root.removeFromParent();
        for (const mesh of meshes) mesh.dispose();
      },
    };
  }
  const pitch = group('Sportkot', 'Sportcampus Arenberg', oval, 380, () =>
    sportkotGoals.map((g) => ({ ...g, rotation: -g.angle })),
  );
  const entrance = group('Sportcampus', 'Gymnasium drive', campusPoint(0, 55), 300, () => campusDetails);
  const stand = group('Roelants', 'Atletiekarena Gaston Roelants', grandstand, 420, arenaSeats);
  const field = group('Atletiekveld', 'Kessel-Lo infield', arena, 380, () => fieldSites);
  const drive = group('Sportpleinpad', 'Diestsesteenweg arrival', driveSites[1], 270, () => driveSites);
  const park = group('Sportpleinpark', 'Skatepark Kessel-Lo', skate, 275, () => parkSites);
  const stadium = group('Boudewijn', 'Désiré Mellaertspad', pitchPoint(103, 0), 370, () => stadiumSites);
  const goals = group('Sportkot', 'Boudewijnstadion', pitchPoint(103, 32), 370, () =>
    stadiumGoals.map((g) => ({ ...g, rotation: -g.angle })),
  );
  const school = group('HeiligHart', 'Heilig Hartinstituut', hart, 330, () => hartSites);
  const padel = group('Sportpleinpark', 'Heverlee padel', hart, 330, () => hartPadel);
  const hertog = group('Hertogstraat', 'Hertogstraat school gate', hertogGate, 210, () => hertogSites);
  const indoor = group('Indoor', 'Indoor Atletiekhal en Arena', hall, 365, () => hallDetails);
  const clay = group('Sportpleinpark', 'Tennis Sportkot', hall, 305, () => hallPark);
  const sports = group('DeNayer', 'Sporthal De Nayer', denayer, 355, () => denayerDetails);
  const chapel = group('Kapel', 'Kapel bij de piste', kapel, 335, () => chapelDetails);
  const riverside = group('Sportpleinpark', 'Padel aan de Dijle', kapel, 335, () => riversidePadel);
  const posts = group('Rugby', 'Rugbyveld Sportkot', rugby, 350, () => rugbyGoals);
  const courts = group('Sportpleinpark', 'Tennis Sportkot', tennis, 350, () => southernClay);
  const bridges = group('Dijle', 'Dijle', { x: -483, z: 1200 }, 390, () => dijleRails);
  const lei = group('Dijle', 'Brusselsestraat', { x: -149, z: 0 }, 235, () => brusselsestraatRails);
  const bruulPark = group('Bruul', 'De Bruul · Brouwersstraat', bruul, 160, bruulSites);
  const church = group('SintJacob', 'Sint-Jacobskerk', jacob, 525, () => [
    { ...jacob, name: 'SintJacob', rotation: jacob.yaw },
  ]);
  const universityHall = group('Lakenhal', 'Universiteitshal · Naamsestraat', lakenhal, 375, () => [
    { ...lakenhal, name: 'Lakenhal', rotation: lakenhal.yaw },
  ]);
  const schoolSquare = group('Hogeschoolplein', 'Hogeschoolplein', { x: 87, z: 257 }, 145, () => schoolSites(floor));
  const hoover = group('Hooverplein', 'Herbert Hooverplein', fountainCentre, 192, () => hooverSites(floor));
  const ladeuze = group('Ladeuze', 'Ladeuzeplein · east roof', eastRow, 335, () => [
    { ...eastRow, name: 'LadeuzeDaken', rotation: eastRow.yaw },
  ]);
  const tunnel = group('Benedenplein', 'Station Leuven · Benedenplein', eastStation, 430, () => [
    { ...eastStation, name: 'Onderdoorgang', rotation: eastStation.yaw, y: 24.8 },
  ]);
  const province = group('Provinciehuis', 'Provincieplein · Vlaams-Brabant', tower, 735, () => provinceSites(floor));
  const viaduct = group('EngelsPlein', 'Engels Plein', engelsPoint(0, 0), 405, () => [
    { ...engelsPoint(0, 0), name: 'Viaduct', rotation: -engelsAngle, y: 0 },
  ]);
  const sluice = group('Dijle', 'Sluispark · Dijle', { x: -97, z: -716 }, 236, () => [
    ...sluiceRails, ...sluiceSites(floor),
  ]);
  const abbey = group('Parkabdij', 'Abdij van Park', abbeyTower, 780, () => abbeySites(floor));
  const ponds = group('Parkabdij', 'Norbertijnerweg', abbeyView, 335, () => pondSites(floor));
  const groups = [abbey, ponds, sluice, viaduct, province, tunnel, ladeuze, hoover, schoolSquare, universityHall, church, bruulPark, lei, bridges, posts, courts, chapel, riverside, sports, indoor, clay, pitch, entrance, stand, field, drive, park, stadium, goals, school, padel, hertog];
  return {
    abbeyRoof(x: number, z: number) {
      return abbeyDetails && x > 1153 && x < 1262 && z > 1652 && z < 1783 ? abbeyDetails(x, z) : -Infinity;
    },
    get pondReflections() {
      return ponds.casters.length ? [...abbey.casters, ...ponds.casters] : [];
    },
    eastRoof(x: number, z: number) {
      return eastDetails && Math.abs(x - 472) < 40 && Math.abs(z - 114) < 37 ? eastDetails(x, z) : -Infinity;
    },
    update(x: number, z: number) {
      for (const site of groups) site.update(x, z);
    },
    get casters() {
      return groups.flatMap((site) => site.casters);
    },
    dispose() {
      disposed = true;
      for (const site of groups) site.dispose();
      material.dispose();
      glass.dispose();
      limestone.dispose();
      cladding.dispose();
    },
  };
}
