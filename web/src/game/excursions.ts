import { riversideLaunch } from '../../../shared/denDreef.ts';
import { launch, balconyWalk, balconyY, belfry, front } from '../../../shared/bibliotheek.ts';
import { BalloonTour } from './balloon.ts';
import { lawn } from '../../../shared/arenberg.ts';
import { squareRoof } from '../../../shared/martelarenplein.ts';
import { climbRate, nearestThermal } from './gliderLift.ts';
import * as T from 'three';
import { deck, terraceView, terraceLaunch, roofWalk } from '../../../shared/kunsten.ts';
import { moveRunner, type Explorer, type GameInput, type Point, type WalkGrid } from '../../../shared/game.ts';
import { buildingTileMargin, packedMesh, tracePackedMesh, type PackedMesh } from '../../../shared/packedMesh.ts';
import type { Engine } from '../engine/engine.ts';
import { gliderCourse } from './gliderCourse.ts';
import { modelFile } from './pedestrian.ts';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';

export const entrance = { x: 462, z: 175 };
export { launch };
const finish = { x: 407, z: 91 };
const heading = Math.atan2(launch.x - finish.x, launch.z - finish.z);
export type Flight = 'deck' | 'terrace' | 'glide' | 'zip' | 'balloon';
export const cableHeight = (start: number, end: number, t: number) =>
  T.MathUtils.lerp(start, end, t) - 6.4 * 4 * t * (1 - t);

