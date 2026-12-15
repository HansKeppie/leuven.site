import { livingRails } from './livingRails.ts';
import * as T from 'three';
import { positionAt, progress, type Journey, type Movements } from '../../../shared/streetTransit.ts';
import { propMaterial, propModel, finish as F } from './livingFinish.ts';
import type { GameAudio } from './audio.ts';
import { receiveStreetSun } from './streetLighting.ts';

const glass = '#203641',
  grey = '#40454a',
  white = '#e1e3df';
function coach() {
  const { box, paint, rod, finish } = propModel();
  const half = 10,
    w = 1.39,
    h = 3.79,
    stripe = '#2a5489';
  box(0, 0.64, 0, 2 * half, 0.58, 2 * w, white);
  box(0, 1.08, 0, 2 * half, 0.44, 2 * w, stripe);
  box(0, 1.96, 0, 2 * half, 1.34, 2 * w, glass, F.glass);
  box(0, (2.63 + h) / 2, 0, 2 * half, h - 2.63, 2 * w, white);
  box(0, h + 0.104, 0, half * 1.12, 0.21, w * 1.3, grey);
  for (const s of [-1, 1]) {
    for (let i = -half + 0.25; i < half; i += 1.38) box(i, 1.96, s * w, 0.086, 1.34, 0.04, white);
    box(0, 1.34, s * w, 2 * half, 0.09, 0.04, grey);
    for (const a of [-1, 1]) {
      const x = a * half * 0.64;
      paint(
        new T.CylinderGeometry(0.476, 0.476, 0.32, 16).rotateX(Math.PI / 2).translate(x, 0.48, s * (w - 0.11)),
        '#1c2023',
      );
      paint(
        new T.CylinderGeometry(0.28, 0.28, 0.05, 12).rotateX(Math.PI / 2).translate(x, 0.48, s * (w + 0.06)),
        '#99a1a1',
      );
    }
    for (const e of [-1, 1]) {
      box(e * 7.9, 1.68, s * w, 1.39, 2.52, 0.083, '#b34738', F.enamel);
      box(e * 7.9, 2, s * (w + 0.04), 1.142, 1.138, 0.056, '#242b32', F.rubber);
      box(e * 7.9, 1.68, s * (w + 0.071), 0.037, 2.52, 0.012, grey, F.rubber);
      box(e * 7.9, 0.45, s * (w + 0.082), 1.49, 0.066, 0.155, '#969c98', F.chrome);
      box(e * 7.9, 0.51, s * (w + 0.064), 1.28, 0.05, 0.024, '#e1b54c');
      box(e * 7.9 + 0.43, 1.21, s * (w + 0.05), 0.096, 0.158, 0.033, grey);
      paint(
        new T.CylinderGeometry(0.032, 0.032, 0.028, 12)
          .rotateX(Math.PI / 2)
          .translate(e * 7.9 + 0.43, 1.214, s * (w + 0.076)),
        '#88bd54',
      );
      box(e * 7.9, 2, s * (w + 0.045), 1.06, 1.06, 0.05, glass, F.glass);
    }
    box(10.308, 2.11, s * 0.564, 0.047, 1.27, 1.08, '#242729', F.rubber);
    box(10.339, 2.11, s * 0.564, 0.026, 1.18, 0.995, glass, F.glass);
    rod([10.37, 1.49, s * 0.85], [10.37, 1.91, s * 0.42], 0.018, grey);
    rod([10.37, 1.71, s * 0.12], [10.37, 2.11, s * 0.72], 0.024, '#222728');
    for (let i = 0; i < 11; i++) box((i - 5) * 0.88, 3.892, s * 0.907, 0.053, 0.17, 0.036, grey);
    box(half, 0.87, s * 0.88, 0.06, 0.22, 0.46, '#fff5b4');
    box(-half, 0.78, s * 0.87, 0.046, 0.16, 0.28, '#b13827');
  }

  box(0, 0.39, 0, 19, 0.4, 2.47, grey);
  box(0, 0.197, 0, 11, 0.16, 2.16, '#282d34');
  for (const a of [-1, 1]) {
    box(a * 9.99, 1.81, 0, 0.62, 2.49, 1.51, grey);
    box(a * 6.4, 0.51, 0, 3.8, 0.33, 2.75, grey);
    for (const s of [-1, 1])
      for (const offset of [-1.23, 1.23]) {
        paint(
          new T.CylinderGeometry(0.415, 0.415, 0.24, 14)
            .rotateX(Math.PI / 2)
            .translate(a * 6.4 + offset, 0.42, s * 1.28),
          grey,
        );
      }
  }
  return finish();
}

function destination(j: Journey) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 96;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#101719';
  c.fillRect(0, 0, 768, 96);
  c.fillStyle = '#ffcb53';
  c.font = 'bold 68px monospace';
  c.textBaseline = 'middle';
  c.fillText(j.line + '  ' + j.destination, 15, 51, 736);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const screen = new T.Mesh(new T.PlaneGeometry(2.16, 0.295), new T.MeshBasicMaterial({ map: texture }));
  screen.rotation.y = Math.PI / 2;
  screen.position.set(10.04, 3.18, 0);
  return screen;
}

