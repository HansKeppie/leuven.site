import { h } from '../ui/dom.ts';
import { nearRegister, type ComicSpot } from './readingList.ts';
import { leafWidth as w, leafHeight as height, printNightBus } from './nightBus.ts';
import { PageTurn, bendLeaf, strips } from './pageTurn.ts';
import type { Translate } from './navigationLanguage.ts';
import type { GameAudio } from './audio.ts';
import { PageSound } from './pageSound.ts';
import './comicAlbum.css';

const spine = w + 24,
  top = 78;
const captions = [
  'At the Leuven bus stop a black cat finds a ticket to the moon.',
  'The cat boards bus 4. It flies over the clock tower.',
  'The bus drops the cat on the moon. The cat curls up and falls asleep.',
];

// Paint only while the leaf moves. Nearer strips hide the far side of the
// curl. The back is printed from its outside edge towards the binding.
function bind(canvas: HTMLCanvasElement, pages: HTMLCanvasElement[]) {
  const c = canvas.getContext('2d')!;
  const x = new Float64Array(strips + 1),
    z = x.slice();
  const gutter = c.createLinearGradient(-63, 0, 63, 0);
  for (const [offset, colour] of [
    [0, '#2b0d0000'],
    [0.26, '#2b0d0015'],
    [0.49, '#2b0d007d'],
    [0.5, '#2b0d00be'],
    [0.54, '#2b0d005a'],
    [0.8, '#2b0d0011'],
    [1, '#2b0d0000'],
  ] as const)
    gutter.addColorStop(offset, colour);
  return (position: number) => {
    const first = Math.floor(position),
      turn = position - first;
    const left = first * 2,
      right = Math.ceil(position) * 2 + 1;
    c.resetTransform();
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.translate(spine, top);
    c.fillStyle = '#9e342b';
    c.fillRect(-w - 16, -11, 2 * w + 32, height + 36);
    for (let i = 8; i > 0; i--) {
      c.fillStyle = i % 2 ? '#e7cca0' : '#b59d7c';
      c.fillRect(-w - i, i * 1.9, 2 * (w + i), height);
    }
    c.drawImage(pages[left], -w, 0);
    c.drawImage(pages[right], 0, 0);
    c.fillStyle = gutter;
    c.fillRect(-63, 0, 126, height);
    if (!turn) return;
    bendLeaf(turn, x, z);
    const edge = w * (x[strips] + 0.29 * z[strips]);
    const shadow = c.createLinearGradient(0, 0, edge || 1, 0);
    shadow.addColorStop(0, '#230f146e');
    shadow.addColorStop(0.79, '#230f143f');
    shadow.addColorStop(1, '#230f1400');
    c.fillStyle = shadow;
    c.fillRect(0, 0, edge, height);
    const span = w / strips;
    for (let i = 0; i < strips; i++) {
      const back = x[i + 1] < x[i];
      const a = back ? i + 1 : i,
        b = back ? i : i + 1;
      const dx = w * (x[b] - x[a]),
        dy = -0.135 * w * (z[b] - z[a]);
      if (dx < 0.01) continue;
      const source = back ? right - 1 : left + 1;
      const u = back ? w - (i + 1) * span : i * span;
      // Extend the strip one pixel into its neighbour to cover antialiased seams.
      c.setTransform((dx + 0.87) / span, dy / span, 0, 1, spine + w * x[a], top - 0.135 * w * z[a]);
      c.drawImage(pages[source], u, 0, span, height, 0, 0, span, height);
      const shade = 0.46 * (1 - dx / span) + (0.13 * dy) / span + 0.28 * Math.exp(-i * 0.37);
      c.fillStyle = 'rgba(44,17,14,' + Math.max(0, shade) + ')';
      c.fillRect(0, 0, span, height);
    }
    c.resetTransform();
  };
}

