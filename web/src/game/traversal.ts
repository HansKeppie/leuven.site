import { campusRise } from '../../../shared/gasthuisberg.ts';
import { nearWestBridge } from '../../../shared/rennes.ts';
import { fittedFrontFixtures, fittedFrontSteps } from '../../../shared/fittedFronts.ts';
import { breweryFixtures } from '../../../shared/deHoorn.ts';
import { heverleeGrade, approachFixtures, rampPath } from '../../../shared/heverlee.ts';
import { pondFooting, pondFixtures } from '../../../shared/parkabdij.ts';
import { sluisPaving } from '../../../shared/sluispark.ts';
import { engelsFixtures } from '../../../shared/engelsPlein.ts';
import { provinceFixtures, provinceTerrace } from '../../../shared/provincieplein.ts';
import { stationHeight, stationObstacles } from '../../../shared/benedenplein.ts';
import { hooverFixtures, onHooverplein } from '../../../shared/hooverplein.ts';
import { schoolFixtures, atCollege } from '../../../shared/hogeschoolplein.ts';
import { bruulFixtures, bruulPath } from '../../../shared/bruul.ts';
import { rectorPaving } from '../../../shared/rector.ts';
import { leuvenDecks, bridgePath } from '../../../shared/bridgeApproaches.ts';
import { neighbourhoodName } from './oudebaanStreets.ts';
import { publicPavement, oudebaanFixtures, oudebaanSurface } from '../../../shared/oudebaan.ts';
import { portalHeight } from '../../../shared/pieterskerk.ts';
import { dijleFixtures } from '../../../shared/dijle.ts';
import { southernGround, southernFixtures } from '../../../shared/southernGrounds.ts';
import { kapelFixtures, chapelHeight, riversideSurface } from '../../../shared/kapel.ts';
import { onFinsePiste } from '../../../shared/finse.ts';
import { denayerFixtures, denayerHeight, forecourt } from '../../../shared/denayer.ts';
import { hallFixtures, hallGround } from '../../../shared/indoor.ts';
import { hertogFixtures, schoolApproach } from '../../../shared/hertogstraat.ts';
import { hartFixtures, hartSurface } from '../../../shared/heiligHart.ts';
import { boudewijnFixtures, stadiumSurface } from '../../../shared/boudewijn.ts';
import { bankHeight, courtGround, skateparkFixtures } from '../../../shared/sportpleinpark.ts';
import { driveFixtures } from '../../../shared/sportpleinpad.ts';
import { fieldFixtures, fieldSurface } from '../../../shared/arenaField.ts';
import { athleticsGrid } from '../../../shared/athleticsGrid.ts';
import { standFixtures } from '../../../shared/arenaStand.ts';
import { onArenaTrack } from '../../../shared/roelants.ts';
import { campusFixtures, onCampusDrive } from '../../../shared/sportcampus.ts';
import { groteMarktFixtures } from '../../../shared/groteMarkt.ts';
import { vismarktFixtures } from '../../../shared/vismarkt.ts';
import { diestWestFixtures } from '../../../shared/diestWest.ts';
import { parkFixtures } from '../../../shared/stadspark.ts';
import { castleFixtures } from '../../../shared/arenberg.ts';
import { onSportkotTrack, sportkotFixtures } from '../../../shared/sportkot.ts';
import { gardenFixtures } from '../../../shared/kruidtuin.ts';
import { vaartstraatFixtures } from '../../../shared/vaartstraatBridge.ts';
import { pierPath, quayFixtures, quayHeight } from '../../../shared/vaartkom.ts';
import { stadiumFixtures } from '../../../shared/denDreef.ts';
import { churchFixtures } from '../../../shared/sintMichiel.ts';
import { platformFixtures } from '../../../shared/spoorlijn.ts';
import { libraryFixtures } from '../../../shared/bibliotheek.ts';
import { porticoFixtures } from '../../../shared/kunsten.ts';
import { begijnhofFixtures } from '../../../shared/begijnhof.ts';
import { lightPosts,marketDayFixtures } from '../../../shared/beckerRemy.ts';
import { footprints } from '../../../shared/livingCity.ts';
import { WALK_CLEARANCE_FILE, WALK_CLEARANCE_SUBDIVISIONS, WalkGrid, cityGrid, type GridFile } from '../../../shared/game.ts';
import {
  PEDESTRIAN_GRADES_FILE,
  SurfaceTriangles,
  decodeFooting,
  footingAt,
  walkingElevation,
  type Footing,
} from '../../../shared/streetGround.ts';
import { streetFixtures, type StreetLayouts } from '../../../shared/streetDetails.ts';
import { marketFixtures } from '../../../shared/marketTerraces.ts';

import { setStreetSurface } from './materials.ts';

