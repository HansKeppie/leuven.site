import { crumple } from './crumple.ts';
import * as T from 'three';
import { finish as F, bevel, propMaterial, propModel } from './livingFinish.ts';
import { axleOffset, rollingTyre, vehicle } from './livingVehicles.ts';
import { vanModel } from './van.ts';
import { roadVehicle, wheelContacts } from './roadMotion.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { keyBarrel, keyFob } from './keyFob.ts';
import { wipers } from './wipers.ts';
import { mirrorMount, mirrorSize } from './rearMirror.ts';

// Hard points shared by the operating parts and the contact animation.
// The car faces +X. The driver's side is -Z.
// The visitor's estate at Oost has a working front passenger door.
// Give it a distinct cabin in the model cache.
export const passenger = -2;
export const hinge = new T.Vector3(0.85, 0, -0.855);
export const outside = new T.Vector3(-0.364, 0.818, -0.962);
export const pull = new T.Vector3(0.29, 0.905, -0.66);
export const hub = new T.Vector3(0.36, 1.01, -0.432);
export const column = new T.Vector3(-0.86, 0.51, 0).normalize();
export const radius = 0.174;

// Share the glass and opaque meshes across traffic. The doors, steering
// columns, wheels and suspension still move independently on each car.
const fleet = new Map<number, ReturnType<typeof cabinModel>>();
function cabinModel(variant: number) {
  if (variant === 3) return vanModel(column);
  const slot = variant < 0 || variant === 4 ? 1 : variant === 5 ? 0 : variant;
  const colour =
      variant === 4
        ? '#c82c2e'
        : variant === 5
          ? '#d5bb78'
          : variant < 0
            ? '#167a72'
            : ['#eff0eb', '#254767', '#91989c'][slot],
    rear = [-1.832, -1.96, -1.792][slot],
    rearTop = [-1.388, -1.6, -0.925][slot],
    wing = axleOffset('car', slot) - 0.39,
    drop = [0.012, 0, 0.025][slot],
    trim = '#202a30',
    chrome = '#d7dcd9',
    leather = '#996544';
  const metal = propMaterial();
  const glass = new T.MeshStandardMaterial({
    color: '#91b3c1',
    roughness: 0.14,
    transparent: true,
    opacity: 0.13,
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
  });
  const wheel = rollingTyre();
  const shell = vehicle('car', slot, true, true, colour);
  const body = new T.Group();
  const cabin = propModel(),
    panel = propModel(),
    steering = propModel();
  const { box, rod, paint } = cabin;
  const door = new T.Group();
  const right = variant === passenger;
  door.name = right ? 'Passenger door' : 'Driver door';
  // Keep the windows separate from the opaque panels. Visibility
  // through the screens is identical from inside and outside.
  function windowPane(parent: T.Object3D, ...corners: [number, number, number][]) {
    const pane = new T.BufferGeometry();
    pane.setAttribute(
      'position',
      new T.Float32BufferAttribute(corners.map(([x, y, z]) => [x, y > 1.5 ? y - drop : y, z]).flat(), 3),
    );
    pane.setIndex([0, 1, 2, 2, 3, 0]);
    pane.computeVertexNormals();
    const sheet = new T.Mesh(pane, glass);
    if (parent === door) sheet.name = right ? 'Passenger window' : 'Driver window';
    parent.add(sheet);
    return sheet;
  }
  // The taxi keeps its roof sign when the door opens.
  if (variant === 5) {
    box(-0.28, 1.828, 0, 0.19, 0.16, 0.493, '#f1bc36', F.enamel);
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) box(-0.28 + 0.097 * s, 1.823, (i - 2) * 0.076, 0.007, 0.054, 0.04, trim);
  }
  box(0, 0.177, 0, 2 * wing, 0.068, 1.71, trim, F.rubber);
  paint(
    bevel(0.82 - rearTop, 0.098, 1.535, 0.043).translate((rearTop + 0.68) / 2, 1.706 - drop, 0),
    variant < 0 ? '#ede1cc' : colour,
    F.paintwork,
  );
  box((rearTop + 0.62) / 2, 1.646 - drop, 0, 0.65 - rearTop, 0.033, 1.46, '#bbb09b', F.cloth);
  for (const s of [-1, 1]) {
    const z = s * 0.855,
      top = s * 0.735,
      seat = s * 0.432;
    const m = (right ? s > 0 : s < 0) ? panel : cabin;
    // Rocker, rear quarter, B pillar and fixed part of the front wing.
    box(0, 0.23, z, 2 * wing, 0.105, 0.064, trim, F.rubber);
    box(-(wing + 0.585) / 2, 0.591, z, wing - 0.579, 0.68, 0.075, colour, F.paintwork);
    box((wing + 0.849) / 2, 0.564, z, wing - 0.845, 0.629, 0.075, colour, F.paintwork);
    rod([-0.64, 0.888, z], [-0.64, 1.675 - drop, top], 0.057, trim, 8);
    rod([rear, 0.907, z], [rearTop, 1.68 - drop, top], 0.084, colour, 10);
    rod([1.267, 0.841, z], [0.69, 1.687 - drop, top], 0.055, colour, 8);
    rod([rear + 0.03, 0.926, z], [-0.6, 0.926, z], 0.019, chrome);
    rod([rearTop - 0.04, 1.65 - drop, top], [0.72, 1.65 - drop, top], 0.025, trim);
    if (slot === 1) {
      rod([-1.43, 1.808, top * 0.78], [0.51, 1.808, top * 0.78], 0.026, chrome);
      for (const x of [-1.34, 0.39]) box(x, 1.757, top * 0.78, 0.16, 0.092, 0.058, trim);
    }
    windowPane(body, [rear, 0.92, z], [-0.64, 0.92, z], [-0.64, 1.66, top], [rearTop, 1.66, top]);
    windowPane(body, [0.84, 0.873, z], [1.271, 0.843, z], [0.69, 1.66, top], [0.606, 1.66, top]);
    // A framed door with a recessed inner pocket and an external handle.
    m.box(0.136, 0.589, z, 1.424, 0.617, 0.073, colour, F.paintwork);
    m.box(0.129, 0.585, z * 0.946, 1.37, 0.583, 0.058, trim, F.rubber);
    m.box(0.136, 0.345, z * 1.04, 1.42, 0.037, 0.014, trim);
    m.box(0.136, 0.895, z, 1.428, 0.026, 0.08, chrome, F.chrome);
    m.rod([-0.565, 0.887, z], [-0.565, 1.628 - drop, top], 0.023, trim);
    m.rod([0.833, 0.887, z], [0.61, 1.628 - drop, top], 0.023, trim);
    m.rod([-0.565, 1.628 - drop, top], [0.61, 1.628 - drop, top], 0.019, trim);
    windowPane(m === panel ? door : body, [-0.564, 0.89, z], [0.834, 0.89, z], [0.613, 1.63, top], [-0.564, 1.63, top]);
    m.box(outside.x, outside.y, s * 0.895, 0.225, 0.072, 0.012, trim);
    m.box(outside.x, outside.y, -s * outside.z, 0.19, 0.032, 0.034, chrome, F.chrome);
    m.box(pull.x, pull.y, -s * pull.z, 0.203, 0.034, 0.033, leather, F.cloth);
    for (const end of [-1, 1]) {
      m.box(outside.x + end * 0.086, outside.y, s * 0.928, 0.021, 0.026, 0.069, chrome, F.chrome);
      m.rod([pull.x + end * 0.09, pull.y, -s * pull.z], [pull.x + end * 0.09, 0.813, s * 0.79], 0.016, trim);
    }
    m.rod([0.714, 0.906, z], [0.68, 0.977, s * 0.98], 0.028, trim);
    m.paint(bevel(0.135, 0.121, 0.185, 0.035).translate(0.672, 0.989, s * 0.996), colour, F.paintwork);
    m.box(0.605, 0.989, s * 0.996, 0.012, 0.09, 0.147, chrome, F.glass);
    // A deep bucket leaves space for the runner's pack.
    box(-0.12, 0.292, seat, 0.49, 0.16, 0.451, trim);
    paint(bevel(0.458, 0.139, 0.54, 0.048).translate(-0.229, 0.381 - drop, seat), leather, F.cloth);
    paint(bevel(0.126, 0.753, 0.531, 0.049).rotateZ(0.13).translate(-0.535, 0.776, seat), leather, F.cloth);
    for (const offset of [-0.104, 0.104])
      rod([-0.57, 1.125, seat + offset], [-0.57, 1.275, seat + offset], 0.011, chrome);
    paint(bevel(0.154, 0.227, 0.339, 0.052).translate(-0.554, 1.294, seat), leather, F.cloth);
    if (variant >= 0) rod([1.25, 0.876, s * 0.345], [1.15, 1.008, s * 0.345 - 0.356], 0.009, trim);
  }
  const front = windowPane(body, [1.27, 0.837, -0.854], [1.27, 0.837, 0.854], [0.69, 1.674, 0.735], [0.69, 1.674, -0.735]);
  front.name = 'Windscreen';
  windowPane(body, [rear, 0.915, -0.854], [rear, 0.915, 0.854], [rearTop, 1.67, 0.735], [rearTop, 1.67, -0.735]);
  box(-1.22, 0.959, 0, 0.232, 0.182, 1.483, trim);
  box(0.919, 0.791, 0, 0.45, 0.223, 1.665, trim, F.rubber);
  box(0.724, 0.902, 0, 0.072, 0.035, 1.587, chrome, F.chrome);
  for (const z of [-0.535, -0.327]) {
    paint(new T.CylinderGeometry(0.094, 0.094, 0.088, 32).rotateZ(Math.PI / 2).translate(0.72, 0.957, z), trim);
    paint(new T.TorusGeometry(0.074, 0.006, 5, 30).rotateY(Math.PI / 2).translate(0.672, 0.957, z), chrome, F.chrome);
    for (let i = 0; i < 11; i++) {
      const a = i * 0.46 - 2.3;
      rod(
        [0.664, 0.957 + 0.054 * Math.cos(a), z + 0.054 * Math.sin(a)],
        [0.664, 0.957 + 0.066 * Math.cos(a), z + 0.066 * Math.sin(a)],
        0.0026,
        i < 9 ? chrome : '#ed5038',
      );
    }
  }
  box(0.679, 0.83, 0, 0.046, 0.172, 0.26, '#1b3c46', F.glass);
  for (const x of [-0.088, 0, 0.088]) box(0.655, 0.704, x, 0.035, 0.035, 0.035, chrome);
  paint(bevel(mirrorSize.x + .026, mirrorSize.y + .02, .055, .008).translate(0,0,-.031).applyMatrix4(mirrorMount), trim);
  paint(new T.PlaneGeometry(mirrorSize.x, mirrorSize.y).applyMatrix4(mirrorMount), chrome, F.glass);
  rod([.714,1.56,0],[.716,1.69,0],.011,trim);
  rod(hub.toArray(), [0.712, 0.801, hub.z], 0.045, trim, 12);
  if (variant < 0) keyBarrel(cabin);
  steering.paint(new T.TorusGeometry(radius, 0.017, 8, 42), trim, F.rubber);
  steering.box(0, 0, 0, 0.318, 0.038, 0.024, chrome, F.chrome);
  steering.box(0, -0.093, 0, 0.041, 0.151, 0.031, trim);
  steering.paint(bevel(0.145, 0.097, 0.063, 0.028), trim, F.rubber);
  steering.box(0, 0, 0.033, 0.045, 0.014, 0.007, chrome, F.chrome);
  const rim = new T.Mesh(steering.finish(), metal);
  rim.name = 'Steering rim';
  rim.position.copy(hub);
  const neutral = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(column.y, -column.x, 0), column),
  );
  rim.quaternion.copy(neutral);
  door.add(new T.Mesh(panel.finish(), metal));
  door.position.copy(hinge);
  if (right) door.position.z *= -1;
  door.children.forEach((c) => c.position.sub(door.position));
  body.add(door, rim, new T.Mesh(cabin.finish(), metal));
  return { body, shell, wheel, metal, glass, slot, drop, neutral, count: 0, courier: false };
}

