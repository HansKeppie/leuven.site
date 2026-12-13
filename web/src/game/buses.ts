import * as T from 'three';
import { gameAsset } from './assets.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { Path, approach, type BusRoute } from './routes.ts';
import type { Explorer, Point } from '../../../shared/game.ts';
import type { contactShadows } from './contact.ts';
import type { GameAudio } from './audio.ts';

function destination(route: BusRoute) {
  const panel = document.createElement('canvas');
  panel.width = 512;
  panel.height = 72;
  const c = panel.getContext('2d')!;
  c.fillStyle = '#11191b';
  c.fillRect(0, 0, 512, 72);
  c.fillStyle = '#ffae32';
  c.font = 'bold 49px sans-serif';
  c.fillText(route.line, 10, 53, 73);
  c.font = 'bold 39px sans-serif';
  c.fillText(route.destination.replace(/^Leuven /, ''), 92, 51, 413);
  for (let i = 0; i < 512; i += 4) {
    c.fillStyle = '#14181888';
    c.fillRect(i, 0, 1, 72);
  }
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, color: new T.Color(2, 2, 2) });
}
type Bus = {
  path: Path;
  route: BusRoute;
  s: number;
  stop: number;
  wait: number;
  speed: number;
  model?: T.Group;
  sign: T.MeshBasicMaterial;
  position: ReturnType<Path['at']>;
};
export function buses(scene: T.Scene, floor: (x: number, z: number) => number, signal: AbortSignal, audio: GameAudio) {
  const fleet: Bus[] = [];
  let template: T.Group | undefined;
  let passenger: Bus | undefined, platform: Bus | undefined;
  let look = 0;
  function tourBus() {
    return fleet.find((b) => b.route.line === '1' && b.route.stops.some((s) => s[1].startsWith('Station perron')));
  }
  function board(p: Explorer, tour = false) {
    const bus = tour ? tourBus() : platform;
    if (!bus) return;
    if (tour) {
      const i = bus.route.stops.findIndex((s) => s[1].startsWith('Station perron'));
      // Start just outside the station canopy, where the road opens onto the square.
      bus.s = bus.route.stops[i][0] + 65;
      bus.position = bus.path.at(bus.s, 1.42);
      bus.stop = i + 1;
      bus.speed = 3;
      bus.wait = 0;
    }
    passenger = bus;
    p.riding = false;
    p.velocity = 0;
    p.pitch = -0.22;
    p.yaw = look = bus.position.heading + Math.PI;
    follow(p, 0);
  }
  function follow(p: Explorer, dt: number) {
    if (!passenger) return;
    const pos = passenger.position;
    const delta = pos.heading + Math.PI - look;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 5));
    look += turn;
    p.yaw += turn;
    p.x = pos.x;
    p.z = pos.z;
  }
  function disembark() {
    const bus = passenger!;
    const side = bus.path.at(bus.s + 3.2, 4.35);
    passenger = undefined;
    return { x: side.x, z: side.z, yaw: side.heading + Math.PI };
  }
  const display = new T.PlaneGeometry(2.07, 0.295);
  const screens = new Set<T.MeshBasicMaterial>();
  void Promise.all([
    fetch(gameAsset('buses.json'), { signal }).then((r) => r.json() as Promise<BusRoute[]>),
    modelFile('Stadsbus'),
  ])
    .then(([routes, gltf]) => {
      if (signal.aborted) return;
      template = gltf.scene;
      receiveStreetSun(template);
      for (const [index, route] of routes.entries()) {
        const path = new Path(route.points),
          sign = destination(route);
        screens.add(sign);
        const n = Math.ceil(path.length / 1550);
        const rector = route.stops.find((s) => s[1].startsWith('Rector'));
        for (let j = 0; j < n; j++) {
          // Stagger services through the centre. This is a simulation, independent
          // of the network timetable and the user's lighting preview.
          const s = ((rector?.[0] ?? 0) + index * 197 + (j * path.length) / n) % path.length;
          const stop = route.stops.filter((call) => call[0] < s).length;
          fleet.push({ path, route, sign, s, speed: 7, wait: 0, stop, position: path.at(s, 1.42) });
        }
      }
    })
    .catch((e) => {
      if (!signal.aborted) console.warn('Bus routes unavailable', e);
    });
  function add(bus: Bus) {
    const model = template!.clone();
    model.name = 'Bus ' + bus.route.line + ' · ' + bus.route.destination;
    const sign = new T.Mesh(display, bus.sign);
    sign.position.set(0, 2.638, -6.016);
    sign.rotation.y = Math.PI;
    const rear = sign.clone();
    rear.rotation.y = 0;
    rear.position.set(0, 2.43, 5.99);
    model.add(sign, rear);
    scene.add(model);
    bus.model = model;
    return model;
  }
  function update(p: Point, dt: number, contacts: ReturnType<typeof contactShadows>, casters: T.Object3D[]) {
    const visible: Bus[] = [];
    platform = undefined;
    for (const bus of fleet) {
      const { stops } = bus.route;
      const next = stops[bus.stop]?.[0] ?? bus.path.length;
      const dx = p.x - bus.position.x,
        dz = p.z - bus.position.z;
      const d = Math.hypot(dx, dz),
        f = Math.sin(bus.position.heading),
        g = Math.cos(bus.position.heading);
      const yieldToWalker = !passenger && dx * f + dz * g > 0 && d < 8 && Math.abs(dx * g - dz * f) < 1.76;
      if (bus === passenger && bus.stop === stops.length) bus.wait = Math.max(0.5, bus.wait);
      if (bus.wait > 0) bus.wait = Math.max(0, bus.wait - dt);
      else if (!yieldToWalker) {
        const { speed, travel } = approach(next - bus.s, bus.speed, dt);
        bus.s += travel;
        bus.speed = speed;
        if (next - bus.s < 0.04) {
          if (bus.stop === stops.length) {
            bus.stop = 0;
            bus.s = 0;
          } else {
            bus.stop++;
            bus.wait = 7;
            bus.speed = 0;
            if (d < 35) audio.streetSound('platform', bus.position.x, floor(p.x, p.z) + 1, bus.position.z, false, true);
          }
        }
      }
      const pos = (bus.position = bus.path.at(bus.s, 1.42));
      if (Math.hypot(p.x - pos.x, p.z - pos.z) > 180) {
        if (bus.model) {
          bus.model.removeFromParent();
          bus.model = undefined;
        }
        continue;
      }
      if (
        passenger !== bus &&
        visible.some(
          (b) =>
            Math.hypot(pos.x - b.position.x, pos.z - b.position.z) < 10 &&
            Math.cos(pos.heading - b.position.heading) > 0.8,
        )
      ) {
        if (bus.model) bus.model.visible = false;
        continue;
      }
      if (bus.wait > 0 && d < 11 && bus.stop < stops.length) platform = bus;
      visible.push(bus);
      const model = bus.model ?? add(bus);
      model.visible = true;
      const a = bus.path.at(bus.s - 3, 1.42),
        b = bus.path.at(bus.s + 3, 1.42);
      const h0 = floor(a.x, a.z),
        h1 = floor(b.x, b.z);
      const y = Math.max(floor(pos.x, pos.z), (h0 + h1) / 2);
      model.position.set(pos.x, y + 0.02, pos.z);
      model.rotation.set(Math.atan2(h1 - h0, 6), pos.heading + Math.PI, 0, 'YXZ');
      casters.push(model);
      if (d < 43) contacts.add(pos.x, y, pos.z, pos.heading, false, 2.5, 3.55, 14.4);
    }
    return visible;
  }
  return {
    update,
    board,
    follow,
    disembark,
    cancel() {
      passenger = undefined;
    },
    get ready() {
      return !!tourBus();
    },
    get onboard() {
      return !!passenger;
    },
    get platform() {
      return platform?.route.line;
    },
    get label() {
      if (!passenger) return '';
      const { stop, route } = passenger;
      const next = route.stops[stop];
      return 'Bus ' + route.line + ' · ' + (next ? 'Next stop ' + next[1] : 'Terminus ' + route.stops[stop - 1][1]);
    },
    dispose() {
      for (const bus of fleet) bus.model?.removeFromParent();
      for (const sign of screens) {
        sign.map?.dispose();
        sign.dispose();
      }
      display.dispose();
    },
  };
}