import { gameAsset } from './assets.ts';
export class Traversal {
  readonly heverlee: ReturnType<typeof heverleeGrade>;
  readonly terrace: ReturnType<typeof provinceTerrace>;
  private nav?: WalkGrid;
  private marketGrid?: WalkGrid;
  remyMarket = false;
  private labels?: { points: [number, number, string][]; squares: [string, [number, number][]][] };
  private surfaces: ReturnType<typeof decodeFooting>;
  private decks?: SurfaceTriangles;
  private ring?: SurfaceTriangles;
  heightRevision = 0;
  private grades?: SurfaceTriangles;
  failed = false;
  constructor(version: string, signal: AbortSignal, layouts: StreetLayouts, ground: (x: number, z: number) => number, hasGrades = false, furniture = (layouts.living ?? []).flatMap(footprints)) {
    this.heverlee = heverleeGrade(ground);
    this.terrace = provinceTerrace(ground);
    const get = (name: string) =>
      fetch('/city/' + name + '?v=' + encodeURIComponent(version), { signal }).then((r) => {
        if (!r.ok) throw Error('Missing ' + name);
        return r;
      });
    void get('street-names.json')
      .then((r) => r.json())
      .then((data) => {
        this.labels = data;
      })
      .catch(() => {});
    const navigation: Promise<GridFile> = get('game-nav.json').then((r) => r.json());
    const clearance = get(WALK_CLEARANCE_FILE)
      .then((r) => r.arrayBuffer())
      .catch(() => undefined);
    const extent = fetch(gameAsset('leuven.bin'), { signal })
      .then((r) => {
        if (!r.ok) throw Error('Missing city walking surface');
        return r.arrayBuffer();
      })
      .then(cityGrid);
    void Promise.all([navigation, clearance, extent])
      .then(([centre, walls, { grid, bits }]) => {
        if (signal.aborted) return;
        const obstacles = [
          ...lightPosts, ...marketDayFixtures('permanent'),
          ...groteMarktFixtures(), ...vismarktFixtures(), ...diestWestFixtures(), ...breweryFixtures(), ...fittedFrontFixtures(), ...oudebaanFixtures(), ...parkFixtures(), ...bruulFixtures(), ...schoolFixtures(), ...hooverFixtures(), ...pondFixtures(), ...castleFixtures(), ...gardenFixtures(), ...quayFixtures(), ...engelsFixtures(), ...vaartstraatFixtures(), ...libraryFixtures(), ...platformFixtures(), ...approachFixtures(), ...stationObstacles, ...provinceFixtures(), ...stadiumFixtures(), ...sportkotFixtures(), ...campusFixtures(), ...standFixtures(), ...fieldFixtures(), ...driveFixtures(), ...skateparkFixtures(), ...boudewijnFixtures(), ...hartFixtures(), ...hertogFixtures(), ...hallFixtures(), ...denayerFixtures(), ...kapelFixtures(), ...southernFixtures(), ...dijleFixtures(), ...churchFixtures(), ...porticoFixtures(), ...begijnhofFixtures(),
          ...marketFixtures(layouts.terraces),
          ...streetFixtures(layouts.details),
          ...furniture,
        ];
        const clearance = walls && new Uint8Array(walls);
        athleticsGrid(grid, bits);
        if (clearance) athleticsGrid(centre, clearance, WALK_CLEARANCE_SUBDIVISIONS);
        this.nav = new WalkGrid(grid, bits, obstacles, clearance, centre, (p) => publicPavement(p) || bridgePath(p) || pierPath(p) || rampPath(p));
      })
      .catch(() => {
        this.failed = true;
      });
    void get('footing.bin')
      .then((r) => r.arrayBuffer())
      .then((buffer) => {
        const grid = (this.surfaces = decodeFooting(buffer));
        if (grid) setStreetSurface(grid.cells, grid.x, grid.z, grid.width, grid.height, grid.step);
      })
      .catch(() => {});
    void get('bridge-decks.bin')
      .then((r) => r.arrayBuffer())
      .then((buffer) => {
        const upper: number[] = [];
        this.decks = new SurfaceTriangles(leuvenDecks(new Float32Array(buffer), ground, upper));
        this.ring = new SurfaceTriangles(Float32Array.from(upper));
        this.heightRevision++;
      })
      .catch(() => {});
    if (hasGrades)
      void get(PEDESTRIAN_GRADES_FILE)
        .then((r) => r.arrayBuffer())
        .then((buffer) => {
          this.grades = new SurfaceTriangles(new Float32Array(buffer));
          this.heightRevision++;
        })
        .catch(() => {});
  }

  footing(x: number, z: number): Footing {
    if (fittedFrontSteps(x, z) !== undefined) return 'path';
    const dyke = pondFooting(x, z);
    if (dyke) return dyke;
    const platform = rectorPaving(x, z);
    if (platform) return platform;
    const garden = oudebaanSurface(x, z);
    if (garden) return garden;
    if (onSportkotTrack(x, z) || onArenaTrack(x, z)) return 'street';
    const stadium = stadiumSurface(x, z);
    if (stadium) return stadium;
    const school = hartSurface(x, z);
    if (school) return school;
    const indoor = hallGround(x, z);
    if (indoor) return indoor;
    if (forecourt(x, z) || onFinsePiste(x, z)) return 'path';
    const riverside = riversideSurface(x, z);
    if (riverside) return riverside;
    const southern = southernGround(x, z);
    if (southern) return southern;
    if (courtGround(x, z)) return 'street';
    if (this.terrace.height(x, z) !== undefined || stationHeight(x, z, 0) !== undefined) return 'square';
    if (sluisPaving(x, z) || quayHeight(x, z) !== undefined) return 'square';
    if (onHooverplein(x, z)) return 'street';
    if (atCollege(x, z)) return 'grass';
    if (onCampusDrive(x, z) || bruulPath(x, z)) return 'path';
    const field = fieldSurface(x, z);
    if (field) return field === 'sand' ? 'path' : field;
    return footingAt(this.surfaces, x, z) ?? 'street';
  }

