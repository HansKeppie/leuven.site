import type { Mesh, Object3D, Material } from 'three';
import { bagelBar, noshPlan } from '../../../shared/nosh.ts';
import { h } from '../ui/dom.ts';
import type { CloseUp } from '../engine/closeUp.ts';
import type { Translate } from './navigationLanguage.ts';
import { bagelLayer, BagelOrder, ingredients, stationAt } from './bagelOrder.ts';
import { BagelPickup, parcel, stampBagel } from './bagelPickup.ts';
import { bagelPaper, wrapPose, wrapSeconds, wrapTime } from './bagelWrap.ts';
import './bagelCounter.css';

export function bagelCounter(t: Translate, scene: Object3D, pause: () => void, focus: () => void) {
  let order = new BagelOrder();
  let pickup: BagelPickup | undefined;
  let station: ReturnType<typeof stationAt>;
  let floor: number | undefined;
  let pending = false;
  let elapsed = wrapSeconds;
  let paper: ReturnType<typeof bagelPaper> | undefined;
  const start = h('button', { hidden: true, onclick: open });
  const exit = h('button', { onclick: () => panel.close() });
  const title = h('h2', { id: 'bagel-title' });
  const slip = h('div', { class: 'bagel-slip' });
  const photo = h('canvas', { width: 900, height: 414, role: 'img' });
  const controls = h('div', { class: 'bagel-choices' });
  const hint = h('p', { role: 'status' });
  const number = h('span', {});
  const panel = h(
    'dialog',
    {
      class: 'window-puzzle bagel-counter',
      'aria-labelledby': title.id,
      onclose: () => {
        if (!panel.open) {
          pending = false;
          focus();
        }
      },
    },
    h('header', {}, number, exit),
    title,
    slip,
    photo,
    hint,
    controls,
  );

  function open() {
    if (start.hidden || panel.open) return;
    pause();
    elapsed = wrapSeconds;
    panel.showModal();
    show();
  }
  function seal(p: ReturnType<typeof parcel>) {
    return p.symbol + ' ' + p.number + ' ' + t(p.shape);
  }
  function show(changed = true) {
    const atBoard = station === 'counter' && order.stage !== 'booth';
    const target = order.request;
    const current = parcel(order.ticket);
    number.textContent = 'Nosh  /  ' + current.symbol + ' ' + current.number;
    exit.textContent = t('Close');
    slip.replaceChildren(
      ...target.map((n, i) =>
        h(
          'span',
          { class: atBoard && i === order.row ? 'current' : '' },
          (order.stack[i] === n ? '✓ ' : '') + t(ingredients[i][n]),
        ),
      ),
    );
    photo.hidden = !atBoard;
    pending = atBoard && (changed || pending);
    controls.replaceChildren();
    function option(label: string, action: () => void) {
      const key = String(controls.children.length + 1);
      controls.append(h('button', { 'aria-label': t(label), onclick: action }, h('kbd', {}, key), t(label)));
    }
    const { stage, row } = order;
    const atBooth = station === 'booth';
    const claim = pickup?.claim;
    controls.classList.toggle('bagel-parcels', !!claim && atBooth);
    if (pickup && (station !== 'counter' || pickup.parcels.length < 2)) {
      photo.hidden = true;
      pending = false;
      number.textContent = t('Nosh pickup');
      slip.replaceChildren();
      if (!claim) {
        title.textContent = t('Both guests have their bagels');
        slip.append(h('span', {}, '✓ ' + t('Two parcels delivered')));
        hint.textContent = t('The next ticket is ready at the glass booth.');
        option('Next order', () => {
          order.next();
          pickup = undefined;
          panel.close();
        });
      } else if (!atBooth) {
        title.textContent = t('Back to the glass booth');
        for (const p of pickup.parcels) slip.append(h('span', {}, seal(p)));
        hint.textContent = t('Walk towards the entrance and stop beside the booth halfway down the aisle.');
        option('Continue walking', () => panel.close());
      } else {
        title.textContent = t(pickup.parcels.length === 2 ? 'Mira shows her ticket' : 'Lou shows his ticket');
        slip.append(h('span', { class: 'bagel-claim' }, seal(claim)));
        hint.textContent = t(
          pickup.wrong
            ? 'Keep both parcels. Match the shape and number.'
            : 'Hand over the parcel with the matching seal.',
        );
        for (const p of pickup.parcels) {
          const key = String(controls.children.length + 1);
          controls.append(
            h(
              'button',
              {
                'aria-label': seal(p),
                onclick: () => {
                  pickup?.give(p.ticket);
                  show();
                },
              },
              h('kbd', {}, key),
              h('strong', {}, p.symbol + ' ' + p.number),
              h('span', {}, t(p.shape)),
            ),
          );
        }
      }
    } else if (!atBoard) {
      const waiting = stage === 'booth';
      title.textContent = t(waiting ? 'An order at the glass booth' : 'Your bagel ticket');
      if (waiting && station !== 'booth') {
        hint.textContent = t('Collect this ticket at the glass booth halfway to the door.');
        option('Find the booth', () => panel.close());
      } else {
        hint.textContent = t(
          'Walk past the booth to the Fresh Bagels sign at the back. Press F or tap Build a bagel.',
        );
        option(waiting ? 'Take ticket' : 'Back to the aisle', () => {
          order.take();
          panel.close();
        });
      }
    } else if (stage === 'wrap' || stage === 'served') {
      const done = stage === 'served';
      title.textContent = t(done ? 'Packed for pickup' : 'Ready to wrap');
      hint.textContent = t(
        pickup
          ? 'Take both parcels back to the glass booth. Match the seals to the guests’ tickets.'
          : done
            ? 'A new ticket has arrived from the booth.'
            : 'Both fillings match the new order.',
      );
      option(pickup ? 'Take both parcels' : done ? 'Next order' : 'Wrap the bagel', () => {
        if (pickup) return panel.close();
        if (done) order.next();
        else {
          order.wrap();
          elapsed = 0;
          if (order.ticket % 2 === 1) pickup = new BagelPickup(order.ticket);
        }
        show();
      });
    } else if (row !== -1) {
      title.textContent = t(
        stage === 'change'
          ? 'One change, please'
          : stage === 'bread'
            ? 'Pick a bagel'
            : stage === 'spread'
              ? 'Choose a spread'
              : 'Add a topping',
      );
      let message = t('Match the highlighted item on the ticket.');
      if (stage === 'change')
        message =
          t('Could I have something else instead?') +
          ' ' +
          t(ingredients[row][1 - target[row]]) +
          ' → ' +
          t(ingredients[row][target[row]]);
      if (order.wrong) message = t('Try again. The ticket asks for') + ' ' + t(ingredients[row][target[row]]) + '.';
      hint.textContent = message;
      ingredients[row].forEach((label, i) =>
        option(label, () => {
          // A retry can leave exactly the same slices on the board.
          // Keep the new hint, and let an in-flight exposure finish.
          const before = order.stack[row];
          order.pick(i);
          show(order.stack[row] !== before);
        }),
      );
    }
    const desc = order.stack.flatMap((v, i) => (v < 0 ? [] : [t(ingredients[i][v])])).join(' · ');
    photo.setAttribute(
      'aria-label',
      stage === 'served'
        ? t('Packed for pickup') + ' · ' + seal(current)
        : desc || t('Sesame') + ' · ' + t('Poppy seed'),
    );
    controls.querySelector('button')?.focus({ preventScroll: true });
  }
  return {
    panel,
    start,
    key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const key = Number(e.code.replace(/^(Digit|Numpad)/, ''));
      if (key === 1 || key === 2) controls.querySelectorAll('button')[key - 1]?.click();
    },
    update(p?: { u: number; d: number; height: number }) {
      if (!p && floor === undefined) return;
      if (!p) {
        order = new BagelOrder();
        pickup = undefined;
      }
      floor = p?.height;
      station = p && stationAt(p);
      const hidden = !p || (station === undefined && order.stage === 'booth');
      if (start.hidden !== hidden) start.hidden = hidden;
      if (hidden) {
        if (panel.open) panel.close();
        return;
      }
      const text =
        t(
          pickup
            ? !pickup.parcels.length
              ? 'Two parcels delivered'
              : station === 'booth'
                ? 'Match bagel tickets'
                : 'Back to the glass booth'
            : order.stage === 'booth'
              ? station === 'booth'
                ? 'Take bagel order'
                : 'Find the booth'
              : station === 'counter'
                ? 'Build a bagel'
                : 'Your bagel ticket',
        ) + ' (F)';
      if (start.textContent !== text) start.textContent = text;
    },
    dispose() {
      paper?.mesh.geometry.dispose();
    },
    frame(dt: number, reduced: boolean): CloseUp | undefined {
      if (!pending || floor === undefined || !panel.open) return;
      const shelf = order.stage === 'bread';
      const depth = noshPlan.counter - (shelf ? 0.203 : 0.229);
      const centre = bagelBar.at(shelf ? -1.719 : 0.625, depth);
      const packed = order.stage === 'served';
      if (packed) elapsed = reduced ? wrapSeconds : Math.min(wrapSeconds, elapsed + dt);
      const moving = packed && elapsed < wrapSeconds;
      const pose = wrapPose(packed ? elapsed : 0);
      const pitch = shelf ? 0.79 : pose.pitch;
      const halfHeight = shelf ? 0.198 : 0.234;
      const range = pose.range;
      const eye = bagelBar.point(bagelBar.local(centre).u, depth + range * Math.cos(pitch));
      // Borrow the single room material, revealing the ingredients for
      // this exposure only. There are no extra draws on a normal walk.
      const model = scene.getObjectByName('Nosh_Room')?.parent;
      if (!model) return;
      const pieces = moving ? order.layers : order.pieces;
      if (moving && elapsed >= 1.39) pieces.push('Wrapped');
      const meshes = pieces.map((name) => model.getObjectByName('Nosh_Bagel' + name + '_Room'));
      const lid =
        pieces.length > 1 && pieces[1] !== 'Wrapped'
          ? model.getObjectByName('Nosh_Bagel' + pieces[1] + 'Lid_Room')
          : undefined;
      if (meshes.some((m) => !m)) return;
      if (lid) {
        meshes.push(lid);
        lid.position.set(-pose.shift, pose.lid, 0);
      }
      for (const mesh of meshes) {
        const part = mesh!;
        part.visible = true;
        if (part === lid || part === meshes[0]) continue;
        if (part.name === 'Nosh_BagelWrapped_Room') part.position.y = pose.seal;
        else part.position.set(pose.shift, pose.stack, 0);
      }
      if (packed && pose.paper > 0) {
        const material = (meshes[0] as Mesh).material as Material;
        paper ??= bagelPaper(material);
        paper.mesh.material = material;
        paper.bend(elapsed, pose.paper);
        model.add(paper.mesh);
      }
      return {
        ...eye,
        y: floor + (shelf ? 1.158 : pose.aim) + range * Math.sin(pitch),
        variant: { uniform: wrapTime, value: packed ? elapsed : 0 },
        pitch: -pitch,
        layer: bagelLayer,
        halfHeight,
        far: 1.3,
        target: photo,
        complete(ok) {
          paper?.mesh.removeFromParent();
          for (const m of meshes) {
            m!.visible = false;
            m!.position.set(0, 0, 0);
          }
          pending = moving || !ok;
          if (ok && packed && !moving) stampBagel(photo, order.ticket, pitch, range, halfHeight);
        },
      };
    },
  };
}
