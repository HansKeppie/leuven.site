import { setHidden } from './visibility.ts';
import { nearbyShop, shopWalk } from './shopWalk.ts';
import type { exhibition } from './exhibition.ts';
import { h } from '../ui/dom.ts';
import type { Point, RoamDrop } from '../../../shared/game.ts';
import { millBank } from '../../../shared/arenberg.ts';
import type { Translate } from './navigationLanguage.ts';

// Follow Rechtestraat from the Schapenstraat side to the western arm of the Dijle.
export const photoWalk = [
  { id: 'rechtestraat', name: 'Rechtestraat', x: -184.45, z: 905.27, yaw: 1.524, pitch: 0.082 },
  { id: 'kerk', name: 'Sint-Jan-de-Doperkerk', x: -198.25, z: 905.8, yaw: 2.67, pitch: 0.54 },
  { id: 'begijnhof', name: 'Groot Begijnhof', x: -258.7, z: 899.32, yaw: 0.09, pitch: -0.054 },
  { id: 'benedenstraat', name: 'Benedenstraat', x: -304.8, z: 882.85, yaw: -1.95, pitch: 0.115 },
  { id: 'spaans-kwartier', name: 'Spaans Kwartier', x: -335.96, z: 882.37, yaw: -2.06, pitch: 0.052 },
] as const;
type Site = RoamDrop & { id: string; name: string; pitch: number; detail?: string };

// The northern bridge keeps both photo walks independent. The existing
// Begijnhof stamps are on Rechtestraat and the bridge at Spaans Kwartier.
export const riverWalk = [
  { id: 'brusselsestraat', name: 'Brusselsestraat', x: -150.8, z: 4.68, yaw: 2.41, pitch: -0.24 },
  { id: 'kleine-dijle', name: 'Kleine Dijle', x: -264.4, z: 821.9, yaw: 2.96, pitch: -0.22 },
  { id: 'banmolen', name: 'Banmolen', ...millBank, pitch: 0.103 },
] as const;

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

type ProgressStore = Pick<Storage, 'getItem' | 'setItem'>;

function album(name: string, sites: readonly Site[], key: string, store?: ProgressStore) {
  const seen = new Set<string>();
  try {
    store ??= localStorage;
    const saved = savedList(store.getItem(key));
    for (const site of sites) if (saved.includes(site.id)) seen.add(site.id);
  } catch {
    /* A private session can still complete the walk. */
  }
  return {
    name, sites, seen,
    count: () => seen.size + ' / ' + sites.length,
    next: () => sites.find((site) => !seen.has(site.id)),
    capture(site: Site) {
      if (!sites.includes(site) || seen.has(site.id)) return;
      seen.add(site.id);
      try {
        store?.setItem(key, JSON.stringify([...seen]));
      } catch {
        /* Keep the marks in memory if the browser is full. */
      }
    },
  };
}

export function riverProgress(store?: ProgressStore) {
  return album('Dijle photo walk', riverWalk, 'leuven.dijle.v1', store);
}

export function shopProgress(store?: ProgressStore) {
  return album('Shopfront photo walk', shopWalk, 'leuven.shopfronts.v1', store);
}

// Copy the finished frame before WebGL discards its drawing buffer.
function paper(canvas: HTMLCanvasElement, frame: HTMLCanvasElement, margin: number) {
  const w = frame.width, h = frame.height;
  const border = Math.ceil(w * 0.026);
  canvas.width = w + border * 2;
  canvas.height = h + border + Math.round(w * margin);
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff7e6';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(frame, border, border);
  return { c, w, h, border };
}

