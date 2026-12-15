import { h } from '../ui/dom.ts';

const key = 'leuven.flightTips.v1';
let seen = false;

export function flightTips(look: HTMLElement, settings: HTMLDetailsElement, t = (s: string) => s) {
  try {
    seen ||= localStorage.getItem(key) === 'seen';
  } catch {
    // Keep the first-flight flag for this tab.
  }
  const touch = matchMedia('(pointer:coarse)').matches;
  const message = h('p');
  let active = false;
  let previous = false;
  const close = h(
    'button',
    {
      'aria-label': 'Dismiss flight tips',
      onclick: () => {
        active = false;
        element.hidden = true;
        look.focus();
      },
    },
    '×',
  );
  const element = h(
    'aside',
    { class: 'street-tips flight-tips', 'aria-label': 'Flight tips', hidden: true },
    h('div', { role: 'status', 'aria-atomic': 'true' }, h('strong', {}, 'Flying the paraglider'), message),
    close,
  );
  const replay = h(
    'button',
    {
      hidden: true,
      onclick: () => {
        settings.open = false;
        active = true;
        look.focus();
      },
    },
    'Replay flight tips',
  );
  function update(flying: boolean, liftKey: string, pad: boolean) {
    if (previous !== flying) {
      previous = flying;
      active = flying && !seen;
      replay.hidden = !flying;
    }
    const show = active && !settings.open;
    if (element.hidden === show) element.hidden = !show;
    if (!show) return;
    if (!seen) {
      seen = true;
      try {
        localStorage.setItem(key, 'seen');
      } catch {
        // Flying also works with browser storage blocked.
      }
    }
    const up = pad ? 'X' : touch ? 'Lift' : liftKey;
    const down = pad ? 'LB' : touch ? 'Descend' : 'Shift';
    const text = t('Hold ' + up + ' to climb or ' + down + ' to land. The double arrow on the map marks rising air.');
    if (message.textContent !== text) message.textContent = text;
  }
  return { element, replay, update };
}