export function streetTransit(
  tracks: Record<string, number[][]>,
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  audio: GameAudio,
  signal: AbortSignal,
  notice: HTMLElement,
  stationBoard?: { refresh(feed: Movements | undefined, now: number, missed: boolean): boolean },
) {
  const rails = livingRails(tracks, scene, floor);
  const body = coach();
  const bodyMat = propMaterial();
  function build(j: Journey) {
    const cars = Array.from({ length: 4 }, () => new T.Mesh(body, bodyMat));
    const head = cars[0],
      screen = destination(j);
    head.add(screen);
    scene.add(...cars);
    receiveStreetSun(head, true);
    return {
      cars,
      lastSound: 0,
      waiting: false,
      dispose() {
        scene.remove(...cars);
        screen.material.map?.dispose();
        screen.material.dispose();
        screen.geometry.dispose();
      },
    };
  }
  const visible = new Map<string, ReturnType<typeof build>>();
  let nextBoard = 0, hasEstimates: boolean | undefined;
  let boardFeed: Movements | undefined, missed = false;
  let feed: Movements | undefined,
    next = 0,
    busy = false;
  async function refresh() {
    busy = true;
    // A stalled connection must release the polling loop before the next
    // 20-second refresh, including when the body stops arriving mid-download.
    const request = new AbortController();
    const cancel = () => request.abort();
    const timeout = setTimeout(cancel, 12000);
    signal.addEventListener('abort', cancel, { once: true });
    try {
      const response = await fetch('/api/street-transit', { signal: request.signal, cache: 'no-store' });
      if (!response.ok) throw Error('Train information unavailable');
      const data: Movements = await response.json();
      if (!Number.isFinite(data?.at) || !Array.isArray(data.journeys) || !Array.isArray(data.sources))
        throw Error('Invalid train information');
      feed = data;
      // An empty board is authoritative. A missing board leaves only the
      // published times from the last successful response.
      missed = !Array.isArray(data.station);
      if (!missed) boardFeed = data;
    } catch {
      missed = true;
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener('abort', cancel);
      busy = false;
      nextBoard = 0;
    }
  }
  function update(x: number, z: number, now: number, reserved = false, onBus = false) {
    // The local train has its own rail bed through the two cuttings.
    rails.update(x, z, !reserved || z < 441);
    const nearStation = Math.hypot(x - 1058, z + 170) < 80;
    if (now > nextBoard && nearStation) {
      hasEstimates = stationBoard?.refresh(boardFeed, now, missed);
      nextBoard = now + 1000;
    }
    if (now > next && !busy && !signal.aborted) {
      next = now + 20000;
      void refresh();
    }
    const active = new Set<string>();
    let nearest = 54,
      label = '';
    if (feed && now - feed.at < 300000)
      for (const j of feed.journeys) {
        if (!j.train) continue;
        // The playable shuttle occupies track 1. Keep the live departure
        // board and the other eight through tracks independent of it.
        if (reserved && j.path.some(([x,z])=>Math.hypot(x-1085.8,z+174.33)<2))continue;
        const state = progress(j.calls, now);
        if (!state) continue;
        const { metres, stop, waiting } = state;
        const at = positionAt(j.path, metres);
        const distance = Math.hypot(x - at.x, z - at.z);
        if (distance > 220) continue;
        active.add(j.id);
        if (!visible.has(j.id)) visible.set(j.id, build(j));
        const vehicle = visible.get(j.id)!;
        const open = waiting && !!stop.stop;
        for (const [i, car] of vehicle.cars.entries()) {
          const center = metres + 30.9 - i * 20.6;
          const mid = positionAt(j.path, center),
            front = positionAt(j.path, center + 3),
            rear = positionAt(j.path, center - 3);
          car.rotation.y = Math.atan2(rear.z - front.z, front.x - rear.x);
          car.rotation.z = Math.atan2(floor(front.x, front.z) - floor(rear.x, rear.z), 6);
          car.position.set(mid.x, floor(mid.x, mid.z) + 0.13, mid.z);
        }
        if ((now > vehicle.lastSound || open !== vehicle.waiting) && distance < 105) {
          audio.streetSound(open ? 'platform' : 'rail', at.x, floor(at.x, at.z) + 1, at.z);
          vehicle.lastSound = now + (open ? 30000 : 1900);
        }
        vehicle.waiting = open;
        if (distance < nearest) {
          nearest = distance;
          label = 'NMBS' + ' ' + j.line + ' · ' + j.destination + ' · estimated position';
        }
      }
    for (const [id, v] of visible)
      if (!active.has(id)) {
        v.dispose();
        visible.delete(id);
      }
    if (onBus) label = 'Simulated bus';
    else if (reserved) label = '';
    else if (nearStation && (missed || (feed && hasEstimates === false)))
      label = label ? label + ' · No live times' : 'Live train times unavailable';
    if (notice.textContent !== label) {
      notice.textContent = label;
      notice.hidden = !label;
      notice.title = onBus ? '' : feed?.sources.join(' • ') ?? '';
    }
  }
  return {
    update,
    dispose() {
      rails.dispose();
      for (const v of visible.values()) v.dispose();
      body.dispose();
      bodyMat.dispose();
    },
  };
}
