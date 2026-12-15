import { summerTerraces } from './engine/terraces.ts';
import './style.css';
import * as THREE from 'three';
import { Engine, SoftwareOnly } from './engine/engine.ts';
import { isPhone } from './engine/device.ts';
import { U } from './engine/env.ts';
import { applySky, phenology } from './engine/sky.ts';
import { Weather } from './engine/weather.ts';
import { Live } from './live/store.ts';
import { AmbientTraffic } from './live/ambientTraffic.ts';
import { Fleet } from './live/fleet.ts';
import { World } from './live/world.ts';
import { layer, layerOfEntity } from './live/layers.ts';
import { App, VIEWS, type Poi } from './ui/app.ts';
import { Clock } from './ui/clock.ts';
import { bindMapGestures } from './ui/mapGestures.ts';
import { graphicsRecovery } from './ui/graphicsRecovery.ts';
import { Labels, type Place } from './ui/labels.ts';
import { toX, toZ } from '../../shared/geo.ts';
import { h, hourIn } from './ui/dom.ts';
import { CITY } from '../../shared/city.ts';
import type { RoamDrop } from '../../shared/game.ts';
import { directWalk, preloadWalkingGrid } from './game/directWalk.ts';
declare const __DEPLOYMENT_REVISION__: string | null;
const SQUARES = CITY.labels?.squares ? new RegExp(CITY.labels.squares) : null;

