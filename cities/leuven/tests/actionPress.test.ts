import { expect, it } from 'vitest';
import { actionPress } from '../../../web/src/game/actionPress.ts';

function controls() {
  const button = Object.assign(new EventTarget(), { textContent: 'Get off (E)', hidden: false, disabled: false });
  const update = actionPress(button as unknown as HTMLButtonElement);
  function emit(type: string, id = 3) {
    const e = Object.assign(new Event(type, { cancelable: true }), {
      pointerId: id,
      pointerType: id === -1 ? '' : 'touch',
      detail: id === -1 ? 0 : 1,
    });
    return button.dispatchEvent(e);
  }
  return { button, update, emit };
}

it('cannot switch the same touch to a new platform, bus or occupant with an identical label', () => {
  const { update, emit } = controls();
  const bus = {},
    another = {};
  update(bus, 'Station');
  emit('pointerdown');
  update(bus, 'Sint-Michielskerk');
  expect(emit('click')).toBe(false);
  emit('pointerdown');
  update(another, 'Sint-Michielskerk');
  update(bus, 'Sint-Michielskerk');
  expect(emit('click')).toBe(false);
  emit('pointerdown');
  update(bus, 'Sint-Michielskerk');
  expect(emit('click')).toBe(true);
});

it('cancels a changed prompt, even if the shop action returns before the finger lifts', () => {
  const { button, update, emit } = controls();
  const shop = {};
  button.textContent = 'Enter Boekarest (E)';
  update(shop);
  emit('pointerdown');
  button.textContent = 'Back to street (E)';
  update(shop);
  button.textContent = 'Enter Boekarest (E)';
  update(shop);
  expect(emit('click')).toBe(false);
  emit('pointerdown');
  button.hidden = true;
  update(shop);
  button.hidden = false;
  expect(emit('click')).toBe(false);
});

it('handles cancellation and a different finger without suppressing a keyboard command', () => {
  const { emit } = controls();
  emit('pointerdown');
  emit('pointercancel');
  expect(emit('click')).toBe(false);
  emit('pointerdown');
  expect(emit('click', 4)).toBe(false);
  expect(emit('click', -1)).toBe(true);
});
