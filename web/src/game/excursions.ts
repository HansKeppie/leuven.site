import { basketBase } from './basketMotion.ts';
import { basinZip, libraryZip, zipHeading as heading, cableY } from './zipMotion.ts';
import { wingMotion } from './wingMotion.ts';
import { ground as field, riversideLaunch } from '../../../shared/denDreef.ts';
import { launch, balconyWalk, balconyY, belfry, front } from '../../../shared/bibliotheek.ts';
import { BalloonTour } from './balloon.ts';
import { lawn } from '../../../shared/arenberg.ts';
import { spireApproach } from '../../../shared/stadhuis.ts';
import { squareRoof } from '../../../shared/martelarenplein.ts';
import { climbResponse, nearestThermal } from './gliderLift.ts';
import * as T from 'three';
import { deck, terraceView, terraceLaunch, roofWalk } from '../../../shared/kunsten.ts';
import { moveRunner, type Explorer, type GameInput, type Point, type WalkGrid } from '../../../shared/game.ts';
import { buildingTileMargin, packedMesh, tracePackedMesh, type PackedMesh } from '../../../shared/packedMesh.ts';
import type { Engine } from '../engine/engine.ts';
import { canResume } from './returnPoint.ts';
import { touchdown, landingRing } from './gliderLanding.ts';
import { precisionLanding, distanceToCentre } from './precisionLanding.ts';
import { gliderCourse } from './gliderCourse.ts';
import { modelFile } from './pedestrian.ts';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';

