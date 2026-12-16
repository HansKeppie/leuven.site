import * as T from 'three';
import type { Explorer } from '../../../shared/game.ts';
import { fieldPoint } from '../../../shared/arenaField.ts';
import type { pedestrian } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { h } from '../ui/dom.ts';
import {
  barHeight,
  barZ,
  boxZ,
  landing,
  mat,
  nearRunway,
  plantTime,
  shaft,
  takeoff,
  vaultFrame,
  windowSize,
} from './vaultMotion.ts';

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { smoothstep, lerp } = T.MathUtils;
export type VaultPose = {
  kind: 'vault';
  running: boolean;
  hip: T.Vector3;
  pitch: number;
  twist: number;
  goal: (sign: number) => { hand: T.Vector3; foot: T.Vector3; tilt: number };
};
export function poleVault(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  ui: HTMLElement,
  translate: (s: string) => string,
) {
  const field = new T.Group();
  field.name = 'Pole vault';
  field.rotation.y = mat.rotation;
  field.visible = false;
  scene.add(field);
  const material = new T.MeshStandardMaterial({ roughness: 0.43 });
  const segment = new T.CylinderGeometry(1, 1, 1, 10);
  const pole = new T.InstancedMesh(segment, material, 32),
    bar = new T.InstancedMesh(segment, material, 9);
  pole.name = 'Vaulting pole';
  bar.name = 'Crossbar';
  const pegs = new T.InstancedMesh(segment, material, 2);
  field.add(pole, bar, pegs);
  receiveStreetSun(field);
  const part = new T.Object3D(),
    up = v(0, 1, 0);
  function rod(mesh: T.InstancedMesh, i: number, a: T.Vector3, b: T.Vector3, r: number, color?: number) {
    const axis = b.clone().sub(a);
    part.position.lerpVectors(a, b, 0.5);
    part.scale.set(r, axis.length() + 0.002, r);
    part.quaternion.setFromUnitVectors(up, axis.normalize());
    part.updateMatrix();
    mesh.setMatrixAt(i, part.matrix);
    if (color !== undefined) mesh.setColorAt(i, new T.Color(color));
  }
  for (const [i, side] of [-1, 1].entries()) rod(pegs, i, v(side * 2.67, 0, 0), v(side * 2.47, 0, 0), 0.017, 0xb5c6cb);
  const ends = [-2.59, -2.39, -2.18, -1.91, -0.22, 0.22, 1.91, 2.18, 2.39, 2.59];
  for (let i = 0; i < bar.count; i++)
    rod(
      bar,
      i,
      v(ends[i], 0, 0),
      v(ends[i + 1], 0, 0),
      0.033,
      [0xd91d32, 0xffffee, 0xd91d32, 0xffdb26, 0x151e2f, 0xffdb26, 0xd91d32, 0xffffee, 0xd91d32][i],
    );
  for (let i = 0; i < pole.count; i++)
    pole.setColorAt(
      i,
      new T.Color(i > 26 ? 0x112941 : i < 3 || i % 9 === 5 ? 0xfb3c1f : i % 9 === 6 ? 0xffbe13 : 0xfff9d6),
    );
  pole.frustumCulled = false;
  pole.visible = false;
  const cursor = h('i'),
    zone = h('b'),
    meter = h('div', { class: 'vault-meter' }, zone, cursor);
  const label = h('strong'),
    record = h('span'),
    message = h('div', { role: 'status' });
  const panel = h('div', { class: 'vault-panel', hidden: true }, h('div', {}, label, record), meter, message);
  ui.append(panel);
  let origin: Explorer | undefined,
    time = 0,
    press: number | undefined,
    level = 0,
    best = 0;
  let frame = vaultFrame(0, 0);
  try {
    best = Number(localStorage.getItem('leuven.poleVault')) || 0;
  } catch {}
  const finished = () => time >= takeoff + landing + 0.4;
  function leave(p: Explorer) {
    if (origin) Object.assign(p, origin);
    origin = undefined;
    level = 0;
    panel.hidden = true;
    pole.visible = false;
    resetBar();
  }
  function resetBar() {
    bar.position.set(0, barHeight(level), barZ);
    pegs.position.set(0, barHeight(level) - 0.05, barZ);
    pegs.visible = level > 0;
    bar.rotation.z = 0;
  }
  resetBar();
  function start(p: Explorer) {
    if (!origin) origin = { ...p, velocity: 0 };
    else if (frame.result.clear) level = Math.min(4, level + 1);
    time = 0;
    press = undefined;
    panel.hidden = meter.hidden = false;
    label.textContent = translate('Pole vault') + ' · ' + barHeight(level).toFixed(2) + ' m';
    record.textContent = best ? translate('Best') + ' ' + best.toFixed(2) + ' m' : 'Gaston Roelants';
    zone.style.left = (100 * (plantTime - windowSize(level))) / takeoff + '%';
    zone.style.width = (200 * windowSize(level)) / takeoff + '%';
    resetBar();
    step(p, 0);
  }
  function step(p: Explorer, dt: number) {
    time = Math.min(time + dt, takeoff + 3.1);
    frame = vaultFrame(time, level, press);
    const { t, z, result } = frame;
    Object.assign(p, fieldPoint(mat, 0, z), { yaw: mat.rotation, pitch: -0.11, velocity: 0 });
    cursor.style.left = 100 * Math.min(1, (press ?? time) / takeoff) + '%';
    meter.hidden = t > 0.2;
    panel.hidden = t > 0.2 && t < landing;
    if (!result.clear && t > 1.11) {
      const fall = t - 1.11;
      const dy = barHeight(level) - 0.91;
      const hit = Math.sqrt(dy / 4.905),
        bounce = Math.max(0, fall - hit);
      bar.position.y =
        barHeight(level) -
        Math.min(dy, 4.905 * fall * fall) +
        Math.abs(Math.sin(bounce * 13)) * 0.42 * Math.exp(-bounce * 5);
      bar.position.z = barZ - 0.32 * Math.min(1, fall * 2) - Math.min(1.7, fall * 1.55);
      bar.rotation.z = 0.17 * Math.sin(fall * 5) * Math.max(0, 1 - fall / hit);
    }
    if (finished() && result.clear && best < barHeight(level)) {
      best = barHeight(level);
      record.textContent = translate('Best') + ' ' + best.toFixed(2) + ' m';
      try {
        localStorage.setItem('leuven.poleVault', String(best));
      } catch {}
    }
    const msg = finished()
      ? result.clear
        ? translate('Cleared') + ' ' + barHeight(level).toFixed(2) + ' m!'
        : translate(result.timing) + ' · ' + translate('Bar down')
      : press === undefined && t < 0
        ? time >= plantTime - windowSize(level) && time <= plantTime + windowSize(level)
          ? 'Plant now!'
          : 'Plant in the green zone'
        : result.timing;
    if (message.textContent !== translate(msg)) message.textContent = translate(msg);
  }
  function render(cam: T.PerspectiveCamera, model: ReturnType<typeof pedestrian>, dt: number, reduced: boolean) {
    const { z, height, angle, tuck, land, speed, t } = frame;
    const root = model.root;
    root.visible = true;
    root.rotation.set(angle, mat.rotation + Math.PI, 0, 'YXZ');
    const foot = fieldPoint(mat, 0, z);
    const y = lerp(floor(foot.x, foot.z), field.position.y, smoothstep(t, -0.6, 0));
    root.position.set(foot.x, y + height, foot.z).sub(v(0, 0.81, 0).applyQuaternion(root.quaternion));
    root.updateMatrixWorld(true);
    // Carry at the hip, raise both wrists, then pin the tip in the box.
    const plant = smoothstep(t, -1.1, 0),
      push = frame.result.clear ? 0.96 : 0.81,
      release = smoothstep(t, push, push + 0.23);
    const hand = v(-0.19, lerp(1, 1.87, plant), lerp(-0.14, 0.11, plant));
    const top = field.worldToLocal(root.localToWorld(hand.clone()));
    const base = v(0.19, 0, boxZ);
    if (t < 0) {
      const dy = lerp(2.2, -1.87, plant);
      base.set(top.x, top.y + dy, top.z - Math.sqrt(4.34 ** 2 - dy * dy));
    }
    if (t > push) {
      // After push-off the straight pole tips back onto the runway.
      const tip = Math.min(Math.PI / 2, 0.11 + 0.9 * (t - push) + 0.95 * (t - push) ** 2);
      top.lerp(v(0.19, 0.035 + 4.34 * Math.cos(tip), boxZ + 4.34 * Math.sin(tip)), smoothstep(t, push, push + 0.17));
    }
    const arc = shaft(base, top, smoothstep(t, 0, 0.08));
    pole.visible = true;
    let a = base;
    for (let i = 0; i < pole.count; i++) {
      const b = arc((i + 1) / pole.count);
      rod(pole, i, a, b, i > 26 ? 0.027 : 0.023);
      a = b;
    }
    pole.instanceMatrix.needsUpdate = true;
    const pose: VaultPose = {
      kind: 'vault',
      hip: v(0, 0, 0),
      running: t < 0,
      pitch: 0.16 * tuck + 0.1 * land,
      twist: 0.07 * (1 - release),
      goal(sign) {
        const u = sign > 0 ? 0.89 : 1;
        const grip = root.worldToLocal(field.localToWorld(arc(u)));
        const spread = v(sign * (0.69 - 0.16 * land), 1.26 + 0.32 * land, 0.18 + 0.14 * land);
        return {
          hand: grip.lerp(spread, release),
          foot: v(
            0.135 * sign,
            0.105 + tuck * (sign > 0 ? 0.69 : 0.36) + land * 0.35,
            0.49 * tuck + 0.25 * land + sign * 0.16 * Math.sin(5 * Math.max(0, t)),
          ),
          tilt: -tuck * 0.5,
        };
      },
    };
    model.update(dt, speed, false, pose);
    const wide = reduced ? 1 : smoothstep(t, -0.96, 0.5) - smoothstep(t, 1.47, 2.92);
    const aimZ = z - 1.46 * (1 - smoothstep(t, -0.54, 1));
    const landed = reduced ? 0 : smoothstep(t, 1.66, 2.88);
    const aimY = 1.47 + 1.99 * wide + landed * 0.08;
    const distance = (5.62 + 1.32 * wide - 1.43 * landed) * Math.max(1, 0.89 / cam.aspect);
    cam.position.copy(field.localToWorld(v(distance, aimY + 1.21 + landed * 1.34, aimZ + distance * 0.38)));
    cam.lookAt(field.localToWorld(v(0, aimY, aimZ)));
  }
  return {
    get active() {
      return !!origin;
    },
    get action() {
      return finished()
        ? frame.result.clear && level < 4
          ? 'Raise bar (E)'
          : 'Try again (E)'
        : press === undefined && time < takeoff
          ? 'Plant pole (E)'
          : undefined;
    },
    update(p: Explorer) {
      field.visible = Math.abs(p.x - mat.x) < 240 && Math.abs(p.z - mat.z) < 240;
      if (!field.visible) return false;
      field.position.set(mat.x, floor(mat.x, mat.z), mat.z);
      return !origin && nearRunway(p);
    },
    press(p: Explorer) {
      if (!origin || finished()) start(p);
      else if (press === undefined && time < takeoff) press = time;
    },
    step,
    render,
    leave,
    dispose() {
      scene.remove(field);
      panel.remove();
      pegs.dispose();
      pole.dispose();
      bar.dispose();
      material.dispose();
      segment.dispose();
    },
  };
}
