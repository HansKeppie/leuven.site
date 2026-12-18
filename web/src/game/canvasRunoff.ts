import * as T from 'three';
import { otomat, otomatPlan, otomatSteps } from '../../../shared/otomat.ts';
import { streetWind, windPeriod } from '../engine/streetWind.ts';
import { U } from '../engine/env.ts';
import { canopies } from './canvasWind.ts';

const cloth = canopies.Otomat;
const nx = Math.sin(otomat.yaw),
  nz = Math.cos(otomat.yaw);
type Wind = Pick<T.Vector4, 'x' | 'y' | 'w'>;
const delta = 0.002,
  gravity = 9.81;
const columns = 76; // shop_elevation.valance
const slots = columns / 4;
const worldX = (u: number, d: number) => otomat.x + u * nz + d * nx;
const worldZ = (u: number, d: number) => otomat.z - u * nx + d * nz;

// Match bendAt and arcOffset at the lower row of vertices on the
// existing mesh. Each strip drains at the lowest of four real seams.
function gust(u: number, time: number, w: Wind) {
  const d = worldX(u, cloth.reach) * w.x + worldZ(u, cloth.reach) * w.y;
  return (
    0.43 +
    0.47 * Math.sin(2.15 * time - 0.22 * d) +
    0.28 * Math.sin(3.74 * time - 0.38 * d + 0.9) +
    0.12 * Math.sin(5.17 * time - 0.47 * d)
  );
}
function angle(u: number, time: number, w: Wind) {
  const t = time - cloth.lag;
  const pressure = gust(u, t, w) * (nx * w.x + nz * w.y) * 1.04;
  return (
    w.w *
    T.MathUtils.clamp(
      pressure + 0.16 * Math.sin(6.71 * t + u * 3.13) + 0.074 * Math.sin(9.12 * t - u * 5.31),
      -1.34,
      1.34,
    )
  );
}
function hem(u: number, time: number, w: Wind, out: T.Vector3) {
  const a = angle(u, time, w);
  const small = Math.abs(a) < 0.001;
  return out.set(
    u,
    cloth.top - cloth.height * (small ? 1 : Math.sin(a) / a),
    cloth.reach + cloth.height * (small ? 0.5 * a : (1 - Math.cos(a)) / a),
  );
}

export function outlet(index: number) {
  const period = windPeriod / (356 + ((index * 17) % 118));
  const offset = period * ((index * 0.618034) % 1);
  const first = ((index * 4) / columns - 0.5) * cloth.span + cloth.centre;
  const release = new T.Vector3(),
    v = new T.Vector3(),
    next = new T.Vector3(),
    a = new T.Vector3();
  const p = new T.Vector3(),
    velocity = new T.Vector3();
  const sample = { p, velocity, release, v, age: 0, period, hit: 0, size: 0, ripple: 0 };
  let previous = Infinity,
    previousBase = Infinity,
    attached = false;
  function ground(u: number, d: number, base: number, floor: (x: number, z: number) => number) {
    const y = floor(worldX(u, d), worldZ(u, d)) - base;
    if (Math.abs(u - otomatPlan.door) > 0.82) return y;
    const stair = Math.ceil((d - otomatSteps.first) / otomatSteps.run);
    return otomatSteps.tread(stair, y, otomatPlan.floor);
  }
  function evaluate(age: number) {
    p.copy(release)
      .addScaledVector(v, age)
      .addScaledVector(a, 0.5 * age * age);
    velocity.copy(v).addScaledVector(a, age);
  }
  return (time: number, wind: Wind, base: number, floor: (x: number, z: number) => number, still = false) => {
    // Use the time of separation, not the frame on which we noticed
    // it. One complete wind cycle is an integer number of drips.
    const phase = T.MathUtils.euclideanModulo(time + offset, period);
    const age = still ? -0.12 : phase > 1.1 ? phase - period : phase;
    const at = time - age;
    if (still) {
      previous = Infinity;
      hem(first, time, wind, p);
      velocity.set(0, 0, 0);
      sample.age = age;
      sample.size = 0.66;
      sample.ripple = 0;
      return sample;
    }
    const cycle = Math.abs(at - previous) > 0.00001;
    if (cycle || previousBase !== base || (attached && age >= 0)) {
      previousBase = base;
      previous = at;
      // A weather change while a bead grows can change the launch
      // velocity. Keep its seam, then retain that velocity in flight.
      let u = release.x;
      if (cycle) {
        let low = Infinity;
        for (let j = 0; j < 4; j++) {
          const point = first + (j * cloth.span) / columns;
          const bend = Math.abs(angle(point, at, wind));
          if (bend < low) {
            low = bend;
            u = point;
          }
        }
      }
      hem(u, at, wind, release);
      hem(u, at - delta, wind, v);
      hem(u, at + delta, wind, next);
      v.subVectors(next, v).multiplyScalar(0.5 / delta);
      const force = wind.w * (0.51 + 0.61 * gust(u, at, wind));
      a.set(force * (nz * wind.x - nx * wind.y), -gravity, force * (nx * wind.x + nz * wind.y));
      // Iterate the ballistic root on the local slope. Include the
      // entrance steps in case the gust carries a bead towards the wall.
      let y = 0;
      for (let k = 0; k < 3; k++) {
        sample.hit = (v.y + Math.sqrt(v.y * v.y + 2 * gravity * Math.max(0, release.y - y))) / gravity;
        evaluate(sample.hit);
        y = ground(p.x, p.z, base, floor);
      }
    }
    attached = age < 0;
    sample.age = age;
    sample.ripple = 0;
    if (age < 0) {
      hem(release.x, time, wind, p);
      velocity.set(0, 0, 0);
      sample.size = Math.sqrt(Math.max(0, 1 + age / (period - 1.1)));
    } else {
      evaluate(Math.min(age, sample.hit));
      sample.size = age < sample.hit ? 1 : 0;
      if (age >= sample.hit && age < sample.hit + 0.22) sample.ripple = (age - sample.hit) / 0.22;
    }
    return sample;
  };
}

