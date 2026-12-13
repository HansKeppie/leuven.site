import { CITY } from '../../../shared/city.ts';
import type { CameraRig } from '../engine/camera.ts';
import type { Clock } from './clock.ts';
import { h, svg } from './dom.ts';

/** Use the same poses as Places and ambient mode. The arrows remain usable mid-flight. */
export function explorer(rig: CameraRig, clock: Clock, clear: () => void) {
  const stops = [['City centre', CITY.view.open], ...(CITY.places ?? [])] as const;
  const place = h('select', { 'aria-label': 'Fly to a landmark' },
    stops.map(([name], i) => h('option', { value: String(i) }, name)));
  const free = h('option', { disabled: true, hidden: true }, 'Explore Leuven');
  place.append(free);
  let current = 0;
  let target = { x: CITY.view.open.x, z: CITY.view.open.z };
  const syncPosition = () => {
    const moved = Math.hypot(rig.goal.x - target.x, rig.goal.z - target.z) > 24;
    const index = moved ? stops.length : current;
    if (place.selectedIndex !== index && document.activeElement !== place) place.selectedIndex = index;
  };
  const visit = (index: number) => {
    clear();
    place.selectedIndex = (index + stops.length) % stops.length;
    current = place.selectedIndex;
    const [, pose] = stops[current];
    target = { x: pose.x!, z: pose.z! };
    const distance = Math.hypot(pose.x! - rig.pose.x, pose.z! - rig.pose.z);
    const scale = Math.min(1.45, Math.max(1, innerHeight / innerWidth));
    rig.flyTo({ ...pose, dist: pose.dist! * scale }, 1.8 + Math.min(2, distance / 700));
  };
  place.onchange = () => visit(place.selectedIndex);
  const step = (direction: number, title: string) => h('button', {
    title, 'aria-label': title, onclick: () => visit(current + direction),
  }, svg(direction > 0 ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7', 17));
  const light = h('button', { class: 'sunlight', onclick: () => {
    if (clock.scenic) clock.setLight(null);
    else clock.summerLight();
  } }, svg('M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4'));
  const label = h('span');
  light.append(label);
  const sync = () => {
    label.textContent = clock.scenic ? 'Summer sun' : 'Local light';
    light.title = clock.scenic ? 'Follow local time and weather' : 'Show a sunny summer afternoon';
    light.setAttribute('aria-label', light.title);
    light.setAttribute('aria-pressed', String(clock.scenic));
  };
  clock.onChange.push(sync);
  sync();
  const nav = h('nav', { class: 'explorer', 'aria-label': 'Explore Leuven' },
    step(-1, 'Previous landmark'), place, step(1, 'Next landmark'), light);
  return { nav, syncPosition };
}
