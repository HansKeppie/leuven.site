import * as T from 'three';
import { finish as F, bevel, propMaterial, propModel } from './livingFinish.ts';
import { courier } from './koerier.ts';
import { rollingTyre, vehicle } from './livingVehicles.ts';

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const van = {
  stance: v(-0.284, 0, -1.498),
  hinge: v(1.255, 0, -0.916),
  latch: v(-0.142, 1.034, -1.024),
  pull: v(0.642, 1.168, -0.683),
  rail: v(0.811, 1.364, -0.76),
  hub: v(0.683, 1.247, -0.448),
  rim: 0.181,
  step: 0.206,
  deck: 0.423,
  seat: 0.681,
  halfLength: 2.495,
  halfWidth: 1.134,
};

// A high-volume delivery body on the existing long-wheelbase chassis.
// Coordinates in metres relative to the sprung frame, +X forward.
export function vanModel(column: T.Vector3) {
  const cream = '#dedbc6',
    rubber = '#222e36',
    trim = '#445461',
    copper = '#c66339',
    chrome = '#c6d1d1';
  const metal = propMaterial();
  const glass = new T.MeshStandardMaterial({
    color: '#a9bfcc',
    transparent: true,
    opacity: 0.141,
    roughness: 0.165,
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
  });
  const body = new T.Group(),
    door = new T.Group();
  door.name = 'Driver door';
  const cab = propModel(),
    panel = propModel(),
    wheel = propModel();
  const { box, rod, paint } = cab;
  function pane(parent: T.Object3D, ...points: [number, number, number][]) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3));
    g.setIndex([0, 1, 2, 2, 3, 0]);
    g.computeVertexNormals();
    const sheet = new T.Mesh(g, glass);
    if (parent === door) sheet.name = 'Driver window';
    parent.add(sheet);
  }
  box(-0.375, 1.17, 0, 0.063, 1.684, 1.766, trim, F.cloth);
  if (!courier) {
    paint(bevel(1.958, 1.296, 1.84, 0.086).translate(-1.345, 1.463, 0), cream, F.paintwork);
    box(-0.738, 0.501, 0, 1.112, 0.622, 1.787, cream, F.paintwork);
    box(-2.328, 1.44, 0, 0.016, 1.213, 0.022, rubber);
    paint(bevel(3.507, 0.136, 1.805, 0.055).translate(-0.544, 2.095, 0), cream, F.paintwork);
  }
  box(0.394, 2.019, 0, 1.68, 0.039, 1.684, '#ccc6b8', F.cloth);
  box(0.469, 0.31, 0, 1.704, 0.226, 1.772, trim, F.rubber);
  if (!courier) for (const x of [-2.115, -1.698, -1.281, -0.864]) box(x, 2.156, 0, 0.077, 0.034, 1.562, cream, F.paintwork);
  for (const s of [-1, 1]) {
    const z = 0.916 * s,
      top = 0.847 * s,
      seat = 0.448 * s;
    if (!courier) {
      // Raised ribs, parcel chevron and reflective strip on the load bay.
      for (const x of [-2.138, -0.518]) box(x, 1.477, z, 0.025, 1.04, 0.023, trim);
      for (const y of [1.029, 1.914]) box(-1.328, y, z, 1.63, 0.023, 0.024, trim);
      box(-1.333, 1.189, z, 1.941, 0.091, 0.028, copper);
      for (const x of [-1.62, -1.256])
        for (const side of [-1, 1])
          rod([x, 1.56 + 0.21 * side, z * 1.013], [x + 0.242, 1.56, z * 1.013], 0.051, side === 1 ? trim : copper, 6);
      box(-2.32, 1.478, s * 0.433, 0.027, 1.046, 0.783, cream, F.paintwork);
      box(-2.336, 1.189, s * 0.441, 0.027, 0.091, 0.837, copper);
      for (const y of [1.086, 1.861]) box(-2.342, y, s * 0.79, 0.036, 0.089, 0.147, trim);
      box(-2.35, 1.366, s * 0.166, 0.049, 0.048, 0.215, rubber);
      box(-2.321, 1.977, s * 0.705, 0.062, 0.054, 0.244, '#ad292a', F.tailLight);
    }
    // Non-slip ledge, toe kick and fixed jamb with an interior grab rail.
    box(0.391, 0.173, s * 0.954, 1.209, 0.066, 0.328, rubber, F.rubber);
    for (let i = 0; i < 11; i++) box(-0.121 + i * 0.103, 0.207, s * 1.011, 0.03, 0.004, 0.18, chrome, F.chrome);
    box(0.443, 0.302, s * 0.856, 1.704, 0.177, 0.054, rubber, F.rubber);
    box(-0.404, 1.137, z, 0.087, 1.75, 0.071, cream, F.paintwork);
    rod([1.749, 0.834, z], [1.098, 2.063, top], 0.067, cream, 10);
    rod([1.256, 1.082, z], [1.004, 2.024, top], 0.038, rubber);
    box(1.483, 0.948, s * 0.884, 0.442, 0.293, 0.074, cream, F.paintwork);
    pane(body, [1.251, 1.078, z], [1.617, 1.078, z], [1.101, 2.042, top], [1.007, 2.042, top]);
    const { rail } = van;
    rod([rail.x, 1.165, -s * rail.z], [rail.x, 1.485, -s * rail.z], 0.021, copper, 10);
    for (const y of [1.165, 1.485]) rod([rail.x, y, -s * rail.z], [1.23, y, s * 0.864], 0.019, rubber);
    // A tall framed door, folded pockets, inset latch and extended mirror.
    const m = s < 0 ? panel : cab;
    m.box(0.45, 0.755, z, 1.598, 0.704, 0.072, cream, F.paintwork);
    m.box(0.449, 0.767, s * 0.857, 1.502, 0.636, 0.052, trim, F.rubber);
    m.box(0.423, 0.563, s * 0.81, 1.291, 0.153, 0.076, rubber, F.rubber);
    m.box(0.45, 0.676, z * 1.04, 1.598, 0.053, 0.016, trim);
    m.box(0.45, 1.104, z, 1.598, 0.045, 0.086, rubber);
    m.rod([-0.318, 1.102, z], [-0.318, 2.011, top], 0.031, rubber, 8);
    m.rod([1.219, 1.102, z], [0.963, 2.011, top], 0.028, rubber, 8);
    m.rod([-0.318, 2.011, top], [0.962, 2.011, top], 0.025, rubber);
    pane(s < 0 ? door : body, [-0.318, 1.101, z], [1.219, 1.101, z], [0.963, 2.011, top], [-0.318, 2.011, top]);
    m.box(van.latch.x, van.latch.y, s * 0.951, 0.246, 0.088, 0.012, rubber);
    m.box(van.latch.x, van.latch.y, -s * van.latch.z, 0.216, 0.038, 0.034, chrome, F.chrome);
    m.box(van.pull.x, van.pull.y, -s * van.pull.z, 0.241, 0.045, 0.046, copper);
    for (const end of [-1, 1]) {
      m.box(van.latch.x + end * 0.092, van.latch.y, s * 0.984, 0.023, 0.027, 0.088, chrome, F.chrome);
      m.rod(
        [van.pull.x + end * 0.104, van.pull.y, -s * van.pull.z],
        [van.pull.x + end * 0.104, 0.996, s * 0.848],
        0.016,
        rubber,
      );
    }
    m.rod([1.1, 1.099, z], [1.007, 1.192, s * 1.074], 0.026, rubber);
    m.paint(bevel(0.127, 0.241, 0.167, 0.037).translate(1.004, 1.283, s * 1.048), trim);
    m.box(0.941, 1.283, s * 1.048, 0.013, 0.204, 0.137, chrome, F.glass);
    // High seats with a recessed back for the player's pack.
    box(0.144, 0.482, seat, 0.41, 0.202, 0.4, rubber);
    paint(bevel(0.472, 0.138, 0.54, 0.046).translate(0.102, van.seat - 0.069, seat), trim, F.cloth);
    paint(bevel(0.134, 0.798, 0.532, 0.055).rotateZ(0.126).translate(-0.208, 1.026, seat), trim, F.cloth);
    paint(bevel(0.146, 0.246, 0.361, 0.048).translate(-0.241, 1.499, seat), rubber, F.cloth);
    rod([1.739, 0.899, s * 0.43], [1.649, 1.067, s * 0.43 - 0.354], 0.014, rubber);
  }
  pane(body, [1.748, 0.862, -0.91], [1.748, 0.862, 0.91], [1.092, 2.053, 0.844], [1.092, 2.053, -0.844]);
  box(1.261, 0.94, 0, 0.629, 0.281, 1.704, trim, F.rubber);
  box(1.139, 1.104, 0, 0.294, 0.099, 1.603, rubber, F.rubber);
  box(0.931, 1.056, 0, 0.057, 0.159, 0.254, '#215863', F.glass);
  for (const z of [-0.566, -0.338]) {
    paint(new T.CylinderGeometry(0.095, 0.095, 0.073, 22).rotateZ(Math.PI / 2).translate(1.012, 1.154, z), rubber);
    paint(new T.TorusGeometry(0.081, 0.007, 5, 28).rotateY(Math.PI / 2).translate(0.97, 1.154, z), chrome, F.chrome);
    for (let i = 0; i < 11; i++) {
      const a = i * 0.46 - 2.3;
      rod(
        [0.964, 1.154 + 0.055 * Math.cos(a), z + 0.055 * Math.sin(a)],
        [0.964, 1.154 + 0.069 * Math.cos(a), z + 0.069 * Math.sin(a)],
        0.003,
        i < 9 ? chrome : copper,
      );
    }
  }
  rod(van.hub.toArray(), [1.018, 1.045, van.hub.z], 0.047, rubber, 12);
  wheel.paint(new T.TorusGeometry(van.rim, 0.018, 8, 42), rubber, F.rubber);
  wheel.box(0, 0, 0, 0.333, 0.047, 0.03, chrome);
  wheel.box(0, -0.097, 0, 0.052, 0.155, 0.029, trim);
  wheel.paint(bevel(0.154, 0.102, 0.069, 0.027), rubber, F.rubber);
  wheel.box(0, 0, 0.036, 0.061, 0.012, 0.008, copper);
  const rim = new T.Mesh(wheel.finish(), metal);
  rim.name = 'Steering rim';
  rim.position.copy(van.hub);
  const neutral = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(v(0, 0, 1), v(column.y, -column.x, 0), column),
  );
  rim.quaternion.copy(neutral);
  door.add(new T.Mesh(panel.finish(), metal));
  door.children.forEach((c) => c.position.sub(van.hinge));
  door.position.copy(van.hinge);
  body.add(door, rim, new T.Mesh(cab.finish(), metal));
  return {
    body,
    courier: !!courier,
    shell: courier?.shell.clone() ?? vehicle('van', 3, true, true, cream),
    wheel: courier?.wheel.clone() ?? rollingTyre(),
    metal,
    glass,
    slot: 3,
    drop: 0,
    neutral,
    count: 0,
  };
}
