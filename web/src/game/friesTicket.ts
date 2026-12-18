import { ConeCarry } from './coneCarry.ts';
import { Mesh, MeshStandardMaterial, type Object3D, type Scene } from 'three';
import { deliverySurface, lanternFinish } from './cafeLanterns.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { WaveBack } from './waveBack.ts';
import type { Point, RoamDrop, WalkGrid } from '../../../shared/game.ts';
import { GreetingFeet } from './greetingFeet.ts';
import { GreetingMotion, type Greeting } from './greeting.ts';
import { paperConeGeometry } from './paperCone.ts';
import { h } from '../ui/dom.ts';
import { FriesDelivery } from './friesDelivery.ts';
import { pedestrian } from './pedestrian.ts';
import type { Translate } from './navigationLanguage.ts';
import './friesTicket.css';

type Result = 'hot' | 'warm' | 'cold' | 'delivered';

function paperCone() {
  const mesh = new Mesh(paperConeGeometry(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }));
  receiveStreetSun(mesh);
  lanternFinish(mesh.material);
  mesh.name = 'Noor’s fries';
  mesh.visible = false;
  return mesh;
}

export function friesTicket(
  t: Translate,
  scene: Scene,
  pause: () => void,
  focus: () => void,
  mark: () => void,
  retry: () => void,
) {
  const run = new FriesDelivery();
  let greeting = new GreetingMotion();
  let feet = new GreetingFeet();
  let reply = new WaveBack();
  const wave = h(
    'button',
    {
      class: 'fries-start',
      hidden: true,
      onclick() {
        if (reply.answer()) {
          wave.hidden = true;
          focus();
        }
      },
    },
    'Wave back (G)',
  );
  const lit = new Map<MeshStandardMaterial, MeshStandardMaterial>();
  let hand: Object3D | undefined;
  let carry: ConeCarry | undefined;
  const walking: Greeting = { kind: 'greeting', look: 0, wave: 0, sweep: 0, reach: 0 };
  let cone: ReturnType<typeof paperCone> | undefined;
  let received: Result | undefined;
  let handoffDistance = 0;
  let friend: ReturnType<typeof pedestrian> | undefined;
  const start = h('button', { class: 'fries-start', hidden: true, onclick: () => show() }, 'Deliver fries (G)');
  const title = h('h2', { id: 'fries-title' });
  const note = h('p');
  const close = h('button', { onclick: () => panel.close() });
  const easy = h('button', { onclick: () => collect(false) });
  const take = h('button', { class: 'roam-action' });
  const panel = h(
    'dialog',
    {
      class: 'takeaway',
      'aria-labelledby': title.id,
      onclose: () => {
        if (!run.pin) clear();
        focus();
      },
    },
    h('header', {}, h('b', {}, 'Pepas'), close),
    title,
    note,
    h('footer', {}, easy, take),
  );
  const label = h('b');
  const steam = h('div', { class: 'fries-steam', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const icon = h('div', { class: 'fries-cone', 'aria-hidden': 'true' }, steam);
  const badge = h('div', { class: 'fries-heat', hidden: true }, icon, label);

  function show(result?: Result) {
    pause();
    badge.hidden = true;
    const message = {
      hot: 'Still piping hot!',
      warm: 'Still warm!',
      cold: 'The fries got cold',
      delivered: 'Fries delivered!',
    };
    title.textContent = t(result ? message[result] : 'Fries for Noor');
    note.textContent = t(
      !result
        ? 'Walk to Hogeschoolplein. Follow the gold line to Noor in yellow under the awning at De Werf. Watch the steam. Rain cools the fries faster. Taking a ride ends the delivery.'
        : result === 'cold'
          ? 'Try a shorter route or take a fresh cone with no timer.'
          : 'Noor shares the fries with you under the awning.',
    );
    easy.hidden = !!result;
    easy.textContent = t('No timer');
    take.textContent = t(result ? 'Back to Pepas' : 'Pick up fries');
    take.onclick = result
      ? () => {
          panel.close();
          retry();
        }
      : () => collect(true);
    close.textContent = t(result ? 'Back to street' : 'Cancel');
    panel.showModal();
    take.focus();
  }
  function collect(timed: boolean) {
    panel.close();
    run.collect(timed);
    mark();
    greeting = new GreetingMotion();
    feet = new GreetingFeet();
    cone = paperCone();
    carry = new ConeCarry(cone);
    scene.add(cone);
    friend = pedestrian(5, 'greeter');
    friend.root.name = 'Noor';
    scene.add(friend.root);
    badge.hidden = false;
  }
  function update(reduced: boolean, nav: Pick<WalkGrid, 'positionOpen'>, p: RoamDrop, dt: number) {
    reply.update(nav, p, dt, reduced);
    wave.hidden = !reply.offered;
    const heat = Math.ceil(run.heat * 100);
    const text = reply.acknowledged
      ? t('Meet under the awning')
      : !run.timed
        ? t('No timer')
        : !heat
          ? t('Cold fries')
          : t(run.wet ? 'Heat in rain' : 'Heat') + ' ' + heat + '%';
    if (label.textContent !== text) {
      label.textContent = text;
      steam.style.opacity = String(heat / 100);
    }
    steam.classList.toggle('still', reduced);
  }
  function clear() {
    wave.hidden = true;
    badge.hidden = true;
    for (const surface of lit.values()) surface.dispose();
    lit.clear();
    walking.carry = carry = undefined;
    reply = new WaveBack();
    cone?.removeFromParent();
    cone?.geometry.dispose();
    cone?.material.dispose();
    cone = undefined;
    hand = undefined;
    received = undefined;
    friend?.dispose();
    friend = undefined;
  }
  return {
    run,
    start,
    wave,
    hand(available: boolean) {
      if (received && carry && carry.weight > 0.001) {
        walking.carry = carry;
        return walking;
      }
      if (!run.pin || !cone) return;
      cone.visible = false;
      if (!available) return;
      const pose = reply.hand ?? walking;
      pose.carry = carry;
      return pose;
    },
    panel,
    badge,
    receive(result: Result, person: Point) {
      pause();
      badge.hidden = true;
      wave.hidden = true;
      received = result;
      handoffDistance = Math.max(0.54, Math.hypot(person.x - greeting.x, person.z - greeting.z) - 0.23);
    },
    greet(
      p: Point,
      dt: number,
      occupied: (p: Point) => boolean,
      reduced: boolean,
      floor: (x: number, z: number) => number,
    ) {
      if (!friend || panel.open) return;
      if (!lit.size && friend.root.children.length) {
        friend.root.traverseVisible((part) => {
          if (!(part instanceof Mesh) || !(part.material instanceof MeshStandardMaterial) || part === cone) return;
          const source = part.material;
          if (!lit.has(source)) lit.set(source, deliverySurface(source));
          part.material = lit.get(source)!;
        });
      }
      const ready = greeting.update(p, dt, occupied, !!received, reduced, reply.guide);
      const { x, z, yaw, speed, pose } = greeting;
      friend.root.position.set(x, floor(x, z), z);
      friend.root.rotation.y = yaw;
      pose.feet = feet.update(greeting, dt, floor);
      friend.update(dt, Math.abs(speed), speed < 0, pose);
      if (received && carry) {
        hand ??= friend.root.getObjectByName('armloR');
        if (hand) carry.pass(friend.root, hand, greeting.passed, handoffDistance);
      }
      if (ready) {
        show(received);
        received = undefined;
      }
    },
    update,
    clear,
    get friend() {
      return friend;
    },
  };
}
