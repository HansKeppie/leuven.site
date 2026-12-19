import { crossingLook, crossingStep, followingSpeed, type PracticeRide } from './chalkCrossing.ts';
import type { PoseQueue } from './poseQueue.ts';
import { nearWestBridge } from '../../../shared/rennes.ts';
import { knockdown, pedestrianContact, reactToTraffic, type Passage } from './pedestrianImpact.ts';
import type { Impact } from './impact.ts';
import { motorsReady } from './motorcycles.ts';
import { parkedApproach, type Bay, type StreetParking } from './streetParking.ts';
import { spiral, spiralProjection } from '../../../shared/stationSpiral.ts';
import { nearEngels, onEngelsDeck } from '../../../shared/engelsPlein.ts';
import { onStationDeck } from '../../../shared/benedenplein.ts';
import { hooverWalk } from '../../../shared/hooverplein.ts';
import { quayPromenade } from '../../../shared/vaartkom.ts';
import { PhilipsPath } from './philipsTraffic.ts';
import { KapelstraatPath } from './kapelstraatTraffic.ts';
import { RectorCrossing, crossingSpawn, onZebra, rectorPavement, rectorWalk } from './rectorCrossing.ts';
import { rectorSeats } from '../../../shared/rector.ts';
import {
  courtyard,
  groundPath,
  fittedPath,
  fittedWalk,
  fittedRide,
  localRides,
  oudebaanWalks,
  OudebaanPath,
  roadTraffic,
} from './oudebaanTraffic.ts';
import { crossingRoom, inBierbeekJunction } from '../../../shared/bierbeekstraat.ts';
import { bellListener, canStepAside } from './bikeBell.ts';
import { canRemount, makeRoom, type Cycle } from './cycling.ts';
import { LadeuzePair, acrossLadeuze, nearLadeuze } from './ladeuzePair.ts';
import { oudeMarktWay, squareWalks } from './squareWalks.ts';
import * as T from 'three';
import { clearPath, type Explorer, type Point, type WalkGrid } from '../../../shared/game.ts';
import { gameAsset } from './assets.ts';
import { chooseWalker, type Walker } from './crowd.ts';
import { modelFile, pedestrian } from './pedestrian.ts';
import { prepareCyclists } from './riderSkin.ts';
import { prepareCourier } from './koerier.ts';
import { bikeApproach, bikeSpace, takeBike, yieldToPlayer } from './takeBike.ts';
import { cyclistWalk } from './cyclistWalk.ts';
import { pavement } from './rejoin.ts';
import { frameShape, cyclist, cyclistShape } from './cyclist.ts';
import { nextRouteTask, routeBatch } from './routeBatch.ts';
import { Path, routeCentre, type StreetRoute } from './routes.ts';
import { trafficCabins } from './estate.ts';
import { trafficCar, type Occupied } from './trafficCar.ts';
import { overlaps, type parkedCar } from './parkedCar.ts';
import type { SharedVehicle } from '../../../shared/presence.ts';
import { propMaterial } from './livingFinish.ts';
import type { Footing } from '../../../shared/streetGround.ts';
import type { GameAudio } from './audio.ts';
import type { contactShadows } from './contact.ts';
import { alongAvenue, busApproach, queueRoom } from './busQueue.ts';
import type { BusTrip } from './busTrip.ts';
import { buses } from './buses.ts';
import { margaretha, waitingAtShelter, platformSeats, treeSeats } from '../../../shared/margarethaplein.ts';
import { stationPassengers, crossingAtHall, platformWait, returnToSquare } from './stationPassengers.ts';
import { stationJunction } from '../../../shared/martelarenplein.ts';
import { U } from '../engine/env.ts';
import { marketAccess, throughTraffic, type MarketAccess } from './marketTraffic.ts';
import { StationPriority } from './stationPriority.ts';
import { stationTurns, cycleOffset, laneOffset, plazaInterior, type Lane } from './stationTraffic.ts';

type Kind = 'walking' | 'cycling' | 'driving';
type Route = { path: Path; mode: StreetRoute[0]; oneway: boolean; name: string; id: number; market?: boolean; access?: MarketAccess };
type Traveller = {
  kind: Kind;
  path: Path;
  direction: number;
  slot: number;
  at: number;
  side: number;
  speed: number;
  pace: number;
  lateral: number;
  root: T.Object3D;
  walk?: Pick<ReturnType<typeof pedestrian>, 'root' | 'update'> &
    Partial<Pick<ReturnType<typeof pedestrian>, 'dispose' | 'footfall' | 'setRain' | 'rainwear' | 'walker'>>;
  departure?: { age: number; cycle?: ReturnType<typeof cyclist> };
  bike?: ReturnType<typeof cyclist>;
  vehicle?: Occupied['car'];
  occupied?: Occupied;
  wait: number;
  turning: boolean;
  junction?: Lane;
  passing?: boolean;
  offeredAt?: number;
  reaction?: ReturnType<typeof knockdown>;
  safeUntil?: number;
  yieldingAt?: number;
  platformUntil?: number;
  crossingLook?: number;
};
const random = (i: number) => T.MathUtils.euclideanModulo(Math.sin(i * 42.92 + 91.721) * 38974.31, 1);
const capacity = { walking: 30, cycling: 10, driving: 12 };
const reach = { walking: 76, cycling: 98, driving: 140 };
const cell = (x: number, z: number) => Math.floor(x / 160) + Math.floor(z / 160) * 100;

