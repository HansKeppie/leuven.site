import { h } from '../ui/dom.ts';

export function moveStick(syncInput: () => void) {
  const thumb = h('span', { class: 'stick-thumb' });
  const arrows = ['up', 'right', 'down', 'left'].map(direction =>
    h('span', { class: 'stick-direction ' + direction, 'aria-hidden': 'true' }));
  const element = h('div', { class: 'street-pad', role: 'group', 'aria-label': 'Movement stick. Push to the edge to sprint.' }, ...arrows, thumb);
  const state = { forward: 0, strafe: 0, sprint: false };
  let pointer: number | undefined;
  let cx = 0, cy = 0, radius = 1;

  function reset() {
    pointer = undefined;
    state.forward = state.strafe = 0;
    state.sprint = false;
    thumb.style.transform = '';
    element.classList.remove('sprinting');
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== pointer) return;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const distance = Math.hypot(dx, dy);
    const reach = Math.min(1, distance / radius);
    const amount = Math.max(0, (reach - 0.12) / 0.88);
    const ux = dx / (distance || 1), uy = dy / (distance || 1);
    state.forward = -uy * amount;
    state.strafe = ux * amount;
    state.sprint = reach >= 0.92;
    element.classList.toggle('sprinting', state.sprint);
    thumb.style.transform = `translate(${ux * reach * radius}px, ${uy * reach * radius}px)`;
  }
  element.onpointerdown = e => {
    if (pointer !== undefined || e.button !== 0) return;
    e.preventDefault();
    const rect = element.getBoundingClientRect();
    cx = rect.left + rect.width / 2;
    cy = rect.top + rect.height / 2;
    radius = Math.max(1, (element.clientWidth - thumb.offsetWidth) / 2);
    pointer = e.pointerId;
    element.setPointerCapture(pointer);
    move(e);
    syncInput();
  };
  element.onpointermove = move;
  element.onpointerup = element.onpointercancel = element.onlostpointercapture = e => {
    if (e.pointerId === pointer) {
      reset();
      syncInput();
    }
  };
  return { element, state, reset };
}
