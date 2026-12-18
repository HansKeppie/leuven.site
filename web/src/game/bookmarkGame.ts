import { Mesh, MeshBasicMaterial, type Scene } from 'three';
import { bookshop } from '../../../shared/barboek.ts';
import { h } from '../ui/dom.ts';
import type { CloseUp } from '../engine/closeUp.ts';
import type { Translate } from './navigationLanguage.ts';
import { BookmarkSearch, type Aisle } from './bookmark.ts';
import { pedestrian } from './pedestrian.ts';
import { streetModel } from './streetModel.ts';
import './bookmark.css';

function bookmark() {
  const m = streetModel();
  m.box(0, 0, 0, 0.068, 0.208, 0.006, '#cb2536');
  for (const y of [-0.083, 0.083]) m.box(0, y, 0.004, 0.064, 0.009, 0.002, '#ffde87');
  for (const x of [-0.019, 0.019]) m.box(x, -0.116, 0, 0.029, 0.03, 0.006, '#cb2536');
  m.rod([0, 0.021, 0.004], [0, 0.021, 0.009], 0.019, '#ffdc7f', 12);
  const mesh = new Mesh(m.finish(), new MeshBasicMaterial({ vertexColors: true }));
  mesh.name = 'Lost bookmark';
  return mesh;
}

export function bookmarkGame(t: Translate, scene: Scene, pause: () => void, focus: () => void) {
  const search = new BookmarkSearch();
  const counter = bookshop.at(3.094, -10.984);
  let near: Aisle | undefined;
  let reader: ReturnType<typeof pedestrian> | undefined;
  let ribbon: ReturnType<typeof bookmark> | undefined;
  let pending = 0;
  let fresh = false;
  const start = h('button', { hidden: true, onclick: open });
  const title = h('h2', { id: 'bookmark-title' });
  const intro = h('p');
  let picture = h('canvas', { width: 540, height: 300 });
  let spare: HTMLCanvasElement | undefined;
  let refreshing = false;
  const view = h('canvas', { width: 540, height: 300 });
  const images = h('div', { class: 'shelf-views' }, picture, view);
  const hint = h('p');
  const more = h('button', {
    onclick: () => {
      search.hint = true;
      showHint();
    },
  });
  const cancel = h('button', {
    onclick: () => {
      clear();
      panel.close();
    },
  });
  const resume = h('button', { class: 'roam-action', onclick: () => panel.close() });
  const panel = h(
    'dialog',
    { class: 'window-puzzle bookmark-game', 'aria-labelledby': title.id, onclose: focus },
    h('header', {}, h('span', {}, 'Barbóék'), cancel),
    title,
    intro,
    images,
    hint,
    h('footer', {}, more, resume),
  );
  function clear() {
    reader?.dispose();
    reader = undefined;
    ribbon?.removeFromParent();
    ribbon?.geometry.dispose();
    ribbon?.material.dispose();
    ribbon = undefined;
    fresh = refreshing = false;
    pending = 0;
    search.cancel();
  }
  function showHint() {
    const answered = search.carried || !search.active;
    hint.hidden = answered || !search.hint;
    hint.textContent = t(search.shelf.hint);
    more.hidden = answered || search.hint;
  }
  function open() {
    if (!near || start.hidden || panel.open) return;
    const result = search.use(near);
    if (!result) return;
    pause();
    const found = result === 'found' || result === 'carry',
      thanks = result === 'thanks';
    if (thanks) clear();
    else if (!reader) {
      reader = pedestrian(2, 'bystander');
      reader.root.name = 'Barbóék reader';
      ribbon = bookmark();
      scene.add(reader.root, ribbon);
    }
    if (ribbon) ribbon.visible = !found;
    title.textContent = t(
      thanks
        ? 'Back to my book!'
        : found
          ? 'Bookmark found!'
          : result === 'miss'
            ? 'Try a different shelf'
            : 'The lost bookmark',
    );
    intro.textContent = t(
      thanks
        ? 'Thank you! I was halfway through a good story.'
        : found
          ? 'Take the red bookmark back to the reader at the coffee counter.'
          : 'Match the books and the view towards the arch. Find the red ribbon and search its shelf with F or the button.',
    );
    refreshing = false;
    pending = thanks || found || fresh ? 0 : 2;
    picture.hidden = view.hidden = thanks || found;
    // Reserve both slots immediately. Neither a half-finished pair nor
    // the previous shelf should appear while the second view renders.
    images.style.visibility = pending ? 'hidden' : '';
    picture.setAttribute('aria-label', t('Book spines and red ribbon'));
    view.setAttribute('aria-label', t('View towards the arch'));
    cancel.textContent = t('Cancel search');
    cancel.hidden = thanks;
    more.textContent = t('Another clue');
    resume.textContent = t(thanks ? 'Close' : found ? 'Back to the reader' : 'Keep looking');
    showHint();
    panel.showModal();
    resume.focus();
  }
  return {
    start,
    panel,
    clear,
    lightChanged() {
      if (panel.open && search.active && !search.carried && !picture.hidden) {
        // Keep the old pair visible until both new photographs are ready.
        // Borrow one spare canvas only for a refresh of an open clue.
        if (fresh) {
          spare ??= h('canvas', { width: 540, height: 300 });
          spare.setAttribute('aria-label', t('Book spines and red ribbon'));
          refreshing = true;
        }
        pending = 2;
      }
      fresh = false;
    },
    update(p: Aisle | undefined, dt: number) {
      if (!p && !near) return;
      near = p;
      if (!p) {
        if (search.active) clear();
        start.hidden = true;
        return;
      }
      const action = search.action(p);
      if (start.hidden !== !action) start.hidden = !action;
      if (action) {
        const label = t(action) + ' (F)';
        if (start.textContent !== label) start.textContent = label;
      }
      if (reader && ribbon) {
        reader.root.position.set(counter.x, p.height, counter.z);
        reader.root.rotation.y = counter.yaw;
        reader.update(dt, 0);
        const { eye, ribbon: point } = search.shelf;
        ribbon.position.set(point.x, p.height + 1.12, point.z);
        ribbon.rotation.y = eye.yaw;
      }
    },
    frame(): CloseUp | undefined {
      if (!pending || !near || !panel.open || !search.active || search.carried) return;
      const { eye, glance } = search.shelf;
      const detail = pending === 2;
      return {
        ...eye,
        y: near.height + (detail ? 1.18 : 1.55),
        yaw: detail ? eye.yaw : glance,
        pitch: detail ? -0.04 : -0.08,
        halfHeight: detail ? 0.48 : 0.55,
        // The bookshelf fills the first view. The second includes the
        // far side of the street, visible at the end of the passage.
        far: detail ? 3 : 20,
        target: detail ? (refreshing ? spare! : picture) : view,
        complete(ok) {
          if (!ok) {
            refreshing = false;
            pending = 0;
            picture.hidden = view.hidden = true;
            search.hint = true;
            showHint();
          } else if (--pending === 0) {
            if (refreshing && spare) {
              picture.replaceWith(spare);
              [picture, spare] = [spare, picture];
              refreshing = false;
            }
            fresh = true;
            images.style.visibility = '';
          }
        },
      };
    },
  };
}