const boot = document.querySelector('.boot') as HTMLElement, ink = boot.querySelector('.ink') as SVGPathElement;
const bootStatus = boot.querySelector('[data-boot-status]')!;
const prog = (s: string, k: number) => { bootStatus.textContent = s; ink.style.strokeDashoffset = String(1 - Math.min(1, k)); };
prog('Laying out the streets', 0.06);
/** Shown when the city cannot run here: the film, and a way to try anyway. */
function fallback(why: string, retry?: string) {
  const f = h('div', { class: 'fall' }, h('video', { src: '/media/preview.mp4', poster: '/media/poster.jpg', autoplay: true, muted: true, loop: true, playsInline: true }), h('div', {}, h('h1', {}, CITY.title), CITY.subtitle ? h('p', { class: 'subtitle' }, CITY.subtitle) : null, h('p', {}, why), retry ? h('button', { onclick: () => { try { sessionStorage.setItem('lb.force', '1'); sessionStorage.removeItem('lb.lost'); } catch { /* ignore */ } location.reload(); } }, retry) : null));
  f.querySelector('video')!.muted = true; document.body.append(f); boot.remove(); (window as any).lb = { fallback: why };
}
const sess = (k: string) => { try { return sessionStorage.getItem('lb.' + k); } catch { return null; } };
const pref = (k: string, d: any) => { try { return JSON.parse(localStorage.getItem('lb.' + k) ?? 'null') ?? d; } catch { return d; } };
const canvas = document.getElementById('city') as HTMLCanvasElement;
await startCity();
async function startCity() {
const losses = Number(sess('lost')) || 0;
if (losses >= 2) return fallback('The graphics stopped twice. Restart the city when you are ready to try again.', 'Restart city');
let en: Engine;
try { en = new Engine(canvas, !!sess('force')); } catch (e) {
  if (e instanceof SoftwareOnly) return fallback('This browser is drawing without a graphics card, so the live city would crawl. Here is a short film of it.', 'Try it anyway');
  return fallback('The live city needs WebGL 2, which this browser does not offer. Here is a short film of it.');
}
graphicsRecovery(en, losses);
en.setQuality(sess('lost') ? 'mini' : pref('quality', 'auto')); en.post.dof = pref('dof', true) ? 1 : 0; U.uPlain.value = pref('plain', false) ? 1 : 0;
// first view: the city's own choice, with a wider one for a phone if it gives one
const OPENING = isPhone() ? CITY.view.openPhone ?? CITY.view.open : CITY.view.open, OPEN_FROM = { dist: OPENING.dist * 1.22, az: OPENING.az - 16, tilt: OPENING.tilt + 5 };
// shareable camera in the URL hash
const hash = /^#([-\d.]+),([-\d.]+),([\d.]+),([-\d.]+),([\d.]+)/.exec(location.hash); en.rig.snap(hash ? { x: +hash[1], z: +hash[2], dist: +hash[3], az: +hash[4], tilt: +hash[5] } : { ...OPENING, ...OPEN_FROM });
try { await en.city.init((s) => prog(s === 'terrain' ? 'Raising the land' : s, 0.3)); } catch (e) { prog('The city files could not be loaded. Retrying shortly.', 0.06); setTimeout(() => location.reload(), 12000); throw e; }
const landing = CITY.streetGame ? directWalk(location.search) : undefined;
if (landing) {
  en.city.prepareGround(landing.x, landing.z);
  preloadWalkingGrid(en.city.version);
}
prog('Finding everyone', 0.5);
if (CITY.id === 'leuven') summerTerraces(en);
const traffic = new AmbientTraffic(en);
const live = new Live(), fleet = new Fleet(en), world = new World(en, live, fleet), weather = new Weather(en), labels = new Labels(en), clock = new Clock(live, fleet, world); if (CITY.id === 'leuven') clock.summerLight();
world.time = () => clock.now();
document.body.insertBefore(labels.el, document.getElementById('ui')); labels.on = pref('labels', true);
// radar drape
const radar = () => { const on = layer('radar').on, r: any = live.get('radar'), m = weather.radar, u = r?.url, b = r?.bounds; m.visible = false; if (!on || !u || !b || u.includes('{')) return; const [w, s, e, n] = Array.isArray(b) ? b : [b.west, b.south, b.east, b.north]; new THREE.TextureLoader().load('/api/img?u=' + encodeURIComponent(u), (t) => { (m.material as THREE.ShaderMaterial).uniforms.t.value?.dispose?.(); (m.material as THREE.ShaderMaterial).uniforms.t.value = t; const x0 = toX(w), x1 = toX(e), z0 = toZ(n), z1 = toZ(s); m.position.set((x0 + x1) / 2, 900, (z0 + z1) / 2); m.scale.set(x1 - x0, 1, z1 - z0); m.visible = layer('radar').on; }); };
// neighbourhood outline
const hoodLine = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe9c98c, transparent: true, opacity: 0.9, depthTest: false })); hoodLine.renderOrder = 46; hoodLine.frustumCulled = false; hoodLine.visible = false; en.scene.add(hoodLine);
const drawHood = (r: [number, number][] | null) => { hoodLine.visible = !!r; if (!r) return; const P: number[] = []; for (let i = 0; i + 1 < r.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]) / 40)); for (let k = 0; k < n; k++) for (const f of [k / n, (k + 1) / n]) { const x = r[i][0] + (r[i + 1][0] - r[i][0]) * f, z = -(r[i][1] + (r[i + 1][1] - r[i][1]) * f); P.push(x, en.city.height(x, z) + 3, z); } } hoodLine.geometry.dispose(); hoodLine.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); };
const app = new App(en, live, fleet, world, clock, { radar, drawHood, plain: (v) => (U.uPlain.value = v ? 1 : 0) }); app.hoods = en.city.meta.hoods; app.labelsOn = () => labels.on; app.setLabels = (v) => { labels.on = v; try { localStorage.setItem('lb.labels', JSON.stringify(v)); } catch { /* ignore */ } };
fetch('/api/sources', { priority: 'low' }).then((r) => r.json()).then((l) => app.setNames(l)).catch(() => {});
fetch('/city/places.json?v=' + en.city.version, { priority: 'low' }).then((r) => r.json()).then((d) => {
  const L: Place[] = [], K: Record<string, string> = { museum: 'Museum', attraction: 'Attraction', theatre: 'Theater', library: 'Library', university: 'University', college: 'College', hospital: 'Hospital', stadium: 'Stadium', park: 'Park', station: 'Station', lighthouse: 'Lighthouse', peak: 'Hill', bay: 'Water', monument: 'Monument', memorial: 'Memorial', fort: 'Fort', aerodrome: 'Airport', terminal: 'Airport terminal', place_of_worship: 'Place of worship', hotel: 'Hotel', artwork: 'Public art', townhall: 'City or town hall', courthouse: 'Courthouse' };
  app.poi = d.poi.map((p: any): Poi => ({ n: p.n, k: K[p.k.split('=')[1]] ?? p.k.split('=')[1].replace(/_/g, ' ').replace(/^./, (c: string) => c.toUpperCase()), x: p.x, z: -p.y, w: p.w })); for (const p of d.places) app.poi.push({ n: p.n, k: p.k[0].toUpperCase() + p.k.slice(1), x: p.x, z: -p.y, w: p.k === 'city' || p.k === 'town' ? 2 : 1 }); app.streets = d.streets.map((s: any) => [s[0], s[1], -s[2]]);
  for (const q of en.city.meta.hoods) L.push({ n: q.n, x: q.x, z: -q.y, rank: 20 - Math.min(9, q.a / 1.2e6), cls: 'hood', lo: 0.9, hi: 13, pad: 20 });
  const names = new Set(en.city.meta.hoods.map((q) => q.n)); for (const p of d.places) { if (p.n === CITY.name) L.push({ n: CITY.name, x: p.x, z: -p.y, rank: 0, cls: 'city', lo: 13, hi: 400 }); else if (p.k === 'city' || p.k === 'town') L.push({ n: p.n, x: p.x, z: -p.y, rank: p.k === 'city' ? 4 : 8, cls: p.k === 'city' ? 'city' : 'town', lo: 3, hi: p.k === 'city' ? 90 : 46 }); else if (p.k === 'island' || p.k === 'islet') L.push({ n: p.n, x: p.x, z: -p.y, rank: 26, cls: 'isl', lo: 0.6, hi: 11 }); else if (!names.has(p.n) && (p.k !== 'square' || SQUARES?.test(p.n)) && ['suburb', 'neighbourhood', 'village', 'quarter', 'square'].includes(p.k)) L.push({ n: p.n, x: p.x, z: -p.y, rank: p.k === 'suburb' ? 24 : 34, cls: 'sub', lo: 0.6, hi: p.k === 'suburb' ? 9 : 4.2 }); }
  for (const [n, x, z, hi] of CITY.labels?.water ?? []) L.push({ n, x, z, rank: 12, cls: 'water', lo: 0.8, hi });
  for (const [n, x, z, hi] of CITY.labels?.landmarks ?? []) L.push({ n, x, z, rank: 15, cls: CITY.id === 'leuven' ? 'landmark' : 'mark', lo: 0, hi,
    pad: CITY.id !== 'leuven' ? 14 : n === 'Sint-Pieterskerk' ? 51 : n === 'Stadhuis' ? 47 : 18 });
  const top = d.poi.filter((p: any) => p.w && /museum|attraction|stadium|university|library|monument|lighthouse|theatre|park|fort|ship|castle|terminal|zoo|aquarium|college/.test(p.k)).sort((a: any, b: any) => b.a - a.a); const seen = new Set<string>(CITY.labels?.landmarks?.map(([n]) => n)); let i = 0; for (const p of top) { if (seen.has(p.n) || p.n.length > 34) continue; seen.add(p.n); L.push({ n: p.n, x: p.x, z: -p.y, rank: 40 + i++ * 0.01, cls: 'mark', lo: 0, hi: p.a > 60000 ? 4 : p.a > 6000 ? 2.2 : 1.1, pad: 14 }); if (i > 1400) break; }
  for (const s of d.streets) if (s[0].length < 26) L.push({ n: s[0], x: s[1], z: -s[2], rank: 70, cls: 'st', lo: 0, hi: 0.75 }); labels.set(L);
}).catch(() => {});
live.onEntity.push((e) => { if (clock.isLive) fleet.set(e); }); live.onDrop.push((id) => { if (clock.isLive) fleet.drop(id); }); live.onEnv.push((k) => { if (k === 'radar') radar(); });
fleet.show = (t) => { const l = layerOfEntity(t.e); return !l || l.on || t.e.id === fleet.selected; };
live.start(); void fleet.load().catch(() => {});