export function excursions(
  scene: T.Scene,
  en: Engine,
  floor: (x: number, z: number) => number,
  extraRoof: (x: number, z: number) => number = () => -Infinity,
) {
  const trip = new BalloonTour();
  const course = gliderCourse(scene, launch, heading);
  const structures = new T.Group(),
    harness = new T.Group();
  scene.add(structures, harness);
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
  const roofs = new Map<string, { mesh?: PackedMesh; cx: number; cz: number }>();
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
        if (roofs.has(key)) continue;
        const tile: { cx: number; cz: number; mesh?: PackedMesh } = { cx: tx * 1000 + 500, cz: -ty * 1000 - 500 };
        roofs.set(key, tile);
        void en.city
          .loadSurfaceTile('b', tx, ty)
          .then((s) => {
            if (!s || disposed || roofs.get(key) !== tile) return;
            tile.mesh = packedMesh(s);
          })
          .catch(() => {
            if (roofs.get(key) === tile) roofs.delete(key);
          });
      }
  }
  function prepare() {
    if (loading) return;
    loading = true;
    streamRoofs(launch.x, launch.z);
    void modelFile('Parapente')
      .then((g) => {
        if (disposed) return;
        const wing = g.scene.clone();
        receiveStreetSun(wing);
        harness.add(wing);
      })
      .catch((e) => console.warn('Paraglider unavailable', e));
  }
  const startY = () => balconyY;
  const endY = () => floor(finish.x, finish.z);
  function cable(t: number): [number, number, number] {
    return [
      T.MathUtils.lerp(launch.x, finish.x, t),
      cableHeight(startY(), endY(), t) + 2.35,
      T.MathUtils.lerp(launch.z, finish.z, t),
    ];
  }
  function structure() {
    built = true;
    const wire = streetModel(),
      m = streetModel(),
      steel = '#273c45',
      timber = '#b27d4c';
    const a = startY();
    for (let i = 0; i < 32; i++) wire.rod(cable(i / 32), cable((i + 1) / 32), 0.036, steel);
    for (const [x, y, z] of [cable(0), cable(1)]) {
      // The wire and supports use world coordinates. Only the wooden deck
      // below is modeled around a local origin.
      const rx = Math.cos(heading),
        rz = -Math.sin(heading);
      const local = (u: number, v: number): [number, number, number] => [x + rx * u, y + v, z + rz * u];
      for (const s of [-1, 1]) {
        wire.rod(local(s * 1.22, -2.54), local(s * 1.22, 0.18), 0.081, steel);
        wire.rod(local(s * 1.22, -1.02), local(s * 0.43, 0.08), 0.054, '#efa928');
      }
      wire.rod(local(-1.35, 0.13), local(1.35, 0.13), 0.107, steel);
    }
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
      .translate(launch.x, a, launch.z);
    const mesh = new T.Mesh(timberwork, new T.MeshStandardMaterial({ vertexColors: true }));
    line.geometry = wire.finish();
    structures.add(mesh, line);
    receiveStreetSun(structures);
  }
  const line = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ vertexColors: true }));
  const trolley = new T.Group();
  const bar = new T.Mesh(new T.BoxGeometry(0.83, 0.065, 0.09), new T.MeshStandardMaterial({ color: 0xffa325 }));
  bar.position.y = 1.94;
  const strap = new T.Mesh(new T.BoxGeometry(0.07, 1.33, 0.06), new T.MeshStandardMaterial({ color: 0x233440 }));
  strap.position.y = 1.72;
  trolley.add(bar, strap);
  scene.add(trolley);
  function place(p: Explorer, nav: WalkGrid, where: Point) {
    const ground = nav.positionOpen(where) ? where : nav.nearest(where);
    p.x = ground.x;
    p.z = ground.z;
    p.riding = false;
    p.velocity = 0;
    mode = undefined;
    fromRiverside = false;
    course.reset(false);
    thermal = landing = undefined;
    vertical = descent = 0;
  }
  function start(p: Explorer, next: Flight | 'riverside', challenge = false) {
    prepare();
    p.riding = false;
    p.velocity = 0;
    fromRiverside = next === 'riverside';
    const terrace = next === 'terrace';
    const fromMuseum = mode === 'terrace' && next === 'glide' && !challenge;
    if (next === 'riverside') {
      const { x, z, yaw } = riversideLaunch;
      Object.assign(p, { x, z, yaw, pitch: -0.583 });
      y = riversideLaunch.y;
      next = 'glide';
    } else if (next === 'balloon') {
      trip.start(p, floor(lawn.x, lawn.z) + 0.124);
      y = trip.y;
    } else if (mode === 'balloon' && next === 'glide' && !challenge && trip.canGlide) {
      y = trip.y;
      p.pitch = -0.24;
    } else {
      const origin = terrace ? terraceView : fromMuseum ? terraceLaunch : launch;
      p.x = origin.x;
      p.z = origin.z;
      y = terrace ? deck.floor : fromMuseum ? deck.floor + 3.34 : startY();
      p.pitch = terrace ? 0.035 : next === 'deck' ? -0.34 : -0.24;
      p.yaw = terrace || fromMuseum ? terraceView.yaw : next === 'glide' && !challenge ? 1.31 : heading;
    }
    progress = bank = descent = 0;
    vertical = -1.72;
    thermal = undefined;
    if (next === 'glide') streamRoofs(p.x, p.z);
    landing = undefined;
    speed = next === 'zip' ? 2 : 11;
    facing = p.yaw;
    course.reset(challenge, y);
    mode = next;
  }
  function update(p: Explorer, nav: WalkGrid, input: GameInput, dt: number, climb = false) {
    const nearby = Math.hypot(p.x - launch.x, p.z - launch.z) < 245;
    if (nearby && !built) structure();
    if (nearby) prepare();
    structures.visible = nearby;
    line.visible = mode === 'zip';
    if (mode === 'balloon') {
      trip.update(p, dt, climb, input.sprint);
      y = trip.y;
      vertical = trip.rate;
      facing = trip.heading;
      streamRoofs(p.x, p.z);
    } else if (mode === 'terrace') moveRunner({ move: roofWalk }, p, input, dt);
    else if (mode === 'deck') moveRunner({ move: balconyWalk }, p, input, dt);
    else if (mode === 'zip') {
      // Gravitational acceleration, drag and a brake over the final span.
      speed = Math.min(19, speed + dt * 5.7, Math.sqrt(9 + 2 * 13 * 120 * (1 - progress)));
      progress = Math.min(1, progress + (dt * speed) / 120);
      const [x, h, z] = cable(progress);
      p.x = x;
      p.z = z;
      y = h - 2.35;
      if (progress >= 1) place(p, nav, finish);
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
      p.x += dx * speed * dt;
      p.z += dz * speed * dt;
      progress += dt;
      streamRoofs(p.x, p.z);
      const ground = floor(p.x, p.z);
      thermal = course.target ? undefined : nearestThermal(p);
      const descending = input.sprint && !climb;
      descent = descending ? descent + dt : 0;
      vertical = climbRate(vertical, y - ground, bank, input.forward, climb, descending, thermal?.rise ?? 0, dt);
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
        const under = height(p.x, p.z);
        if (under > floor(p.x, p.z) + 2) y = Math.max(under + 2.6, y);
      }
      // Land only close to open ground. Holding lift can break a flare,
      // and there is no timer forcing an elevated pilot out of the air.
      if (!climb && y <= ground + 0.12 && nav.positionOpen(p)) place(p, nav, p);
      else if (descent > 0.52 && y - ground < 4.2 && nav.positionOpen(p) && height(p.x, p.z) < ground + 2) {
        landing = { x: p.x, z: p.z };
        for (let i = 1; i <= Math.min(7, (y - ground) * 1.25); i++) {
          const x = p.x + dx * i,
            z = p.z + dz * i;
          if (!nav.positionOpen({ x, z }) || height(x, z) > floor(x, z) + 2) break;
          landing = { x, z };
        }
      } else if (y < ground + 0.16) y = ground + 0.16;
      if (dt > 0 && mode) vertical = T.MathUtils.clamp((y - before) / dt, -16, 13);
    }
    course.update(p, y);
    harness.visible = mode === 'glide';
    trolley.visible = mode === 'zip';
    if (mode === 'glide' || mode === 'zip') {
      const obj = mode === 'glide' ? harness : trolley;
      obj.position.set(p.x, y, p.z);
      obj.rotation.set(0, facing, bank, 'YXZ');
    }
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
    get thermal() {
      return mode === 'glide' ? thermal : undefined;
    },
    get facing() {
      return facing;
    },
    start,
    place,
    update,
    course,
    trip,
    dispose() {
      disposed = true;
      course.dispose();
      roofs.clear();
      for (const group of [trolley, structures]) {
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
      harness.removeFromParent();
    },
  };
}
