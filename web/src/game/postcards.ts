import type { exhibition } from './exhibition.ts';
import { h } from '../ui/dom.ts';
import type { Point, RoamDrop } from '../../../shared/game.ts';

// Follow Rechtestraat from the Schapenstraat side to the western arm of the Dijle.
export const photoWalk = [
  { id: 'rechtestraat', name: 'Rechtestraat', x: -184.45, z: 905.27, yaw: 1.524, pitch: 0.082 },
  { id: 'kerk', name: 'Sint-Jan-de-Doperkerk', x: -198.25, z: 905.8, yaw: 2.67, pitch: 0.54 },
  { id: 'begijnhof', name: 'Groot Begijnhof', x: -258.7, z: 899.32, yaw: 0.09, pitch: -0.054 },
  { id: 'benedenstraat', name: 'Benedenstraat', x: -304.8, z: 882.85, yaw: -1.95, pitch: 0.115 },
  { id: 'spaans-kwartier', name: 'Spaans Kwartier', x: -335.96, z: 882.37, yaw: -2.06, pitch: 0.052 },
] as const;
type Site = (typeof photoWalk)[number];

function savedList(value: string | null): unknown[] {
  if (!value) return [];
  try {
    const list = JSON.parse(value);
    return Array.isArray(list) ? list : [];
  } catch {
    // A truncated list may still contain whole strings. Never guess a
    // partial name or credit a stop mentioned inside an unrelated object.
    const raw = value.trimStart();
    const complete: string[] = [];
    if (raw.startsWith('[')) {
      for (const token of raw.slice(1).split(',')) {
        try {
          const item = JSON.parse(token);
          if (typeof item !== 'string') break;
          complete.push(item);
        } catch {
          break;
        }
      }
    }
    return complete;
  }
}

// Keep the names for older builds. Stable IDs survive a display-name change.
// The photo walk only adds visits, so either copy can repair the other.
export function postcardProgress(store?: Pick<Storage, 'getItem' | 'setItem'>) {
  const legacy = 'leuven.postcards';
  const current = 'leuven.postcards.v1';
  const visits = new Set<string>();
  function save() {
    const seen = photoWalk.filter((site) => visits.has(site.name));
    for (const key of [current, legacy]) {
      const value = JSON.stringify(seen.map((site) => (key === current ? site.id : site.name)));
      try {
        if (store?.getItem(key) !== value) store?.setItem(key, value);
      } catch {
        /* Session progress survives disabled or full storage. */
      }
    }
  }
  try {
    store ??= localStorage;
    const names = store.getItem(legacy);
    const ids = store.getItem(current);
    if (names !== null || ids !== null) {
      const old = savedList(names);
      const saved = savedList(ids);
      for (const site of photoWalk) if (old.includes(site.name) || saved.includes(site.id)) visits.add(site.name);
      save();
    }
  } catch {
    /* Private session */
  }
  return { visits, save };
}

export function viewpoint({ x, z }: Point) {
  return photoWalk.find((site) => Math.hypot(site.x - x, site.z - z) < 4);
}

// Read the finished WebGL frame before the browser discards its drawing buffer.
// The lettering, paper margin and ink stamp stay separate from the street UI.
function print(canvas: HTMLCanvasElement, frame: HTMLCanvasElement, name: string) {
  const w = frame.width,
    h = frame.height;
  const border = Math.ceil(w * 0.026),
    caption = Math.round(w * 0.108);
  canvas.width = w + 2 * border;
  canvas.height = h + border + caption;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff7e6';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(frame, border, border, w, h);
  c.translate(border, h + border);
  c.scale(w / 1000, w / 1000);
  c.fillStyle = '#193c32';
  c.font = 'italic 46px Georgia, serif';
  c.fillText(name, 2, 68, 617);
  c.fillStyle = '#984929';
  c.font = 'bold 17px "Instrument Sans Variable", sans-serif';
  c.textAlign = 'right';
  c.fillText('L E U V E N    /    B E L G I Ë', 866, 60, 205);
  c.translate(946, 53);
  c.rotate(-0.16);
  c.strokeStyle = '#984929';
  c.lineWidth = 1.6;
  for (const r of [36, 41]) {
    c.beginPath();
    c.arc(0, 0, r, 0, 2 * Math.PI);
    c.stroke();
  }
  // An original postmark with narrow brick gables and a belfry.
  c.stroke(
    new Path2D(
      'M-28 15H27 M-24 15V0l8-8 8 8v15 M-6 15V-9H6V15 M-8-9H8L0-28Z M9 15V3h3v-5h4v-5h4v5h4v5h2v12 M-19 9V3 M-13 9V3 M0 11V4 M17 10V4',
    ),
  );
  for (const y of [-6, 0, 6]) {
    c.beginPath();
    c.moveTo(-61, y);
    c.bezierCurveTo(-50, y - 10, -44, y + 8, -31, y);
    c.stroke();
  }
}

