import { churchArrival } from '../../../shared/sintMichiel.ts';
import { forecourt as stadiumGate } from '../../../shared/denDreef.ts';
import { heverleeDoor } from '../../../shared/spoorlijn.ts';
import { marketEntrance } from '../../../shared/beckerRemy.ts';
import { vismarktView } from '../../../shared/vismarkt.ts';
import { parkView } from '../../../shared/stadspark.ts';
import { castleArrival } from '../../../shared/arenberg.ts';
import { landing } from '../../../shared/vaartkom.ts';
import { museumArrival, theatreArrival } from '../../../shared/kunsten.ts';
import { doorstep, venues, type Venue } from './venues.ts';
import { h } from '../ui/dom.ts';
import type { RoamDrop } from '../../../shared/game.ts';
import type { Flight } from './excursions.ts';

export const landmarks = [
  ['Grote Markt', 95, 73, 2.22],
  ['Oude Markt', -77, 195, -0.48],
  ['Ladeuzeplein', 401, 104, -2.46],
  ['M Leuven', museumArrival.x, museumArrival.z, museumArrival.yaw],
  ['Stadsschouwburg', theatreArrival.x, theatreArrival.z, theatreArrival.yaw],
  ['Station Leuven', 1013, -142, -1.34],
  ['Martelarenplein', 979, -127, 2.04],
  ['Bondgenotenlaan', 480, -20, -1.32],
  ['Vismarkt', vismarktView.x, vismarktView.z, vismarktView.yaw],
  ['Mechelsestraat', -43.3, -94.5, -2.29],
  ['Parijsstraat', -116.9, 185.6, -0.36],
  ['Diestsestraat', 350, -64, -1.33],
  ['Muntstraat', 137.65, 182.99, -1.84],
  ['Brusselsestraat', -119, 14, -1.91],
  ['Tiensestraat', 212, 176, -2.18],
  ['Rector De Somerplein', 169, 62, -1.32],
  ['Sint-Donatuspark', parkView.x, parkView.z, parkView.yaw],
  ['Kruidtuin', -626, 222, 1.33],
  ['Vaartkom', landing.x, landing.z, landing.yaw],
  ['OPEK', 24, -869, 1.48],
  ['Groot Begijnhof', -258.7, 899.32, 0.09],
  ['Naamsestraat', -1.6, 335.5, -2.83],
  ['Sint-Michielskerk', churchArrival.x, churchArrival.z, churchArrival.yaw],
  ['Arenbergkasteel', castleArrival.x, castleArrival.z, castleArrival.yaw],
  ['Den Dreef', stadiumGate.x, stadiumGate.z, stadiumGate.yaw],
  ['Station Heverlee', heverleeDoor.x, heverleeDoor.z, heverleeDoor.yaw],
  ['Kessel-Lo', marketEntrance.x, marketEntrance.z, marketEntrance.yaw],
] as const;