// -------------------------------------------------------------- the world follows the data
const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; const cur = { snow: 0, wet: 0, cloud: 0.3, precip: 0, snowf: 0, vis: 16000 };
const PREV: Record<string, any> = { snow: { wx: 'snow', snowMmH: 3, precipMmH: 2, cloud: 0.72, visibilityM: 11000, snowDepthM: 0.15, tempC: -3, windMps: 5 }, rain: { wx: 'rain', precipMmH: 5, rainMmH: 5, cloud: 1, visibilityM: 8000, tempC: 11, windMps: 7 }, fog: { wx: 'fog', visibilityM: 700, cloud: 1, tempC: 8, windMps: 1 }, spring: { cloud: 0.25 }, summer: { cloud: 0.2 }, autumn: { cloud: 0.2 } };
let typical = 0.5; const TRAFFIC = [0.10, 0.06, 0.05, 0.05, 0.08, 0.2, 0.46, 0.78, 0.84, 0.66, 0.58, 0.6, 0.64, 0.64, 0.7, 0.8, 0.9, 0.92, 0.76, 0.58, 0.46, 0.38, 0.28, 0.18];
en.streetWeather = () => {
  const health = live.health.get('weather-now')?.state;
  const unavailable = clock.isLive && (!live.connected || (health && health !== 'ok'));
  return { ...(unavailable ? {} : clock.weather()), ...(clock.preview ? PREV[clock.preview] : {}) };
};
let skyT = 0; function sky(dt: number) {
  const w: any = clock.scenic ? { cloud: .12, visibilityM: 32000, windMps: 2 } : { ...(clock.weather() ?? {}), ...(clock.preview ? PREV[clock.preview] : {}) }, f: any = clock.env('forecast'), t = clock.lightTime(), k = 1 - Math.exp(-dt * 1.2); const ph = phenology(t), recent = clock.scenic ? 0 : (f?.historyDays ?? []).slice(-5).reduce((s: number, d: any) => s + (d.snowMm ?? d.snow ?? 0), 0); const depth = w.snowDepthM ?? 0, snowing = (w.snowMmH ?? 0) > 0 || w.wx === 'snow'; let snow = clock.preview && clock.preview !== 'snow' ? 0 : Math.max(S(0.0, 0.07, depth), snowing && (w.tempC ?? 5) < 1 ? 0.35 : 0, depth > 0 ? Math.min(0.5, recent / 80) : 0); const pr = w.precipMmH ?? 0, wet = snowing ? 0.25 : Math.min(1, pr > 0 ? 0.55 + pr * 0.15 : w.wx === 'rain' || w.wx === 'thunder' ? 0.5 : 0);
  cur.snow += (snow - cur.snow) * k; cur.wet += (wet - cur.wet) * (wet > cur.wet ? k : k * 0.15); cur.cloud += ((w.cloud ?? 0.3) - cur.cloud) * k; cur.vis += ((w.visibilityM ?? 16000) - cur.vis) * k; const season = clock.preview === 'spring' ? { leaf: 0.7, autumn: 0, spring: 1, grass: 0.9 } : clock.preview === 'summer' ? { leaf: 1, autumn: 0, spring: 0, grass: 1 } : clock.preview === 'autumn' ? { leaf: 0.95, autumn: 1, spring: 0, grass: 0.8 } : clock.preview === 'snow' ? { leaf: 0, autumn: 1, spring: 0, grass: 0.2 } : ph;
  const s = applySky(t, { ...w, cloud: cur.cloud, visibilityM: cur.vis }, { ...season, snow: cur.snow, wet: cur.wet }); en.night = s.night; en.soft = 1 - S(-1, 9, s.alt); en.exposure = (clock.scenic ? 1.41 : 1.16) + 0.55 * (1 - S(2, 30, s.alt)) + 0.2 * S(0, -10, s.alt) + 0.3 * S(-6, 1, s.alt) * (1 - S(6, 18, s.alt)); U.uHour.value = hourIn(t); weather.rain = snowing ? 0 : Math.min(1, pr > 0 ? 0.25 + pr * 0.11 : w.wx === 'rain' || w.wx === 'thunder' ? 0.22 : 0); weather.snow = snowing ? Math.min(1, 0.25 + (w.snowMmH ?? 0.5) * 0.2) : 0; const lt: any = clock.env('lightning'); weather.lightning = clock.scenic || clock.preview ? 0 : w.wx === 'thunder' || lt?.active ? 1 : 0; const tide: any = clock.env('tide'); U.uTide.value += ((tide?.levelMsl ?? 0) - U.uTide.value) * k; const sea: any = clock.env('sea'); if (sea?.waveM != null && !clock.preview) U.uWave.value = Math.min(1, U.uWave.value * 0.5 + sea.waveM * 0.2);
  // representative traffic volume: typical curve by hour, pulled toward observed road speeds when a feed provides them
  const hr = hourIn(clock.now()), i = Math.floor(hr), base = TRAFFIC[i % 24] + (TRAFFIC[(i + 1) % 24] - TRAFFIC[i % 24]) * (hr - i), dow = new Date(clock.now()).getDay(); typical += (base * (dow === 0 || dow === 6 ? 0.78 : 1) - typical) * k; let obs = 0, n = 0; for (const e of live.entities.values()) if (e.kind === 'roadsegment' && typeof e.props.ratio === 'number') { obs += e.props.ratio as number; n++; } U.uTraffic.value = n > 5 ? typical * 0.5 + (1.15 - obs / n) * 0.6 : typical; U.uTrafficOn.value = layer('traffic').on ? 1 : 0; U.uXray.value += (fleet.xray - U.uXray.value) * (1 - Math.exp(-dt * 4)); weather.update(dt, w);
}
en.onFrame.push((dt, now) => { clock.tick(dt); sky(dt); traffic.update(dt); fleet.update(now, dt, live.skew); world.update(dt); labels.update(); app.tick(now); if ((en.city.loadedOnce || (now > 6500 && en.city.stats().tiles >= 45)) && !boot.classList.contains('out')) openUp(CITY.id === 'leuven' ? 3.8 : 7); else if (!boot.classList.contains('out')) prog(live.connected ? 'Building the city' : 'Finding everyone', 0.5 + 0.5 * Math.min(1, en.city.stats().tiles / 70)); if (now - skyT > 1500) { skyT = now; const p = en.rig.goal, n = `#${p.x.toFixed(0)},${p.z.toFixed(0)},${p.dist.toFixed(0)},${(((p.az % 360) + 360) % 360).toFixed(0)},${p.tilt.toFixed(0)}`; if (n !== location.hash && !app.ambient && boot.classList.contains('out')) history.replaceState(history.state, '', n); } });
// Dismissing the loading screen and landing the opening view are one step. When tiles are slow, the 15 s
// fallback used to drop the screen alone, leaving the camera at its pulled-back start and the welcome unshown.
function openUp(flySeconds: number) {
  boot.classList.add('out'); setTimeout(() => boot.remove(), 1400);
  if (!hash && !en.streetFrame) en.rig.flyTo(OPENING, flySeconds);
  setTimeout(() => { if (!en.streetFrame) app.welcome(); }, hash ? 2500 : 5200);
}
setTimeout(() => { if (!boot.classList.contains('out')) openUp(2.5); }, 15000);

