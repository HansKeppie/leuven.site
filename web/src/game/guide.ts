import { clinicRoute } from './clinicRoute.ts';
import { clinicStop } from '../../../shared/gasthuisberg.ts';
import { emergencyRoom } from '../../../shared/spoed.ts';
import { garages, garageVisit } from './motorcycles.ts';
import { runway } from './vaultMotion.ts';
import { abbeyView } from '../../../shared/parkabdij.ts';
import { hooverView } from '../../../shared/hooverplein.ts';
import { hallView, lakenhal } from '../../../shared/lakenhal.ts';
import { bruulGate, bruul } from '../../../shared/bruul.ts';
import { churchArrival } from '../../../shared/sintMichiel.ts';
import { forecourt as stadiumGate } from '../../../shared/denDreef.ts';
import { heverleeDoor } from '../../../shared/spoorlijn.ts';
import { marketEntrance } from '../../../shared/beckerRemy.ts';
import { vismarktView } from '../../../shared/vismarkt.ts';
import { parkView } from '../../../shared/stadspark.ts';
import { castleArrival } from '../../../shared/arenberg.ts';
import { breweryArrival } from '../../../shared/stella.ts';
import { landing } from '../../../shared/vaartkom.ts';
import { museumArrival, theatreArrival } from '../../../shared/kunsten.ts';
import { doorstep, shopWalk, shopWorld, venues, type Venue } from './venues.ts';
import { walkingDirections, type Directions } from './walkingRoute.ts';
import { h, svg } from '../ui/dom.ts';
import { gameAsset } from './assets.ts';
import { covers, searchTerms, type Cover } from './discover.ts';
import { clearPath, type Point, type RoamDrop, type WalkGrid } from '../../../shared/game.ts';
import type { Flight, Outing } from './excursions.ts';
import type { Translate } from './navigationLanguage.ts';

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
  ['De Bruul', bruulGate.x, bruulGate.z, bruul.yaw],
  ['Sint-Jacobsplein', -674.08, 50.68, -0.145],
  ['Kruidtuin', -626, 222, 1.33],
  ['Vaartkom', landing.x, landing.z, landing.yaw],
  ['Stella Artois', breweryArrival.x, breweryArrival.z, breweryArrival.yaw, 'Brouwerij brewery visitors tour Aarschotsesteenweg 20'],
  ['OPEK', 24, -869, 1.48],
  ['Groot Begijnhof', -258.7, 899.32, 0.09],
  ['Herbert Hooverplein', hooverView.x, hooverView.z, hooverView.yaw, 'Speelfontein fountain'],
  ['Hogeschoolplein', 64.87, 264.28, -1.32],
  ['Universiteitshal', hallView.x, hallView.z, lakenhal.yaw, 'University Hall Lakenhal Naamsestraat 22'],
  ['Naamsestraat', -1.6, 335.5, -2.83],
  ['Sint-Michielskerk', churchArrival.x, churchArrival.z, churchArrival.yaw],
  ['Arenbergkasteel', castleArrival.x, castleArrival.z, castleArrival.yaw],
  [
    'Abdij van Park',
    abbeyView.x,
    abbeyView.z,
    abbeyView.yaw,
    'Park Abbey Parkabdij PARCUM Norbertijnerweg vijvers ponds',
    { file: 'parkabdij.webp', caption: 'Norbertijnerweg · Heverlee' },
  ],
  ['Den Dreef', stadiumGate.x, stadiumGate.z, stadiumGate.yaw],
  ['Station Heverlee', heverleeDoor.x, heverleeDoor.z, heverleeDoor.yaw],
  ['Kessel-Lo', marketEntrance.x, marketEntrance.z, marketEntrance.yaw],
  [
    'Sportkot',
    -702.5,
    1310.2,
    -1.32,
    'Sportcampus atletiek atletiekpiste athletics running track Finse piste',
    { file: 'sportkot.webp', caption: 'Arenberg · Heverlee' },
  ],
  [
    'Gaston Roelants',
    2206.6,
    -474.4,
    2.77,
    'DCLA Daring Club Leuven Atletiek atletiekpiste athletics running track Sportpleinpad Diestsesteenweg',
    { file: 'roelants.webp', caption: 'Atletiekarena · Kessel-Lo' },
  ],
  [
    'Road motorcycle',
    garageVisit(0).x,
    garageVisit(0).z,
    garageVisit(0).yaw,
    'motorbike race sport motorfiets Bondgenotenlaan Station',
    { file: 'motor-street.webp', caption: 'Bondgenotenlaan · Leuven' },
  ],
  [
    'MX dirt bike',
    garageVisit(1).x,
    garageVisit(1).z,
    garageVisit(1).yaw,
    'motocross off-road trails crossmotor Sportkot',
    { file: 'motor-mx.webp', caption: 'Sportkot · Heverlee' },
  ],
  [
    'Pole vault',
    runway.x,
    runway.z,
    runway.yaw,
    'Polsstokspringen Gaston Roelants athletics Kessel-Lo',
    { file: 'roelants.webp', caption: 'Atletiekarena · Kessel-Lo' },
  ],
  [
    'Spoed UZ Leuven', emergencyRoom.approach.x, emergencyRoom.approach.z, emergencyRoom.approach.yaw,
    'gasthuisberg ziekenhuis emergency room ER hospital spoedgevallen ambulance herestraat 49',
  ],
  [clinicStop.name, clinicStop.x, clinicStop.z, clinicStop.yaw, 'UZ Leuven bus stop halte platform line lijn 11'],
] as const;

