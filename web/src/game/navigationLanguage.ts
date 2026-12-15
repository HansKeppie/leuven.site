import { h } from '../ui/dom.ts';
import dutch from './navigation.nl.json' with { type: 'json' };

const storageKey = 'leuven.language.v1';
export type Translate = (english: string) => string;

const prefixes: [string, string][] = [
  ['Walk to ', 'Loop naar '],
  ['Ride to ', 'Reis naar '],
  ['At ', 'Halte '],
  ['Next stop ', 'Volgende halte '],
  ['Terminus ', 'Eindhalte '],
  ['Arrived at ', 'Aangekomen bij '],
  ['Boarded train to ', 'Ingestapt op de trein naar '],
  ['Board bus ', 'Neem bus '],
  ['Board ', 'Ga aan boord van '],
  ['Platform ', 'Perron '],
  ['Enter ', 'Ga naar binnen bij '],
  ['Dine at ', 'Eet bij '],
  ['Order ', 'Bestel '],
  ['Hovering over ', 'Zweven boven '],
  ['To ', 'Naar '],
  ['Gate ', 'Poort '],
  ['Best ', 'Record '],
  ['Up to ', 'Tot '],
];

function part(text: string): string {
  if (Object.hasOwn(dutch, text)) return dutch[text as keyof typeof dutch];
  const key = text.match(/ (\([A-Z][a-z]*\))$/);
  if (key) return part(text.slice(0, -key[0].length)) + key[0];
  const check = text.startsWith('✓ ') ? '✓ ' : '';
  if (check) return check + part(text.slice(2));
  if (text.startsWith('Collect ') && text.length > 8) {
    const item = text[8].toUpperCase() + text.slice(9);
    return part(item) + ' meenemen';
  }
  for (const [prefix, label] of prefixes) {
    if (text.startsWith(prefix)) return label + text.slice(prefix.length);
  }
  return text
    .replace(
      /^Hold (.+) to climb or (.+) to land\. The double arrow on the map marks rising air\.$/,
      (_, up, down) =>
        'Hou ' +
        part(up) +
        ' ingedrukt om te stijgen of ' +
        part(down) +
        ' om te landen. De dubbele pijl op de kaart wijst naar thermiek.',
    )
    .replace(/^(\d+) of (\d+) visited$/, '$1 van $2 bezocht')
    .replace(/^(\d+) \/ (\d+) stamps$/, '$1 / $2 stempels')
    .replace(/^(\d+) match(es)?$/, (_, n) => (n === '1' ? '1 resultaat' : n + ' resultaten'))
    .replace(/^(\d+) journeys?$/, (_, n) => (n === '1' ? '1 rit' : n + ' ritten'))
    .replace(/^(\d+) m above ground$/, '$1 m boven de grond')
    .replace(/^(\d+) m limit$/, 'Limiet van $1 m')
    .replace(/^(\d+) m to go$/, 'Nog $1 m')
    .replace(/^(\d+(?:\.\d+)? k?m) on foot$/, '$1 te voet')
    .replace(/^(\d+(?:\.\d+)? k?m) straight line$/, '$1 in vogelvlucht')
    .replace(/^Walk with (.+)\. Hold Shift to run\.$/, 'Loop met $1. Hou Shift ingedrukt om te rennen.')
    .replace(/^Choose “(.*)” below\.$/, 'Kies hieronder ‘$1’.')
    .replace(/^Hold (.+) to lift$/, 'Hou $1 ingedrukt om te stijgen')
    .replace(
      /^(Interact|Secondary action|Jump, lift or brake|Camera) key$/,
      (_, action) => 'Toets voor ' + part(action).toLowerCase(),
    );
}

// Translate interface labels only. The caller supplies full names for
// streets, venues, stops and people, and keeps those names as save keys.
export function dutchNavigation(text: string): string {
  if (Object.hasOwn(dutch, text)) return dutch[text as keyof typeof dutch];
  return text.includes('·')
    ? text
        .split(/( +· +)/)
        .map((s, i) => (i % 2 ? s : part(s)))
        .join('')
    : part(text);
}

export function navigationLanguage(root: HTMLElement, reset: () => void) {
  const selector = h(
    'select',
    { 'aria-label': 'Language / Taal' },
    h('option', { value: 'en', lang: 'en' }, 'English'),
    h('option', { value: 'nl', lang: 'nl' }, 'Nederlands'),
  );
  try {
    if (localStorage.getItem(storageKey) === 'nl') selector.value = 'nl';
  } catch {
    /* Use English if storage is unavailable. */
  }
  root.lang = selector.value;
  const cache = new Map<string, string>();
  const text = (value: string) => {
    if (root.lang !== 'nl' || !value) return value;
    const saved = cache.get(value);
    if (saved !== undefined) return saved;
    // Speed and distance readouts change every frame. Bound the cache.
    if (cache.size >= 512) cache.clear();
    const result = dutchNavigation(value);
    cache.set(value, result);
    return result;
  };
  const originals = new WeakMap<Node, string>();
  // Only visit navigation controls on setup, language change and menu
  // opening. Dynamic street prompts are translated before they are drawn.
  function refresh(...controls: HTMLElement[]) {
    function translate(node: Node) {
      const current = node.nodeValue;
      if (!current) return;
      const english = originals.get(node) ?? current;
      if (current !== english && dutchNavigation(english) !== current) originals.delete(node);
      const source = originals.get(node) ?? current;
      const translated = text(source);
      if (translated === current) return;
      originals.set(node, source);
      node.nodeValue = translated;
    }
    for (const control of controls) {
      const walker = document.createTreeWalker(control, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode: (node) =>
          node instanceof Element &&
          node.matches(
            '.roam-places, .roam-shops > button > span:first-child, .bus-matches > label, .bus-planner option, kbd, [lang]',
          )
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT,
      });
      let node: Node | null = control;
      while (node) {
        if (node instanceof Element) {
          for (const key of ['aria-label', 'title', 'placeholder']) {
            const attr = node.getAttributeNode(key);
            if (attr) translate(attr);
          }
        } else translate(node);
        node = walker.nextNode();
      }
    }
  }
  selector.onchange = () => {
    reset();
    root.lang = selector.value;
    try {
      localStorage.setItem(storageKey, selector.value);
    } catch {
      /* Keep this language for the current visit. */
    }
  };
  return { selector, text, refresh };
}