// -------------------------------------------------------------- pointing at things
const at = (e: PointerEvent | MouseEvent) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; }; let hov = 0;
canvas.addEventListener('pointermove', (e) => { if (e.buttons || performance.now() - hov < 40) return; hov = performance.now(); const [x, y] = at(e), m = world.pick(x, y), t = m ? null : fleet.pick(x, y, en.rig.cam, canvas.clientWidth, canvas.clientHeight); world.hover = m?.id ?? null; fleet.hover = t?.e.id ?? null; canvas.classList.toggle('hit', !!(m || t)); canvas.title = m ? (m.ev?.title ?? m.e?.label ?? '') : t ? t.e.label : ''; });
let dropIn: ((drop: RoamDrop) => void) | undefined;
bindMapGestures(canvas, () => en.rig.wasDrag, (e) => { const [x, y] = at(e), m = world.pick(x, y); if (m) { app.select({ t: m.ev ? 'event' : 'entity', id: m.id }); return; } const t = fleet.pick(x, y, en.rig.cam, canvas.clientWidth, canvas.clientHeight); if (t) { app.select({ t: 'entity', id: t.e.id }); return; } const ray = en.mpp < 5 ? en.rig.ray(e.clientX, e.clientY) : null, b = ray ? en.city.pick(ray) : null; if (b) app.select({ t: 'building', id: b.id, name: b.name, x: b.x, z: b.z, top: b.top, base: b.base }); else app.select(null); }, (e) => {
  if (CITY.streetGame) {
    if (!dropIn || en.streetFrame) return;
    const ray = en.rig.ray(e.clientX, e.clientY);
    const point = en.city.pick(ray)?.point ?? en.city.ground(ray);
    if (point) dropIn({ x: +point.x.toFixed(2), z: +point.z.toFixed(2), yaw: +(-en.rig.pose.az * Math.PI / 180).toFixed(4) });
    return;
  }
  const p = en.city.ground(en.rig.ray(e.clientX, e.clientY)); const [x, y] = at(e), t = fleet.pick(x, y, en.rig.cam, canvas.clientWidth, canvas.clientHeight); if (t) { app.select({ t: 'entity', id: t.e.id }); app.follow(); } else if (p) en.rig.flyTo({ x: p.x, z: p.z, dist: Math.max(400, en.rig.goal.dist * 0.5) }); });
if (CITY.streetGame) {
  const joining = import('./game/roam.ts').then(({ joinCityGame }) => {
    const game = joinCityGame(en, live, app.root.querySelector('.mast')!, () => app.streets, landing);
    dropIn = game.dropIn;
    app.walkingMarker = game.mark;
  });
  // A direct walk does not need the opening aerial view. Let it claim
  // the first tile slots instead of queuing behind ten aerial requests.
  // Keep the map available if the street module is slow or unavailable.
  if (landing) await Promise.race([joining.catch(console.error), new Promise((ok) => setTimeout(ok, 1500))]);
}
en.start(); (window as any).lb = { revision: __DEPLOYMENT_REVISION__, e: en, U, live, fleet, traffic, world, app, clock, labels, weather };
}