export function population(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  signal: AbortSignal,
  audio: GameAudio,
  footing: (x: number, z: number) => Footing,
  streetLevel: (x: number, z: number) => number,
  parked?: Pick<ReturnType<typeof parkedCar>, 'blocks' | 'root'>,
  riderFloor = floor,
  parking?: StreetParking,
  prepareBus?: (bus: T.Group) => void,
  poses?: PoseQueue,
  mini = false,
) {
  const seats = [platformSeats[0], platformSeats[2], treeSeats[0]];
  const passengers = [...waitingAtShelter, ...seats];
  const waiting: ReturnType<typeof pedestrian>[] = [];
  const waitingA: ReturnType<typeof pedestrian>[] = [];
  const coatBounds = new T.Sphere(new T.Vector3(), 1.15);
  function inView(root: T.Object3D, view: T.Frustum) {
    if (!root.visible) return false;
    coatBounds.center.copy(root.position);
    coatBounds.center.y += 1;
    return view.intersectsSphere(coatBounds);
  }
  const passengersA = [rectorSeats[0], rectorSeats[2], rectorSeats[5]];
  // Both directions of line 2 use the junction below the ring road.
  const lowerRoad = (x: number, z: number) => nearEngels(x, z) || nearWestBridge(x, z) ? floor(x, z) : streetLevel(x, z);
  const zebra = new RectorCrossing();
  const service = buses(scene, lowerRoad, signal, audio, zebra, prepareBus);
  const onBridge = new WeakSet<Path>();
  const ramp = new Path(spiral.map(p => [p.x, p.z]));
  const elevation = (path: Path, at: number) => path === ramp
    ? (x: number, z: number) => spiralProjection({ x, z }, at).y
    : onBridge.has(path) ? streetLevel : floor;
  function open(nav: WalkGrid, path: Path, p: Point) {
    return path === ramp || (onBridge.has(path) && (onStationDeck(p) || onEngelsDeck(p))) || nav.positionOpen(p);
  }
  let routes = new Map<number, Set<Route>>();
  let turns = stationTurns([]), cycleTurns = stationTurns([], 'cycling');
  let priority = new StationPriority(turns, cycleTurns);
  const actors = new Set<Traveller>();
  let pair: { motion: LadeuzePair; walkers: Traveller[] } | undefined;
  const taken = new Map<ReturnType<typeof cyclist>, Cycle>();
  // Spawn positions move over time. Reserve the actual route slot, even
  // if the vehicle turns onto another street before the exchange.
  const claimed = new Set<string>();
  const walkers = new WeakMap<T.Object3D, Traveller>();
  // The travelling avatar owns its draw. Only remove matching local
  // traffic. Neither replica can be taken from its driver.
  let shared: SharedVehicle[] = [];
  function occupiedByPeer(p: Point, kind: string, yaw?: number, key?: string) {
    return shared.some((v) => {
      if (v.key === key) return true;
      if (v.key.startsWith('driving:'))
        return overlaps(v.slot, v, v.yaw, p, kind, {
          door: v.phase === 'exchange',
          recovery: v.phase === 'exchange',
          facing: yaw,
        });
      const dx = p.x - v.x,
        dz = p.z - v.z;
      if (Math.abs(dx) > 5 || Math.abs(dz) > 5) return false;
      if (kind === 'driving') return overlaps(3, p, yaw ?? 0, v, 'cycling', { facing: v.yaw });
      const x = dx * Math.cos(v.yaw) - dz * Math.sin(v.yaw);
      const z = dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw);
      return (
        Math.abs(x) < (kind === 'cycling' ? 1.72 : 1.12) &&
        (Math.abs(z) < 0.57 || (v.phase === 'exchange' && v.side * z > 0 && v.side * z < 1.6))
      );
    });
  }
  function observe(vehicles: SharedVehicle[]) {
    shared = vehicles;
    if (!shared.length) return;
    for (const a of actors)
      if (a.kind !== 'walking' && occupiedByPeer(a.root.position, a.kind, a.root.rotation.y, a.root.userData.trafficId))
        retire(a);
  }
  function describe(root: T.Object3D, vehicle: SharedVehicle | undefined) {
    const actor = walkers.get(root);
    if (vehicle && actor?.departure && actors.has(actor)) {
      const { position, rotation } = actor.root;
      vehicle.walker = [position.x, position.z, rotation.y, actor.departure.age, actor.pace * actor.speed];
    }
    return vehicle;
  }
  function claim(a: Traveller) {
    if (!actors.delete(a)) return false;
    claimed.add(a.root.userData.trafficId);
    return true;
  }
  function pickup(p: Point, nav: Pick<WalkGrid, 'positionOpen'>) {
    let choice: { x: number; z: number; bike: Cycle } | undefined;
    let nearest = 1.6;
    for (const [{ root }, bike] of taken) {
      if (!bike.taken?.parked) continue;
      const { x, z } = root.position,
        d = Math.hypot(p.x - x, p.z - z);
      if (d >= nearest || !canRemount(nav, floor, p, { x, z, bike })) continue;
      choice = { x, z, bike };
      nearest = d;
    }
    return choice;
  }
  function blocksBike(p: Point, kind = 'walking', facing = 0) {
    for (const [{ root }, bike] of taken) {
      if (!bike.taken?.parked) continue;
      const dx = p.x - root.position.x,
        dz = p.z - root.position.z;
      if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue;
      const a = root.rotation.y,
        c = kind === 'walking' ? 1 : Math.abs(Math.cos(facing - a)),
        s = kind === 'walking' ? 0 : Math.abs(Math.sin(facing - a));
      const length = kind === 'driving' ? 2.45 : kind === 'cycling' ? 0.93 : 0.22;
      const width = kind === 'driving' ? 1.06 : kind === 'cycling' ? 0.28 : 0.22;
      if (
        Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < 0.92 + length * c + width * s &&
        Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < 0.205 + width * c + length * s
      )
        return true;
    }
    return false;
  }
  let boarding: ReturnType<typeof bikeApproach>;
  function blockedSpace(p: Point, kind: string, facing?: number, slot?: number) {
    return !!(
      parked?.blocks(p, kind, facing) ||
      blocksBike(p, kind, facing) ||
      occupiedByPeer(p, kind, facing) ||
      (boarding && bikeSpace(boarding, p, kind, facing, slot))
    );
  }

  function bump(motion: Passage, nav: WalkGrid, impact: (event: Impact) => void, target?: T.Object3D) {
    if (motion.speed < 3.15) return false;
    let hit = false;
    for (const a of actors) {
      const { root, walk, departure, path } = a;
      if (!walk || !root.visible || a.reaction || time < (a.safeUntil ?? 0) || (target && root !== target)) continue;
      // A displaced cyclist keeps a separate articulated bicycle rig.
      // Drivers use the walking rig once they finish leaving the car.
      if (departure?.cycle || (departure && departure.age < 2.14)) continue;
      const p = root.position;
      const contact = pedestrianContact(motion, p, p.y);
      if (!contact) continue;
      const level = elevation(path, a.at);
      const near = Array.from(actors).filter(other =>
        other !== a && other.root.visible && Math.abs(other.root.position.y - p.y) < 1 &&
        Math.hypot(other.root.position.x - p.x, other.root.position.z - p.z) < 9);
      a.reaction = knockdown(motion, p, root.rotation.y, contact, level, q => {
        if (!open(nav, path, q) || service.covers(q) || blockedSpace(q, 'walking')) return false;
        return !near.some(other => other.kind === 'driving'
          ? overlaps(other.slot, other.root.position, other.root.rotation.y, q, 'walking')
          : Math.hypot(other.root.position.x - q.x, other.root.position.z - q.z) < (other.bike ? 1 : .44));
      });
      a.pace = a.lateral = 0;
      if (!hit) impact({kind:'bump', x:p.x, z:p.z, yaw:motion.yaw, power:contact.power});
      hit = true;
    }
    return hit;
  }

  function depart(
    walk: NonNullable<Traveller['walk']>,
    nav: WalkGrid,
    source: T.Object3D,
    cycle?: ReturnType<typeof cyclist>,
  ) {
    const { root } = walk;
    const { x, z } = root.position;
    const candidates = new Set<Route>();
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const r of routes.get(cell(x, z) + i + j * 100) ?? []) {
          if (throughTraffic(r, 'walking', 1, U.uHour.value) && !roadTraffic(r.name, x, z) && !onBridge.has(r.path)) candidates.add(r);
        }
    const route = pavement(
      root.position,
      root.rotation.y,
      candidates,
      nav,
      (p) =>
        !!parked?.blocks(p, 'walking') ||
        (!!cycle && Math.hypot(cycle.root.position.x - p.x, cycle.root.position.z - p.z) < 0.88),
    );
    const actor: Traveller = {
      ...route,
      root,
      walk,
      kind: 'walking',
      slot: cycle?.style ?? 0,
      at: 0,
      direction: 1,
      side: 0,
      speed: cycle ? 1.18 : 1.29,
      pace: 0,
      lateral: 0,
      turning: false,
      wait: 0,
      departure: { age: 0, cycle },
    };
    actors.add(actor);
    walkers.set(source, actor);
  }
  function resume(actor: Traveller) {
    claimed.delete(actor.root.userData.trafficId);
    // Project the braking distance onto the original route. Continue
    // from that point, with no jump back to the old lane sample.
    const { path, root, direction } = actor;
    const at = path.nearest(root.position).at;
    const point = path.at(at, 0, direction);
    actor.at = at;
    actor.side =
      (root.position.z - point.z) * Math.sin(point.heading) - (root.position.x - point.x) * Math.cos(point.heading);
    actor.pace = 0;
    actor.wait = 0.13;
    actor.passing = true;
    actors.add(actor);
  }
  let waitingBike: Traveller | undefined;
  function offer(p: Explorer, nav: WalkGrid, preferred?: ReturnType<typeof cyclist>) {
    let choice: Traveller | undefined,
      distance = Infinity,
      nearestBlocked = Infinity;
    function openSpace(bike: ReturnType<typeof cyclist>, path: NonNullable<typeof boarding>) {
      // Sweep the longer walk to the bicycle too, not just the space
      // used by the handover. Recheck the remaining steps as we walk.
      const dx = path.reach.x - p.x, dz = path.reach.z - p.z;
      const steps = Math.ceil(Math.hypot(dx, dz) / 0.34);
      for (let i = 1; i < steps; i++) {
        const point = { x: p.x + dx * i / steps, z: p.z + dz * i / steps };
        if (service.covers(point) || parked?.blocks(point, 'walking') || blocksBike(point) || occupiedByPeer(point, 'walking')) return false;
      }
      for (const actor of actors) {
        const at = actor.root.position;
        if (actor.bike === bike || Math.abs(at.y - bike.root.position.y) > 0.95) continue;
        if (bikeSpace(path, at, actor.kind, actor.root.rotation.y, actor.slot)) return false;
        if (steps < 2 || Math.abs(at.x - p.x) > 7 || Math.abs(at.z - p.z) > 7) continue;
        const t = T.MathUtils.clamp(((at.x - p.x) * dx + (at.z - p.z) * dz) / (dx * dx + dz * dz), 0, 1);
        const point = { x: p.x + dx * t, z: p.z + dz * t };
        if (actor.kind === 'driving'
          ? overlaps(actor.slot, at, actor.root.rotation.y, point, 'walking')
          : Math.hypot(point.x - at.x, point.z - at.z) < (actor.bike ? 1.08 : 0.48)) return false;
      }
      for (const other of taken.keys()) {
        if (other !== bike && bikeSpace(path, other.root.position, 'cycling', other.root.rotation.y)) return false;
      }
      const c = Math.cos(path.yaw),
        s = Math.sin(path.yaw);
      for (const x of [-0.78, 0, 0.72])
        for (const w of [0, 0.63, 1.29]) {
          const point = { x: path.stop.x + c * x + s * path.side * w, z: path.stop.z - s * x + c * path.side * w };
          if (!nav.positionOpen(point) || service.covers(point) || parked?.blocks(point, 'walking')) return false;
        }
      return true;
    }
    for (const actor of actors) {
      if (!actor.bike || actor.passing) continue;
      const path = bikeApproach(actor.bike, p, nav, riderFloor, actor.bike === preferred);
      if (!path || (actor.bike !== preferred && path.distance >= distance)) continue;
      if (!openSpace(actor.bike, path)) {
        // Let a pedestrian clear the space before offering a moving
        // target. Don't claim a bicycle or show an unusable button.
        if (path.distance < nearestBlocked) {
          nearestBlocked = path.distance;
          waitingBike = actor;
        }
        continue;
      }
      choice = actor;
      distance = path.distance;
      if (actor.bike === preferred) break;
    }
    const selected = choice;
    if (!selected?.bike) return;
    const bike = selected.bike;
    const accept = (facing: number) => {
      const path = bikeApproach(bike, p, nav, riderFloor, true);
      if (!path || !openSpace(bike, path) || !claim(selected)) return;
      boarding = path;
      const ride = takeBike(bike, path, p, facing, riderFloor, {
        clear: () => openSpace(bike, path),
        stepClearance: service.stepClearance,
        depart: (side) => depart(cyclistWalk(bike, side, floor), nav, bike.root, bike),
        resume() {
          boarding = undefined;
          taken.delete(bike);
          resume(selected);
        },
      });
      taken.set(bike, ride);
      return ride;
    };
    return Object.assign(accept, { target: bike });
  }
  const cycles = new Map<number, ReturnType<typeof cyclistShape>>();
  const display = new Map<Bay, ReturnType<typeof cyclist>>();
  function parkedMotors(p: Point, contacts: ReturnType<typeof contactShadows>, casters: T.Object3D[]) {
    if (!parking) return;
    for (const bay of parking.motors) {
      const d = Math.hypot(p.x - bay.x, p.z - bay.z);
      let bike = display.get(bay);
      if (d > 90 || !parking.available(bay)) {
        if (bike) bike.root.visible = false;
        continue;
      }
      if (!motorsReady(modelFile)) continue;
      if (!bike) {
        const id = bay.motor === 'mx' ? 13 : 12;
        if (!cycles.has(id)) cycles.set(id, frameShape(0, true, false, bay.motor));
        bike = cyclist(cycles.get(id)!, body, 0);
        bike.root.name = bay.motor === 'mx' ? 'MX dirt bike' : 'Road motorcycle';
        bike.root.userData.trafficId = bay.key;
        bike.rider.scale.setScalar(0);
        bike.root.rotation.set(0.072, bay.yaw, 0, 'YZX');
        bike.drive(0, 0, -0.095);
        scene.add(bike.root);
        display.set(bay, bike);
      }
      const y = riderFloor(bay.x, bay.z);
      bike.root.position.set(bay.x, y + 0.003, bay.z);
      bike.root.visible = true;
      if (d < 26) casters.push(bike.root);
      if (d < 45) contacts.add(bay.x, y, bay.z, bay.yaw + Math.PI / 2, false, 1, 0.97, 2.38);
    }
  }
  function collect(bay: Bay, parking: StreetParking, p: Explorer, nav: WalkGrid, facing: number) {
    const path = parkedApproach(bay, p, nav, riderFloor);
    if (!path || (bay.motor && !display.get(bay)?.root.visible) || !parking.claim(bay)) return;
    const cargo = bay.site[0] === 'cargo';
    const id = bay.style + (cargo ? 8 : 4);
    if (!bay.motor && !cycles.has(id)) cycles.set(id, frameShape(bay.style, true, cargo));
    const bike = display.get(bay) ?? cyclist(cycles.get(id)!, body, 0);
    display.delete(bay);
    bike.root.userData.trafficId = bay.key;
    bike.root.rotation.set(bay.motor ? 0.072 : 0, bay.yaw, 0, 'YZX');
    bike.root.position.set(bay.x, riderFloor(bay.x, bay.z) + 0.003, bay.z);
    scene.add(bike.root);
    const ride = takeBike(bike, path, p, facing, riderFloor, undefined, true);
    taken.set(bike, ride);
    return ride;
  }
  const cabins = trafficCabins();
  let nextCabin = 0;
  const body = propMaterial();
  let interval = 0,
    lastX = Infinity,
    lastZ = Infinity,
    serial = 0;
  let time = 0;
  const cycleLimits = new WeakMap<Path, Route>();
  // A van leaves its first traffic slot with the same body it will keep
  // through a takeover. Use the plain delivery shell if the GLB is offline.
  const delivery = modelFile('Koerier')
    .then(({ scene }) => prepareCourier(scene))
    .catch((error) => console.warn('Courier model unavailable', error));
  const riders = modelFile('Cyclists')
    .then(({ scene }) => prepareCyclists(scene))
    .catch((error) => console.warn('Using basic cyclists', error));
  void fetch(gameAsset('streets.json'), { signal })
    .then((r) => r.json())
    .then(async (streets: StreetRoute[]) => {
      // Separate route indexing from the first vehicle models on Mini.
      // At larger resolutions, overlap their download with one small
      // batch per animation frame. Keep the whole index private until
      // the station turns and both sets of models are ready.
      const models = Promise.all([delivery, riders]);
      if (mini) await models;
      if (signal.aborted) return;
      const pending = new Map<number, Set<Route>>();
      const centre = { x: 0, z: 0 };
      function index(route: Route) {
        route.access = marketAccess(route);
        if (route.access === 'forward' || route.access === 'shopping') cycleLimits.set(route.path, route);
        for (let d = 0; d < route.path.length + 60; d += 60) {
          const { x, z } = routeCentre(route.path, d, centre);
          const key = cell(x, z);
          if (!pending.has(key)) pending.set(key, new Set());
          pending.get(key)!.add(route);
        }
      }
      const filled = await routeBatch(streets, signal, ([mode, oneway, name, points], id) => {
        if (mode === 'plaza' && name === 'Provincieplein') return; // replaced in squareWalks
        const market = mode === 'plaza' && name === 'Oude Markt' && oudeMarktWay(points);
        if (market) {
          index({ ...market, oneway: !!oneway, name, id, market: true });
          return;
        }
        const path =
          name === 'Fietsspiraal Station Leuven' ? ramp :
          name === 'Oudebaan' ? new OudebaanPath(points) :
          name === 'Philipslaan' ? new PhilipsPath(points) :
          name === 'Kapelstraat' ? new KapelstraatPath(points) :
          name === 'Rector De Somerplein' && mode === 'plaza' ? new Path(rectorPavement(points)) :
          name === 'Vaartkom' && mode === 'plaza' ? new Path(quayPromenade(points)) :
          new Path(mode === 'path' ? hooverWalk(groundPath(points)) : points);
        if (name === 'Martelarenlaan' || name === 'Lüdenscheidsingel' || name === 'Rennes-Singel' ||
          name === 'Den Boschsingel' || (mode === 'cycle' && points.some(([x, z]) => onStationDeck({ x, z }))))
          onBridge.add(path);
        if (!courtyard(name, path)) index({ mode, oneway: !!oneway, name, path, id });
      }, mini ? nextRouteTask : undefined);
      if (!filled) return;
      if (!mini) await models;
      if (signal.aborted) return;
      const station = pending.get(cell(stationJunction.x, stationJunction.z)) ?? [];
      turns = stationTurns(station);
      cycleTurns = stationTurns(station, 'cycling');
      priority = new StationPriority(turns, cycleTurns);
      // Negative IDs keep the seed for every surveyed route stable.
      index({ path: rectorWalk, mode: 'path', oneway: false, name: '', id: -2200 });
      squareWalks.forEach((path, i) => index({ mode: 'path', oneway: false, name: '', path, id: -1 - i }));
      oudebaanWalks.forEach((path, i) => index({ mode: 'path', oneway: false, name: '', path, id: -2000 - i }));
      localRides.forEach((path, i) => index({ mode: 'cycle', oneway: false, name: '', path, id: -2100 - i }));
      routes = pending;
      interval = 0;
    })
    .catch((e) => {
      nextCabin = 3;
      cabins.afterRefresh();
      if (!signal.aborted) console.warn('Street routes unavailable', e);
    });

  function retire(a: Traveller) {
    a.walk?.dispose?.();
    a.occupied?.dispose();
    a.bike?.root.skeleton.dispose();
    a.root.removeFromParent();
    actors.delete(a);
  }
  function create(
    kind: Kind,
    path: Path,
    at: number,
    direction: number,
    side: number,
    speed: number,
    seed: number,
    source: string,
  ) {
    const slot = serial++ % 4;
    const p = path.at(at, side, direction);
    let occupied: Occupied | undefined;
    let walk: Traveller['walk'], bike: Traveller['bike'], motor: Traveller['vehicle'], root: T.Object3D;
    if (kind === 'walking') {
      const near: (Walker & { distance: number })[] = [];
      for (const other of actors) {
        if (!other.walk) continue;
        const { x, z } = other.root.position;
        const distance = Math.hypot(p.x - x, p.z - z);
        const walker = other.walk.walker;
        if (walker) near.push({ ...walker, distance });
      }
      near.sort((a, b) => a.distance - b.distance);
      const { seed, phase } = chooseWalker(serial, near);
      walk = pedestrian(seed, 'bystander', false, phase, poses);
      root = walk.root;
    } else if (kind === 'cycling') {
      if (!cycles.has(slot)) cycles.set(slot, cyclistShape(slot));
      bike = cyclist(cycles.get(slot)!, body, seed);
      root = bike.root;
      root.rotation.order = 'YZX';
    } else {
      // Sample all four wheels on the same level at a viaduct.
      const level = onBridge.has(path) ? streetLevel : lowerRoad;
      occupied = trafficCar(
        slot,
        level,
        () => claim(actor),
        () => resume(actor),
      );
      cabins.keep(slot);
      motor = occupied.car;
      root = motor.root;
    }
    root.name = kind;
    if (source) root.userData.trafficId = source;
    root.position.set(p.x, elevation(path, at)(p.x, p.z) + (bike ? 0.003 : 0.018), p.z);
    root.rotation.y = p.heading + (walk ? 0 : -Math.PI / 2);
    motor?.update(p.x, p.z, 0);
    scene.add(root);
    const actor: Traveller = {
      occupied,
      kind,
      path,
      direction,
      slot,
      at,
      side,
      speed,
      root,
      walk,
      bike,
      vehicle: motor,
      pace: 1,
      lateral: 0,
      wait: 0,
      turning: false,
    };
    actors.add(actor);
    return actor;
  }
  // OSM ways often end at the next intersection. Retain the traveller across
  // a connected junction and ease from one lane centre to the next.
  function connect(a: Traveller, nav: WalkGrid) {
    if (fittedPath(a.path)) return false;
    const edge = a.path.at(a.direction > 0 ? a.path.length : 0, 0, a.direction);
    const origin = a.root.position;
    const car = a.kind === 'driving';
    let selected: Lane | undefined,
      score = -Infinity;
    for (const route of routes.get(cell(edge.x, edge.z)) ?? []) {
      if (
        route.path === a.path ||
        ((nearEngels(edge.x, edge.z) || nearWestBridge(edge.x, edge.z)) && onBridge.has(a.path) !== onBridge.has(route.path)) ||
        fittedPath(route.path) ||
        (a.walk && (roadTraffic(route.name, edge.x, edge.z) || (route.name === 'Rector De Somerplein' && route.mode === 'road')))
      )
        continue;
      const { at, distance } = route.path.nearest(edge);
      if (distance > 1.3) continue;
      for (const direction of [1, -1]) {
        if (!throughTraffic(route, a.kind, direction, U.uHour.value)) continue;
        const to = at + direction * (car ? 5 : 3);
        if (to < 1 || to > route.path.length - 1) continue;
        const side = route.mode === 'road' ? (car ? (route.oneway ? 0 : laneOffset) : a.walk ? 4.65 : cycleOffset) : 0.64;
        const goal = route.path.at(to, side, direction);
        const alignment = Math.cos(goal.heading - edge.heading);
        const weight = alignment + random(a.slot + route.id) * 0.47;
        if (
          alignment < -0.52 ||
          weight <= score ||
          Math.hypot(goal.x - origin.x, goal.z - origin.z) < 1 ||
          !clearPath(nav, origin, goal)
        )
          continue;
        score = weight;
        selected = { path: route.path, direction, at: to, side };
      }
    }
    if (!selected) return false;
    const end = selected.path.at(selected.at, selected.side, selected.direction);
    const k = car ? 2 : 1,
      midX = origin.x + Math.sin(edge.heading) * k,
      midZ = origin.z + Math.cos(edge.heading) * k;
    const arc: [number, number][] = Array.from({ length: 7 }, (_, i) => {
      const t = i / 6,
        r = 1 - t;
      return [origin.x * r * r + 2 * r * t * midX + t * t * end.x, origin.z * r * r + 2 * r * t * midZ + t * t * end.z];
    });
    if (!arc.every(([x, z]) => nav.positionOpen({ x, z }))) return false;
    a.junction = selected;
    const arcPath = new Path(arc);
    if (onBridge.has(selected.path)) onBridge.add(arcPath);
    a.path = arcPath;
    a.side = 0;
    a.at = 0;
    a.direction = 1;
    a.turning = false;
    return true;
  }
  let nextFromHall = 0;
  function refresh(p: Point, nav: WalkGrid, night: number, visible: BusTrip[]) {
    if (!routes.size) return;
    if (pair && nearLadeuze(p) > 66) {
      for (const actor of pair.walkers) retire(actor);
      pair = undefined;
    }
    if (!pair && nearLadeuze(p) < 56) {
      const motion = new LadeuzePair(p, nav);
      const start = motion.positions();
      if (start.every((s) => {
        const q = acrossLadeuze.at(s.at, s.side, s.direction);
        return nav.positionOpen(q) && !blockedSpace(q, 'walking') &&
          Array.from(actors).every((a) => Math.hypot(a.root.position.x - q.x, a.root.position.z - q.z) > 1.1);
      })) {
        const walkers = start.map(({ at, side, direction }, i) => {
          const a = create('walking', acrossLadeuze, at, direction, side, 1.29, 0, '');
          a.root.userData.companion = i;
          return a;
        });
        pair = { motion, walkers };
      }
    }
    const count = { walking: 0, cycling: 0, driving: 0 };
    const jumped = Math.hypot(lastX - p.x, lastZ - p.z) > 54;
    lastX = p.x;
    lastZ = p.z;
    for (const a of actors) {
      const radius = a.path === stationPassengers ? 128 : reach[a.kind] + 18;
      if (Math.hypot(a.root.position.x - p.x, a.root.position.z - p.z) > radius) {
        // The cyclist still shares the frame's skeleton and lifetime.
        if (!a.departure?.cycle) retire(a);
      } else count[a.kind]++;
    }
    // Reserve part of the ordinary crowd for arrivals from the station.
    // Once they have waited at perron 1, the same people walk on across
    // the square and occupy ordinary slots again.
    if (Math.hypot(p.x - 1022, p.z + 191) < 50) {
      const door = stationPassengers.at(0), cap = capacity.walking * (1 - 0.59 * night);
      const places = Math.floor(cap / 3);
      let travelling = 0, clear = true;
      for (const a of actors) {
        if (a.path === stationPassengers) travelling++;
        if (Math.hypot(a.root.position.x - door.x, a.root.position.z - door.z) < 1.4) clear = false;
      }
      if (time >= nextFromHall && travelling < places && count.walking < cap && clear &&
          nav.positionOpen(door) && !blockedSpace(door, 'walking') && Math.hypot(p.x - door.x, p.z - door.z) > 2.5) {
        const a = create('walking', stationPassengers, 0, 1, 0, 1.38, 0, '');
        a.junction = { path: returnToSquare, at: returnToSquare.length, direction: -1, side: 0.39 };
        a.root.userData.stationPassenger = true;
        nextFromHall = time + 10 + 3 * random(serial);
        count.walking++;
        travelling++;
      }
      count.walking += Math.max(0, places - travelling);
    }
    const stopped = jumped && visible.find((b) => b.here === 'J.Stasstraat' && Math.hypot(p.x - b.position.x, p.z - b.position.z) < 45);
    const nearby = new Set<Route>();
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const group = routes.get(cell(p.x, p.z) + i + j * 100);
        if (group) for (const route of group) nearby.add(route);
      }
    const candidates = [...nearby]
      .map((r) => ({ ...r, ...r.path.nearest(p) }))
      .filter((r) => r.distance < 140)
      .sort((a, b) => a.distance - b.distance);
    for (const route of candidates) {
      const { path, mode, oneway, name, id, at, distance, market } = route;
      const nearest = path.at(at);
      const traffic = roadTraffic(name, nearest.x, nearest.z);
      const onFoot = fittedWalk(path),
        localBike = fittedRide(path);
      const shopping =
        mode === 'plaza' &&
        (name === 'Diestsestraat' || name === 'Brusselsestraat' || name === 'Leopold Vanderkelenstraat');
      const bustling = market || mode === 'plaza' || name === 'Bondgenotenlaan';
      const interior = mode === 'plaza' && name === 'Martelarenplein' ? plazaInterior(path) : 0;
      const queue = stopped && name === 'Bondgenotenlaan' && mode === 'road' ? busApproach(path, stopped) : undefined;
      const order: Kind[] = queue ? ['driving', 'walking', 'cycling'] : ['walking', 'cycling', 'driving'];
      for (const kind of order) {
        if (
          (kind !== 'driving' && name === 'Lüdenscheidsingel' && nearEngels(nearest.x, nearest.z)) ||
          !throughTraffic(route, kind, 1, U.uHour.value) ||
          // The two paved routes and the new crossing replace walkers
          // drifting along the centre of the Rector bus lane.
          (kind === 'walking' && (traffic || (name === 'Rector De Somerplein' && mode === 'road')))
        )
          continue;
        if (distance > reach[kind]) continue;
        const stride = shopping ? 4.8 : bustling ? 7 : 19;
        const spacing = onFoot
          ? 46
          : localBike
            ? 148
            : id < 0
              ? (path === rectorWalk ? 28 : 13)
              : kind === 'driving'
                ? (traffic?.driving ?? 67)
                : kind === 'cycling'
                  ? (traffic?.cycling ?? (bustling ? 29 : 67))
                  : stride;
        const offset = random(id + spacing) * spacing;
        const radius = reach[kind];
        for (let i = Math.floor((at - radius) / spacing); i * spacing < at + radius; i++) {
          if (count[kind] >= capacity[kind] * (1 - 0.59 * night)) break;
          const seed = id * 100 + i * 7 + spacing;
          const entry = kind !== 'walking' && (kind === 'driving' ? turns : cycleTurns).get(path)?.entry;
          // Feed the junction from both approaches. The first spawn slot on
          // the avenue otherwise sends every car away from the station.
          const following = kind === 'driving' && queue?.place(i, spacing);
          const direction = following ? following.direction :
            entry && i === 0 ? entry.direction :
            !throughTraffic(route, kind, -1, U.uHour.value) || random(seed) > 0.5 ? 1 : -1;
          const speed =
            (kind === 'walking' ? 1.31 : kind === 'cycling' ? (localBike ? 3.42 : 4.18) : (traffic?.speed ?? 7.6)) *
            (0.85 + 0.3 * random(seed + 2));
          const s = following ? following.at : i * spacing + offset + ((time * speed * direction) % spacing);
          if (queue && kind === 'driving' && !following && queue.reserved(s, direction)) continue;
          if (s < 2 || s > path.length - 2) continue;
          if (entry && (s - entry.at) * entry.direction >= 0) continue;
          let side =
            mode === 'road'
              ? kind === 'walking'
                ? 4.15 + random(seed + 3) * 1.6
                : kind === 'cycling'
                  ? cycleOffset
                  : oneway
                    ? 0
                    : laneOffset
              : mode === 'plaza'
                ? name === 'Muntstraat'
                  ? 0.27 + random(seed + 3) * 0.17
                  : (shopping && kind === 'walking' ? 0.76 : 0.25) + random(seed + 3) * 1.72
                : 0.39;
          if (market) {
            // Leave pedestrians room to pass behind the seats on the perimeter.
            side = mode === 'path' ? 1.55 + random(seed + 3) * 0.32 : 0.53 + random(seed + 3) * 0.42;
          }
          if (onFoot) side = 0.13;
          if (localBike) side = 0;
          if (interior) side = (0.65 + side) * interior * direction;
          const pos = path.at(s, side, direction),
            d = Math.hypot(p.x - pos.x, p.z - pos.z);
          // Feed this crossing from upstream so even the first vehicles
          // enter under a green light and never appear across the zebras.
          if (inBierbeekJunction(pos.x, pos.z) || crossingSpawn(pos, kind)) continue;
          if (d > (bustling ? radius : radius * 0.89) || d < (jumped ? 4 : Math.min(32, path.length * 0.32))) continue;
          if (!open(nav, path, pos) || !open(nav, path, path.at(s + direction * 2, side, direction))) continue;
          let tooClose = false;
          for (const a of actors) {
            const min =
              kind === 'driving' || a.kind === 'driving' ? 4 : kind === 'cycling' || a.kind === 'cycling' ? 2.25 : 1.1;
            if (
              (a.path === path && a.kind === kind && Math.abs(a.at - s) < (following ? 10 : spacing * 0.54)) ||
              Math.hypot(a.root.position.x - pos.x, a.root.position.z - pos.z) < min
            ) {
              tooClose = true;
              break;
            }
          }
          if (queue && kind === 'driving' && visible.some((b) => b.covers(pos, 2.55))) continue;
          if (tooClose || blockedSpace(pos, kind, pos.heading - Math.PI / 2)) continue;
          const source = kind === 'walking' ? '' : kind + ':' + id + ':' + i;
          if (
            source &&
            (claimed.has(source) ||
              shared.some((v) => v.key === source) ||
              Array.from(actors).some((a) => a.root.userData.trafficId === source))
          )
            continue;
          create(kind, path, s, direction, side, speed, random(seed), source);
          count[kind]++;
        }
      }
    }
  }

  let lastBell: number | undefined, warned: Traveller | undefined;
  function update(
    p: Point,
    nav: WalkGrid,
    dt: number,
    night: number,
    contacts: ReturnType<typeof contactShadows>,
    casters: T.Object3D[],
    rider?: Cycle,
    bell?: number,
    camera?: T.Vector3,
    thanking?: (obj: T.Object3D) => boolean,
    rain = 0,
    offered?: Traveller['bike'],
    land: (event: Impact) => void = () => {},
    practice?: PracticeRide,
  ) {
    // Give the first pavement draw the whole frame. While the routes
    // load, build one shared body per subsequent update. The van needs
    // its courier model, so leave it to the normal arrival path.
    if (!routes.size && nextCabin < 3 && time > 0) cabins.keep(nextCabin++);
    time += dt;
    poses?.update();
    parkedMotors(p, contacts, casters);
    const waitingNow = waitingBike;
    waitingBike = undefined;
    function atStop(group: typeof waiting, people: typeof passengers, standing: number, seed: number, near: Point, letter: string) {
      if (Math.hypot(p.x - near.x, p.z - near.z) >= 64) {
        while (group.length) group.pop()!.dispose();
        return;
      }
      for (const [i, spot] of people.entries()) {
        const seated = i >= standing;
        if (!group[i]) {
          const actor = pedestrian(seed + i, seated ? 'bench' : 'bystander', false, undefined, poses);
          actor.root.name = seated && letter === 'B' ? 'Bench visitor' : 'Platform ' + letter + ' · Waiting';
          actor.root.rotation.y = spot.yaw;
          scene.add(actor.root);
          group.push(actor);
        }
        const { x, z, yaw } = spot;
        const actor = group[i],
          y = floor(x, z) + (seated ? 0 : 0.015);
        actor.root.position.set(x, y, z);
        actor.setRain(rain);
        actor.update(dt, 0, false, seated ? 'seated' : undefined);
        actor.root.visible = !camera || Math.hypot(camera.x - x, camera.z - z) > 0.48 || camera.y - y > 2.22;
        if (!actor.root.visible) continue;
        if (Math.hypot(x - p.x, z - p.z) < 26) casters.push(actor.root);
        contacts.add(x, y - 0.015, z, yaw, false);
      }
    }
    atStop(waiting, passengers, waitingAtShelter.length, 176, margaretha, 'B');
    atStop(waitingA, passengersA, 0, 248, rectorSeats[2], 'A');
    // A following bus still needs room for the rear bumper after the
    // player steps out and the parked vehicle stops accepting input.
    if (!rider?.taken?.busy) boarding = undefined;
    zebra.reset();
    if (Math.abs(p.x - 204) < 160 && Math.abs(p.z - 56) < 150) {
      if (!rider && !service.onboard) zebra.walker(p);
      for (const a of actors) {
        if (a.kind === 'walking') zebra.walker(a.root.position, a.root.rotation.y);
        else zebra.vehicle(a.root.position, a.kind, a.root.rotation.y + Math.PI / 2);
      }
    }
    const visible = service.update(p, dt, contacts, casters, blockedSpace);
    if ((interval -= dt) <= 0 || Math.hypot(lastX - p.x, lastZ - p.z) > 26) {
      refresh(p, nav, night, visible);
      if (routes.size) cabins.afterRefresh();
      interval = 1.5;
    }
    if (bell !== lastBell || !rider) {
      warned = rider && bell !== undefined ? bellListener(p, rider, nav, actors) : undefined;
      lastBell = bell;
    }
    priority.update(actors, dt);
    if (pair) {
      const traffic: Point[] = [];
      for (const other of actors)
        if (other.path !== acrossLadeuze && nearLadeuze(other.root.position) < 31) traffic.push(other.root.position);
      pair.motion.advance(
        pair.walkers.some(a => a.reaction) ? 0 : dt, p, !!rider, !!warned && pair.walkers.includes(warned), traffic,
        (q) => nav.positionOpen(q) && !blockedSpace(q, 'walking'),
        pair.walkers.some((a) => thanking?.(a.root)),
      );
      for (const [i, pose] of pair.motion.positions().entries()) Object.assign(pair.walkers[i], pose);
    }
    for (const a of actors) {
      a.walk?.setRain?.(rain);
      const crossing = !a.walk && (a.bike ? cycleTurns : turns).get(a.path);
      if (crossing && a.direction === crossing.entry.direction) {
        const travelled = (a.at - crossing.entry.at) * a.direction;
        if (travelled >= 0) {
          a.junction = crossing.exit;
          a.path = crossing.path;
          a.side = 0;
          a.direction = 1;
          a.at = travelled;
        }
      }
      const { path, root, kind, side, departure } = a;
      if (departure) departure.age += dt;
      const level = elevation(path, a.at);
      const above = path === ramp ? Math.abs(root.position.y - riderFloor(p.x, p.z)) > 2.3 :
        onBridge.has(path) && (onStationDeck(root.position) || onEngelsDeck(root.position));
      const { x, z } = root.position,
        d = Math.hypot(x - p.x, z - p.z);
      if (a.reaction && a.walk) {
        const reaction = a.reaction;
        const clear = (q: Point) => open(nav, path, q) && !service.covers(q) && !blockedSpace(q, 'walking');
        let done = reactToTraffic(a.walk, reaction, dt, level, clear, land);
        // A vehicle can park across the return path during recovery.
        // Rejoin a little farther along the pavement without warping.
        if (reaction.blocked > 1 && path !== acrossLadeuze && !onBridge.has(path) && path !== ramp) {
          const route = pavement(root.position, root.rotation.y, [{ path, mode: 'path' }], nav, q => !clear(q));
          reaction.blocked = 0;
          if (route.path.length > 0.1) {
            Object.assign(a, route, { at: 0, direction: 1, side: 0, turning: false });
            done = true;
          }
        }
        if (done) {
          a.reaction = undefined;
          a.safeUntil = time + 0.85;
        }
        if (d < 26) casters.push(root);
        const q = root.position;
        const grounded = reaction.stumble || reaction.age >= reaction.flight;
        contacts.add(q.x, level(q.x,q.z), q.z, reaction.angle, false, 1, grounded ? .84 : .48, grounded ? 1.26 : .68);
        continue;
      }
      if (departure?.cycle && d > reach.cycling + 18) {
        // Keep the rider anchored while the frame is in another district.
        a.walk!.update(0, 0);
        continue;
      }
      // A walker can step through the space between the shoulder camera
      // and the player. Keep their head outside the lens in either view.
      const close =
        camera &&
        kind !== 'driving' &&
        Math.hypot(camera.x - x, camera.z - z) < 0.48 &&
        camera.y - root.position.y < 2.22;
      // Route spawns and sharp turns can overlap the bus before the
      // walker has time to move aside. Keep the cabin clear.
      root.visible =
        !!departure || (!close && !visible.some((bus) => bus.covers(root.position, kind === 'driving' ? 0.61 : 0.17)));
      // Slow down on the approach and accelerate out of the curve.
      if (a.passing && d > 3) a.passing = false;
      const pace =
        kind === 'driving' && a.junction
          ? 1 - 0.44 * T.MathUtils.smoothstep(Math.min(a.at, path.length - a.at), 0, 5)
          : 1;
      let crossingSpeed: number | undefined;
      if (a.walk) {
        const ahead = path.at(a.at + a.direction * 0.48, side, a.direction);
        const clear = a.junction || open(nav, path, ahead);
        // Shorten the stride before a wall, then build speed over the next step.
        a.pace = T.MathUtils.damp(a.pace, clear ? 1 : 0.35, 7, dt);
        if (practice && d < 15 && !departure && !a.junction && path !== acrossLadeuze) {
          crossingSpeed = crossingStep(practice, root.position, ahead.heading, a.speed);
          if (crossingSpeed !== undefined) a.pace = Math.min(a.pace, crossingSpeed / Math.max(0.01, a.speed));
        }
      }
      let braking = false;
      if (a.bike) {
        const ahead = path.at(a.at + a.direction * 1.75, side, a.direction);
        const facing = root.rotation.y + Math.PI / 2;
        const bend = Math.cos(ahead.heading - facing);
        // Roll away progressively and ease off on a tight approach.
        let target = a.wait ? 0 : a.turning ? 0.3 : 0.48 + 0.52 * T.MathUtils.smoothstep(bend, 0.4, 1);
        // Brake before the hard stop line when a player blocks the lane.
        if (d > 6) a.offeredAt = a.yieldingAt = undefined;
        if (!above && !service.onboard && d < 5) {
          const along = (p.x - x) * Math.sin(facing) + (p.z - z) * Math.cos(facing);
          const across = (p.x - x) * Math.cos(facing) - (p.z - z) * Math.sin(facing);
          if (!offered && a === waitingNow && a.offeredAt === undefined) {
            a.yieldingAt ??= time;
            if (time - a.yieldingAt < 2.4) target = 0;
          }
          if (a.bike === offered && !a.passing) {
            a.offeredAt ??= time;
            // Once stopped for a walker, stay there. Accelerating into
            // the same walker would make the prompt flicker each frame.
            const gap = a.yieldingAt === undefined ? along : 0;
            target = Math.min(target, yieldToPlayer(gap, across, time - a.offeredAt));
          }
          if (along > 0 && Math.abs(across) < 0.55)
            target = Math.min(target, 0.12 + 0.88 * T.MathUtils.smoothstep(along, 1.7, 4.8));
        }
        braking = target < a.pace - 0.02;
        a.pace = T.MathUtils.damp(a.pace, target, target < a.pace ? 7 : 1.6, dt);
        if (practice && d < 16) {
          for (const other of actors) {
            if (!other.crossingLook || !other.root.visible) continue;
            const limit = followingSpeed(root.position, facing, other.root.position);
            if (limit < a.pace * a.speed) {
              braking = true;
              a.pace = limit / a.speed;
            }
          }
        }
      }
      if (a.vehicle) {
        // Slow for a person in the lane, and build speed progressively
        // after a stop. The collision check below still has the final say.
        const yaw = root.rotation.y;
        const ahead = (p.x - x) * Math.cos(yaw) - (p.z - z) * Math.sin(yaw);
        const across = (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw);
        const clear = above || service.onboard || ahead < 0 || Math.abs(across) >= 1.36;
        // A driver passing close on the left eases to a stop beside
        // the player. Keep yielding until the player steps away.
        const alongside = a.occupied && !a.passing && !above && !service.onboard && across < -1.35 && across > -2.05 && ahead > -1.42;
        const stopping = alongside ? -0.34 : 3.85;
        const target = clear && !alongside ? pace : Math.min(pace, Math.sqrt(Math.max(0, 7 * (ahead - stopping))) / a.speed);
        a.pace = Math.min(target, a.pace + (dt * 2.8) / a.speed);
      }
      let travel = dt * a.speed * a.pace;
      let atRed = false;
      if (kind === 'walking') {
        atRed = zebra.waitAtKerb(root.position, root.rotation.y);
      } else {
        const direction = root.rotation.y + Math.PI / 2;
        let room = Math.min(priority.room(a), zebra.room(root.position, direction, kind));
        if (a.vehicle && alongAvenue(root.position, direction)) {
          for (const bus of visible)
            room = Math.min(room, queueRoom(root.position, direction, bus.position, bus.position.heading, true));
          for (const other of actors)
            if (other !== a && other.vehicle)
              room = Math.min(room, queueRoom(root.position, direction, other.root.position, other.root.rotation.y + Math.PI / 2, false));
        }
        if (room < Infinity) {
          braking = true;
          atRed = room <= 0.005;
          a.pace = Math.min(a.pace, Math.sqrt(6 * room) / a.speed);
          travel = Math.min(room, dt * a.speed * a.pace);
        }
      }
      if (inBierbeekJunction(x, z, 22)) {
        const heading = root.rotation.y + (a.walk ? 0 : Math.PI / 2);
        const room = crossingRoom(x, z, Math.sin(heading), Math.cos(heading), kind, Date.now() / 1000);
        const approach = a.walk ? 0.78 : a.bike ? 3.6 : 8;
        if (room < approach) {
          braking = true;
          atRed = room <= 0.005;
          travel = Math.min(room, travel * Math.sqrt(room / approach));
        }
      }
      const passenger = path === stationPassengers;
      const waiting = passenger && (a.platformUntil ?? 0) > time;
      if (passenger) {
        if (a.at <= 13.5 && crossingAtHall(visible)) travel = Math.min(travel, 13.5 - a.at);
        if (a.at < platformWait) travel = Math.min(travel, platformWait - a.at);
        for (const other of actors) {
          if (other.path === path && other.at > a.at && other.at - a.at < 0.98) atRed = true;
        }
        atRed ||= waiting || travel === 0;
      }
      // The pair have already checked both footfalls together. A second
      // independent sidestep here would split them on the next frame.
      const paired = path === acrossLadeuze;
      const step = paired ? a.at : a.at + travel * a.direction;
      const exit = step >= path.length ? a.junction : undefined;
      const next = exit ? exit.at + (step - path.length) * exit.direction : step;
      // Resume the right-hand cycle track before the curved section.
      // Carry any offset from yielding to a bus back over the remaining
      // approach, with no lateral step when joining the turn.
      const bend = a.bike && cycleTurns.get(path);
      const approach = bend && Math.abs(a.at - bend.entry.at) < 24;
      if (approach) {
        const change = Math.min(1, travel / Math.max(0.01, Math.abs(a.at - bend.entry.at)));
        a.side += (cycleOffset - side) * change;
      }
      const pos = exit ? exit.path.at(next, exit.side, exit.direction) : path.at(next, a.side, a.direction);
      const edge = !a.junction && (next < 0.1 || next > path.length - 0.1);
      if (edge && connect(a, nav)) continue;
      const turn = edge || !open(nav, path, pos);
      if (turn) {
        // A rider already on a shopping street can finish the trip when
        // access changes, but cannot turn back into the restricted lane.
        const limit = a.bike && cycleLimits.get(path);
        if (kind === 'driving' || a.turning || (limit && !throughTraffic(limit, kind, -a.direction, U.uHour.value))) {
          if (d > 20 && !departure) retire(a);
          else if (a.vehicle) a.vehicle.follow(x, z, dt);
          else if (a.bike) a.bike.update(dt, 0, 0);
          else if (a.walk) {
            a.pace = a.lateral = 0;
            a.walk.update(dt, 0);
          }
          continue;
        }
        a.direction *= -1;
        a.side *= -1;
        a.wait = 0.6;
        a.turning = true;
      }
      const dx = Math.sin(pos.heading),
        dz = Math.cos(pos.heading);
      const blocked = (target: Point, front: number, w: number) => {
        const u = target.x - x,
          v = target.z - z,
          along = u * dx + v * dz;
        return along > 0 && along < front && Math.abs(u * dz - v * dx) < w;
      };
      const car = kind === 'driving',
        bike = kind === 'cycling';
      if (!paired && !above && !service.onboard && blocked(p, car ? 3.9 : bike ? 1.7 : 0.72, car ? 1.36 : 0.46)) a.wait = 0.19;
      if (a.walk && !paired) {
        // A parked car can extend across a footpath. Start sidestepping
        // before reaching its bumper, using the normal swept walk below.
        const estate = parked?.root.position;
        if (estate && !a.junction && !turn && Math.hypot(x - estate.x, z - estate.z) < 7) {
          const across = (estate.x - x) * dz - (estate.z - z) * dx;
          for (let look = 0.45; look <= 3.6; look += 0.45) {
            if (!parked.blocks({ x: x + look * dx, z: z + look * dz }, kind)) continue;
            const away = across > 0 ? 1 : -1;
            const step = side + dt * away * 1.35;
            if (nav.positionOpen(path.at(next, step + 0.2 * away, a.direction))) {
              a.side = step;
              Object.assign(pos, path.at(next, step, a.direction));
            }
            break;
          }
        }
        if (!rider && d < 3.6 && !turn && !a.junction && blocked(p, 3.55, 0.72)) {
          const away = (p.x - x) * dz - (p.z - z) * dx > 0 ? 1 : -1;
          const step = side + dt * away * 1.16;
          const pass = path.at(next, step, a.direction);
          if (nav.positionOpen(pass) && nav.positionOpen(path.at(next, step + 0.16 * away, a.direction))) {
            a.side = step;
            pos.x = pass.x;
            pos.z = pass.z;
            a.wait = 0;
          }
        }
        if (rider && d < 13 && !a.junction && !turn && crossingSpeed === undefined) {
          const step = makeRoom(p, rider, root.position, pos.heading, a === warned);
          if (step === 0) a.wait = 0.21;
          else if (step !== undefined && Math.abs(a.side) < 5.4) {
            const offset = side + dt * step;
            const yielding = path.at(next, offset, a.direction);
            const clear = (q: Point) => {
              if (!nav.positionOpen(q) || blockedSpace(q, kind) || visible.some((b) => b.covers(q, 0.28))) return false;
              for (const other of actors) {
                if (other === a) continue;
                const target = other.root.position;
                if (Math.hypot(target.x - q.x, target.z - q.z) < (other.vehicle ? 2.8 : other.bike ? 1.2 : 0.52))
                  return false;
              }
              return true;
            };
            if (canStepAside(a, next, offset, clear)) {
              a.side = offset;
              pos.x = yielding.x;
              pos.z = yielding.z;
              a.wait = 0;
            } else if (a.lateral * step > 0) a.lateral = 0;
          }
        }
        for (const other of actors) {
          if (other === a || other.kind !== 'walking') continue;
          if (path === rectorWalk && path === other.path) {
            if (a.direction === other.direction && blocked(other.root.position, 0.9, 0.68)) a.wait = 0.19;
            continue;
          }
          if (departure || other.departure) {
            // Start the sidestep early enough for the displaced walker
            // to join the flow, leaving the neighbouring lane open.
            const q = other.root.position;
            if (!blocked(q, 2.35, 0.79)) continue;
            const away = (q.x - x) * dz - (q.z - z) * dx > 0 ? 1 : -1;
            const shift = side + dt * away * 1.34;
            if (!a.junction && nav.positionOpen(path.at(next, shift + 0.16 * away, a.direction))) {
              a.side = shift;
              Object.assign(pos, path.at(next, shift, a.direction));
            }
            if (Math.hypot(q.x - pos.x, q.z - pos.z) < 0.56) a.wait = 0.12;
            continue;
          }
          if (!blocked(other.root.position, 1.35, 0.49)) continue;
          const beside = path.at(next, side + 0.25, a.direction);
          if (!a.junction && Math.abs(side) < 5.4 && nav.positionOpen(beside)) a.side += dt * 0.42;
          else if (a.speed > other.speed) a.wait = 0.12;
        }
      }
      if (!paired && !car && !turn && !a.junction && !approach && !(a.walk && (path === rectorWalk || onZebra(root.position)))) {
        for (const bus of visible) {
          const step = bus.makeRoom(root.position, pos.heading, a.speed);
          if (step === undefined) continue;
          if (step === 0) a.wait = 0.19;
          else if (Math.abs(a.side) < 5.4) {
            const offset = a.side + dt * step;
            const yielding = path.at(next, offset, a.direction);
            if (nav.positionOpen(yielding)) {
              a.side = offset;
              pos.x = yielding.x;
              pos.z = yielding.z;
            }
          }
          break;
        }
      }
      if (car || bike) {
        for (const bus of visible) if (blocked(bus.position, car ? 10 : 7.6, 2.1)) a.wait = 0.33;
        for (const other of actors)
          if (
            other !== a &&
            Math.abs(other.root.position.y - root.position.y) < 2.5 &&
            blocked(other.root.position, other.kind === 'driving' ? 5.4 : car ? 3 : 1.41, car ? 1.28 : 0.5)
          )
            a.wait = 0.23;
      }
      a.wait = Math.max(0, a.wait - dt);
      const paused = a.walk && thanking?.(root);
      if (
        blockedSpace(pos, kind, pos.heading - Math.PI / 2) ||
        (departure && visible.some((bus) => bus.covers(pos, 0.3)))
      )
        a.wait = 0.19;
      // Crowd yielding can shorten ordinary waits. Let the recovered
      // person finish the gesture and pivot before their first step.
      const reacting = departure && departure.age < (departure.cycle ? 1.98 : 2.14);
      let moving = !atRed && !a.wait && !turn && !paused && !reacting && crossingSpeed !== 0;
      if (a.walk && !paired) {
        if (!moving) {
          if (!turn) a.side = side;
          a.lateral = a.pace = 0;
        } else if (!a.junction && dt > 0) {
          // A person may yield to a walker, a cyclist and a bus in one frame.
          // Ease into a single sidestep and recheck the curved path at that offset.
          if (path === rectorWalk) a.side += (0.39 - a.side) * (1 - Math.exp(-dt * 2));
          const wanted = T.MathUtils.clamp((a.side - side) / dt, -1.65, 1.65);
          a.lateral = T.MathUtils.damp(a.lateral, wanted, 12, dt);
          a.side = side + a.lateral * dt;
          if (fittedWalk(path)) a.side = T.MathUtils.clamp(a.side, -0.2, 0.2);
          // Stay within the opening in the glass railing.
          if (path === rectorWalk) a.side = T.MathUtils.clamp(a.side, -0.55, 0.55);
          const adjusted = path.at(next, a.side, a.direction);
          // Momentum may carry a sidestepping pedestrian farther than
          // their requested offset. Check the actual footfall as well.
          if (blockedSpace(adjusted, kind, adjusted.heading - Math.PI / 2)) {
            a.side = side;
            a.lateral = a.pace = 0;
            moving = false;
          } else if (nav.positionOpen(adjusted) && (!rider || d >= 13 || clearPath(nav, root.position, adjusted, 0.05))) {
            Object.assign(pos, adjusted);
          } else {
            a.side = side;
            a.lateral = 0;
            Object.assign(pos, path.at(next, side, a.direction));
            if (rider && d < 13 && !clearPath(nav, root.position, pos, 0.05)) moving = false;
          }
        } else a.lateral = 0;
      }
      // A stopped cyclist cannot accumulate sidesteps to apply on restart.
      if (bike && !moving && !turn) a.side = side;
      if (moving) {
        if (exit) {
          Object.assign(a, exit);
          a.junction = undefined;
          if (passenger) {
            a.platformUntil = undefined;
            delete root.userData.stationPassenger;
          }
        }
        a.turning = false;
        if (passenger && a.at < platformWait && next >= platformWait) a.platformUntil = time + 6 + a.slot * 0.65;
        a.at = next;
        if (!car) root.position.set(pos.x, level(pos.x, pos.z) + (bike ? 0.003 : 0.015), pos.z);
      }
      if (a.vehicle) {
        if (!moving) a.pace = 0;
        a.vehicle.follow(moving ? pos.x : x, moving ? pos.z : z, dt);
      }
      // Off-centre walks cover different distances on the inside and outside
      // of a bend. Face the actual travel, including a sidestep off the route.
      const stride = a.walk && moving && dt ? Math.hypot(pos.x - x, pos.z - z) / dt : 0;
      const heading = waiting ? -2.25 : paused
        ? Math.atan2(p.x - x, p.z - z)
        : stride > 0.1
          ? Math.atan2(pos.x - x, pos.z - z)
          : pos.heading;
      const delta = heading - (a.walk ? 0 : Math.PI / 2) - root.rotation.y;
      const angle = Math.atan2(Math.sin(delta), Math.cos(delta));
      const change = angle * (1 - Math.exp(-dt * (a.walk ? 15 : 8)));
      const before = root.rotation.y;
      const turnLimit = dt * (bike ? 4.8 : 6.4);
      if (!car && (!departure || departure.age > (departure.cycle ? 1.43 : 1.59)))
        root.rotation.y += T.MathUtils.clamp(change, -turnLimit, turnLimit);
      if (bike) {
        const span = 0.55;
        const slope = (level(x + dx * span, z + dz * span) - level(x - dx * span, z - dz * span)) / (span * 2);
        root.rotation.z = T.MathUtils.clamp(Math.atan(slope), -0.21, 0.21);
      }
      if (a.walk) {
        const previous = a.walk.footfall;
        const react = departure && !departure.cycle && departure.age < 1.98;
        const pivot = reacting && dt && !departure.cycle ? (Math.abs(root.rotation.y - before) * 0.17) / dt : 0;
        const yielding = crossingSpeed !== undefined && crossingSpeed < a.speed;
        if (yielding || a.crossingLook) {
          const towards = Math.atan2(p.x - x, p.z - z) - root.rotation.y;
          const glance = crossingLook(a.crossingLook ?? 0, yielding, towards, dt);
          a.crossingLook = Math.abs(glance) > 0.005 ? glance : undefined;
        }
        const look = a.crossingLook ? { glance: a.crossingLook } : undefined;
        a.walk.update(dt, Math.max(stride, pivot), false, react ? { kind: 'protest', time: departure.age } : look);
        const foot = a.walk.footfall;
        if (d < 14 && root.visible && foot && audio.audible) {
          const contact = previous && foot !== previous ? foot : undefined;
          const ankle = contact && root.getObjectByName(contact === 'left' ? 'ikfootL' : 'ikfootR');
          audio.walker(ankle?.getWorldPosition(new T.Vector3()) ?? root.position, stride, contact);
        }
      }
      if (a.bike) {
        const advance = Math.hypot(root.position.x - x, root.position.z - z);
        const rate = dt ? (root.rotation.y - before) / dt : 0;
        const coasting = a.bike.update(dt, advance, rate, braking, d);
        if (root.visible && d < 24) audio.vehicle(root.id, 'bike', root.position, dt ? advance / dt : 0, coasting);
      }
      if (!root.visible || departure?.cycle) continue;
      if (car && d < 50) {
        const speed = moving && dt ? Math.hypot(root.position.x - x, root.position.z - z) / dt : 0;
        audio.vehicle(root.id, a.slot === 3 ? 'van' : 'car', root.position, speed);
      }
      if (d < 26) casters.push(root);
      if (d < 45)
        contacts.add(
          root.position.x,
          root.position.y - (car ? 0 : bike ? 0.003 : 0.015),
          root.position.z,
          a.walk ? root.rotation.y : car ? root.rotation.y + Math.PI / 2 : pos.heading,
          false,
          car ? 2 : 1,
          car ? 2.45 : 0.84,
          car ? 5.5 : bike ? 2.35 : 0.94,
        );
      if (!car) contacts.detail(root, bike, d, level);
    }
    for (const a of actors) a.occupied?.seat(dt);
    for (const bike of taken.keys()) {
      const { root, torso } = bike;
      const { x, y, z } = root.position;
      const d = Math.hypot(p.x - x, p.z - z);
      const npc = torso.getWorldPosition(new T.Vector3());
      const away = Math.hypot(p.x - npc.x, p.z - npc.z);
      // Parked frames belong to this street visit. Cull the shared draw
      // at a distance, retaining the skeleton, materials and wheel phase.
      root.visible = rider?.taken?.bike === bike || Math.min(d, away) <= reach.cycling + 18;
      if (!root.visible) continue;
      if (Math.min(d, away) < 26) casters.push(root);
      if (d < 45) contacts.add(x, y - 0.003, z, root.rotation.y + Math.PI / 2, false, 1, 0.84, 2.35);
      if (away < 45 && Math.hypot(npc.x - x, npc.z - z) > 0.55)
        contacts.add(npc.x, floor(npc.x, npc.z), npc.z, root.rotation.y, false);
    }
    audio.playWalkers(footing);
  }
  return {
    update,
    offer,
    motorReady: (bay: Bay) => !!display.get(bay)?.root.visible,
    pickup,
    collect,
    observe,
    describe,
    blocksBike,
    bump,
    depart,
    service,
    traffic: () => actors,
    rainwear(view: T.Frustum, part: 'hood' | 'coat') {
      for (const actor of actors) {
        if (!actor.walk?.rainwear || !inView(actor.root, view)) continue;
        const mesh = actor.walk.rainwear(part);
        if (mesh) return mesh;
      }
      for (const actor of waiting) {
        if (!inView(actor.root, view)) continue;
        const mesh = actor.rainwear(part);
        if (mesh) return mesh;
      }
    },
    // Snapshot nearby traffic once per frame for the motorcycle wheel
    // sweeps. Leave room to pull away if a moving car already overlaps.
    motorPath(grid: Pick<WalkGrid, 'positionOpen'>, at: Point) {
      const nearby: Traveller[] = [];
      const ground = riderFloor(at.x, at.z);
      for (const actor of actors) {
        const { root, kind, slot } = actor;
        const p = root.position;
        if (!root.visible || kind !== 'driving' || Math.abs(p.x - at.x) > 10 || Math.abs(p.z - at.z) > 10) continue;
        if (Math.abs(p.y - ground) > 0.98) continue;
        if (!overlaps(slot, p, root.rotation.y, at, 'walking')) nearby.push(actor);
      }
      if (!nearby.length) return grid;
      return {
        positionOpen: (p: Point) =>
          grid.positionOpen(p) &&
          !nearby.some(({ root, slot }) => overlaps(slot, root.position, root.rotation.y, p, 'walking')),
      };
    },
    walkerNear(p: Point) {
      for (const a of actors) {
        if (!a.walk || a.departure?.cycle || !a.root.visible) continue;
        const q = a.root.position;
        if ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 0.67 ** 2) return true;
      }
      return false;
    },
    walkers: () =>
      Array.from(actors)
        .filter((a) => a.walk && !a.departure?.cycle && a.root.visible)
        .map((a) => a.root),
    dispose() {
      service.dispose();
      for (const actor of [...waiting, ...waitingA]) actor.dispose();
      for (const a of actors) retire(a);
      cabins.dispose();
      for (const { root } of display.values()) {
        scene.remove(root);
        root.skeleton.dispose();
      }
      for (const { root } of taken.keys()) {
        root.removeFromParent();
        root.skeleton.dispose();
      }
      for (const c of cycles.values()) c.geometry.dispose();
      body.dispose();
    },
  };
}
