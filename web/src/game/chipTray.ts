import { cartonPass } from './cartonPass.ts';
import {
  BoxGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  type Scene,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { shopPoint } from '../../../shared/pepas.ts';
import { shadeTray, tableU, trayBase, trayPaper } from './trayShade.ts';
import { diners } from './benchOrders.ts';
import { pedestrian } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { streetModel } from './streetModel.ts';
import type { Greeting } from './greeting.ts';

const cream = '#fff2d6',
  wine = '#9f231f';
type Model = ReturnType<typeof streetModel>;
function emblem(m: Model, i: number, y: number, z: number) {
  m.paint(
    new CylinderGeometry(0.028, 0.028, 0.004, i ? 3 : 20).rotateX(-Math.PI / 2).translate(0, y, z),
    diners[i].colour,
  );
}

function carton(i: number, [snack, size, sauce]: number[]) {
  const m = streetModel();
  m.box(0, 0.004, 0, 0.194, 0.008, 0.252, cream, trayPaper);
  for (const side of [-1, 1]) {
    m.box(side * 0.095, 0.027, 0, 0.006, 0.052, 0.25, cream);
    m.box(0, 0.027, side * 0.123, 0.194, 0.052, 0.006, cream);
  }
  m.box(0, 0.045, -0.125, 0.081, 0.079, 0.004, cream);
  emblem(m, i, 0.047, -0.128);
  // Offset the layers of chips, then set the snack and the sauce pot beside them.
  for (let n = 0; n < 12 + size * 5; n++) {
    const a = 2.37 * n;
    m.paint(
      new BoxGeometry(0.012, 0.012, 0.102 + 0.022 * Math.sin(a))
        .rotateY(0.33 * Math.sin(a))
        .translate(-0.08 + 0.014 * (n % 6), 0.017 + 0.014 * Math.floor(n / 6), 0.036 + 0.022 * Math.cos(a)),
      ['#ee8a22', '#ffce50', '#efa924'][n % 3],
    );
  }
  if (snack === 1) {
    for (const z of [-0.018, 0.037, 0.087])
      m.paint(new SphereGeometry(0.025, 9, 6).translate(0.051, 0.035, z), '#a04e16');
  } else {
    const r = snack === 0 ? 0.034 : 0.024;
    m.paint(
      new CapsuleGeometry(r, 0.143 - 2 * r, 3, 12).rotateX(Math.PI / 2).translate(0.05, 0.01 + r, 0.035),
      snack === 0 ? '#b9621d' : '#e79d38',
    );
  }
  // Crumbs on the fried coating and a rim around each sauce cup.
  for (let n = 0; n < 36; n++) {
    const angle = n * 2.39;
    const r = snack === 0 ? 0.034 : snack === 1 ? 0.025 : 0.024;
    const z =
      snack === 1 ? [-0.018, 0.037, 0.087][n % 3] + 0.013 * Math.sin(angle * 5) : 0.035 + 0.037 * Math.sin(angle * 3);
    const offset = snack === 1 ? z - [-0.018, 0.037, 0.087][n % 3] : 0;
    const radius = Math.sqrt(r * r - offset * offset);
    m.box(
      0.05 + 0.92 * radius * Math.sin(angle),
      0.01 + r + radius * Math.cos(angle),
      z,
      0.003,
      0.003,
      0.003,
      n % 2 ? '#ffb945' : '#713019',
    );
  }
  m.disk(-0.012, 0.03, -0.076, 0.038, 0.03, 0.044, '#f5e7cc');
  m.disk(-0.012, 0.051, -0.076, 0.034, 0.034, 0.004, ['#c82412', '#fff0be', '#a95415'][sauce]);
  return m;
}

// Created only when the second ticket is packed. Each carton changes
// parent on delivery so the same food stays visible on the table.
export function chipTray(scene: Scene, tickets: number[][], served = new Vector2()) {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
  const lifted = new Vector2();
  shadeTray(material, lifted);
  const parts: Mesh[] = [];
  function part(m: Model, name: string, parent: Object3D) {
    const mesh = new Mesh(m.finish(), material);
    mesh.name = name;
    parts.push(mesh);
    parent.add(mesh);
    return mesh;
  }
  const tray = new Group();
  tray.name = 'Pepas divided tray';
  scene.add(tray);
  const m = streetModel();
  m.box(0, 0, 0, 0.452, 0.016, 0.298, wine, trayBase);
  for (const x of [-0.218, 0, 0.218]) m.box(x, 0.017, 0, 0.009, 0.038, 0.289, wine, x === 0 ? 0 : trayBase);
  for (const z of [-0.144, 0.144]) m.box(0, 0.017, z, 0.444, 0.038, 0.009, wine);
  part(m, 'Pepas tray base', tray);
  const trim = streetModel();
  trim.box(0, 0.026, -0.15, 0.202, 0.045, 0.009, '#ffd344');
  for (const x of [-0.099, 0.099]) trim.box(x, 0.032, 0, 0.006, 0.018, 0.286, '#ffd344');
  const selected = part(trim, 'Pepas selected side', tray);
  const centre = new Vector3();
  const tables = diners.map(({ table, name }, i) => {
    const guest = pedestrian([2, 7][i], 'diner');
    const seat = shopPoint(2.69, table);
    guest.root.name = 'Pepas · ' + name;
    scene.add(guest.root);
    const food = part(carton(i, tickets[i]), 'Pepas order · ' + name, tray);
    food.position.set(i ? -0.108 : 0.108, 0.009, 0);
    const sign = streetModel();
    sign.box(0, 0.005, 0, 0.095, 0.01, 0.066, wine);
    sign.box(0, 0.143, 0, 0.01, 0.28, 0.009, wine);
    sign.box(0, 0.31, 0, 0.122, 0.127, 0.013, cream);
    emblem(sign, i, 0.31, 0.008);
    const card = part(sign, 'Pepas table · ' + name, scene);
    const place = shopPoint(tableU, table);
    return { guest, seat, card, place, pass: cartonPass(scene, tray, food, place) };
  });
  receiveStreetSun(tray);
  let phase = 0,
    release = 0,
    offer = 0,
    lower = 0,
    withdraw = 0;
  const hands: Greeting = {
    kind: 'greeting',
    look: 0,
    wave: 0,
    sweep: 0,
    reach: 0,
    twoHands: {
      update(dt, speed, still, first) {
        const rate = MathUtils.clamp(speed, 0, 5);
        phase = (phase + rate * dt * 4.4) % (2 * Math.PI);
        const sway = still ? 0 : 0.007 * Math.min(rate / 3, 1);
        centre.set(sway * Math.sin(phase), (first ? 1.273 : 1.04) + sway * Math.cos(2 * phase), first ? 0.525 : 0.44);
        // Keep sight of the box over the far rim during the catch. Pull
        // both palms back together before lifting the remaining portion.
        const back = Math.max(withdraw, lower);
        centre.y += 0.017 * release - (first ? 0.074 : 0.035) * offer - (first ? 0.303 : 0.093) * back;
        centre.z += 0.033 * offer - 0.028 * release - (first ? 0.143 : 0.09) * back;
      },
      grip(owner) {
        owner.localToWorld(tray.position.copy(centre));
        owner.getWorldQuaternion(tray.quaternion);
        tray.visible = true;
      },
      palm(sign, point) {
        return point.copy(centre).addScaledVector(side, sign * 0.219);
      },
    },
  };
  const side = new Vector3(1, 0, 0);
  tray.visible = false;
  return {
    hands,
    get carrying() {
      return lower < 1;
    },
    get complete() {
      return tables.every(({ pass }) => pass.landed);
    },
    update(height: number, dt: number, done: boolean[], active: number) {
      lifted.set(Number(done[0]), Number(done[1]));
      release = offer = withdraw = 0;
      lower = done.every(Boolean) ? 1 : 0;
      selected.position.x = active ? -0.108 : 0.108;
      tables.forEach(({ guest, seat, pass, card, place }, i) => {
        guest.root.position.set(seat.x, height + 0.079, seat.z);
        const pose = done[i] ? pass.update(height, dt) : 'seated';
        guest.update(dt, 0, false, pose);
        served.setComponent(i, pass.contact);
        release = Math.max(release, pass.release);
        offer = Math.max(offer, pass.offer);
        withdraw = Math.max(withdraw, pass.withdraw);
        lower = Math.min(lower, pass.lower);
        card.position.set(place.x - 0.201, height + 0.788, place.z - 0.072);
      });
      selected.visible = !done.every(Boolean);
      if (lower === 1) tray.visible = false;
    },
    dispose() {
      for (const { guest } of tables) guest.dispose();
      for (const mesh of parts) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
      served.set(0, 0);
      material.dispose();
      tray.removeFromParent();
    },
  };
}