export function postcards(
  source: HTMLCanvasElement,
  stop: () => void,
  focus: () => void,
  go: (v: Site) => void,
  walk: (v: RoamDrop & { name: string }) => void,
  gallery: ReturnType<typeof exhibition>,
  visit: () => void,
) {
  const { visits, save: saveVisits } = postcardProgress();
  const count = () => visits.size + ' / ' + photoWalk.length;
  const next = () => photoWalk.find((site) => !visits.has(site.name));
  let pending = false;
  const image = h('canvas', { role: 'img' });
  const close = h('button', {}, 'Back to game');
  const save = h('button', { class: 'roam-action' }, 'Save postcard');
  const hang = h('button');
  const stroll = h('button', {}, 'Walk to next');
  const travel = h('button', {}, 'Next view');
  const title = h('h2', {}, 'Your postcard');
  const note = h('p', { 'aria-live': 'polite' });
  const preview = h(
    'dialog',
    { class: 'postcard-preview', 'aria-label': 'Postcard preview' },
    h('header', {}, title, close),
    image,
    note,
    h('footer', {}, save, hang, stroll, travel),
  );
  preview.onclose = () => {
    focus();
  };
  close.onclick = () => preview.close();
  function request() {
    if (pending || preview.open) return;
    stop();
    pending = true;
  }
  const quick = h('button', { class: 'roam-action', hidden: true, onclick: request }, 'Take postcard (P)');
  const anywhere = h('button', { class: 'roam-bus', onclick: request }, 'Take a postcard here (P)');
  const start = h('button', {
    class: 'roam-bus',
    'aria-label': 'Begijnhof photo walk',
    onclick: () => go(next() ?? photoWalk[0]),
  });
  function refresh() {
    start.textContent = 'Begijnhof photo walk · ' + (next() ? count() : 'Replay');
  }
  refresh();
  let active: Site | undefined;
  const urlName = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .toLowerCase();
  function afterFrame(person: Point, label: string, walking: boolean, ready: boolean, scenicRide = false) {
    const site = walking ? viewpoint(person) : undefined;
    quick.hidden = !scenicRide && (!site || !ready);
    if (!pending) return;
    pending = false;
    const name = site?.name || label || 'Leuven';
    print(image, source, name);
    image.setAttribute('aria-label', 'View of ' + name);
    title.textContent = 'Groeten uit Leuven';
    if (site) {
      visits.add(site.name);
      refresh();
      saveVisits();
    }
    const last = site === photoWalk[photoWalk.length - 1];
    active = site ? (next() ?? (!last ? photoWalk[photoWalk.indexOf(site) + 1] : undefined)) : undefined;
    note.textContent = site
      ? (next() ? 'Groot Begijnhof · ' + count() : 'Photo walk complete · ' + count()) +
        (active ? '   ·   Next up, ' + active.name : '')
      : 'Save this view as a JPEG on your device.';
    stroll.hidden = travel.hidden = !active;
    hang.textContent = gallery.full ? 'Replace oldest at M' : 'Hang at M Leuven';
    hang.onclick = () => {
      const saved = gallery.hang(image, name);
      note.textContent = saved
        ? 'On display in your gallery at M Leuven · Saved in this browser.'
        : 'On display for this visit only. Your browser couldn’t store the print.';
      hang.textContent = 'Visit my print';
      hang.onclick = () => {
        preview.close();
        visit();
      };
    };
    save.onclick = () => {
      image.toBlob(
        (blob) => {
          if (!blob) {
            note.textContent = 'This browser couldn’t save the photo.';
            return;
          }
          const url = URL.createObjectURL(blob);
          const link = h('a', { href: url, download: 'leuven-' + urlName(name) + '.jpg' });
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
        },
        'image/jpeg',
        0.965,
      );
    };
    preview.showModal();
  }
  stroll.onclick = () => {
    preview.close();
    if (active) walk(active);
  };
  travel.onclick = () => {
    preview.close();
    if (active) go(active);
  };
  return { preview, quick, anywhere, start, afterFrame, request };
}
