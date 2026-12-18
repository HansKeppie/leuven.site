import { zipline } from './zipline.ts';
import { paraglider } from './paraglider.ts';
import { airborneWing } from './wingMotion.ts';
import { remoteFall } from './riderFall.ts';
import { jumpShadow } from './jump.ts';
import * as T from 'three';
import type { WalkGrid } from '../../../shared/game.ts';
import type { Pose } from '../../../shared/presence.ts';
import { h } from '../ui/dom.ts';
import type { contactShadows } from './contact.ts';
import { cycleMotion, wheelRadius } from './cycling.ts';
import { electricBoard } from './longboard.ts';
import { pedestrian } from './pedestrian.ts';
import { playerBike } from './playerBike.ts';
import { roamChat } from './roamChat.ts';
import { playerColor, roamConnection } from './roamConnection.ts';
import { sharedRide } from './sharedRide.ts';
import { chairMotion } from './chairMotion.ts';
import { remoteMotion } from './remoteMotion.ts';
import { speechBubbles } from './speech.ts';

type Floor = (x: number, z: number) => number;
type Contacts = ReturnType<typeof contactShadows>;

function nameplate(id: number) {
  const canvas = h('canvas', { width: 192, height: 80 });
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0b2225';
  ctx.strokeStyle = playerColor(id);
  ctx.lineWidth = 5;
  ctx.roundRect(4, 4, 184, 72, 36);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.font = 'bold 48px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('P' + id, 96, 57, 156);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false, toneMapped: false }));
}

function avatar(scene: T.Scene, floor: Floor, id: number, start: Pose) {
  const model = pedestrian(3, 'diner', true),
    tag = nameplate(id);
  const glider = paraglider(scene);
  const trolley = zipline(scene, floor);
  const board = electricBoard(floor),
    bike = playerBike(scene, floor),
    cycle = cycleMotion(start.yaw);
  model.root.name = 'Player ' + id;
  board.root.name = 'Board ' + id;
  bike.root.name = 'Bike ' + id;
  trolley.root.name = 'Zipline ' + id;
  glider.root.name = 'Paraglider ' + id;
  scene.add(model.root, tag, board.root);
  const advance = remoteMotion(start);
  const sit = chairMotion(start);
  const ride = sharedRide(scene, floor, id);
  return {
    root: model.root,
    get onZip() {
      return trolley.root.visible;
    },
    tag,
    draw(next: Pose, dt: number, cam: T.Camera, labels: boolean, shadows: T.Object3D[], contacts: Contacts) {
      const { pose: p, travel, stride, warped } = advance(next, dt);
      const chair = sit(next, p, dt, warped);
      const { x, y, z, yaw } = chair?.root ?? p;
      if (warped) board.dismount();
      const distance = Math.hypot(cam.position.x - x, cam.position.y - y - 1.4, cam.position.z - z);
      trolley.root.visible = glider.root.visible = bike.root.visible = board.root.visible = false;
      if (p.mode !== 'board') board.dismount();
      tag.visible = labels && distance < 50;
      tag.position.set(x, y + 2.18, z);
      const height = T.MathUtils.clamp(distance * 0.045, 0.13, 1);
      tag.scale.set(2.4 * height, height, 1);
      model.root.visible = distance > 0.7;
      model.setJacket(p.jacket);
      const riding = ride.draw(p, model, dt, stride, shadows);
      if (p.vehicle) {
        const v = p.vehicle;
        const twoWheels = v.key.startsWith('cycling:');
        contacts.add(
          v.x,
          v.y,
          v.z,
          v.yaw + Math.PI / 2,
          false,
          twoWheels ? 1 : 2,
          twoWheels ? 0.84 : 2.45,
          twoWheels ? 2.35 : 5.5,
        );
        if (riding) {
          if (model.root.visible) shadows.push(model.root);
          return v;
        }
      }
      if (!model.root.visible) return p.vehicle;
      if (chair) {
        model.root.position.set(x, y, z);
        model.root.rotation.set(0, yaw + Math.PI, 0, 'YXZ');
        model.update(dt, 0, false, { chair });
      } else if (p.fall) remoteFall(model, floor, dt, p, p.fall);
      else if (p.mode === 'zip') {
        model.update(dt, 0, false, trolley.update(model.root, x, z));
      } else if (p.mode === 'glide') {
        const wing = p.wing ?? airborneWing;
        glider.update(model.root, x, y, z, yaw, wing);
        model.update(dt, 0, false, { kind: 'glide', wing });
      } else if (p.mode === 'board') {
        const stance = board.update(
          model.root,
          x,
          z,
          yaw + Math.PI,
          y - floor(x, z),
          dt,
          travel,
          p.speed,
          false,
          p.jump,
        );
        model.update(dt, 0, false, 'board', 0, stance);
        shadows.push(board.root);
      } else if (p.mode === 'cycle') {
        cycle.yaw = yaw;
        cycle.wheel += travel / wheelRadius;
        if (p.bike) [cycle.crank, cycle.turn, cycle.bank, cycle.grade] = p.bike;
        else {
          // Clients which joined before bike poses were shared.
          cycle.turn = cycle.bank = cycle.grade = 0;
          cycle.crank += travel * 1.082;
        }
        bike.update(cycle, x, y, z, false);
        model.root.position.copy(bike.root.position);
        model.root.rotation.copy(bike.root.rotation);
        model.update(dt, 0, false, 'cycle', cycle.crank, undefined, bike.steering);
        shadows.push(bike.root);
      } else {
        model.root.position.set(x, y, z);
        model.root.rotation.set(0, yaw + Math.PI, 0, 'YXZ');
        const speed = p.mode === 'walk' && p.jump === undefined && y - floor(x, z) > 0.05 ? 0 : stride;
        model.update(
          dt,
          speed,
          p.speed < 0,
          p.mode !== 'walk' ? p.mode : p.jump === undefined ? undefined : { phase: p.jump, floor },
        );
      }
      shadows.push(model.root);
      if (p.jump !== undefined) contacts.add(x, floor(x, z), z, yaw, false, jumpShadow(p.jump));
      else if (Math.abs(y - floor(x, z)) < 0.35) contacts.add(x, y, z, yaw, false);
      return p.vehicle;
    },
    dispose() {
      ride.dispose();
      model.dispose();
      board.dispose();
      glider.dispose();
      trolley.dispose();
      bike.dispose();
      tag.removeFromParent();
      tag.material.map?.dispose();
      tag.material.dispose();
    },
  };
}

