import { clearPath, type Point, type WalkGrid } from '../../../shared/game.ts';
import { frontPoint, iceMonki } from '../../../shared/fittedFronts.ts';
import { h } from '../ui/dom.ts';
import type { Marker } from './guide.ts';
import type { Translate } from './navigationLanguage.ts';

// Let the delivery own arrival at these markers. Both ends require a
// clear pedestrian approach, including the final turn around the cone.
const station = { x: 1013, z: -142, radius: 0, name: 'Wafers delivered · Return to Station Leuven' };
const counter = {
  ...frontPoint(iceMonki, iceMonki.cone.u, iceMonki.cone.d + 1.25),
  radius: 0, name: 'Wafers for Ice Monki',
};
export const waferPickup = { x: station.x, z: station.z, yaw: -2.356 };

export class WaferDelivery {
  pin?: Marker;
  collect() { this.pin = counter; }
  cancel() { this.pin = undefined; }
  advance(nav: WalkGrid, person: Point, onFoot: boolean, marker?: Marker) {
    if (!this.pin) return;
    if (!onFoot || marker !== this.pin) {
      this.cancel();
      return 'cancelled';
    }
    const distance = Math.hypot(person.x - this.pin.x, person.z - this.pin.z);
    if (distance > (this.pin === counter ? 2 : 4) || !clearPath(nav, person, this.pin)) return;
    if (this.pin === counter) {
      this.pin = station;
      return 'delivered';
    }
    this.pin = undefined;
    return 'complete';
  }
}

export function waferMenu(t: Translate, open: () => void, begin: () => void, focus: () => void) {
  const run = new WaferDelivery();
  const visit = h('button', { class: 'roam-bus' }, 'Deliver wafers to Ice Monki');
  const title = h('h2', { id: 'wafer-title' });
  const note = h('p');
  const accept = h('button', { class: 'roam-action' });
  const close = h('button', { onclick: () => panel.close() });
  const panel = h('dialog', { class: 'circuit-menu', 'aria-labelledby': title.id, onclose: focus },
    title, note, h('footer', {}, accept, close));
  function show(complete: boolean) {
    open();
    title.textContent = t(complete ? 'Round trip complete' : 'Deliver wafers to Ice Monki');
    note.textContent = t(complete
      ? 'The wafers are at Ice Monki and you’re back at Leuven station.'
      : 'Pick up a parcel at Leuven station. Follow the gold line on foot to the ice cream cone and walk back. Taking a ride ends the delivery.');
    accept.textContent = t(complete ? 'Deliver again' : 'Pick up wafers');
    close.textContent = t(complete ? 'Back to street' : 'Cancel');
    panel.showModal();
  }
  visit.onclick = () => show(false);
  accept.onclick = () => {
    panel.close();
    run.collect();
    begin();
  };
  return { visit, panel, run, finish: () => show(true) };
}