export const entrance = { x: 462, z: 175 };
export { launch };
export type Flight = 'deck' | 'terrace' | 'glide' | 'zip' | 'balloon';
export type Outing = Flight | 'riverside' | 'precision' | 'basin';
export function excursions(
  scene: T.Scene,
  en: Engine,
  floor: (x: number, z: number) => number,
  extraRoof: (x: number, z: number) => number = () => -Infinity,
) {
  const trip = new BalloonTour();
  const course = gliderCourse(scene, launch, heading);
  const structures = new T.Group();
  const wing = wingMotion();
  const precision = precisionLanding(scene);
  let takeoff: (Point & { y: number; riverside: boolean }) | undefined;
  const indicator = landingRing(scene, floor);
  let preview: Point | undefined;
  scene.add(structures);
  let fromRiverside = false;
  let mode: Flight | undefined,
    y = 0,
    facing = 0,
    progress = 0,
    bank = 0,
    speed = 0;
  let landing: Point | undefined;
  let disposed = false,
    built = false;
  let vertical = 0,
    descent = 0,
    thermal: ReturnType<typeof nearestThermal> | undefined;
  type RoofTile = { mesh?: PackedMesh; cx: number; cz: number; ready: boolean; retryAt?: number };
  const roofs = new Map<string, RoofTile>();
  let waitingForRoofs = false;
  let limited = false;
  let loading = false;
  const down = { x: 0, y: -1, z: 0 };
  function height(x: number, z: number) {
    let high = Math.max(floor(x, z) + squareRoof(x, z), extraRoof(x, z));
    for (const { mesh, cx, cz } of roofs.values()) {
      if (!mesh || Math.abs(cx - x) > 500 + buildingTileMargin || Math.abs(cz - z) > 500 + buildingTileMargin) continue;
      const hit = tracePackedMesh(mesh, cx, cz, { x, y: 380, z }, down, 380);
      if (hit) high = Math.max(high, 380 - hit.distance);
    }
    return high;
  }
  // Soaring makes the whole city reachable. Stream the collision geometry
  // ahead of the canopy and keep only the tiles near the current flight.
  function streamRoofs(x: number, z: number) {
    for (const [key, tile] of roofs)
      if (Math.max(Math.abs(x - tile.cx), Math.abs(z - tile.cz)) > 1050) roofs.delete(key);
    const reach = buildingTileMargin + 150;
    for (let tx = Math.floor((x - reach) / 1000); tx <= Math.floor((x + reach) / 1000); tx++)
      for (let ty = Math.floor((-z - reach) / 1000); ty <= Math.floor((-z + reach) / 1000); ty++) {
        const key = tx + '_' + ty;
        const previous = roofs.get(key);
        if (previous && (previous.retryAt === undefined || performance.now() < previous.retryAt)) continue;
        const tile: RoofTile = { cx: tx * 1000 + 500, cz: -ty * 1000 - 500, ready: false };
        roofs.set(key, tile);
        void en.city
          .loadSurfaceTile('b', tx, ty)
          .then((s) => {
            if (disposed || roofs.get(key) !== tile) return;
            // An absent tile or an empty mesh is known open sky. An
            // outstanding or failed request has no safe height estimate.
            if (s) tile.mesh = packedMesh(s);
            tile.ready = true;
          })
          .catch(() => {
            tile.retryAt = performance.now() + 2000;
          });
      }
  }
  function roofsPending(x: number, z: number) {
    // Include the nine-metre roof probe and the shorter landing search.
    // Continue flying while distant tiles are only being prefetched.
    for (const tile of roofs.values())
      if (!tile.ready && Math.max(Math.abs(x - tile.cx), Math.abs(z - tile.cz)) <= 500 + buildingTileMargin + 9)
        return true;
    return false;
  }
  function prepare() {
    if (loading) return;
    loading = true;
    streamRoofs(launch.x, launch.z);
    void modelFile('Parapente').catch(() => {
      loading = false;
    });
  }
  let route = libraryZip;
  const steel = '#273c45';
  function wireGeometry(path: typeof libraryZip) {
    const { heading, finish, height: a } = path;
    const endY = floor(finish.x, finish.z);
    const cable = (t: number) => path.point(t, endY);
    const wire = streetModel();
    for (let i = -1; i < 97; i++) wire.rod(cable(i / 96), cable((i + 1) / 96), 0.036, steel, 10);
    // Leave room ahead of both rollers at the stop.
    for (let i = 0; i < 5; i++)
      wire.rod(cable(1 + 0.0025 + i * 0.00065), cable(1 + 0.00315 + i * 0.00065), 0.11, i % 2 ? steel : '#efa928', 12);
    // Clamp the ends beyond the rider's travel. This keeps both wheels and
    // the swinging harness clear of the crossbeams at launch and landing.
    // Put the harbour crossbeam behind the follow camera on the long deck.
    const anchor = path === basinZip ? -3.5 / 96 : -1 / 96;
    if (anchor < -1 / 96) wire.rod(cable(anchor), cable(-1 / 96), 0.036, steel, 10);
    for (const t of [anchor, 1 + 1 / 96]) {
      const [x, y, z] = cable(t);
      const base = (t < 0 ? a : floor(x, z)) - y - 0.06;
      // The wire and supports use world coordinates. Only the wooden deck
      // below is modeled around a local origin.
      const rx = Math.cos(heading),
        rz = -Math.sin(heading);
      const local = (u: number, v: number): [number, number, number] => [x + rx * u, y + v, z + rz * u];
      for (const s of [-1, 1]) {
        wire.rod(local(s * 1.22, base), local(s * 1.22, 0), 0.081, steel);
        wire.rod(local(s * 1.22, -0.95), local(s * 0.43, 0), 0.054, '#efa928');
      }
      wire.rod(local(-1.35, 0), local(1.35, 0), 0.107, steel);
    }
    return wire.finish();
  }
  const basin = new T.Group();
  basin.name = 'Vaartkom zipline';
  basin.visible = false;
  scene.add(basin);
  let towerRequested = false;
  let retryTower = 0;
  function prepareBasin() {
    if (!basin.children.length) {
      const wire = new T.Mesh(wireGeometry(basinZip), new T.MeshStandardMaterial({ vertexColors: true }));
      wire.name = 'Vaartkom cable';
      basin.add(wire);
      receiveStreetSun(wire);
    }
    if (towerRequested || performance.now() < retryTower) return;
    towerRequested = true;
    void modelFile('Kabeltoren')
      .then(({ scene }) => {
        if (disposed) return;
        const source = scene.getObjectByName('Kabeltoren') as T.Mesh;
        const tower = new T.Mesh(source.geometry.clone(), new T.MeshStandardMaterial({ vertexColors: true }));
        tower.name = 'Kabeltoren';
        tower.position.set(basinZip.start.x, basinZip.height, basinZip.start.z);
        tower.rotation.y = basinZip.heading;
        basin.add(tower);
        receiveStreetSun(tower);
      })
      .catch(() => {
        towerRequested = false;
        retryTower = performance.now() + 3000;
      });
  }
  function structure() {
    built = true;
    const m = streetModel(),
      timber = '#b27d4c';
    // Join the stone balustrade at the edge of the gallery, keeping the walkway clear.
    const bridge = Math.hypot(launch.x - belfry.x, launch.z - belfry.z) - 6.037;
    for (let j = 0; j < 28; j++) m.box(0, -0.09, j * 0.21 - 1.3, 3.8, 0.18, 0.203, timber);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 7; j++)
        m.rod([1.85 * s, 0, (j * bridge) / 6], [1.85 * s, 1.1, (j * bridge) / 6], 0.045, steel);
      for (const h of [0.46, 1.08]) m.rod([1.85 * s, h, 0], [1.85 * s, h, bridge], 0.042, steel);
      m.rod([1.71 * s, -0.22, 0.15], [1.71 * s, -5.7, 6.6], 0.103, steel);
    }
    // Separate meshes let us stow the cable for an unobstructed view.
    const timberwork = m
      .finish()
      .rotateY(front.yaw + Math.PI)
      .translate(launch.x, balconyY, launch.z);
    const mesh = new T.Mesh(timberwork, new T.MeshStandardMaterial({ vertexColors: true }));
    line.name = 'Library cable';
    line.geometry.dispose();
    line.geometry = wireGeometry(libraryZip);
    structures.add(mesh, line);
    receiveStreetSun(structures);
  }
  const line = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ vertexColors: true }));
  function place(p: Explorer, nav: WalkGrid, where: Point) {
    const ground = nav.positionOpen(where) ? where : nav.nearest(where);
    p.x = ground.x;
    p.z = ground.z;
    p.riding = false;
    p.velocity = 0;
    mode = undefined;
    waitingForRoofs = false;
    fromRiverside = false;
    precision.set(false);
    course.reset(false);
    thermal = landing = undefined;
    vertical = descent = 0;
  }
  function aim(p: Explorer) {
    if (!takeoff) return;
    Object.assign(p, { x: takeoff.x, z: takeoff.z, riding: false, velocity: 0 });
    fromRiverside = takeoff.riverside;
    y = takeoff.y;
    p.yaw = Math.atan2(p.x - field.x, p.z - field.z);
    p.pitch = -T.MathUtils.clamp(Math.atan2(y - field.y, distanceToCentre(p)) + 0.1, 0.24, 0.74);
    precision.set(true);
    resetMotion(p, 'glide', false);
  }
  function start(p: Explorer, next: Outing, challenge = false) {
    const practice = next === 'precision';
    if (next === 'precision') {
      // Reuse the current launch, including a balloon's release point.
      if (mode === 'glide' && takeoff) return aim(p);
      next = mode === 'deck' || mode === 'terrace' || (mode === 'balloon' && trip.canGlide) ? 'glide' : 'riverside';
    }
    precision.set(false);
    p.riding = false;
    p.velocity = 0;
    fromRiverside = next === 'riverside';
    route = next === 'basin' ? basinZip : libraryZip;
    if (next === 'basin') {
      prepareBasin();
      Object.assign(p, route.start, { yaw: route.heading, pitch: -0.4 });
      y = route.height;
      return resetMotion(p, 'zip', false);
    }
    prepare();
    const terrace = next === 'terrace';
    const fromMuseum = mode === 'terrace' && next === 'glide' && !challenge;
    if (next === 'riverside') {
      const { x, z, yaw } = riversideLaunch;
      Object.assign(p, { x, z, yaw, pitch: -0.583 });
      y = riversideLaunch.y;
      next = 'glide';
    } else if (next === 'balloon') {
      trip.start(p, floor(lawn.x, lawn.z) + basketBase);
      y = trip.y;
    } else if (mode === 'balloon' && next === 'glide' && !challenge && trip.canGlide) {
      y = trip.y;
      p.pitch = -0.24;
    } else {
      const origin = terrace ? terraceView : fromMuseum ? terraceLaunch : next === 'zip' ? route.start : launch;
      p.x = origin.x;
      p.z = origin.z;
      y = terrace ? deck.floor : fromMuseum ? deck.floor + 3.34 : balconyY;
      p.pitch = terrace ? 0.035 : next === 'deck' ? -0.34 : -0.24;
      p.yaw = terrace || fromMuseum ? terraceView.yaw : next === 'glide' && !challenge ? 1.31 : heading;
    }
    if (next === 'glide') takeoff = { x: p.x, z: p.z, y, riverside: fromRiverside };
    if (practice) return aim(p);
    resetMotion(p, next, challenge);
  }
  function resetMotion(p: Explorer, next: Flight, challenge: boolean) {
    progress = bank = descent = 0;
    waitingForRoofs = false;
    vertical = -1.72;
    thermal = undefined;
    if (next === 'glide') {
      wing.launch();
      streamRoofs(p.x, p.z);
    }
    landing = undefined;
    speed = 11;
    facing = p.yaw;
    course.reset(challenge, y);
    mode = next;
  }
  function update(p: Explorer, nav: WalkGrid, input: GameInput, dt: number, climb = false, reduced = false) {
    limited = false;
    preview = undefined;
    const nearby = Math.hypot(p.x - launch.x, p.z - launch.z) < 245;
    if (nearby && !built) structure();
    if (nearby) prepare();
    structures.visible = nearby;
    if (mode === 'balloon') {
      trip.update(p, dt, climb, input.sprint, reduced);
      y = trip.y;
      vertical = trip.rate;
      facing = trip.heading;
      streamRoofs(p.x, p.z);
    } else if (mode === 'terrace') moveRunner({ move: roofWalk }, p, input, dt);
    else if (mode === 'deck') moveRunner({ move: balconyWalk }, p, input, dt);
    else if (mode === 'zip') {
      progress += dt;
      const { finish } = route;
      const [x, h, z] = route.point(route.progress(progress), floor(finish.x, finish.z));
      p.x = x;
      p.z = z;
      y = h - cableY;
      if (progress >= route.duration) place(p, nav, finish);
    } else if (mode === 'glide' && landing && !climb) {
      bank = T.MathUtils.damp(bank, 0, 4, dt);
      const ground = floor(landing.x, landing.z);
      const altitude = Math.max(0, y - ground);
      const step = Math.min(1, (dt * T.MathUtils.clamp(altitude * 0.95, 1.3, 5)) / Math.max(0.01, altitude));
      p.x = T.MathUtils.lerp(p.x, landing.x, step);
      p.z = T.MathUtils.lerp(p.z, landing.z, step);
      vertical = dt > 0 ? ((ground - y) * step) / dt : vertical;
      y = T.MathUtils.lerp(y, ground, step);
      if (step === 1) place(p, nav, landing);
    } else if (mode === 'glide') {
      landing = undefined;
      const { x0, z0, width, height: rows, step } = nav.grid;
      const dxEdge = T.MathUtils.clamp(p.x, x0 + 58, x0 + width * step - 58) - p.x;
      const dzEdge = T.MathUtils.clamp(p.z, z0 + 58, z0 + rows * step - 58) - p.z;
      if (dxEdge || dzEdge) p.yaw = Math.atan2(-dxEdge, -dzEdge);
      const turn = T.MathUtils.clamp(Math.atan2(Math.sin(p.yaw - facing), Math.cos(p.yaw - facing)), -1, 1);
      bank = T.MathUtils.damp(bank, turn * 0.49, 4, dt);
      facing += turn * dt * 1.75;
      speed = T.MathUtils.damp(speed, 11 + input.forward * 4.5, 2, dt);
      const dx = -Math.sin(facing),
        dz = -Math.cos(facing);
      const nextX = p.x + dx * speed * dt,
        nextZ = p.z + dz * speed * dt;
      streamRoofs(nextX, nextZ);
      waitingForRoofs = roofsPending(nextX, nextZ);
      if (waitingForRoofs) {
        indicator.show();
        // Hold the last safe position and absolute height. Steering still
        // works, so the pilot can turn back before a slow request completes.
        thermal = undefined;
        vertical = descent = 0;
        wing.step(dt, bank, vertical, speed, y - floor(p.x, p.z), false);
        return y - floor(p.x, p.z);
      }
      p.x = nextX;
      p.z = nextZ;
      progress += dt;
      const ground = floor(p.x, p.z);
      thermal = course.target ? undefined : nearestThermal(p);
      const descending = input.sprint && !climb;
      descent = descending ? descent + dt : 0;
      const lift = climbResponse(vertical, y - ground, bank, input.forward, climb, descending, thermal?.rise ?? 0, dt);
      vertical = lift.rate;
      limited = lift.limited;
      const before = y;
      y += vertical * dt;
      // An updraft ahead of roofs keeps the canopy clear. Touch down only on
      // connected ground, even when crossing the Dijle or a courtyard.
      if (progress > 1 && y - ground < 132) {
        // Start rising before reaching the church spire. The glider can
        // travel 15.5 metres in the second normally available for a flare.
        const ahead = extraRoof(p.x + dx * 26, p.z + dz * 26);
        if (ahead > y) y = Math.min(y + dt * 13, ahead + 4);
        const roof = height(p.x + dx * 9, p.z + dz * 9);
        if (roof > floor(p.x + dx * 9, p.z + dz * 9) + 2) y = Math.max(y, Math.min(y + dt * 13, roof + 4));
        const spire = spireApproach(p.x, p.z, dx, dz);
        y = Math.max(y, Math.min(before + dt * 13, spire));
        const under = height(p.x, p.z);
        if (under > floor(p.x, p.z) + 2) y = Math.max(under + 2.6, y);
      }
      // Land only close to open ground. Holding lift can break a flare,
      // and there is no timer forcing an elevated pilot out of the air.
      if (!climb && y <= ground + 0.12 && canResume(nav, p) && height(p.x, p.z) < ground + 2) place(p, nav, p);
      else {
        if (descent > 0.52 && y < before) {
          preview = touchdown(nav, p, dx, dz, y - ground, speed, vertical, floor, height);
          if (y - ground < 4.2) landing = preview;
        }
        if (!landing && y < ground + 0.16) y = ground + 0.16;
      }
      if (dt > 0 && mode) vertical = T.MathUtils.clamp((y - before) / dt, -16, 13);
    }
    indicator.show(landing ?? preview);
    course.update(p, y);
    if (mode === 'glide') wing.step(dt, bank, vertical, speed, y - floor(p.x, p.z), !!landing);
    return mode ? y - floor(p.x, p.z) : 0;
  }
  return {
    get mode() {
      return mode;
    },
    get fromRiverside() {
      return fromRiverside;
    },
    get vertical() {
      return vertical;
    },
    get landingPoint() {
      return indicator.position;
    },
    get landingLabel() {
      return landing ? 'Landing' : preview ? 'Landing zone' : undefined;
    },
    get limited() {
      return mode === 'glide' && limited;
    },
    get waitingForRoofs() {
      return waitingForRoofs;
    },
    get thermal() {
      return mode === 'glide' ? thermal : undefined;
    },
    get wing() {
      return mode === 'glide' ? wing.pose : undefined;
    },
    get overBasin() {
      return mode === 'zip' && route === basinZip;
    },
    showCable(peer: boolean) {
      // Peer avatars are only drawn within 90 m. The whole library cable
      // and its spectators fall inside the library's 245 m neighbourhood.
      line.visible = (peer && structures.visible) || (mode === 'zip' && route === libraryZip);
      basin.visible = (peer && !structures.visible) || (mode === 'zip' && route === basinZip);
      if (basin.visible) prepareBasin();
    },
    get facing() {
      return facing;
    },
    start,
    aim,
    precision,
    place,
    update,
    course,
    trip,
    dispose() {
      disposed = true;
      indicator.dispose();
      course.dispose();
      precision.dispose();
      roofs.clear();
      for (const group of [structures, basin]) {
        group.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.material.dispose();
            o.geometry.dispose();
          }
        });
        group.removeFromParent();
      }
      if (!built) {
        line.geometry.dispose();
        line.material.dispose();
      }
    },
  };
}
