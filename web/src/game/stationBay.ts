import * as T from 'three';
import { wheelContacts } from './roadMotion.ts';
import { receiveStreetSun } from './streetLighting.ts';

// The accessible stretch between the two bicycle racks on Martelarenplein.
export const stationBay = { x: 967.821, z: -151.85, yaw: 0.42 };
const c = Math.cos(stationBay.yaw),
  s = Math.sin(stationBay.yaw);
const halfLength = 2.76,
  halfWidth = 1.34;
type Tyre = { px: number; pz: number };

// Walking pace when manoeuvring between these two racks. The driver
// must still steer and stop. A through road or a turn is outside the bay.
export function alongBay(x: number, z: number, yaw: number) {
  const dx = x - stationBay.x, dz = z - stationBay.z;
  const ahead = dx * c - dz * s;
  return ahead > -2 && ahead < 7 && Math.abs(dx * s + dz * c) < 0.8 && Math.cos(yaw - stationBay.yaw) > 0.96;
}

export function parkingTrial() {
  let ready = false,
    reverseFrom = -Infinity;
  function reset() {
    ready = false;
    reverseFrom = -Infinity;
  }
  function judge(
    x: number,
    z: number,
    yaw: number,
    speed: number,
    tyres: readonly Tyre[],
    occupied: boolean,
    exitClear: boolean,
  ) {
    const dx = x - stationBay.x,
      dz = z - stationBay.z;
    const ahead = dx * c - dz * s,
      side = dx * s + dz * c;
    if (Math.abs(ahead) > 12 || Math.abs(side) > 6) {
      reset();
      return '';
    }
    // Require a genuine return in reverse. A stopped car on first
    // entry or a forward approach through the back cannot score.
    if (ahead > 1.8) ready = true;
    if (!ready) return 'Pull forward out of the bay';
    if (speed > 0) reverseFrom = -Infinity;
    if (speed < 0) reverseFrom = Math.max(reverseFrom, ahead);
    if (occupied) return 'Bay occupied · Wait';
    if (Math.cos(yaw - stationBay.yaw) < 0.988 || Math.abs(side) > 0.35) return 'Line up with the bay';
    if (ahead < -0.53 || (speed >= 0 && ahead < 0.6 && reverseFrom - ahead < 0.7)) {
      reset();
      return 'Pull forward out of the bay';
    }
    // Allow room to brake from reverse speed. The car stops at 14 m/s²
    // on dry pavement. The driver still controls both pedals.
    if (speed < 0 && ahead < 0.45 + (speed * speed) / 28) return 'Brake to stop in the bay';
    if (ahead > 0.53 || speed || reverseFrom - ahead < 0.7) return 'Reverse into the blue bay';
    if (
      tyres.length !== 4 ||
      !tyres.every((t) => {
        const x = t.px - stationBay.x,
          z = t.pz - stationBay.z;
        return Math.abs(x * c - z * s) < halfLength - 0.16 && Math.abs(x * s + z * c) < halfWidth - 0.12;
      })
    )
      return 'Line up with the bay';
    return exitClear ? '✓ Parked in the bay' : 'Leave room for the door';
  }
  return { judge, reset };
}

// Paint a broken blue border with white corner marks and a P on the
// driver's side. Refit the strips when a finer paving tile arrives.
function paintBay() {
  const positions: number[] = [],
    colours: number[] = [],
    indices: number[] = [];
  const point = (x: number, z: number, colour: T.Color) => {
    positions.push(stationBay.x + x * c + z * s, 0, stationBay.z - x * s + z * c);
    colours.push(colour.r, colour.g, colour.b);
  };
  const blue = new T.Color('#267ab6'),
    white = new T.Color('#f5f2d9');
  function mark(x: number, z: number, l: number, w: number, colour: T.Color) {
    const n = positions.length / 3;
    point(x - l / 2, z - w / 2, colour);
    point(x - l / 2, z + w / 2, colour);
    point(x + l / 2, z + w / 2, colour);
    point(x + l / 2, z - w / 2, colour);
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  for (const a of [-1, 1]) {
    for (let i = -3; i <= 3; i++) mark(i * 0.65, a * halfWidth, 0.54, 0.093, blue);
    for (let i = -1; i <= 1; i++) mark(a * halfLength, i * 0.62, 0.09, 0.48, blue);
    for (const b of [-1, 1]) {
      mark(a * (halfLength - 0.21), b * halfWidth, 0.51, 0.09, white);
      mark(a * halfLength, b * (halfWidth - 0.235), 0.09, 0.38, white);
    }
  }
  mark(0, -0.96, 0.98, 0.62, blue);
  mark(0, -1.13, 0.71, 0.084, white);
  mark(0.311, -0.97, 0.088, 0.32, white);
  mark(0.155, -0.81, 0.39, 0.083, white);
  mark(-0.01, -0.97, 0.085, 0.32, white);
  const g = new T.BufferGeometry();
  const attr = new T.Float32BufferAttribute(positions, 3);
  g.setAttribute('position', attr);
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.71,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    }),
  );
  mesh.name = 'Station parking bay';
  receiveStreetSun(mesh);
  return mesh;
}

export function stationParking(scene: T.Scene, floor: (x: number, z: number) => number) {
  const trial = parkingTrial();
  let marks: ReturnType<typeof paintBay> | undefined;
  let revision: number | undefined;
  return {
    show(root: T.Object3D | undefined, speed: number, blocked: boolean, exitClear: boolean, tiles: number) {
      if (!root) {
        if (marks) marks.visible = false;
        trial.reset();
        return '';
      }
      if (!marks) {
        marks = paintBay();
        scene.add(marks);
      }
      if (revision !== tiles) {
        const p = marks.geometry.getAttribute('position');
        for (let i = 0; i < p.count; i++) p.setY(i, floor(p.getX(i), p.getZ(i)) + 0.012);
        p.needsUpdate = true;
        marks.geometry.computeBoundingSphere();
        revision = tiles;
      }
      marks.visible = true;
      return trial.judge(
        root.position.x,
        root.position.z,
        root.rotation.y,
        speed,
        wheelContacts(root) ?? [],
        blocked,
        exitClear,
      );
    },
    dispose() {
      if (!marks) return;
      scene.remove(marks);
      marks.geometry.dispose();
      marks.material.dispose();
    },
  };
}
