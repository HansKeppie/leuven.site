import { setHidden } from './visibility.ts';
import * as T from 'three';
import { clearPath, type Point, type WalkGrid } from '../../../shared/game.ts';
import { flowerTable, remy } from '../../../shared/beckerRemy.ts';
import { h, svg } from '../ui/dom.ts';
import { receiveStreetSun } from './streetLighting.ts';

export const blooms = [
  ['Sunflower', '#ffbe22'],
  ['Tulip', '#e63c51'],
  ['Daisy', '#fffbe7'],
  ['Cornflower', '#8183ef'],
  ['Cosmos', '#f88eb6'],
] as const;
export const capacity = 7;
export class Arrangement {
  stems: number[] = [];
  add(i: number) {
    if (!blooms[i] || this.stems.length >= capacity) return;
    this.stems.push(i);
  }
  get ready() {
    return this.stems.length >= 3;
  }
  // The first stem stands upright. Space the others evenly around it.
  angles(i: number) {
    const count = Math.max(1, this.stems.length - 1);
    return { turn: ((i - 1) * Math.PI * 2) / count + 0.227, tilt: i === 0 ? 0 : 0.485 };
  }
}
export function bouquetRecipient(
  neighbours: T.Object3D[],
  given: ReadonlyMap<T.Object3D, T.Group>,
  nav: WalkGrid,
  p: Point,
  yaw: number,
) {
  let nearest: T.Object3D | undefined;
  let limit = 3.59;
  for (const candidate of neighbours) {
    if (!candidate.visible || !candidate.parent?.visible || given.has(candidate)) continue;
    const q = candidate.position;
    const d = Math.hypot(p.x - q.x, p.z - q.z);
    const ahead = -(q.x - p.x) * Math.sin(yaw) - (q.z - p.z) * Math.cos(yaw);
    if (ahead < 0.27 || d >= limit || !clearPath(nav, p, q)) continue;
    limit = d;
    nearest = candidate;
  }
  return nearest;
}

