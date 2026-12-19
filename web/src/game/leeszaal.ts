import { setHidden } from './visibility.ts';
import { h, svg } from '../ui/dom.ts';
import { hallMarker, type LibraryVisit } from '../../../shared/bibliotheek.ts';
import { gameAsset } from './assets.ts';
import type { RoamDrop } from '../../../shared/game.ts';

// Positions in the 3 × 5 album match the original in-game cameras. Their
// order is independent of each shuffled set of questions and answer keys.
export const views = [
  {
    name: 'Diestsestraat',
    x: 306,
    z: -57.1,
    yaw: 1.14,
    alternatives: ['Brusselsestraat', 'Parijsstraat', 'Tiensestraat'],
    clue: 'Which shopping street is this?',
  },
  {
    name: 'Sint-Donatuspark',
    x: 90.439,
    z: 495.95,
    yaw: 1.916,
    alternatives: ['Kruidtuin', 'Abdijpark', 'Provinciedomein'],
    clue: 'Which park has this music kiosk?',
  },
  {
    name: 'M Leuven',
    x: 298.104,
    z: 83.796,
    yaw: 2.35619,
    alternatives: ['Histaruz', 'PARCUM', 'Museum voor Dierkunde'],
    clue: 'Which museum stands behind these columns?',
  },
  {
    name: 'Fonske',
    x: 129.735,
    z: 57.223,
    yaw: 1.322,
    alternatives: ['De Kotmadam', 'Dorre de Bakker', 'Pieter De Somer'],
    clue: 'Who’s standing in the fountain?',
  },
  {
    name: 'Martelarenplein',
    x: 979,
    z: -127,
    yaw: 2.04,
    alternatives: ['Herbert Hooverplein', 'Oude Markt', 'Monseigneur Ladeuzeplein'],
    clue: 'Which square faces the station?',
  },
  {
    name: 'Vismarkt',
    x: -62.859,
    z: -167.871,
    yaw: -2.519,
    alternatives: ['Herbert Hooverplein', 'Oude Markt', 'Monseigneur Ladeuzeplein'],
    clue: 'Which square is home to these terraces?',
  },
  {
    name: 'Het Tafelrond',
    x: 71.63,
    z: 80.25,
    yaw: -1.993,
    alternatives: ['Stadhuis', 'Universiteitsbibliotheek', 'Stadsschouwburg'],
    clue: 'Which building is this on Grote Markt?',
  },
  {
    name: 'De Becker Remyplein',
    x: 1288.807,
    z: -600.14,
    yaw: -0.124,
    alternatives: ['Vismarkt', 'Martelarenplein', 'Oude Markt'],
    clue: 'Which square hosts this flower market?',
  },
  {
    name: 'Kruidtuin',
    x: -728.517,
    z: 193.387,
    yaw: -0.2869,
    alternatives: ['Begijnhof', 'Abdij van Park', 'Sint-Donatuspark'],
    clue: 'Where are these greenhouses?',
  },
  {
    name: 'Stadsschouwburg',
    x: 289,
    z: 38,
    yaw: -0.664,
    alternatives: ['Het Depot', 'STUK', 'OPEK'],
    clue: 'Which venue has this façade?',
  },
  {
    name: 'Vaartkom',
    x: 94.02,
    z: -875.42,
    yaw: -2.34,
    alternatives: ['Heverlee', 'Kessel-Lo', 'Groot Begijnhof'],
    clue: 'Which part of Leuven has these quays?',
  },
  {
    name: 'Arenbergkasteel',
    x: -1182.078,
    z: 1799.14,
    yaw: 2.137,
    alternatives: ['Kasteel van Horst', 'Kasteel van Bellefroid', 'Abdij van Park'],
    clue: 'What’s across the bridge?',
  },
  {
    name: 'Stadhuis',
    x: 95,
    z: 73,
    yaw: 2.22,
    alternatives: ['Sint-Pieterskerk', 'Universiteitsbibliotheek', 'Het Tafelrond'],
    clue: 'Which building has these slender spires?',
  },
  {
    name: 'Oude Markt',
    x: -77,
    z: 195,
    yaw: -0.48,
    alternatives: ['Vismarkt', 'Grote Markt', 'Martelarenplein'],
    clue: 'Which square is lined with café terraces?',
  },
];
export const rounds = 5;
const storageKey = 'leuven.pictureQuiz';
function sample<T>(items: readonly T[]) {
  const mix = items.slice();
  for (let i = mix.length - 1; i > 0; i--) {
    const next = Math.floor(Math.random() * (i + 1));
    [mix[i], mix[next]] = [mix[next], mix[i]];
  }
  return mix;
}
export function questionSet() {
  const indices = views.map((_, i) => i);
  return sample(indices)
    .slice(0, rounds)
    .map((id) => ({
      id,
      choices: sample([views[id].name, ...sample(views[id].alternatives).slice(0, 2)]),
    }));
}
export function entranceGuide() {
  let visit: LibraryVisit | undefined;
  let active = false;
  const arrow = svg('M12 1 22 22 12 17 2 22Z', 19);
  const label = document.createTextNode('');
  const close = h('b', { 'aria-hidden': 'true' }, '×');
  const button = h('button', {
    class: 'hall-guide',
    hidden: true,
    onclick: () => { active = !active; },
  }, arrow, label, close);
  function update(p: RoamDrop, reading?: LibraryVisit) {
    if (visit !== reading) active = false;
    visit = reading;
    setHidden(button, !reading);
    if (!reading) return;
    let text = 'Show entrance';
    let showArrow = false;
    if (active) {
      const marker = hallMarker(p, reading);
      const dx = marker.point.x - p.x, dz = marker.point.z - p.z;
      const distance = Math.hypot(dx, dz);
      if (marker.label === 'Entrance' && distance < 1) text = 'Entrance · Exit (E)';
      else {
        text = marker.label + ' · ' + Math.ceil(distance) + ' m';
        showArrow = true;
        arrow.style.transform = 'rotate(' + (Math.atan2(dx, -dz) + p.yaw) + 'rad)';
      }
    }
    if (label.textContent !== text) {
      setHidden(close, !active);
      arrow.style.display = showArrow ? '' : 'none';
      label.textContent = text;
      button.setAttribute('aria-label', active ? text + ' · Hide directions' : text);
    }
  }
  return { button, update };
}

