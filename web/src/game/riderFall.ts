import * as T from 'three';
import type { Pose } from '../../../shared/presence.ts';
import type { Explorer, Point, WalkGrid } from '../../../shared/game.ts';
import { walkCamera } from './walkCamera.ts';
import type { Cycle } from './cycling.ts';
import type { pedestrian } from './pedestrian.ts';
import type { Impact } from './impact.ts';

const { lerp, smoothstep: ease, clamp } = T.MathUtils;
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
type Paths = Pick<WalkGrid, 'positionOpen'>;
type Height = (x: number, z: number) => number;
export interface FallPose {
  kind: 'fall';
  hip: T.Vector3;
  pitch: number;
  twist: number;
  tuck: number;
  weight: number;
  goal(sign: number): { hand: T.Vector3; foot: T.Vector3; tilt: number };
}

// Sweep a shoulder-width corridor. A frontal hit against a solid facade
// redirects momentum along the wall. A post can leave room to fly past it.
export function planFall(p: Point, bike: Cycle, nav: Paths, floor: Height) {
  const { impact: speed, yaw } = bike;
  const threshold = bike.engine ? 5.6 : 4;
  if (speed < threshold) return;
  const open = (a: number, d: number, s: number) =>
    nav.positionOpen({
      x: p.x - Math.sin(a) * d + Math.cos(a) * s,
      z: p.z - Math.cos(a) * d - Math.sin(a) * s,
    });
  const nose = bike.round ? 1.24 : bike.engine ? 1.12 : 0.94;
  const left = open(yaw, nose, -0.43),
    right = open(yaw, nose, 0.43);
  // A curb running almost parallel to the tyres arrests far less of the
  // rider's momentum than a square hit or a narrow post in the lane.
  const glancing = left !== right && !open(yaw, nose * 0.55, left ? 0.42 : -0.42);
  if (glancing && speed < threshold * 1.5) return;
  const power = clamp((speed - threshold + 2) / (bike.engine ? 20 : 9), 0.14, 1) * (glancing ? 0.68 : 1);
  const reach = 1.25 + power * (bike.engine ? 5.25 : 2.55);
  const preference = left !== right ? (left ? 1 : -1) : Math.sign(bike.bank || 1);
  let length = 0,
    angle = 0,
    best = 0;
  for (const turn of [0.46, 0.78, 1.08, 1.35, 1.56, 1.81, 2.18, 2.66, Math.PI])
    for (const dir of [preference, -preference]) {
      const a = yaw + turn * dir;
      let distance = 0,
        y = floor(p.x, p.z);
      for (let d = 0.09; d <= reach + 0.3; d += 0.09) {
        const h = floor(p.x - d * Math.sin(a), p.z - d * Math.cos(a));
        if (!open(a, d, 0) || Math.abs(h - y) > 0.18 || (d > 0.36 && (!open(a, d, 0.22) || !open(a, d, -0.22)))) break;
        distance = d;
        y = h;
      }
      const score = distance * (0.72 + 0.28 * Math.cos(turn)) * (dir === preference ? 1.06 : 1);
      if (score > best) {
        best = score;
        length = Math.max(0, distance - 0.3);
        angle = turn * dir;
      }
    }
  const side = Math.sign(angle) || preference;
  // Drop the frame away from the rider unless the bars would go into a wall.
  const room = (s: number) =>
    [0.35, 0.67, 0.95].filter((d) => open(yaw, 0.38, s * d) && open(yaw, -0.14, s * d)).length;
  const bikeSide = room(side) >= room(-side) ? side : -side;
  return {
    x: p.x,
    z: p.z,
    yaw,
    angle,
    side,
    bikeSide,
    length,
    power,
    speed,
    ...timing(power),
    tumble: power > 0.5 && length > 1.65,
  };
}
function timing(power: number) {
  const flight = (1.25 + power * 2.7 + Math.sqrt((1.25 + power * 2.7) ** 2 + 2 * 9.81 * 0.68)) / 9.81;
  const slide = 0.26 + power * 0.47;
  const duration = flight + slide + 1.23;
  return { flight, slide, duration };
}
type Path = NonNullable<ReturnType<typeof planFall>>;

