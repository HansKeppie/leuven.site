import { clearPath, type Point, type WalkGrid } from '../../../shared/game.ts';
import { frontPoint, iceMonki } from '../../../shared/fittedFronts.ts';
import { h, svg } from '../ui/dom.ts';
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
  private outward = 0;
  private inward = 0;

  collect() {
    this.cancel();
    this.pin = counter;
  }
  cancel() {
    this.pin = undefined;
    this.outward = this.inward = 0;
  }
  get receipt() {
    // Add the printed figures so the total always agrees to the metre.
    const outward = Math.round(this.outward), inward = Math.round(this.inward);
    return { outward, inward, total: outward + inward };
  }
  advance(nav: WalkGrid, person: Point, onFoot: boolean, marker?: Marker, walked = 0) {
    if (!this.pin) return;
    if (!onFoot || marker !== this.pin) {
      this.cancel();
      return 'cancelled';
    }
    // Use the step after collision resolution, including any detour.
    if (this.pin === counter) this.outward += walked;
    else this.inward += walked;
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
  const receipt = h('section', { class: 'wafer-receipt', hidden: true });
  const cone = svg('M5 10a7 7 0 0 1 14 0M4 10h16v3H4ZM6 13l6 10 6-10M9 13l5 6m1-6-5 6M9 7q1-2 3-2', 34);
  function ticket() {
    const { outward, inward, total } = run.receipt;
    const line = (name: string, value: number) => h('div', {}, h('dt', {}, t(name)), h('dd', {}, value + ' m'));
    receipt.replaceChildren(
      h('header', {}, cone, t('Delivery receipt')),
      h('dl', {}, line('To Ice Monki', outward), line('Back to the station', inward), line('Total on foot', total)),
    );
  }
  const accept = h('button', { class: 'roam-action' });
  const close = h('button', { onclick: () => panel.close() });
  const panel = h('dialog', { class: 'circuit-menu', 'aria-labelledby': title.id, onclose: focus },
    title, note, receipt, h('footer', {}, accept, close));
  function show(complete: boolean) {
    open();
    receipt.hidden = !complete;
    if (complete) ticket();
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