  get walkGrid() {
    if (this.nav && this.remyMarket) return this.marketGrid ??= this.nav.withFixtures(marketDayFixtures('stalls'));
    return this.nav;
  }

  get boundary() {
    return this.nav?.grid.boundary;
  }

  get groundReady() {
    return !!this.surfaces && !!this.nav;
  }

  canPlant(x: number, z: number) {
    return (
      fittedFrontSteps(x, z) === undefined &&
      !onSportkotTrack(x, z, true) &&
      !onArenaTrack(x, z) &&
      !fieldSurface(x, z) &&
      !courtGround(x, z) &&
      !stadiumSurface(x, z) &&
      !hartSurface(x, z) &&
      !hallGround(x, z) &&
      !riversideSurface(x, z) &&
      !southernGround(x, z) &&
      !forecourt(x, z) &&
      !onFinsePiste(x, z, 0.65) &&
      !onCampusDrive(x, z) &&
      !bruulPath(x, z) &&
      !sluisPaving(x, z) &&
      !onHooverplein(x, z) &&
      quayHeight(x, z) === undefined &&
      (pondFooting(x, z) ?? oudebaanSurface(x, z) ?? footingAt(this.surfaces, x, z)) === 'grass' &&
      this.nav?.positionOpen({ x, z }) === true
    );
  }

  height(x: number, z: number, terrain: number) {
    return fittedFrontSteps(x, z, terrain) ?? quayHeight(x, z, terrain) ?? this.terrace.height(x, z) ?? stationHeight(x, z, terrain) ?? this.streetLevel(x, z, terrain, false);
  }

  streetLevel(x: number, z: number, terrain: number, upper = true) {
    if (upper) {
      const road = this.ring?.elevation(x, z);
      if (road !== undefined) return nearWestBridge(x, z) ? Math.max(terrain, road) : road;
    }
    return this.heverlee.height(x,z) ?? portalHeight(x, z) ?? chapelHeight(x, z) ?? denayerHeight(x, z) ?? walkingElevation(x, z, terrain, this.grades, this.decks) + bankHeight(x, z) + campusRise(x, z);
  }

  soundOccluded(x: number, z: number, sourceX: number, sourceZ: number) {
    const nav = this.nav;
    if (!nav) return false;
    const dx = sourceX - x,
      dz = sourceZ - z;
    const steps = Math.ceil(Math.hypot(dx, dz) / Math.max(0.42, nav.grid.step * 0.48));
    let blocked = 0;
    // Sample the city mask without treating the edge of a cell or a café chair as a wall.
    for (let i = 2; i < steps - 1; i++) {
      const t = i / steps;
      const cell = nav.index({ x: x + dx * t, z: z + dz * t });
      blocked = cell >= 0 && !nav.groundOpen(cell) ? blocked + 1 : 0;
      if (blocked >= 2) return true;
    }
    return false;
  }

  streetName(x: number, z: number) {
    // The street gazetteer omits the path between the sports grounds.
    if (pondFooting(x, z)) return 'Norbertijnerweg';
    const stadium = stadiumSurface(x, z);
    if (stadium) return stadium === 'path' ? 'Désiré Mellaertspad' : 'Boudewijnstadion';
    if (hartSurface(x, z)) return 'Heilig Hartinstituut';
    const indoor = hallGround(x, z);
    if (forecourt(x, z)) return 'Sporthal De Nayer';
    if (onFinsePiste(x, z)) return 'Finse Piste';
    if (riversideSurface(x, z)) return z > 1262 ? 'Kapel' : 'Padel · Sportkot';
    const southern = southernGround(x, z);
    if (southern) return southern === 'grass' ? 'Rugbyveld · Sportkot' : 'Tennis · Sportkot';
    if (indoor) return indoor === 'grass' ? 'Arena · Sportkot' : 'Indoor Atletiekhal';
    const approach = schoolApproach(x, z);
    if (approach) return approach;
    const local = neighbourhoodName(x, z);
    if (local || !this.labels) return local;
    for (const [name, ring] of this.labels.squares) {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ax, az] = ring[i],
          [bx, bz] = ring[j];
        if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
      }
      if (inside) return name;
    }
    let nearest = '',
      distance = 30 * 30;
    for (const [px, pz, name] of this.labels.points) {
      const d = (px - x) ** 2 + (pz - z) ** 2;
      if (d < distance) {
        nearest = name;
        distance = d;
      }
    }
    return nearest;
  }
}
