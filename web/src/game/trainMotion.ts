import * as T from 'three';
import { coachSpacing, stops, localRail, type railProfile } from '../../../shared/spoorlijn.ts';
type Profile = ReturnType<typeof railProfile>;
const wheelRadius = 0.415,
  halfWheelbase = 1.104,
  pivot = 8.112;

// Deform the six pleats between two facing end frames. Each vertex is
// interpolated between matching points on the two coaches. The end rings
// remain inside the shells even when the coaches differ in yaw and grade.
function gangway(a: T.Object3D, b: T.Object3D, original: T.Mesh) {
  const geometry = original.geometry.clone();
  const source = original.geometry.getAttribute('position'),
    target = geometry.getAttribute('position');
  const mesh = new T.Mesh(geometry, original.material);
  mesh.name = 'Balg';
  mesh.position.x = coachSpacing / 2;
  a.add(mesh);
  const delta = new T.Matrix4(),
    v = new T.Vector3(),
    w = new T.Vector3();
  const end = 11.99;
  return {
    update() {
      delta.copy(a.matrix).invert().multiply(b.matrix);
      for (let i = 0; i < source.count; i++) {
        const t = 0.5 + source.getX(i) / 0.515,
          y = source.getY(i),
          z = source.getZ(i);
        w.set(-end, y, z).applyMatrix4(delta);
        v.set(end, y, z).lerp(w, t);
        target.setXYZ(i, v.x - mesh.position.x, v.y, v.z);
      }
      target.needsUpdate = true;
      geometry.computeBoundingSphere();
    },
    dispose() {
      geometry.dispose();
    },
  };
}

function align(g: T.Object3D, a: T.Vector3, b: T.Vector3) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  g.position.lerpVectors(a, b, 0.5);
  g.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(b.y - a.y, Math.hypot(dx, dz)), 'YXZ');
}

// +X points towards Heverlee on both tracks. Fit the frame to the two
// rail contacts before expressing it in the coach's local coordinates.
export function trainMotion(cars: T.Object3D[], profile: Profile, offset: number, source: (name: string) => T.Mesh) {
  const joins = cars.slice(1).map((b, i) => gangway(cars[i], b, source('Balg')));
  const coaches = cars.map((car) => {
    const frames = [-pivot, pivot].map((at) => {
      const frame = source('Draaistel');
      car.add(frame);
      const axles = [-1, 1].map((side) => {
        const wheel = source('Wielas');
        frame.add(wheel);
        return { wheel, side, prev: new T.Vector3() };
      });
      return { frame, at, axles };
    });
    const steps = offset
      ? []
      : [-1, 1].flatMap((side) =>
          [-7.318, 7.318].map((x) => {
            const mesh = source('Trede');
            mesh.rotation.y = side > 0 ? 0 : Math.PI;
            car.add(mesh);
            return { side, mesh, x };
          }),
        );
    return { car, frames, steps };
  });
  const inv = new T.Matrix4(),
    a = new T.Vector3(),
    b = new T.Vector3();
  const sample = (s: number, v: T.Vector3) => {
    const p = profile.at(s);
    return v.set(p.x + offset * Math.sin(p.yaw), p.y, p.z + offset * Math.cos(p.yaw));
  };
  let last: number | undefined;
  return {
    move(metres: number) {
      if (metres === last) return;
      const ds = last === undefined ? 0 : metres - last;
      last = metres;
      for (const [k, { car, frames }] of coaches.entries()) {
        const m = metres + (k - 1) * coachSpacing;
        align(car, sample(m - pivot, a), sample(m + pivot, b));
        car.updateMatrix();
        inv.copy(car.matrix).invert();
        for (const { at, frame, axles } of frames) {
          sample(m + at - halfWheelbase, a);
          sample(m + at + halfWheelbase, b);
          const span = a.distanceTo(b) * 0.5;
          for (const { wheel, side, prev } of axles) {
            const point = side < 0 ? a : b;
            // Do not wind the wheels through a jump to the next station.
            if (Math.abs(ds) < 5) wheel.rotation.z -= (Math.sign(ds) * point.distanceTo(prev)) / wheelRadius;
            wheel.position.set(side * span, wheelRadius, 0);
            prev.copy(point);
          }
          align(frame, a.applyMatrix4(inv), b.applyMatrix4(inv));
        }
      }
      for (const joint of joins) joint.update();
    },
    steps(station: number, opening: number) {
      const active = stops[station].side;
      for (const { car, steps } of coaches)
        for (const { side, x, mesh } of steps) {
          const slide = active === side ? T.MathUtils.smoothstep(opening, 0, 0.38) : 0;
          mesh.position.set(x, 0, 1.42 * side);
          if (slide) {
            // The platform is straight while the outer coaches sit on a
            // slight curve. Stop just short of the coping at each doorway.
            const edge = station === 0 ? 1.905 : 1.914;
            const { d } = localRail(station, a.copy(mesh.position).applyMatrix4(car.matrix));
            mesh.position.z += side * slide * (edge - 0.042 - d * side);
          }
        }
    },
    dispose() {
      for (const joint of joins) joint.dispose();
    },
  };
}
