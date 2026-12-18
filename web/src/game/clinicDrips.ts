import * as T from 'three';
import { clinicRoof as roof, platformPoint } from '../../../shared/gasthuisberg.ts';
import type { Point } from '../../../shared/game.ts';
import { U } from '../engine/env.ts';

const count = 36,
  gravity = 9.81;
type Floor = (x: number, z: number) => number;
const c = Math.cos(roof.yaw),
  s = Math.sin(roof.yaw);

// The lowest board ends at 2.938 m. Stagger the seams along the graded
// fascia and leave the middle of the shelter clear for waiting passengers.
function seam(i: number) {
  const u = roof.half * ((2 * i + 1) / count - 1) + 0.14 * Math.sin(i * 17);
  const lip = platformPoint(u, roof.width / 2 + 0.033);
  return {
    ...lip,
    height: 2.932 - 0.045 * u,
    period: 1.55 + 0.093 * ((i * 7) % 9),
    delay: (i * 0.618034) % 1,
    threshold: (0.77 * ((i * 13) % count)) / count,
    cycle: -1,
    base: 0,
    dx: 0,
    dz: 0,
    hit: 0,
    drop: 0,
    size: 0,
  };
}

// One bead in flight or three short, ballistic sprays per outlet.
// Take the wind at release, retaining that trajectory through gusts.
export function clinicDrips(scene: T.Scene, floor: Floor) {
  const beads = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: '#c6ecff', transparent: true, depthWrite: false }),
    count * 3,
  );
  beads.name = 'Gasthuisberg canopy drips';
  beads.visible = false;
  beads.instanceMatrix.setUsage(T.DynamicDrawUsage);
  beads.boundingSphere = new T.Sphere(new T.Vector3(), 19);
  scene.add(beads);
  const outlets = Array.from({ length: count }, (_, i) => seam(i));
  const matrix = new T.Matrix4(),
    point = new T.Vector3(),
    scale = new T.Vector3();
  const axis = new T.Vector3(0, 1, 0),
    dir = new T.Vector3(),
    rot = new T.Quaternion();
  let time = 0,
    remaining = 0,
    frozen = -1;
  function bead(x: number, y: number, z: number, width: number, length: number) {
    point.set(x - roof.x, y - beads.position.y, z - roof.z);
    scale.set(width, length, width);
    matrix.compose(point, rot, scale);
    beads.setMatrixAt(beads.count++, matrix);
  }
  return {
    update(dt: number, eye: Point, still: boolean, mini: boolean, covered: (p: Point) => boolean) {
      const rain = U.uShower.value;
      remaining = Math.max(rain, remaining - dt * 0.32);
      beads.visible = false;
      if (remaining <= 0.01 || Math.abs(eye.x - roof.x) > 32 || Math.abs(eye.z - roof.z) > 18) {
        frozen = -1;
        if (time) for (const q of outlets) q.cycle = -1;
        time = 0;
        return;
      }
      const base = floor(roof.x, roof.z);
      beads.position.set(roof.x, base, roof.z);
      const wet = Math.round(remaining * 1000) / 1000;
      beads.material.opacity = (0.91 - 0.28 * U.uNight.value) * Math.min(1, wet * 5);
      const stamp = mini ? wet : wet + 2;
      if (still && frozen === stamp) {
        beads.visible = true;
        return;
      }
      frozen = still ? stamp : -1;
      if (!still) time += dt;
      beads.count = 0;
      const wind = U.uRainSlope.value;
      const along = c * wind.x - s * wind.y,
        out = s * wind.x + c * wind.y;
      // The lip sits 35 cm below the upper roof plane. Carry the runoff
      // just past its projected edge on the downwind side.
      const spill = 0.014 + 0.13 * Math.max(0, out);
      for (let i = 0; i < count; i += mini ? 2 : 1) {
        const q = outlets[i];
        const phase = time / q.period + q.delay;
        const cycle = Math.floor(phase);
        const age = (phase - cycle) * q.period - 0.53;
        const y = base + q.height;
        if (still || age < 0) {
          q.cycle = -1;
          if (!still && wet < q.threshold) continue;
          const size = 0.012 * Math.sqrt(wet) * (still ? 0.72 : 1 + age / 0.54);
          rot.identity();
          bead(q.x, y, q.z, size, size * (still ? 1.27 : 1.62));
          continue;
        }
        if (q.cycle !== cycle || q.base !== base) {
          q.base = base;
          q.cycle = cycle;
          // As the gutter drains, shut off individual seams. Let drops
          // already in flight complete their fall at their original size.
          q.size = wet < q.threshold ? 0 : 0.012 * Math.sqrt(wet);
          if (!q.size) continue;
          q.dx = wind.x + spill * s;
          q.dz = wind.y + spill * c;
          // Solve the intersection on the fitted paving. Re-evaluate the
          // height after wind moves the landing across the sloping kerb.
          q.drop = q.height;
          for (let j = 0; j < 3; j++) q.drop = y - floor(q.x + q.dx * q.drop, q.z + q.dz * q.drop);
          q.hit = Math.sqrt((2 * Math.max(0, q.drop)) / gravity);
        }
        if (!q.size) continue;
        const t = age - q.hit;
        if (t > 0.18) continue;
        const fall = t < 0 ? 0.5 * gravity * age * age : q.drop;
        const x = q.x + q.dx * fall,
          z = q.z + q.dz * fall;
        point.set(x, y - fall, z);
        if (covered(point)) continue;
        if (t < 0) {
          rot.setFromUnitVectors(axis, dir.set(-q.dx, 1, -q.dz).normalize());
          bead(x, y - fall, z, q.size, q.size * (1.55 + 5 * age));
          continue;
        }
        // Only spray the wet side of the wind-shifted roof shadow.
        const u = c * (x - roof.x) - s * (z - roof.z);
        const d = s * (x - roof.x) + c * (z - roof.z);
        const shadow = (55.1 - point.y - 0.045 * u) / (1 - 0.045 * along);
        if (d - out * shadow < roof.width / 2) continue;
        rot.identity();
        for (let j = 0; j < 3; j++) {
          const a = i * 1.76 + j * 2.0944;
          const radius = t * (0.44 + j * 0.12);
          const size = q.size * 0.8 * (1 - t / 0.18);
          bead(
            x + Math.cos(a) * radius,
            y - fall + 0.015 + t * (0.92 - 0.5 * gravity * t),
            z + Math.sin(a) * radius,
            size,
            size * 1.25,
          );
        }
      }
      beads.visible = beads.count > 0;
      if (beads.visible) beads.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      beads.removeFromParent();
      beads.geometry.dispose();
      beads.material.dispose();
      beads.dispose();
    },
  };
}