// The horizontal velocity is continuous at first contact, then falls
// linearly to zero. Vertical motion is ballistic until the shoulder lands.
export function fallFrame(path: Omit<Path, 'bikeSide' | 'speed' | 'duration'>, time: number) {
  const { flight, slide, power, side, tumble, yaw, angle, length, x, z } = path;
  const air = clamp(time / flight, 0, 1),
    skid = clamp((time - flight) / slide, 0, 1);
  const distance = (length * (flight * air + slide * (skid - 0.5 * skid ** 2))) / (flight + slide * 0.5);
  const d = time - flight - slide;
  const sit = ease(d, -0.16, 0.41),
    plant = ease(d, 0.24, 0.77),
    rise = ease(d, 0.65, 1.21);
  const release = ease(air, 0, 0.39),
    curl = ease(air, 0.18, 0.57) * (1 - ease(air, 0.74, 1));
  const shock = Math.sin(skid * Math.PI * 2.8) * Math.exp(-skid * 5);
  const direction = yaw + angle;
  const facing = yaw + angle * ease(air, 0, 0.85);
  const tilt = tumble
    ? 4.74 * ease(air, 0, 1) + (Math.PI * 2 - 4.74) * sit + 0.58 * plant - 0.58 * rise
    : 1.07 * ease(air, 0, 1) - 0.15 * sit - 0.27 * plant - 0.65 * rise;
  const roll =
    side * ((tumble ? 0.61 : 0.46) * Math.sin(air * Math.PI) + 0.32 * skid * (1 - plant) + 0.16 * plant * (1 - rise));
  const hip =
    lerp(0.96, 0.25, air) +
    4.905 * flight ** 2 * air * (1 - air) +
    0.18 * Math.max(0, shock) -
    0.126 * sit +
    0.328 * plant +
    0.337 * rise;
  // Pin the supporting hand and feet in ground space during the get-up.
  // Convert back into the rotating skeleton's coordinates for the IK solve.
  const plantAt = (x: number, y: number, z: number) =>
    v(x, y - hip, z)
      .applyEuler(new T.Euler(-tilt, 0, -roll, 'ZXY'))
      .add(v(0, 0.789, 0));
  const pose: FallPose = {
    kind: 'fall',
    hip: v(0, 0, 0),
    weight: 1 - ease(d, 0.83, 1.2),
    pitch: (0.36 - 0.21 * release + (tumble ? 0.49 : 0.19) * curl + (tumble ? 0.22 : 0.07) * sit) * (1 - rise),
    twist: side * (0.35 * release + 0.24 * shock) * (1 - rise),
    tuck: tumble
      ? 0.51 * curl + 0.22 * release * (1 - plant) - 0.28 * plant * (1 - rise)
      : -0.28 * release * (1 - rise),
    goal(sign) {
      const leading = sign === side;
      const hand = v(0.24 * sign, 1.1, 0.54)
        .lerp(v(sign * (leading ? 0.37 : 0.55), 1.25 + (leading ? 0.17 : 0), 0.55), release)
        .lerp(v(sign * 0.22, 1.48, 0.29), curl)
        .lerp(tumble ? v(sign * 0.46, 0.91, -0.21) : v(sign * 0.35, 1.21, 0.65), ease(air, 0.8, 1))
        .lerp(plantAt(sign * 0.36, 0.055, tumble ? -0.2 : 0.42), sit)
        .lerp(leading ? v(sign * 0.31, 0.97, 0.37) : plantAt(sign * 0.33, 0.064, 0.45), plant)
        .lerp(v(sign * 0.3, 0.9, 0.09), rise);
      const foot = v(sign * 0.16, leading ? 0.22 : 0.44, 0.14)
        .lerp(v(sign * 0.26, leading ? 0.12 : 0.29, leading ? -0.23 : -0.43), release)
        .lerp(v(sign * 0.22, 0.54, leading ? 0.41 : 0.25), curl)
        .lerp(v(sign * 0.22, leading ? 0.23 : 0.1, tumble ? -0.19 : -0.07), ease(air, 0.76, 1))
        .lerp(plantAt(sign * 0.23, 0.078, tumble ? 0.63 : -0.44), tumble ? ease(d, -0.16, 0.19) : sit)
        .lerp(plantAt(sign * 0.17, leading ? 0.073 : 0.11, leading ? 0.38 : -0.28), plant)
        .lerp(plantAt(sign * 0.115, 0.07, 0.02), rise);
      return { hand, foot, tilt: leading ? -0.26 * (1 - rise) : 0.74 * (1 - rise) };
    },
  };
  return {
    x: x - distance * Math.sin(direction),
    z: z - distance * Math.cos(direction),
    facing,
    hip,
    tilt,
    roll,
    pose,
  };
}

