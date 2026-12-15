import { landmarks } from './guide.ts';
import { fold, searchTerms } from './discover.ts';
import { h } from '../ui/dom.ts';
import type { BusRoute } from './routes.ts';
import type { Boarding } from './busTrip.ts';

// A short walk at the end of the ride. Use the same coordinates as the
// guide, with the player still on the pavement outside the bus.
const walks: Record<string, (typeof landmarks)[number][0]> = {
  Station: 'Martelarenplein',
  'J.Stasstraat': 'Bondgenotenlaan',
  'Rector De Somerplein': 'Grote Markt',
  'De Bruul': 'De Bruul',
  'Dirk Boutslaan': 'Mechelsestraat',
  'Sint-Michielskerk': 'Sint-Michielskerk',
  'Sint-Kwintenskerk': 'Groot Begijnhof',
  'Sint-Jacobsplein': 'Kruidtuin',
  'Heverlee Kasteel Arenberg': 'Arenbergkasteel',
  OPEK: 'Vaartkom',
};
export function walkFromStop(stop?: string) {
  if (!stop) return;
  const place = walks[stop.split(' perron ')[0]];
  return landmarks.find(([name]) => name === place);
}

// Match the actual playable calls. Signed destinations can lie beyond
// the edge of the city, and the first call has no earlier boarding stop.
export function arrivingBuses(routes: BusRoute[], query: string) {
  const match = searchTerms(query);
  const exact = fold(query).replaceAll(' ', '');
  if (!exact) return [];
  return routes
    .flatMap((route) =>
      route.stops.flatMap(([, name], arrival) => {
        if (!arrival || !match(name)) return [];
        return [{ route, arrival, name, exact: fold(name).replaceAll(' ', '') === exact }];
      }),
    )
    .sort((a, b) => Number(b.exact) - Number(a.exact));
}

export function boardingIndex(route: BusRoute, arrival = route.stops.length - 1) {
  const station = route.stops.findIndex(([, s], index) => index < arrival && s.startsWith('Station perron'));
  return station >= 0 ? station : arrival - 1;
}

// bus_routes.py clips each GTFS shape against a 4.9 km square on each
// side of the origin. A different place name on the sign alone is common
// even on complete routes, for example Leuven Engels Plein or the ring bus.
export function clippedEnd(route: BusRoute) {
  const edge = 4900;
  if (!route.points.at(-1)?.some((n) => Math.abs(n) === edge)) return;
  return route.stops.at(-1)?.[1];
}

export function busPlanner(
  board: (at: Boarding) => void,
  mark: (at: Boarding) => boolean,
  refresh: (...controls: HTMLElement[]) => void,
) {
  const search = h('input', {
    type: 'search',
    placeholder: 'Search by stop name',
    autocomplete: 'off',
    'aria-label': 'Destination stop',
    enterKeyHint: 'search',
    spellcheck: false,
  });
  const matches = h('div', { class: 'bus-matches', role: 'radiogroup', 'aria-label': 'Matching buses', hidden: true });
  const status = h('div', { class: 'bus-results', role: 'status' });
  const line = h('select', { 'aria-label': 'Line and direction' });
  const pickLine = h('label', {}, 'Line and direction', line);
  const stop = h('select', { 'aria-label': 'Boarding stop' });
  const itinerary = h('p');
  const end = h('div', { class: 'bus-end', hidden: true });
  const ride = h('button', { class: 'roam-bus' }, 'Board at this stop');
  const walk = h('button', { class: 'roam-bus' }, 'Walk to stop');
  const error = h('div', { role: 'status', class: 'bus-results' });
  const controls = h(
    'div',
    {},
    h('label', {}, 'Board at', stop),
    itinerary,
    end,
    h('div', { class: 'bus-actions' }, ride, walk),
    error,
  );
  const element = h(
    'details',
    { class: 'bus-planner', hidden: true },
    h('summary', {}, 'Choose a bus line and stop'),
    h('label', {}, 'Where are you going?', search),
    status,
    matches,
    pickLine,
    controls,
    h('small', {}, 'Simulated rides · De Lijn route data'),
  );
  function load(routes: BusRoute[]) {
    const route = () => routes[line.selectedIndex];
    let last = 0;
    function preview() {
      error.textContent = '';
      const calls = route().stops.slice(stop.selectedIndex + 1, last + 1);
      const short = calls.slice(0, 3).map(([, name]) => name);
      if (calls.length === 4) short.push(calls[3][1]);
      if (calls.length > 4) short.push('…', calls[calls.length - 1][1]);
      itinerary.textContent = short.join('  →  ');
    }
    function choose(bus: BusRoute, arrival = bus.stops.length - 1) {
      line.selectedIndex = routes.indexOf(bus);
      last = arrival;
      const terminus = clippedEnd(bus);
      end.hidden = !terminus;
      end.replaceChildren();
      if (terminus) {
        end.append(h('div', {}, 'Bus sign · ' + bus.destination), h('strong', {}, 'Last playable stop · ' + terminus));
        refresh(end);
      }
      stop.replaceChildren(...bus.stops.slice(0, arrival).map(([, name]) => h('option', {}, name)));
      stop.selectedIndex = boardingIndex(bus, arrival);
      preview();
    }
    function filter() {
      const filtering = !!search.value.trim();
      const results = filtering ? arrivingBuses(routes, search.value) : [];
      pickLine.hidden = filtering;
      matches.hidden = !results.length;
      ride.disabled = controls.hidden = filtering && !results.length;
      matches.replaceChildren();
      status.textContent = '';
      if (!filtering) {
        choose(route());
        return;
      }
      if (!results.length) {
        status.textContent = 'No buses to this stop. Try another name.';
        refresh(status);
        return;
      }
      status.textContent = results.length === 1 ? '1 journey' : results.length + ' journeys';
      refresh(status);
      for (const [i, { route: bus, arrival, name }] of results.entries()) {
        const option = h('input', {
          type: 'radio',
          name: 'bus-arrival',
          checked: i === 0,
          onchange: () => choose(bus, arrival),
        });
        matches.append(
          h(
            'label',
            {},
            option,
            h('span', {}, h('strong', {}, name), h('span', {}, bus.line + ' · ' + bus.destination)),
          ),
        );
      }
      choose(results[0].route, results[0].arrival);
    }
    line.replaceChildren(...routes.map(({ line, destination }) => h('option', {}, line + '  ·  ' + destination)));
    line.onchange = () => choose(route());
    search.oninput = filter;
    stop.onchange = preview;
    const selection = () => ({ route: route(), index: stop.selectedIndex });
    ride.onclick = () => board(selection());
    walk.onclick = () => {
      if (!mark(selection())) {
        error.textContent = 'No clear spot at this stop. Try a nearby one.';
        refresh(error);
      }
    };
    filter();
    element.hidden = false;
  }
  function key(e: KeyboardEvent) {
    if (e.target !== search || e.isComposing) return;
    if (e.key === 'Escape' && search.value) {
      e.preventDefault();
      search.value = '';
      search.dispatchEvent(new Event('input'));
    } else if ((e.key === 'ArrowDown' || e.key === 'Enter') && matches.childElementCount) {
      e.preventDefault();
      matches.querySelector<HTMLInputElement>('input:checked')?.focus();
    }
  }
  return { element, load, key, walk };
}