export interface Marker extends Point {
  name: string;
  radius?: number;
  entrance?: { venue: Venue; approach: Point };
}

export function shopMarker(v: Venue): Marker {
  return { name: v.name, ...shopWorld(v, v.door, 0), entrance: { venue: v, approach: doorstep(v, 1.6) } };
}

export function mapMarker(nav: WalkGrid, pin: Point & { name: string }): Marker {
  const shop = venues.find((v) => v.name === pin.name && Math.hypot(pin.x - v.x, pin.z - v.z) < 20);
  if (shop) return shopMarker(shop);
  // The aerial picker reports the centre of a building, often behind walls.
  const landmark = landmarks.find(([name, x, z]) => name === pin.name && Math.hypot(pin.x - x, pin.z - z) < 75);
  const target = landmark ? { x: landmark[1], z: landmark[2] } : pin;
  const point = nav.positionOpen(target) ? target : nav.nearest(target);
  return { name: pin.name, x: point.x, z: point.z, radius: 5 };
}

// The street grid ends outside the façade. Come straight in from the
// pavement, then use the same narrow opening as a player walking inside.
export function guideDirections() {
  const directions = walkingDirections(clinicRoute);
  return (nav: WalkGrid, player: Point, target?: Marker): Directions | undefined => {
    if (!target?.entrance) return directions(nav, player, target);
    const { approach } = target.entrance;
    const dx = target.x - player.x,
      dz = target.z - player.z;
    const metres = Math.hypot(dx, dz);
    if (metres < 2.5) {
      const end = { x: player.x, z: player.z };
      shopWalk(nav, end, dx, dz);
      if (Math.hypot(end.x - target.x, end.z - target.z) < 0.001) return { path: [target], next: 0, metres };
    }
    const street = directions(nav, player, approach);
    if (!street) return;
    return {
      path: [...street.path, target],
      next: street.next,
      metres: street.metres + Math.hypot(approach.x - target.x, approach.z - target.z),
    };
  };
}