export function multiplayer(scene: T.Scene, floor: Floor, stop: () => void, look: HTMLElement, signal: AbortSignal) {
  const badge = h('small', { class: 'roam-presence', title: 'Multiplayer · Change in Settings' });
  const input = h('input', { type: 'checkbox' });
  const setting = h(
    'label',
    { class: 'roam-sharing' },
    input,
    h('div', {}, 'Multiplayer', h('small', {}, 'Share my in-game position')),
  );
  const speech = speechBubbles();
  const chat = roamChat((text): boolean => connection.say(text), stop, look, signal, speech);
  const connection = roamConnection((enabled, id, others) => {
    chat.connection(enabled, id);
    speech.prune(id, others);
    input.checked = enabled;
    badge.dataset.player = String(id);
    const text = !enabled ? 'Solo' : !id ? 'Connecting…' : `${others.size + 1} online`;
    if (badge.textContent === text) return;
    badge.textContent = text;
    badge.style.color = id ? '#b6f593' : '';
  }, chat);
  input.onchange = () => connection.toggle(input.checked);
  const actors = new Map<number, ReturnType<typeof avatar>>();
  return {
    badge,
    chat,
    speech,
    setting,
    get id() {
      return connection.id;
    },
    others: connection.others,
    get onZip() {
      for (const actor of actors.values()) if (actor.onZip) return true;
      return false;
    },
    update(
      self: Pose,
      local: T.Object3D,
      nav: WalkGrid,
      dt: number,
      cam: T.Camera,
      labels: boolean,
      shadows: T.Object3D[],
      contacts: Contacts,
    ) {
      connection.publish(self, dt);
      const rides: NonNullable<Pose['vehicle']>[] = [];
      if (actors.size || connection.others.size) {
        const distance = (p: Pose) => Math.hypot(self.x - p.x, self.y - p.y, self.z - p.z);
        const nearby = [...connection.others]
          .filter(([, p]) => (p.mode !== 'ride' || p.vehicle) && distance(p) < 90)
          .sort((a, b) => distance(a[1]) - distance(b[1]))
          .slice(0, 12);
        for (const [id, actor] of actors)
          if (!nearby.some(([key]) => id === key)) {
            actors.delete(id);
            actor.dispose();
          }
        for (const [id, p] of nearby) {
          const actor = actors.get(id) ?? avatar(scene, floor, id, p);
          actors.set(id, actor);
          const v = actor.draw(p, dt, cam, labels, shadows, contacts);
          if (v) rides.push(v);
        }
      }
      speech.draw(cam, nav, labels, connection.id, { root: local }, actors);
      return rides;
    },
    dispose() {
      connection.dispose();
      for (const actor of actors.values()) actor.dispose();
      actors.clear();
    },
  };
}