export function pictureQuiz(close: () => void, travel: (drop: RoamDrop) => void) {
  let questions = questionSet();
  let current = 0,
    score = 0,
    best = 0,
    answered = false,
    finished = false;
  try {
    const old = Number(localStorage.getItem(storageKey));
    if (Number.isInteger(old) && old >= 0 && old <= rounds) best = old;
  } catch {
    /* Session score only. */
  }
  function leave() {
    if (!panel.open) return;
    panel.close();
    close();
  }
  function depart(id: number) {
    leave();
    const { x, z, yaw } = views[id];
    travel({ x, z, yaw });
  }
  const print = h('img', { alt: 'View from the streets of Leuven', draggable: false, decoding: 'async' });
  const caption = h('figcaption');
  const label = h('span', { class: 'folio-number' });
  const heading = h('h2', { 'aria-live': 'polite' });
  const response = h('div', { class: 'quiz-choices' });
  const status = h('div', { class: 'quiz-note', role: 'status' });
  const page = h('section', {}, label, heading, response, status);
  const album = h(
    'figure',
    {},
    h('span', {}, 'KU Leuven   /   Grote Leeszaal'),
    h('div', { class: 'quiz-print' }, print),
    caption,
  );
  const cancel = h('button', { 'aria-label': 'Close book', onclick: leave }, '×');
  const panel = h(
    'dialog',
    {
      class: 'picture-quiz',
      'aria-label': 'Leuven picture quiz',
      oncancel: (evt: Event) => {
        evt.preventDefault();
        leave();
      },
    },
    h('div', { class: 'quiz-spread' }, album, page),
    cancel,
  );
  const control = (name: string, run: () => void) => h('button', { onclick: run }, name);
  function show(id: number) {
    print.style.transform = 'translate(' + (-(id % 3) * 100) / 3 + '%, ' + -Math.floor(id / 3) * 20 + '%)';
    caption.textContent = 'Plate ' + String(id + 1).padStart(2, '0') + '   ·   Leuven';
  }
  function focusFirst() {
    response.querySelector('button')?.focus({ preventScroll: true });
  }
  function start() {
    current = score = 0;
    questions = questionSet();
    turnPage();
  }
  function turnPage() {
    answered = finished = false;
    const { id, choices } = questions[current];
    show(id);
    label.textContent = 'Picture ' + (current + 1) + ' of ' + rounds;
    heading.textContent = views[id].clue;
    response.replaceChildren(
      ...choices.map((name, n) => h('button', { onclick: () => guess(n) }, h('kbd', {}, String(n + 1)), name)),
    );
    status.textContent = 'Score ' + score + ' / ' + rounds + '   ·   Best ' + best + ' / ' + rounds;
    focusFirst();
  }
  function guess(n: number) {
    if (answered || finished || !print.naturalWidth) return;
    const { id, choices } = questions[current];
    const hit = choices[n] === views[id].name;
    answered = true;
    if (hit) score++;
    const last = current === rounds - 1;
    if (last && score > best) {
      best = score;
      try {
        localStorage.setItem(storageKey, String(best));
      } catch {
        /* Keep the best score in memory. */
      }
    }
    label.textContent = hit ? 'Correct  ·  ' + score + ' / ' + rounds : 'Answer  ·  ' + score + ' / ' + rounds;
    heading.textContent = views[id].name;
    caption.textContent = views[id].name;
    status.textContent = hit ? 'You recognised this spot.' : 'You picked ' + choices[n] + '.';
    response.replaceChildren(
      control(last ? 'See results' : 'Next picture', () => {
        if (last) end();
        else {
          current++;
          turnPage();
        }
      }),
      control('Visit this spot', () => depart(id)),
    );
    focusFirst();
  }
  function end() {
    finished = true;
    heading.textContent = score + ' out of ' + rounds;
    label.textContent = score === rounds ? 'Perfect round' : 'Leuven picture quiz';
    status.textContent = 'Personal best ' + best + ' / ' + rounds;
    response.replaceChildren(control('Play again', start), control('Back to reading room', leave));
    focusFirst();
  }
  print.onerror = () => {
    status.textContent = 'The pictures could not load.';
    response.replaceChildren(
      control('Reload pictures', () => {
        print.src = gameAsset('leeszaal.webp');
        turnPage();
      }),
    );
  };
  return {
    panel,
    open() {
      if (!print.getAttribute('src') || (print.complete && !print.naturalWidth)) print.src = gameAsset('leeszaal.webp');
      panel.showModal();
      start();
    },
    key(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key === 'Escape') leave();
      else if (/^[1-3]$/.test(e.key)) guess(+e.key - 1);
      else return;
      e.preventDefault();
    },
  };
}
