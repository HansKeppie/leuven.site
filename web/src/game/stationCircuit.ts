import { clearPath, type Explorer, type GameInput, type Point, type WalkGrid } from '../../../shared/game.ts';
import { h } from '../ui/dom.ts';

// Keep both directions on the broad apron around the Martelarenmonument.
// The finish is in front of the clock, clear of the train hall entrance.
const station = { x: 1047, z: -165, name: 'Return to Station Leuven' };
const checks = [
  { x: 1040, z: -128, name: 'South wing' },
  { x: 990, z: -152, name: 'Bondgenotenlaan' },
  { x: 1020, z: -190, name: 'De Lijn' },
];
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a: Point, b: Point) => Math.atan2(a.x - b.x, a.z - b.z);

export class StationCircuit {
  readonly path;
  readonly start;
  private index = 0;
  private stuck = 0;
  private seconds = 0;
  assist = false;
  constructor(clockwise: boolean, readonly timed: boolean) {
    this.path = [...(clockwise ? checks : [...checks].reverse()), station];
    this.start = { ...station, yaw: bearing(station, this.path[0]) };
  }
  get pin() {
    return this.path[this.index];
  }
  get finished() {
    return this.index === this.path.length;
  }
  get status() {
    const status = this.finished ? 'Circuit complete' : 'Cycling circuit';
    const time = Math.floor(this.seconds);
    const timer = this.timed ? ' · ' + Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0') : '';
    return status + ' · ' + Math.min(this.index, 3) + ' / 3' + timer;
  }
  route(nav: WalkGrid, p: Point) {
    if (!this.pin || !clearPath(nav, p, this.pin)) return;
    return { path: [this.pin], next: 0, metres: distance(p, this.pin) };
  }
  // Steering assistance sends ordinary pedal and handlebar inputs. A rider
  // can always brake, steer or take over. Don't aim through an obstruction
  // if the rider has left the marked loop.
  guide(nav: WalkGrid, p: Explorer, input: GameInput, yaw: number, dt: number) {
    if (!this.assist || !this.pin || dt <= 0) return;
    this.stuck = p.velocity < .07 ? this.stuck + dt : 0;
    if (input.forward || input.strafe || Math.abs(input.yaw - yaw) > .001 ||
        this.stuck > .8 || !this.route(nav, p)) {
      this.assist = false;
      this.stuck = 0;
      return;
    }
    input.yaw = bearing(p, this.pin);
    const delta = input.yaw - yaw;
    const angle = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
    const speed = Math.min(5.4, 1 + .42 * distance(p, this.pin), 5.4 - Math.min(4, angle * 3));
    input.forward = p.velocity > speed + .38 ? -.55 : (speed + .62) / 6.7;
  }
  advance(nav: WalkGrid, p: Explorer, dt: number) {
    if (this.finished || dt <= 0) return false;
    if (this.timed && (this.seconds || p.velocity > .02)) this.seconds += dt;
    if (distance(p, this.pin) > 3.8 || !clearPath(nav, p, this.pin)) return false;
    this.index++;
    if (this.finished && this.assist) {
      p.velocity = 0;
      this.assist = false;
    }
    return true;
  }
}

export function circuitMenu(open: () => void, begin: (ride: StationCircuit) => void, close: () => void) {
  const timer = h('input', { type: 'checkbox' });
  const title = 'Cycling circuit · Station Leuven';
  const visit = h('button', { class: 'roam-bus' }, title);
  const direction = (clockwise: boolean) => h('button', {
    class: 'roam-action',
    onclick() {
      panel.close();
      begin(new StationCircuit(clockwise, timer.checked));
    },
  }, clockwise ? 'Clockwise' : 'Counterclockwise');
  const panel = h('dialog', { class: 'circuit-menu', 'aria-label': title, onclose: close },
    h('h2', {}, 'Martelarenplein'),
    h('p', {}, 'Ride past three checkpoints and return to the station. Steer yourself or choose Follow route.'),
    h('label', {}, timer, 'Show stopwatch'),
    h('footer', {}, direction(true), direction(false), h('button', { onclick: () => panel.close() }, 'Cancel')));
  visit.onclick = () => {
    open();
    timer.checked = false;
    panel.showModal();
  };
  const badge = h('div', { class: 'circuit-gate', hidden: true, 'aria-hidden': 'true' });
  return { visit, panel, badge };
}