// Edit only the paper margin so visitors walking past the table
// stay in the original photograph while the player writes.
function windowPostcard(canvas: HTMLCanvasElement, frame: HTMLCanvasElement) {
  const { c: ink, w, h, border } = paper(canvas, frame, 0.144);
  return (caption: string, marked: boolean) => {
    ink.save();
    ink.fillRect(0, h + border, canvas.width, canvas.height - h - border);
    ink.translate(border, h + border);
    ink.scale(w / 1000, w / 1000);
    ink.fillStyle = '#984929';
    ink.font = 'bold 19px "Instrument Sans Variable", sans-serif';
    ink.fillText('DE WERF    /    HOGESCHOOLPLEIN 5    ·    LEUVEN', 4, 44);
    ink.fillStyle = '#193c32';
    ink.font = 'italic 48px Georgia, serif';
    ink.fillText(caption.trim() || 'Groeten uit Leuven', 2, 103, marked ? 773 : 994);
    if (marked) {
      ink.translate(927, 71);
      ink.rotate(-0.15);
      ink.strokeStyle = '#984929';
      ink.lineWidth = 2.4;
      for (const r of [46, 54]) {
        ink.beginPath();
        ink.arc(0, 0, r, 0, 2 * Math.PI);
        ink.stroke();
      }
      ink.stroke(new Path2D(
        'M-23 -4H17V3Q17 22 -3 22Q-23 22 -23 3Z M17 0C37 -9 33 16 15 13 M-26 26H24 ' +
        'M-13 -12C-22 -19 -5 -20 -12 -28 M-2 -12C-12 -20 9 -23 -2 -34 M9 -12C1 -17 19 -23 10 -28',
      ));
      for (const y of [-8, 0, 8]) {
        ink.beginPath();
        ink.moveTo(-110, y);
        ink.bezierCurveTo(-85, y - 16, -69, y + 14, -41, y);
        ink.stroke();
      }
    }
    ink.restore();
  };
}

