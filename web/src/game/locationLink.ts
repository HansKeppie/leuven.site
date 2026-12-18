import { STREET_LIGHT_MODES, type RoamDrop, type StreetLightMode } from '../../../shared/game.ts';
import { h } from '../ui/dom.ts';

declare const __DEPLOYMENT_REVISION__: string | null;
type View = RoamDrop & { level?: 'upper' | 'lower'; pitch: number; shoulder: boolean; light: StreetLightMode; torch: boolean };

// Keep full precision at grid boundaries. Never forward the page's other
// query parameters, fragment, credentials or any local player state.
export function locationLink(base: string, view: View, revision: string) {
  const { x, z, yaw, pitch, shoulder, light, torch } = view;
  const url = new URL('/', new URL(base).origin);
  url.searchParams.set('roam', [x, z, yaw].join(','));
  if (view.level) url.searchParams.set('level', view.level);
  url.searchParams.set('light', light);
  url.searchParams.set('pitch', String(pitch));
  url.searchParams.set('camera', shoulder ? 'third' : 'first');
  if (!torch) url.searchParams.set('torch', 'off');
  url.searchParams.set('build', revision);
  return url.href;
}

export function linkedView(params: URLSearchParams) {
  const pitch = params.get('pitch')?.trim();
  const level = params.get('level');
  const bridge = level === 'upper' || level === 'lower' ? { level } as const : undefined;
  return {
    ...bridge,
    pitch: pitch && +pitch >= -1.29 && +pitch <= 1.34 ? +pitch : undefined,
    shoulder: params.get('camera') !== 'first',
    light: STREET_LIGHT_MODES.find((mode) => mode === params.get('light')) ?? 'day',
    torch: params.get('torch') !== 'off',
  };
}

export function copyLocation(options: HTMLDetailsElement, view: () => View) {
  const button = h('button', {}, 'Copy location');
  const status = h('small', { role: 'status' });
  const field = h('input', { readOnly: true, 'aria-label': 'Location link', hidden: true });
  const element = h('div', { class: 'copy-location', hidden: true }, button, status, field);
  options.addEventListener('toggle', () => {
    status.textContent = '';
    field.hidden = true;
  });
  button.onclick = async () => {
    // In a source archive without Git, use the built module's content hash.
    const revision = __DEPLOYMENT_REVISION__ ?? /\/roam-([\w-]+)\.js$/.exec(import.meta.url)?.[1] ?? 'local';
    const url = locationLink(location.origin, view(), revision);
    field.hidden = true;
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Location copied';
    } catch {
      status.textContent = 'Select and copy the link below.';
      field.value = url;
      field.hidden = false;
      field.focus();
      field.select();
      field.scrollLeft = 0;
    }
  };
  return element;
}