export function florist(scene: T.Scene, leave: () => void) {
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.65 });
  const stems: T.Mesh[] = [];
  let paper: T.Mesh;
  let draft: T.Group | undefined, held: T.Group | undefined;
  const given = new Map<T.Object3D, T.Group>();
  let model = new Arrangement();
  let neighbour: T.Object3D | undefined, thanks: T.Object3D | undefined;
  let greeting = 0;
  const status = h('span', { 'aria-live': 'polite' });
  const choices = blooms.map(([name, color], i) =>
    h(
      'button',
      { onclick: () => add(i), 'aria-label': name },
      h('i', { style: '--petals:' + color }),
      name,
      h('kbd', {}, String(i + 1)),
    ),
  );
  const undo = h(
    'button',
    {
      onclick: () => {
        model.stems.pop();
        preview();
      },
    },
    'Undo',
  );
  const wrap = h('button', { onclick: finish }, 'Wrap bouquet');
  const panel = h(
    'dialog',
    { class: 'flower-bar', 'aria-label': 'Make a bouquet' },
    h('header', {}, h('strong', {}, 'Bloemenmarkt'), status, h('button', { onclick: () => panel.close() }, 'Leave')),
    h('div', {}, ...choices),
    h('footer', {}, undo, wrap),
  );
  const cue = h('div', { class: 'bouquet-cue', hidden: true, 'aria-hidden': 'true' },
    svg('M12 6C17 -4 25 6 17 9C27 7 27 17 17 15C25 18 17 28 12 18C7 28 -1 18 7 15C-3 17 -3 7 7 9C-1 6 7 -4 12 6ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0', 20),
  );
  const target = new T.Vector3();
  function pointTo(who: T.Object3D, cam: T.PerspectiveCamera) {
    target.copy(who.position);
    target.y += 1.96;
    target.applyMatrix4(cam.matrixWorldInverse);
    target.z = Math.min(-cam.near, target.z);
    target.applyMatrix4(cam.projectionMatrix);
    // Keep the tip on the same shopper even in a narrow portrait view.
    // A clipped marker turns toward the edge instead of identifying someone else.
    const x = (1 + target.x) * innerWidth / 2;
    const y = (1 - target.y) * innerHeight / 2;
    const left = T.MathUtils.clamp(x, 24, innerWidth - 24);
    const top = T.MathUtils.clamp(y - 23, 24, innerHeight - 24);
    cue.style.transform = 'translate(' + left + 'px,' + top + 'px)';
    cue.style.setProperty('--bearing', Math.atan2(left - x, y - top) + 'rad');
  }
  const give = h(
    'button',
    {
      class: 'roam-action',
      hidden: true,
      onclick: () => {
        if (!held || !neighbour || give.hidden) return;
        held.name = 'Gift bouquet';
        given.set(neighbour, held);
        thanks = neighbour;
        greeting = 3.25;
        held = neighbour = undefined;
        give.hidden = cue.hidden = true;
        give.blur();
      },
    },
    'Give flowers (F)',
  );
  function add(i: number) {
    model.add(i);
    preview();
  }
  function preview() {
    if (!draft) return;
    draft.clear();
    draft.add(paper.clone());
    model.stems.forEach((k, i) => {
      const { turn, tilt } = model.angles(i);
      const flower = stems[k].clone();
      flower.rotation.set(tilt, turn, 0, 'YXZ');
      if (i === 0) flower.scale.setScalar(1.09);
      draft!.add(flower);
    });
    const n = model.stems.length;
    wrap.disabled = !model.ready;
    undo.disabled = !n;
    for (const choice of choices) choice.disabled = n === capacity;
    status.textContent = n + ' / ' + capacity + (model.ready ? ' stems' : ' · Pick at least 3');
  }
  function finish() {
    if (!model.ready || !draft) return;
    held?.removeFromParent();
    greeting = 0;
    thanks = undefined;
    held = draft;
    draft = undefined;
    held.name = 'My bouquet';
    panel.close();
  }
  panel.onclose = () => {
    draft?.removeFromParent();
    draft = undefined;
    leave();
  };
  function carry(object: T.Group, who: T.Object3D) {
    const hand = who.getObjectByName('f1R');
    object.visible = !!hand && who.visible;
    if (!hand) return;
    hand.getWorldPosition(object.position);
    object.rotation.set(0.337, who.rotation.y, 0.724, 'YXZ');
    object.scale.setScalar(0.91);
  }
  const aim = new T.Vector3();
  return {
    panel,
    give,
    cue,
    get carrying() {
      return !!held;
    },
    get label() {
      return greeting > 0 ? 'Dank je wel!' : held ? 'Bouquet · Give to a passer-by' : undefined;
    },
    thanking(who: T.Object3D) {
      return who === thanks && greeting > 0;
    },
    stock(asset: T.Object3D) {
      function copy(name: string) {
        const m = new T.Mesh((asset.getObjectByName(name) as T.Mesh).geometry, material);
        m.name = name;
        receiveStreetSun(m, true);
        return m;
      }
      paper = copy('Papier');
      blooms.forEach((_, i) => stems.push(copy('Stem' + i)));
    },
    open() {
      model = new Arrangement();
      draft = new T.Group();
      draft.name = 'Florist table';
      scene.add(draft);
      preview();
      panel.showModal();
      panel.tabIndex = -1;
      panel.focus();
    },
    key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (e.key === 'Escape') panel.close();
      else if (e.key === 'Backspace') undo.click();
      else if (e.key === 'Enter' && model.ready && !(e.target instanceof HTMLButtonElement)) finish();
      else if (/^[1-5]$/.test(e.key)) add(Number(e.key) - 1);
      else return;
      e.preventDefault();
    },
    camera(cam: T.PerspectiveCamera, y: number) {
      if (!draft) return;
      const center = remy(-7.65, -6.217);
      draft.position.set(center.x, y + 0.177, center.z);
      draft.rotation.y = flowerTable.yaw;
      // Raise the preview above the control tray on short screens.
      const ratio = panel.getBoundingClientRect().height / innerHeight;
      const distance = Math.max(0.893, 0.538 / cam.aspect, 0.556 / (1 - ratio));
      const position = remy(-7.65, -6.217 + 0.639 * distance);
      cam.position.set(position.x, y + 0.4 + 0.77 * distance, position.z);
      aim.set(center.x, y + 0.395, center.z);
      cam.lookAt(aim);
      cam.rotateX(-Math.atan(0.65 * ratio));
    },
    update(
      dt: number,
      player: T.Group,
      cam: T.PerspectiveCamera,
      p: Point,
      nav: WalkGrid,
      walking: boolean,
      allow: boolean,
      neighbours: () => T.Object3D[],
    ) {
      greeting = Math.max(0, greeting - dt);
      if (!greeting) thanks = undefined;
      for (const [who, bundle] of given) {
        if (!who.parent) {
          bundle.removeFromParent();
          given.delete(who);
          continue;
        }
        if (who === thanks && Math.hypot(who.position.x - p.x, who.position.z - p.z) > 9) {
          greeting = 0;
          thanks = undefined;
        }
        carry(bundle, who);
        bundle.visible &&= !!who.parent.visible;
      }
      neighbour = undefined;
      if (held) {
        if (walking && !draft) {
          if (player.visible) carry(held, player);
          else {
            held.visible = true;
            held.scale.setScalar(0.63);
            held.position
              .set(Math.min(0.233, 0.276 * cam.aspect), -0.458, -0.623)
              .applyQuaternion(cam.quaternion)
              .add(cam.position);
            held.quaternion.copy(cam.quaternion);
            held.rotateX(0.42);
            held.rotateZ(0.18);
          }
          if (allow) neighbour = bouquetRecipient(neighbours(), given, nav, p, cam.rotation.y);
        } else held.visible = false;
      }
      setHidden(cue, !neighbour);
      setHidden(give, !neighbour);
      if (neighbour) pointTo(neighbour, cam);
    },
    dispose() {
      panel.onclose = null;
      panel.close();
      held?.removeFromParent();
      draft?.removeFromParent();
      for (const b of given.values()) b.removeFromParent();
      given.clear();
      material.dispose();
    },
  };
}