function poseRider(
  model: ReturnType<typeof pedestrian>,
  floor: Height,
  dt: number,
  path: Parameters<typeof fallFrame>[0],
  time: number,
) {
  const settle = ease(time, path.flight, path.flight + 0.12) *
    (1 - ease(time, path.flight + path.slide + 0.25, path.flight + path.slide + 0.58));
  return applyFall(model, floor, dt, fallFrame(path, time), settle);
}

export function applyFall(
  model: Pick<ReturnType<typeof pedestrian>, 'root' | 'update'>,
  floor: Height,
  dt: number,
  frame: ReturnType<typeof fallFrame>,
  settle: number,
) {
  const { x, z, hip, tilt, facing, roll, pose } = frame;
  const { root } = model;
  const ground = floor(x, z);
  root.visible = true;
  root.rotation.set(tilt, facing + Math.PI, roll, 'YXZ');
  root.position.set(x, ground + hip, z).sub(v(0, 0.789, 0).applyQuaternion(root.quaternion));
  root.updateMatrixWorld(true);
  model.update(dt, 0, false, pose);
  // A curb, slope or a bracing elbow can arrest the fall before the
  // pelvis reaches its target. Solve the final lift against the posed rig.
  root.updateMatrixWorld(true);
  let lift = -0.12 * settle;
  for (const [name, radius] of contacts) {
    const bone = root.getObjectByName(name);
    if (!bone) continue;
    const b = bone.matrixWorld.elements;
    lift = Math.max(lift, floor(b[12], b[14]) + radius - b[13]);
  }
  root.position.y += lift * pose.weight;
  return { x, z, hip, ground };
}

// The normal position stream already interpolates the slide and heading.
// Only the contact clock and the choice of pose travel in the extra field.
export function remoteFall(
  model: ReturnType<typeof pedestrian>,
  floor: Height,
  dt: number,
  p: Pose,
  fall: NonNullable<Pose['fall']>,
) {
  const [time, signedPower, tumble] = fall;
  const power = Math.abs(signedPower);
  poseRider(
    model,
    floor,
    dt,
    {
      x: p.x,
      z: p.z,
      yaw: p.yaw,
      angle: 0,
      length: 0,
      power,
      side: Math.sign(signedPower),
      tumble: !!tumble,
      ...timing(power),
    },
    time,
  );
}

