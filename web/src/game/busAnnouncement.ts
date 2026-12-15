import type { BusTrip } from './busTrip.ts';

export function callText({ here, next }: Pick<BusTrip, 'here' | 'next'>) {
  const name = here ?? next ?? '';
  const label = !next ? 'EINDHALTE' : here ? 'HALTE' : 'VOLGENDE HALTE';
  const prefix = !next ? 'Terminus' : here ? 'At' : 'Next stop';
  return { name, label, spoken: prefix + ' ' + name };
}

// Balance the two lines by their rendered widths. Never split the name
// inside a word or squeeze its letters to fit the physical sign.
export function stopRows(name: string, measure: (text: string) => number) {
  const width = 676;
  if (measure(name) <= width) return { rows: [name], size: 64 };
  let best = [name];
  let span = measure(name);
  for (let i = 1; i < name.length - 1; i++) {
    if (name[i] !== ' ') continue;
    const pair = [name.slice(0, i), name.slice(i + 1)];
    const widest = Math.max(...pair.map(measure));
    if (widest < span) {
      best = pair;
      span = widest;
    }
  }
  return { rows: best, size: Math.min(53, Math.floor((64 * width) / span)) };
}
