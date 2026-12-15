import { expect, it, vi } from 'vitest';
import { photoWalk, postcardProgress, riverProgress, riverWalk, viewpoint } from '../../../web/src/game/postcards.ts';

const old = 'leuven.postcards';
const current = 'leuven.postcards.v1';
const visited = '["Grote Markt", "Station Leuven"]';

it('resumes the Dijle in any order, even after a truncated record, without adding Begijnhof visits', () => {
  const key = 'leuven.dijle.v1';
  const store = browser({ [old]: '["Rechtestraat"]', [key]: '["banmolen","unknown","banmolen","klein' });
  const first = riverProgress(store);
  expect([...first.seen]).toEqual(['banmolen']);
  first.capture(riverWalk[1]);
  first.capture(riverWalk[1]);
  const next = riverProgress(store);
  expect(next.count()).toBe('2 / 3');
  expect(next.next()).toBe(riverWalk[0]);
  next.capture(riverWalk[0]);
  expect(riverProgress(store).next()).toBeUndefined();
  for (const point of riverWalk) expect(viewpoint(point)).toBeUndefined();
  expect(store.getItem(old)).toBe('["Rechtestraat"]');
  expect(store.getItem(current)).toBeNull();
});

it('keeps river stamps in memory when the browser denies storage', () => {
  const denied = () => { throw Error('Storage disabled'); };
  const river = riverProgress({ getItem: denied, setItem: denied });
  for (const site of riverWalk) river.capture(site);
  expect(river.count()).toBe('3 / 3');
});
function browser(entries: Record<string, string>) {
  const values = new Map(Object.entries({ 'leuven.visited': visited, ...entries }));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => { values.set(key, value); }),
  };
}

it('upgrades a name list and keeps both formats usable after rolling back and returning', () => {
  const store = browser({ [old]: '["Rechtestraat","Rechtestraat","unknown",null]' });
  expect([...postcardProgress(store).visits]).toEqual(['Rechtestraat']);
  expect(store.getItem(current)).toBe('["rechtestraat"]');
  store.setItem(old, '["Rechtestraat","Spaans Kwartier"]');
  const progress = postcardProgress(store);
  expect([...progress.visits]).toEqual(['Rechtestraat', 'Spaans Kwartier']);
  progress.visits.add('Sint-Jan-de-Doperkerk');
  progress.save();
  expect(store.getItem(current)).toBe('["rechtestraat","kerk","spaans-kwartier"]');
  expect(store.getItem(old)).toBe('["Rechtestraat","Sint-Jan-de-Doperkerk","Spaans Kwartier"]');
  expect(store.getItem('leuven.visited')).toBe(visited);
});

it.each([
  [old, '["Benedenstraat","Spaans Kwar', 'Benedenstraat'],
  [current, '["benedenstraat","spaans-', 'Benedenstraat'],
  [old, '["Benedenstraat",', 'Benedenstraat'],
  [old, '{"name":"Benedenstraat"', ''],
  [old, '["Benedenstra', ''],
  [current, '["other",true,3,null]', ''],
  [current, '"benedenstraat"', ''],
])('recovers complete known stops in %s from %s', (key, value, stop) => {
  const store = browser({ [key]: value });
  expect([...postcardProgress(store).visits]).toEqual(stop ? [stop] : []);
  expect(store.getItem(old)).toBe(stop ? '["Benedenstraat"]' : '[]');
  expect(store.getItem(current)).toBe(stop ? '["benedenstraat"]' : '[]');
  expect(store.getItem('leuven.visited')).toBe(visited);
  store.setItem.mockClear();
  postcardProgress(store);
  expect(store.setItem).not.toHaveBeenCalled();
});

it('repairs a broken copy from the other and leaves a new browser empty', () => {
  const store = browser({});
  expect(postcardProgress(store).visits.size).toBe(0);
  expect(store.setItem).not.toHaveBeenCalled();
  store.setItem(current, JSON.stringify(photoWalk.map((site) => site.id)));
  store.setItem(old, '[');
  expect(postcardProgress(store).visits.size).toBe(5);
  store.setItem(current, '[');
  expect(postcardProgress(store).visits.size).toBe(5);
  expect(store.getItem(old)).toBe(JSON.stringify(photoWalk.map((site) => site.name)));
  expect(store.getItem('leuven.visited')).toBe(visited);
});

it('continues in memory when storage access is denied or a write fails', () => {
  const denied = () => { throw Error('Storage disabled'); };
  for (const getItem of [denied, (key: string) => key === old ? '["Rechtestraat"]' : null]) {
    const progress = postcardProgress({ getItem, setItem: denied });
    progress.visits.add('Benedenstraat');
    progress.save();
    expect(progress.visits.has('Benedenstraat')).toBe(true);
    expect(progress.visits.has('Rechtestraat')).toBe(getItem !== denied);
  }
});