export function riderFall(floor: Height, impact: (event: Impact) => void) {
  const boom = walkCamera();
  let active:
    | {
        path: Path;
        bike: Cycle;
        time: number;
        lean: number;
        wheel: number;
        grade: number;
        cameraYaw?: number;
        reach: number;
      }
    | undefined;
  function drop({ bike, path, lean, wheel, grade }: NonNullable<typeof active>, time: number) {
    const t = clamp(time / 0.54, 0, 1),
      kick = Math.sin(Math.PI * t);
    const contact = Math.max(0, time - 0.54);
    const rebound = Math.abs(Math.sin(17 * contact)) * Math.exp(-7 * contact);
    bike.fallen = lerp(lean, path.bikeSide * (1.34 - 0.28 * rebound), ease(t, 0.15, 1));
    bike.kick = kick * (0.18 + 0.28 * path.power);
    bike.grade = grade - bike.kick;
    bike.wheel = wheel + path.speed * 0.86 * (1 - Math.exp(-3.4 * time));
    bike.turn = path.bikeSide * 0.46 * ease(t, 0.1, 0.76);
    if (bike.taken) {
      const { root } = bike.taken.bike;
      root.rotation.set(bike.fallen, bike.yaw + Math.PI / 2, bike.grade, 'YZX');
      root.position.y =
        floor(path.x, path.z) + 0.003 + 0.18 * Math.sin(bike.fallen) ** 4 + 0.67 * Math.abs(bike.grade - grade);
      bike.taken.bike.drive(-bike.wheel, bike.crank, bike.turn);
      bike.taken.anchorRider();
    }
  }
  function cancel() {
    if (active) drop(active, active.path.duration);
    active = undefined;
  }
  return {
    get active() {
      return !!active;
    },
    get snapshot(): Pose['fall'] {
      if (!active) return;
      const { time, path } = active;
      return [time, path.power * path.side, path.tumble ? 1 : 0];
    },
    get facing() {
      if (!active) return;
      const { time, path } = active;
      return path.yaw + path.angle * ease(time / path.flight, 0, 0.85);
    },
    cancel,
    start(bike: Cycle, p: Explorer, nav: Paths) {
      const path = planFall(p, bike, nav, floor);
      if (!path) return false;
      active = { bike, path, time: 0, reach: 1, lean: bike.bank, grade: bike.grade, wheel: bike.wheel };
      bike.impact = 0;
      bike.taken?.interrupt();
      p.velocity = 0;
      impact({
        kind: bike.engine ? 'motor' : 'bike',
        x: p.x - 0.75 * Math.sin(path.yaw),
        z: p.z - 0.75 * Math.cos(path.yaw),
        yaw: path.yaw,
        power: path.power,
      });
      return true;
    },
    step(p: Explorer, dt: number) {
      if (!active) return;
      const { time, path } = active;
      const next = (active.time += dt);
      drop(active, next);
      const frame = fallFrame(path, next);
      p.x = frame.x;
      p.z = frame.z;
      p.velocity = 0;
      p.yaw = path.yaw + path.angle * ease(next, path.flight * 0.18, path.duration - 0.35);
      if (time < path.flight && next >= path.flight)
        impact({ kind: 'slide', x: p.x, z: p.z, yaw: path.yaw + path.angle, power: path.power });
      if (next >= path.duration) cancel();
    },
    render(
      cam: T.PerspectiveCamera,
      model: ReturnType<typeof pedestrian>,
      dt: number,
      nav: Paths,
      reduced: boolean,
      third: boolean,
    ) {
      if (!active) return;
      const { time, path } = active;
      const { x, z, hip, ground } = poseRider(model, floor, dt, path, time);
      const { root } = model;
      const fade = 1 - ease(time, path.duration - 0.54, path.duration);
      if (!third && fade < 0.46) root.visible = false;
      const look = v(x, ground + 0.72 + 0.51 * (hip - 0.72), z);
      const armAt = (a: number) =>
        v(Math.sin(a), 0, Math.cos(a))
          .multiplyScalar(3.32 + 0.54 * path.power)
          .setY(1.19);
      const blocked = (p: T.Vector3) => !nav.positionOpen(p) || floor(p.x, p.z) + 0.32 > p.y;
      // Pick a clear side once. Re-selecting every frame can swing the
      // camera back and forth between trees as the rider slides.
      if (active.cameraYaw === undefined) {
        let best = -Infinity;
        const landing = fallFrame(path, path.flight);
        const end = v(landing.x, floor(landing.x, landing.z) + 0.65, landing.z);
        for (const offset of [0, 0.38, -0.38, 0.75, -0.75, 1.12, -1.12]) {
          const a = path.yaw + offset,
            arm = armAt(a);
          const score =
            boom.clearance(look, arm, 0.28, blocked) +
            0.66 * boom.clearance(end, arm, 0.29, blocked) -
            0.27 * Math.abs(offset);
          if (score > best) {
            best = score;
            active.cameraYaw = a;
          }
        }
      }
      const arm = armAt(active.cameraYaw ?? path.yaw);
      const clear = boom.clearance(look, arm, 0.21, blocked);
      active.reach = Math.min(clear, active.reach + dt * 1.6);
      const eye = look.clone().addScaledVector(arm, active.reach);
      eye.y += 1.9 * (1 - active.reach);
      const view = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye, look, cam.up));
      cam.position.lerp(eye, fade);
      cam.quaternion.slerp(view, fade);
      if (!reduced) {
        const pulse = (t: number) => (t < 0 ? 0 : Math.exp(-12 * t) * Math.sin(31 * t));
        cam.rotateZ(0.072 * path.side * path.power * (pulse(time) - 0.61 * pulse(time - path.flight)));
      }
    },
  };
}

const contacts: [string, number][] = [
  ['head', 0.153],
  ['neck', 0.105],
  ['waist', 0.14],
];
for (const s of ['L', 'R'])
  contacts.push(['armlo' + s, 0.071], ['ikhand' + s, 0.046], ['leglo' + s, 0.085], ['ikfoot' + s, 0.052]);
