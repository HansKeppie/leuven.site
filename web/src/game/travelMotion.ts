import { h } from '../ui/dom.ts';

const key = 'leuven.motion.v1';

export function reduceTravelMotion(preference: string, system: boolean) {
  return preference === 'reduced' || (preference !== 'full' && system);
}

export function travelMotion() {
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const selector = h(
    'select',
    { 'aria-label': 'Travel motion' },
    h('option', { value: 'system' }, 'Motion · System'),
    h('option', { value: 'reduced' }, 'Reduced motion'),
    h('option', { value: 'full' }, 'Full motion'),
    h('option', { value: 'motor' }, 'Motorcycle blur'),
  );
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'full' || saved === 'reduced' || saved === 'motor') selector.value = saved;
  } catch {
    /* Follow the device preference. */
  }
  selector.onchange = () => {
    try {
      if (selector.value === 'system') localStorage.removeItem(key);
      else localStorage.setItem(key, selector.value);
    } catch {
      /* Keep the current selection until the player leaves free roam. */
    }
  };
  return {
    selector,
    get reduced() {
      return reduceTravelMotion(selector.value, system.matches);
    },
  };
}
