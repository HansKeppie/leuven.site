import type { CloseUp } from '../engine/closeUp.ts';
import { h } from '../ui/dom.ts';
import type { Translate } from './navigationLanguage.ts';
import { ReadingList, issueName, reachRack, type ComicSpot } from './readingList.ts';
import './issueCard.css';

export function issueCard(t: Translate, pause: () => void, focus: () => void) {
  const list = new ReadingList();
  let near: ComicSpot | undefined;
  let shelf: ReturnType<typeof reachRack>;
  let fresh = false;
  let slot = -1;
  const start = h('button', { hidden: true, onclick: open });
  const title = h('h2', { id: 'issue-title' });
  const request = h('p', { class: 'issue-request' });
  const message = h('p', { 'aria-live': 'polite' });
  const jacket = h('div', { class: 'issue-jacket', role: 'img' });
  const photo = h('canvas', { width: 800, height: 330 });
  const books = Array.from({ length: 4 }, (_, i) => h('button', { onclick: () => preview(i) }));
  const rack = h('div', { class: 'issue-rack' }, photo, h('div', {}, books));
  const leave = h('button', {
    onclick: () => {
      list.clear();
      panel.close();
    },
  });
  const more = h('button', {
    onclick: () => {
      list.begin();
      show();
    },
  });
  const back = h('button', { onclick: () => show() });
  const take = h('button', { class: 'roam-action', onclick: pick });
  const resume = h('button', { class: 'roam-action', onclick: () => panel.close() });
  const panel = h(
    'dialog',
    { class: 'window-puzzle issue-card', 'aria-labelledby': title.id, onclose: focus },
    h('header', {}, h('span', {}, 'HET BESLOTEN LAND'), leave),
    title,
    request,
    rack,
    jacket,
    message,
    h('footer', {}, back, more, take, resume),
  );

  function open() {
    if (!near || start.hidden || panel.open) return;
    pause();
    const returned = list.returnBook(near);
    if (!returned && !list.wanted) list.begin();
    panel.showModal();
    show(returned);
  }
  function cover(id: number) {
    jacket.setAttribute('aria-label', issueName(id));
    jacket.style.backgroundPosition = ((id % 8) * 100) / 7 + '% ' + (Math.floor(id / 8) * 100) / 3 + '%';
    jacket.hidden = false;
  }
  function show(returned = false) {
    slot = -1;
    fresh = false;
    const goal = list.wanted;
    shelf = near && goal && !list.held ? reachRack(near) : undefined;
    leave.hidden = returned;
    leave.textContent = t('Cancel search');
    more.hidden = !returned;
    more.textContent = t('New list');
    resume.hidden = false;
    resume.textContent = t(returned ? 'Close' : list.held ? 'Back to the till' : 'Keep looking');
    take.hidden = back.hidden = true;
    rack.hidden = !shelf;
    jacket.hidden = true;
    request.hidden = !goal;
    request.textContent = goal ? t('Reading list') + ' · ' + issueName(goal.id) : '';
    if (returned || !goal) {
      title.textContent = t('Collection complete!');
      message.textContent = t('The missing comic is back at the till. Try another series?');
    } else if (shelf) {
      title.textContent = t('Browse the shelf');
      message.textContent = t('Tap a cover or press 1–4 to see it up close.');
      photo.style.visibility = 'hidden';
      photo.setAttribute('aria-label', t('Four comics on the shelf'));
      shelf.books.forEach((book, i) => {
        books[i].textContent = i + 1 + '';
        books[i].setAttribute('aria-label', issueName(book.id));
      });
    } else {
      title.textContent = t(list.held ? 'Issue found!' : 'The missing issue');
      message.textContent = t(list.held ? 'Take the comic to the register beside the red stool.' : goal.rack.hint);
      cover(goal.id);
    }
    (shelf ? books[0] : resume).focus();
  }
  function preview(i: number) {
    if (!shelf || rack.hidden || !shelf.books[i]) return;
    slot = i;
    const id = shelf.books[i].id;
    title.textContent = issueName(id);
    rack.hidden = resume.hidden = true;
    cover(id);
    back.hidden = take.hidden = false;
    back.textContent = t('Back to the shelf');
    take.textContent = t('Take this issue');
    message.textContent = t('Check the title and issue number against your list.');
    take.focus();
  }
  function pick() {
    if (!near || slot < 0 || take.hidden) return;
    const result = list.take(near, slot);
    if (result === 'taken') return show();
    message.textContent = t(
      result === 'number'
        ? 'Right series, different issue. Check the number.'
        : 'That is a different series. Try another cover.',
    );
    take.hidden = true;
    back.focus();
  }
  return {
    start,
    panel,
    list,
    key(e: KeyboardEvent) {
      if (!e.repeat && !rack.hidden && /^[1-4]$/.test(e.key)) {
        e.preventDefault();
        preview(Number(e.key) - 1);
      }
    },
    clear() {
      list.clear();
      if (panel.open) panel.close();
    },
    update(p?: ComicSpot) {
      if (!near && !p) return;
      near = p;
      if (!p) list.clear();
      const action = p ? list.action(p) : '';
      if (start.hidden !== !action) start.hidden = !action;
      if (action) {
        const label = t(action) + ' (F)';
        if (start.textContent !== label) start.textContent = label;
      }
    },
    frame(): CloseUp | undefined {
      if (!panel.open || !near || rack.hidden || fresh || !shelf) return;
      return {
        ...shelf.lens,
        y: near.height + 1.436,
        pitch: 0,
        halfHeight: 0.266,
        far: 1.55,
        target: photo,
        complete(ok) {
          fresh = true;
          photo.style.visibility = ok ? '' : 'hidden';
          if (!ok) books.forEach((b, i) => (b.textContent = b.getAttribute('aria-label') ?? String(i + 1)));
        },
      };
    },
  };
}
