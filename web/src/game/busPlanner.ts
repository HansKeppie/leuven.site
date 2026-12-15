import { landmarks } from './guide.ts';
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

export function busPlanner(board: (at: Boarding) => void) {
  const line = h('select', { 'aria-label': 'Line and direction' });
  const stop = h('select', { 'aria-label': 'Boarding stop' });
  const itinerary = h('p');
  const ride = h('button', { class: 'roam-bus' }, 'Board at this stop');
  const element = h(
    'details',
    { class: 'bus-planner', hidden: true },
    h('summary', {}, 'Choose a bus line and stop'),
    h('label', {}, 'Line and direction', line),
    h('label', {}, 'Board at', stop),
    itinerary,
    ride,
    h('small', {}, 'Simulated rides · De Lijn route data'),
  );
  function load(routes: BusRoute[]) {
    const route = () => routes[line.selectedIndex];
    const index = () => stop.selectedIndex;
    function preview() {
      const calls = route().stops.slice(index() + 1);
      const short = calls.slice(0, 3).map(([, name]) => name);
      if (calls.length === 4) short.push(calls[3][1]);
      if (calls.length > 4) short.push('…', calls[calls.length - 1][1]);
      itinerary.textContent = short.join('  →  ');
    }
    function changeLine() {
      stop.replaceChildren(
        ...route()
          .stops.slice(0, -1)
          .map(([, name]) => h('option', {}, name)),
      );
      stop.selectedIndex = Math.max(
        0,
        route().stops.findIndex(([, s]) => s.startsWith('Station perron')),
      );
      preview();
    }
    line.replaceChildren(...routes.map(({ line, destination }) => h('option', {}, line + '  ·  ' + destination)));
    line.onchange = changeLine;
    stop.onchange = preview;
    ride.onclick = () => board({ route: route(), index: index() });
    changeLine();
    element.hidden = false;
  }
  return { element, load };
}