function print(canvas: HTMLCanvasElement, frame: HTMLCanvasElement, name: string) {
  const { c, w, h, border } = paper(canvas, frame, 0.108);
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
  t: Translate,
  framedShop: (person: Point) => Site | undefined,
) {
  const { visits, save: saveVisits } = postcardProgress();
  const river = riverProgress();
  const shops = shopProgress();
  const count = () => visits.size + ' / ' + photoWalk.length;
  const next = () => photoWalk.find((site) => !visits.has(site.name));
  let pending = false;
  const image = h('canvas', { role: 'img' });
  const caption = h('input', { type: 'text', maxLength: 42, autocomplete: 'off' });
  const stamp = h('input', { type: 'checkbox' });
  const stampLabel = h('span');
  const message = h('div', { class: 'postcard-message', hidden: true }, caption, h('label', {}, stamp, stampLabel));
  const close = h('button', {}, 'Back to game');
  const save = h('button', { class: 'roam-action' }, 'Save postcard');
  const hang = h('button');
  const stroll = h('button', {}, 'Walk to next');
  const travel = h('button', {}, 'Next view');
  const choose = h('button', { hidden: true });
  const retry = h('button', { hidden: true });
  const stops = h('div', { class: 'photo-stops', hidden: true });
  const footer = h('footer', {}, save, retry, hang, stroll, travel, choose);
  const title = h('h2', {}, 'Your postcard');
  const note = h('p', { 'aria-live': 'polite' });
  const preview = h(
    'dialog',
    { class: 'postcard-preview', 'aria-label': 'Postcard preview' },
    h('header', {}, title, close),
    image,
    message,
    note,
    stops,
    footer,
  );
  preview.onclose = () => {
    message.hidden = true;
    caption.oninput = stamp.onchange = null;
    caption.value = '';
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
  type Walk = ReturnType<typeof album>;
  function walkButton(walk: Walk) {
    return h('button', { class: 'roam-bus', 'aria-label': walk.name, onclick: () => menu(walk) });
  }
  const dijle = walkButton(river);
  const shopfronts = walkButton(shops);
  function menu(walk: Walk) {
    stop();
    title.textContent = t(walk.name) + ' · ' + walk.count();
    preview.setAttribute('aria-label', t(walk.name));
    close.textContent = t('Back to game');
    note.textContent = walk === shops
      ? t('Face each detail on foot. When the postcard button appears, take your picture.')
      : t('Choose a view. Take a postcard at each stop in any order.');
    image.hidden = footer.hidden = true;
    stops.hidden = false;
    stops.replaceChildren(...walk.sites.map(site => {
      const done = walk.seen.has(site.id);
      return h('button', {
        class: done ? '' : 'roam-action',
        onclick: () => {
          preview.close();
          go(site);
        },
      }, site.detail ? site.name + ' · ' + t(site.detail) : site.name, h('span', {}, done ? '✓ ' + t('Photographed') : t('Go to view')));
    }));
    if (!preview.open) preview.showModal();
    (stops.querySelector<HTMLButtonElement>('.roam-action') ?? close).focus();
  }
  function refresh() {
    start.textContent = 'Begijnhof photo walk · ' + (next() ? count() : 'Replay');
    dijle.textContent = river.name + ' · ' + river.count();
    shopfronts.textContent = shops.name + ' · ' + shops.count();
  }
  refresh();
  let active: Site | undefined;
  const urlName = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .toLowerCase();
  function afterFrame(
    person: Point, label: string, walking: boolean, ready: boolean,
    scenicRide = false, sunset?: string, atWindow = false,
  ) {
    if (sunset) walking = false;
    const site = walking ? viewpoint(person) : undefined;
    const bank = walking ? riverWalk.find(p => Math.hypot(p.x - person.x, p.z - person.z) < 3.5) : undefined;
    const shop = walking ? framedShop(person) : undefined;
    setHidden(quick, !scenicRide && !shop && !bank && (!site || !ready));
    if (!pending) return;
    pending = false;
    const subject = shop ?? bank;
    const missed = walking && !subject && !site ? nearbyShop(person) : undefined;
    setHidden(retry, !missed);
    retry.textContent = t('Frame this detail');
    retry.onclick = missed ? () => {
      preview.close();
      go(missed);
    } : null;
    const collection = shop ? shops : river;
    const name = atWindow ? 'De Werf' : sunset || subject?.name || site?.name || label || 'Leuven';
    stops.hidden = true;
    image.hidden = footer.hidden = false;
    preview.setAttribute('aria-label', t('Postcard preview'));
    choose.hidden = !subject;
    choose.onclick = () => menu(collection);
    choose.textContent = t('Choose view');
    close.textContent = t(sunset ? 'Back to outing' : 'Back to game');
    hang.hidden = !!sunset;
    save.textContent = t('Save postcard');
    stroll.textContent = t('Walk to next');
    travel.textContent = t('Next view');
    const description = t('View of') + ' ' + name;
    message.hidden = !atWindow;
    if (atWindow) {
      const write = windowPostcard(image, source);
      caption.placeholder = t('Add a short message');
      caption.setAttribute('aria-label', t('Postcard caption'));
      stampLabel.textContent = t('Café postmark');
      stamp.checked = true;
      const update = () => {
        write(caption.value, stamp.checked);
        image.setAttribute('aria-label', [description, caption.value.trim()].filter(Boolean).join(' · '));
      };
      caption.oninput = stamp.onchange = update;
      update();
    } else {
      print(image, source, name);
      image.setAttribute('aria-label', description);
    }
    title.textContent = 'Groeten uit Leuven';
    if (subject) {
      collection.capture(subject);
      active = collection.next();
      refresh();
      note.textContent = (active ? t(collection.name) : t('Photo walk complete')) + ' · ' + collection.count();
    } else if (site) {
      visits.add(site.name);
      refresh();
      saveVisits();
      const last = site === photoWalk[photoWalk.length - 1];
      active = next() ?? (!last ? photoWalk[photoWalk.indexOf(site) + 1] : undefined);
      note.textContent = (next() ? 'Groot Begijnhof' : t('Photo walk complete')) + ' · ' + count();
    } else {
      active = undefined;
      note.textContent = missed
        ? t('Try another angle') + ' · ' + missed.name + ' · ' + t(missed.detail)
        : t('Save this view as a JPEG on your device.');
    }
    if (active) note.textContent += '   ·   ' + t('Next up,') + ' ' + active.name;
    stroll.hidden = travel.hidden = !active;
    hang.textContent = t(gallery.full ? 'Replace oldest at M' : 'Hang at M Leuven');
    hang.onclick = () => {
      const saved = gallery.hang(image, name);
      note.textContent = t(saved
        ? 'On display in your gallery at M Leuven · Saved in this browser.'
        : 'On display for this visit only. Your browser couldn’t store the print.');
      hang.textContent = t('Visit my print');
      hang.onclick = () => {
        preview.close();
        visit();
      };
    };
    save.onclick = () => {
      image.toBlob(
        (blob) => {
          if (!blob) {
            note.textContent = t('This browser couldn’t save the photo.');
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
  return { preview, quick, anywhere, start, dijle, shopfronts, afterFrame, request };
}
