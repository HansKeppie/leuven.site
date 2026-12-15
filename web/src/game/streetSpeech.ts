import { h } from '../ui/dom.ts';

// Keep speech outside the changing distance, speed and control labels. The
// transit message includes the boarding stop until the next call changes.
export function streetSpeech() {
  const transit = h('div', { class: 'bus-announcement', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const service = h('div', { role: 'status', 'aria-live': 'polite' });
  const event = h('div', { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  let previous = '';
  function call(message: string, boarded = false) {
    if (!boarded && previous === message) return;
    previous = message;
    transit.textContent = (boarded ? 'Boarded · ' : '') + message + (boarded ? ' · Simulated bus' : '');
  }
  return {
    element: h('div', { class: 'street-speech' }, transit, event, service),
    service,
    announce(message: string) {
      event.textContent = message;
    },
    call,
  };
}