export function canvasRunoff(scene: T.Scene, floor: (x: number, z: number) => number) {
  const water = new T.MeshBasicMaterial({ color: '#c3e3ed', transparent: true, depthWrite: false });
  const drop = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), water, slots);
  const splash = new T.InstancedMesh(
    new T.TorusGeometry(1, 0.065, 4, 18).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: '#adcee5', transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
    slots,
  );
  drop.name = 'Otomat · falling beads';
  splash.name = 'Otomat · pavement rings';
  const colour = new T.Color();
  splash.setColorAt(0, colour);
  splash.instanceColor!.setUsage(T.DynamicDrawUsage);
  const transform = new T.Matrix4(),
    axis = new T.Vector3(0, 1, 0),
    dir = new T.Vector3(),
    scale = new T.Vector3(),
    rotation = new T.Quaternion();
  const outlets = Array.from({ length: slots }, (_, i) => outlet(i));
  for (const mesh of [drop, splash]) {
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.rotation.y = otomat.yaw;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
  }
  // An oriented box enclosing all release points, gusts and their
  // landings. Reject a turn away before touching the instance buffers.
  const centre = new T.Vector3(worldX(cloth.centre, cloth.reach), 0, worldZ(cloth.centre, cloth.reach));
  function visible(frustum: T.Frustum) {
    for (const plane of frustum.planes) {
      const { x, y, z } = plane.normal;
      const extent = 4.43 * Math.abs(nz * x - nx * z) + 2.05 * Math.abs(y) + 1.4 * Math.abs(nx * x + nz * z);
      if (plane.distanceToPoint(centre) < -extent) return false;
    }
    return true;
  }
  let frozen = -1;
  return {
    update(x: number, z: number, height: (file: string) => number | undefined, frustum: T.Frustum, reduced: boolean) {
      const rain = U.uShower.value;
      drop.visible = splash.visible = false;
      if (rain <= 0.01 || Math.abs(x - otomat.x) > 19 || Math.abs(z - otomat.z) > 19) return;
      const base = height(otomat.file);
      if (base === undefined) return;
      centre.y = base + 1.35;
      if (!visible(frustum)) return;
      drop.position.set(otomat.x, base, otomat.z);
      splash.position.copy(drop.position);
      water.opacity = (0.95 - 0.32 * U.uNight.value) * Math.min(1, rain * 3);
      splash.material.opacity = 0.6 * Math.min(1, rain * 2.7);
      const intensity = reduced ? Math.round(rain * 1000) / 1000 : rain;
      if (reduced && frozen === intensity) {
        drop.visible = true;
        return;
      }
      frozen = reduced ? intensity : -1;
      const wind = streetWind.value;
      const width = 0.0115 * Math.sqrt(intensity);
      drop.count = splash.count = 0;
      for (const sample of outlets) {
        const { p, velocity, size, ripple } = sample(wind.z, wind, base, floor, reduced);
        if (size > 0) {
          const speed = velocity.length();
          const radius = width * size;
          const stretch = 1.36 + 0.56 * speed;
          if (speed > 0.001) rotation.setFromUnitVectors(axis, dir.copy(velocity).normalize());
          else rotation.identity();
          transform.compose(p, rotation, scale.set(radius, radius * stretch, radius));
          drop.setMatrixAt(drop.count++, transform);
        } else if (ripple > 0) {
          const r = 0.024 + 0.129 * ripple;
          transform.makeScale(r, r * 0.43, r).setPosition(p.x, p.y + 0.012, p.z);
          splash.setColorAt(splash.count, colour.setScalar(1 - ripple * ripple));
          splash.setMatrixAt(splash.count++, transform);
        }
      }
      drop.visible = drop.count > 0;
      splash.visible = splash.count > 0;
      if (drop.visible) drop.instanceMatrix.needsUpdate = true;
      if (splash.visible) {
        splash.instanceMatrix.needsUpdate = true;
        splash.instanceColor!.needsUpdate = true;
      }
    },
    dispose() {
      for (const mesh of [drop, splash]) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.dispose();
      }
    },
  };
}