export function guide(
  go: (d: RoamDrop) => void,
  fly: (mode: Outing, challenge?: boolean) => void,
  busTour: () => void,
  sit?: () => void,
  cycle?: (fromStation: boolean) => void,
  dinner?: HTMLButtonElement,
  activities: [Cover, HTMLButtonElement, string?][] = [],
  launchBoat?: () => void,
  announce?: (message: string) => void,
  translate: Translate = (s) => s,
) {
  const card = h('dialog', { class: 'roam-guide', 'aria-label': 'Explore Leuven' });
  const close = h(
    'button',
    { class: 'guide-close', 'aria-label': 'Close', onclick: () => card.close('dismiss') },
    svg('M6 6l12 12M6 18L18 6'),
  );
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
  let marker: Marker | undefined;
  const clear = h('button', { class: 'roam-clear', hidden: true, onclick: () => setMarker() }, 'Clear marker');
  function setMarker(next?: typeof marker) {
    marker = next;
    clear.hidden = !marker;
    if (marker) {
      clear.textContent = 'Clear marker · ' + marker.name;
      announce?.('Destination · ' + marker.name);
    }
  }
  function arrive() {
    if (marker) announce?.('Arrived at ' + marker.name);
    setMarker();
  }
  function select(name: string, drop: RoamDrop, venue?: Venue, radius?: number) {
    card.close();
    if (choice.value === 'mark') setMarker(venue ? shopMarker(venue) : { name, x: drop.x, z: drop.z, radius });
    else {
      setMarker();
      go(drop);
      announce?.('Arrived at ' + name);
    }
    choice.value = 'jump';
  }
  const entries = landmarks.map(([name, x, z, yaw, aliases, preview]) => {
    const radius = name === clinicStop.name ? 1.75 : name === 'Spoed UZ Leuven' ? 2 : undefined;
    const button = h('button', { 'aria-label': name, onclick: () => select(name, { x, z, yaw }, undefined, radius) }, name);
    if (preview) {
      button.classList.add('place-preview');
      button.setAttribute('aria-description', preview.caption);
      button.replaceChildren(
        h('img', { loading: 'lazy', alt: '', src: gameAsset(preview.file), width: 384, height: 216 }),
        h('span', {}, name, h('small', {}, preview.caption)),
      );
    }
    stops.append(button);
    return { name, x, z, button, search: [name, aliases, preview?.caption].join(' ') };
  });
  // These squares already count as destinations. Offer the exact pickup
  // points in search without duplicating them in the visit tally.
  const pickups = garages.flatMap(({ square, motor }, i) => {
    if (!square) return [];
    const name = square + (motor === 'mx' ? ' · MX dirt bike' : ' · Road motorcycle');
    const button = h('button', { onclick: () => select(name, garageVisit(i), undefined, 1.8) }, name);
    stops.append(button);
    const kind = motor === 'mx' ? 'crossmotoren motocross' : 'wegmotoren';
    return [{ name, button, search: [name, kind, 'motorcycles motorbikes motorfietsen centrum centre center'].join(' ') }];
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
      { 'aria-label': v.name, onclick: () => select(v.name, doorstep(v), v) },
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
    announce?.('Stamp collected · ' + v.name + ' · ' + progress());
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
  function visit(x: number, z: number, nav: WalkGrid) {
    if (
      marker &&
      !marker.entrance &&
      Math.hypot(x - marker.x, z - marker.z) < (marker.radius ?? 15) &&
      clearPath(nav, { x, z }, marker)
    )
      arrive();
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
  const activity = (mode: Flight | 'basin', label: string) =>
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
  const bar = h('input', {
    type: 'search',
    placeholder: 'Search activities, places and shops',
    'aria-label': 'Search Leuven',
    enterKeyHint: 'search',
    autocomplete: 'off',
    spellcheck: false,
  });
  const reset = h(
    'button',
    {
      'aria-label': 'Clear search',
      hidden: true,
      onclick: () => {
        bar.value = '';
        filter();
        bar.focus();
      },
    },
    svg('M6 6l12 12M6 18L18 6'),
  );
  const search = h(
    'div',
    { class: 'guide-search' },
    svg('M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5'),
    bar,
    reset,
  );
  const title = h('h3', {}, 'Activities');
  const featured = h('div', { class: 'roam-flights' });
  const list = h('div', { class: 'guide-activities' });
  const panels: { button: HTMLButtonElement; terms: string }[] = [];
  function add(cover: Cover, button?: HTMLButtonElement, hero = false, terms: string = covers[cover]) {
    if (!button) return;
    const i = Object.keys(covers).indexOf(cover);
    button.style.setProperty('--shot-x', (i % 5) * 25 + '%');
    button.style.setProperty('--shot-y', Math.floor(i / 5) * 25 + '%');
    (hero ? featured : list).append(button);
    panels.push({ button, terms });
  }
  add('beiaard', activity('deck', 'Lookout'), true);
  add('soaring', activity('glide', 'Paraglide'), true);
  add('zipline', activity('zip', 'Zipline'), true);
  add('flight', race);
  add('vaartkom', activity('basin', 'Zipline over Vaartkom'));
  if (launchBoat)
    add(
      'vaartkom',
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
    );
  if (cycle) {
    add('cycling', localBike);
    add('martelarenplein', stationBike);
  }
  add('terrace', cafe);
  add('stadsbus', tour);
  add('margherita', dinner);
  for (const [cover, button, terms] of activities) add(cover, button, false, terms);
  const placesHead = h('h3', { class: 'places-heading' }, h('span', {}, 'Destinations'), choice);
  const empty = h('p', { class: 'guide-empty' }, 'No matches. Try a street name, “fiets” or “paraglide”.');
  const resultCount = h('small', { 'aria-live': 'polite' });
  const categories = ['All', 'Activities', 'Places', 'Shops'];
  let section = 'All',
    restoreOpen = false;
  const tabs = categories.map((label) =>
    h(
      'button',
      {
        onclick: () => {
          section = label;
          filter();
        },
      },
      label,
    ),
  );
  const results = h(
    'div',
    { class: 'guide-results' },
    clear,
    empty,
    title,
    featured,
    list,
    placesHead,
    shops,
    stops,
    h(
      'p',
      { class: 'guide-tip' },
      'Follow the gold line on foot. The dot points to your marker even when only a straight-line distance is available. In flight, hold Lift or ',
      h('kbd', {}, 'Space'),
      ' to climb.',
    ),
  );
  const toolbar = h(
    'div',
    { class: 'guide-tools' },
    h('header', {}, h('h2', {}, 'Explore Leuven'), tally, close),
    search,
    h('div', { class: 'guide-tabs', role: 'group', 'aria-label': 'Show results' }, ...tabs, resultCount),
  );
  card.append(toolbar, results);
  function filter() {
    const match = searchTerms(bar.value);
    const show = (category: string) => section === 'All' || section === category;
    const searching = !!bar.value.trim();
    reset.hidden = !bar.value;
    for (const [i, t] of tabs.entries()) t.setAttribute('aria-pressed', String(categories[i] === section));
    let n = 0,
      large = 0;
    for (const { terms, button } of panels) {
      const ok = show('Activities') && !button.hidden && match(button.textContent + ' ' + terms);
      button.classList.toggle('filtered', !ok);
      if (ok) {
        n++;
        if (button.parentElement === featured) large++;
      }
    }
    const planner = list.querySelector('.bus-planner');
    if (planner) planner.classList.toggle('filtered', tour.classList.contains('filtered'));
    title.hidden = !n;
    featured.hidden = !large;
    list.hidden = n === large;
    let locations = 0,
      stores = 0;
    for (const { search, button } of entries) {
      button.hidden = !show('Places') || !match(search);
      if (!button.hidden) locations++;
    }
    for (const { search, button } of pickups) {
      button.hidden = !searching || !show('Places') || !match(search);
      if (!button.hidden) locations++;
    }
    for (const { button, v } of trail) {
      button.hidden = !show('Shops') || !match([v.name, v.street, v.trade, v.item, 'winkel shop'].join(' '));
      if (!button.hidden) stores++;
    }
    shops.hidden = !stores;
    if (searching || section === 'Shops') {
      if (!restoreOpen && !shops.open) restoreOpen = true;
      shops.open = true;
    } else if (restoreOpen) {
      shops.open = false;
      restoreOpen = false;
    }
    placesHead.hidden = !locations && !stores;
    stops.hidden = !locations;
    const count = n + stores + locations;
    resultCount.textContent = searching || section !== 'All' ? translate(count + (count === 1 ? ' match' : ' matches')) : '';
    empty.hidden = !!count;
    results.scrollTop = 0;
  }
  bar.oninput = filter;
  function open() {
    section = 'All';
    // The automatic translator skips place names. These four buttons
    // also contain a vehicle label that can change between visits.
    for (const { button, name } of pickups) button.textContent = translate(name);
    bar.value = '';
    card.returnValue = '';
    card.style.setProperty('--guide-sheet', 'url("' + gameAsset('explore.webp') + '")');
    filter();
    card.showModal();
    results.scrollTop = 0;
    if (!matchMedia('(pointer:coarse)').matches) bar.focus({ preventScroll: true });
  }
  function key(e: KeyboardEvent) {
    if (e.target !== bar || e.isComposing) return;
    if (e.key === 'Escape' && bar.value) {
      e.preventDefault();
      bar.value = '';
      filter();
    } else if ((e.key === 'Enter' && bar.value.trim()) || e.key === 'ArrowDown') {
      // Ignore closed details (including the bus planner) and filtered rows.
      const first = Array.from(
        results.querySelectorAll<HTMLButtonElement>(
          '.roam-flights > button, .guide-activities > button, .roam-shops > button, .roam-places > button',
        ),
      ).find((item) => !item.disabled && item.getClientRects().length > 0);
      if (first) {
        e.preventDefault();
        if (e.key === 'Enter') first.click();
        else first.focus();
      }
    }
  }
  function nearby(x: number, z: number) {
    return entries.find((place) => Math.hypot(x - place.x, z - place.z) < 19)?.name;
  }
  return {
    card,
    results,
    open,
    key,
    localBike,
    refreshLabels() {
      refresh();
      refreshTrail();
      if (marker) clear.textContent = 'Clear marker · ' + marker.name;
    },
    visit,
    tour,
    setMarker,
    arrive,
    nearby,
    collect,
    stamped,
    progress,
    get marker() {
      return marker;
    },
  };
}