export function comicAlbum(
  t: Translate,
  pause: () => void,
  focus: () => void,
  reduced: () => boolean,
  audio: GameAudio,
) {
  const sound = new PageSound();
  const start = h('button', { class: 'album-start', hidden: true, onclick: open });
  const exit = h('button', { onclick: () => panel.close() });
  const prev = h('button', { onclick: () => flip(-1) });
  const next = h('button', { onclick: () => flip(1) });
  const count = h('span', { 'aria-live': 'polite' });
  const help = h('p');
  const paper = h('canvas', { role: 'img' });
  const panel = h(
    'dialog',
    {
      class: 'window-puzzle comic-album',
      'aria-label': 'Nachtbus № 4',
      onclose: () => {
        if (!panel.open) {
          clear();
          focus();
        }
      },
    },
    h('header', {}, h('strong', {}, 'NACHTBUS  /  04'), exit),
    paper,
    h('footer', {}, prev, count, next),
    help,
  );
  let paint: ReturnType<typeof bind> | undefined;
  let book = new PageTurn(captions.length - 1);
  let id: number | undefined;
  let last = -1;

  function open() {
    if (start.hidden || panel.open) return;
    void audio.unlock(true).catch(() => {});
    pause();
    exit.textContent = t('Close');
    prev.textContent = t('Previous page');
    next.textContent = t('Next page');
    help.textContent = t('Drag a page or use the arrow keys.');
    paper.width = spine * 2;
    paper.height = top + height + 28;
    book = new PageTurn(captions.length - 1);
    last = -1;
    id = undefined;
    paint = bind(paper, printNightBus());
    panel.showModal();
    render();
    next.focus();
  }
  function clear() {
    sound.stop();
    id = undefined;
    paint = undefined;
    last = -1;
    paper.width = paper.height = 1;
  }
  function render(dt = 0) {
    if (!paint) return;
    if (last !== -1) sound.update(audio.effectsOutput, book.position - last, dt, !book.turning);
    if (last !== book.position) {
      last = book.position;
      paint(last);
    }
    if (book.turning) return;
    count.textContent = book.spread * 2 + 1 + '–' + (book.spread * 2 + 2) + ' / ' + 2 * captions.length;
    paper.setAttribute('aria-label', t(captions[book.spread]));
    prev.disabled = !book.spread;
    next.disabled = book.spread === book.last;
  }
  function flip(direction: 1 | -1) {
    if (book.turning) return;
    book.flip(direction, reduced());
    render();
  }
  const pointer = (e: PointerEvent) => {
    const rect = paper.getBoundingClientRect();
    return (e.clientX - rect.left) / rect.width;
  };
  paper.onpointerdown = (e) => {
    if (e.button !== 0 || !book.hold(pointer(e))) return;
    id = e.pointerId;
    paper.setPointerCapture(id);
  };
  paper.onpointermove = (e) => {
    if (e.pointerId === id) book.drag(pointer(e));
  };
  paper.onpointerup =
    paper.onpointercancel =
    paper.onlostpointercapture =
      (e) => {
        if (e.pointerId !== id) return;
        id = undefined;
        if (e.type === 'pointerup') book.drag(pointer(e));
        book.release(e.type !== 'pointerup', reduced());
        if (!book.turning) render();
      };
  return {
    start,
    panel,
    update(p?: ComicSpot) {
      const atTill = !!p && nearRegister(p);
      if (start.hidden === atTill) start.hidden = !atTill;
      if (atTill) {
        const label = t('Read Nachtbus') + ' (G)';
        if (start.textContent !== label) start.textContent = label;
      }
    },
    step(dt: number) {
      if (!book.turning) return;
      const still = reduced();
      if (id !== undefined && still) return;
      book.step(dt, still);
      render(dt);
    },
    key(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (!e.repeat) flip(e.key === 'ArrowRight' ? 1 : -1);
      }
    },
    dispose() {
      if (panel.open) panel.close();
      clear();
    },
  };
}