type Cabin = ReturnType<typeof cabinModel>;

function releaseCabin(variant: number, model: Cabin) {
  const { shell, wheel, metal, glass } = model;
  if (--model.count) return;
  fleet.delete(variant);
  model.body.traverse((o) => {
    if (o instanceof T.Mesh) o.geometry.dispose();
  });
  shell.dispose();
  wheel.dispose();
  metal.dispose();
  glass.dispose();
}

function acquireCabin(variant: number) {
  let model = fleet.get(variant);
  if (!model) fleet.set(variant, (model = cabinModel(variant)));
  model.count++;
  return model;
}

// Traffic refreshes every 1.5 s. A van can leave its route just before
// the next one arrives. Bridge that gap with one reference per variant.
// Keep only the shared model, never a driver, dent or moving part.
export function trafficCabins() {
  const held = new Map<number, Cabin>();
  return {
    keep(variant: number) {
      if (!held.has(variant)) held.set(variant, acquireCabin(variant));
    },
    afterRefresh() {
      for (const [variant, model] of held) {
        if (model.count > 1) continue;
        held.delete(variant);
        releaseCabin(variant, model);
      }
    },
    dispose() {
      for (const [variant, model] of held) releaseCabin(variant, model);
      held.clear();
    },
  };
}

export function estate(floor: (x: number, z: number) => number, variant = -1) {
  const model = acquireCabin(variant);
  const { shell, wheel, metal, glass, slot, drop, neutral } = model;
  const drive = roadVehicle(slot, shell, wheel, metal, floor);
  const { root, body } = drive;
  root.name = variant === passenger ? 'Oost estate' : variant < 0 ? 'Station estate' : 'driving';
  body.add(model.body.clone());
  const keys = variant === -1 ? keyFob(body) : undefined;
  const screen = variant === -1 ? wipers(body.getObjectByName('Windscreen') as T.Mesh, metal) : undefined;
  const van = slot === 3;
  // The detailed courier shell has its own rear lamp positions.
  const stops = new T.BoxGeometry(0.012, 0.049, 0.33);
  const led = new T.MeshBasicMaterial({ color: '#ff3925' });
  const brakes = new T.Group();
  brakes.name = 'Brake lights';
  for (const side of [-1, 1]) {
    const lamp = new T.Mesh(stops, led);
    if (model.courier) lamp.position.set(-2.457, 0.68, 0.6 * side);
    else lamp.position.set(-axleOffset(van ? 'van' : 'car', slot) - 0.772, 0.735, 0.578 * side);
    brakes.add(lamp);
  }
  let lastSpeed = 0, brakeHold = 0;
  brakes.visible = false;
  body.add(brakes);
  const gauge = new T.BoxGeometry(0.008, 0.066, 0.007).translate(0, 0.031, 0);
  const indicator = new T.MeshBasicMaterial({ color: '#ff6238' });
  const needles = (van ? [-0.566, -0.338] : [-0.535, -0.327]).map((z) => {
    const mesh = new T.Mesh(gauge, indicator);
    mesh.position.set(van ? 0.961 : 0.656, van ? 1.154 : 0.957, z);
    mesh.name = 'Instrument needle';
    body.add(mesh);
    return mesh;
  });
  const door = body.getObjectByName(variant === passenger ? 'Passenger door' : 'Driver door')!;
  const rim = body.getObjectByName('Steering rim')!;
  receiveStreetSun(root, true);
  return {
    ...drive,
    screen,
    keys,
    streetMeshes() {
      const pane = body.getObjectByProperty('material', glass) as T.Mesh;
      return [wheelContacts(root)![0].mesh, pane, needles[0]];
    },
    slot,
    drop,
    door,
    rim,
    brakes,
    // Use the distance actually travelled through queues and junctions.
    // Hold the lamps through the stop, and bridge brief gaps in deceleration.
    follow(x: number, z: number, dt: number) {
      const speed = drive.update(x, z, dt);
      if (dt <= 0) return;
      brakeHold = lastSpeed - speed > .65 * dt ? .22 : Math.max(0, brakeHold - dt);
      brakes.visible = speed < .08 || brakeHold > 0;
      lastSpeed = speed;
    },
    dent(x: number, z: number, power: number) {
      crumple(body, shell, x, z, power);
    },
    instruments(speed: number, revs: number, braking: boolean) {
      brakes.visible = braking;
      needles[0].rotation.x = 4.66 * revs - 2.33;
      needles[1].rotation.x = 4.66 * Math.min(1, Math.abs(speed) / 40) - 2.33;
    },
    controls(angle: number, steer: number) {
      door.rotation.y = angle;
      rim.quaternion.setFromAxisAngle(column, steer).multiply(neutral);
    },
    dispose() {
      root.removeFromParent();
      if (body.geometry !== shell) body.geometry.dispose();
      keys?.dispose();
      screen?.dispose();
      gauge.dispose();
      indicator.dispose();
      stops.dispose();
      led.dispose();
      releaseCabin(variant, model);
    },
  };
}
