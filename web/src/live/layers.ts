import { CITY } from '../../../shared/city.ts';
import type { CityEvent, Entity, EntityKind, EventKind } from '../../../shared/model.ts';

/** What can be switched on and off. Anything not listed here still exists in search and the feed. */
export interface Layer { id: string; name: string; group: 'Moving' | 'Sky' | 'Nature'; on: boolean; kinds?: EntityKind[]; events?: EventKind[]; icon: string; color: string; /** hide glyphs beyond this metres/pixel */ far: number; note?: string }
export const LAYERS: Layer[] = [
  { id: 'air', name: 'Aircraft', group: 'Moving', on: true, kinds: ['aircraft', 'helicopter'], icon: 'plane', color: '#7d9db5', far: 99 },
  { id: 'sea', name: 'Vessels', group: 'Moving', on: true, kinds: ['ferry', 'vessel'], icon: 'boat', color: '#2f86a6', far: 99 },
  { id: 'traffic', name: 'Ambient traffic', group: 'Moving', on: true, icon: 'car', color: '#8d8a86', far: 99, note: 'simulated' },
  { id: 'stations', name: 'Stations', group: 'Moving', on: true, kinds: ['station'], icon: 'T', color: '#3a3f45', far: 5.5 },
  { id: 'sky', name: 'Sky & satellites', group: 'Sky', on: true, events: ['astronomy', 'satellite-pass'], icon: 'star', color: '#8f86c9', far: 99 },
  { id: 'radar', name: 'Precipitation radar', group: 'Sky', on: false, icon: 'cloud', color: '#5b93c9', far: 99 },
  { id: 'wildlife', name: 'Wildlife sightings', group: 'Nature', on: false, kinds: ['wildlife'], events: ['wildlife'], icon: 'bird', color: '#5f8f4d', far: 12 },
  { id: 'air-sensors', name: 'Earthquakes', group: 'Nature', on: false, events: ['earthquake'], icon: 'sensor', color: '#5f9a9a', far: 24 },
  { id: 'infra', name: 'Satellites overhead', group: 'Sky', on: false, kinds: ['satellite'], icon: 'sensor', color: '#7a6fb0', far: 24 },
];
// a city may call a layer by its own name: city.json text.layers, by layer id
for (const l of LAYERS) { const n = CITY.text?.layers?.[l.id]; if (n) l.name = n; }
export const layerOfEntity = (e: Entity) => LAYERS.find(l => l.kinds?.includes(e.kind));
export const layerOfEvent = (e: CityEvent) => LAYERS.find(l => l.events?.includes(e.kind));
const KEY = 'lb.layers';
try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}'); for (const l of LAYERS) if (l.id in s) l.on = !!s[l.id]; } catch { /* private mode */ }
export const layer = (id: string) => LAYERS.find((l) => l.id === id)!;
export const saveLayers = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(LAYERS.map((l) => [l.id, l.on])))); } catch { /* ignore */ } };