export function guide(
  go: (d: RoamDrop) => void,
  fly: (mode: Flight, challenge?: boolean) => void,
  busTour: () => void,
  sit?: () => void,
  cycle?: (fromStation: boolean) => void,
  dinner?: HTMLButtonElement,
  photos: HTMLButtonElement[] = [],
  launchBoat?: () => void,
) {
  const card = h('dialog', { class: 'roam-guide', 'aria-label': 'Explore Leuven' });
  const close = h('button', { onclick: () => card.close() }, 'Close');
  const stops = h('div', { class: 'roam-places' });
  const visited = new Set<string>();
  try {
    for (const name of JSON.parse(localStorage.getItem('leuven.visited') || '[]')) visited.add(name);
  } catch {
    /* private browsing */
  }
  const tally = h('small');
  const choice = h(
    'select',
    { 'aria-label': 'How to explore' },
    h('option', { value: 'jump' }, 'Jump to a place'),
    h('option', { value: 'mark' }, 'Set a marker'),
  );
  let marker: { name: string; x: number; z: number; radius?: number } | undefined;
  const clear = h('button', { class: 'roam-clear', hidden: true, onclick: () => setMarker() }, 'Clear marker');
  function setMarker(next?: typeof marker) {
    marker = next;
    clear.hidden = !marker;
    if (marker) clear.textContent = 'Clear marker · ' + marker.name;
  }
  function select(name: string, drop: RoamDrop, radius = 15) {
    card.close();
    if (choice.value === 'mark') setMarker({ name, x: drop.x, z: drop.z, radius });
    else {
      setMarker();
      go(drop);
    }
    choice.value = 'jump';
  }
  const entries = landmarks.map(([name, x, z, yaw]) => {
    const button = h('button', { 'aria-label': name, onclick: () => select(name, { x, z, yaw }) }, name);
    stops.append(button);
    return { name, x, z, button };
  });
  const stamps = new Set<string>();
  try {
    const saved = JSON.parse(localStorage.getItem('leuven.stamps') || '[]');
    if (Array.isArray(saved)) for (const v of venues) if (saved.includes(v.name)) stamps.add(v.name);
  } catch {
    /* session only */
  }
  const stampCount = h('small');
  const stamped = (v: Venue) => stamps.has(v.name);
  const trail = venues.map((v) => {
    const token = h('span');
    const button = h(
      'button',
      { 'aria-label': v.name, onclick: () => select(v.name, doorstep(v), 3.7) },
      h('span', {}, v.name, h('small', {}, v.street)),
      token,
    );
    return { v, token, button };
  });
  const shops = h(
    'details',
    { class: 'roam-shops' },
    h('summary', {}, 'Shop trail', stampCount),
    h('p', {}, 'Look for a green OPEN sign. Walk to the counter and collect a stamp in each shop.'),
    ...trail.map((t) => t.button),
  );
  const progress = () =>
    stamps.size === venues.length
      ? 'Trail complete · ' + stamps.size + '/' + venues.length
      : stamps.size + ' / ' + venues.length + ' stamps';
  function refreshTrail() {
    for (const { v, button, token } of trail) {
      button.classList.toggle('stamped', stamped(v));
      token.textContent = (stamped(v) ? '✓ ' : '') + v.item;
    }
    stampCount.textContent = progress();
  }
  function collect(v: Venue) {
    stamps.add(v.name);
    refreshTrail();
    try {
      localStorage.setItem('leuven.stamps', JSON.stringify([...stamps]));
    } catch {
      /* session only */
    }
  }
  refreshTrail();
  const refresh = () => {
    for (const { button, name } of entries) button.classList.toggle('visited', visited.has(name));
    tally.textContent =
      entries.filter((place) => visited.has(place.name)).length + ' of ' + entries.length + ' visited';
  };
  refresh();
  function visit(x: number, z: number) {
    if (marker && Math.hypot(x - marker.x, z - marker.z) < (marker.radius ?? 15)) setMarker();
    for (const place of entries)
      if (!visited.has(place.name) && Math.hypot(x - place.x, z - place.z) < 22) {
        visited.add(place.name);
        refresh();
        try {
          localStorage.setItem('leuven.visited', JSON.stringify([...visited]));
        } catch {
          /* session only */
        }
      }
  }
  const activity = (mode: Flight, label: string) =>
    h(
      'button',
      {
        onclick: () => {
          card.close();
          fly(mode);
        },
      },
      label,
    );
  const tour = h(
    'button',
    {
      onclick: () => {
        card.close();
        busTour();
      },
    },
    'Ride bus 1 from Leuven station',
  );
  tour.className = 'roam-bus';
  const cycling = (label: string, fromStation: boolean) =>
    h(
      'button',
      {
        class: 'roam-bus',
        onclick: () => {
          card.close();
          cycle?.(fromStation);
        },
      },
      label,
    );
  const localBike = cycling('Ride a bike here', false);
  const stationBike = cycling('Cycle from the station', true);
  const race = h(
    'button',
    {
      class: 'roam-bus',
      onclick: () => {
        card.close();
        fly('glide', true);
      },
    },
    'Glide through seven rings',
  );
  const cafe = sit
    ? h(
        'button',
        {
          class: 'roam-bus',
          onclick: () => {
            card.close();
            sit();
          },
        },
        'Sit on the Oude Markt terrace',
      )
    : undefined;
  card.append(
    h('header', {}, h('h2', {}, 'Explore Leuven'), close),
    h('h3', {}, 'Activities'),
    h(
      'div',
      { class: 'roam-flights' },
      activity('deck', 'Lookout'),
      activity('glide', 'Paraglide'),
      activity('zip', 'Zipline'),
    ),
    race,
    ...(launchBoat
      ? [
          h(
            'button',
            {
              class: 'roam-bus',
              onclick: () => {
                card.close();
                setMarker();
                launchBoat();
              },
            },
            'Pilot a boat at Vaartkom',
          ),
        ]
      : []),
    ...(cycle ? [localBike, stationBike] : []),
    tour,
    ...(cafe ? [cafe] : []),
    ...(dinner ? [dinner] : []),
    ...photos,
    h('h3', {}, choice, tally),
    clear,
    shops,
    stops,
    h(
      'p',
      {},
      'Follow the gold dot to your marker, the library or the next ring. While paragliding, hold Lift or Space to climb. Circle inside the turquoise ring for rising air.',
    ),
  );
  function nearby(x: number, z: number) {
    return entries.find((place) => Math.hypot(x - place.x, z - place.z) < 19)?.name;
  }
  return {
    card,
    localBike,
    visit,
    tour,
    setMarker,
    nearby,
    collect,
    stamped,
    progress,
    get marker() {
      return marker;
    },
  };
}
