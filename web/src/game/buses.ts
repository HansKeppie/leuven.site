import { RideMotion } from './rideMotion.ts';
import * as T from 'three';
import { gameAsset } from './assets.ts';
import { driverSeat, turnLimit, wheelAxis } from './driverPose.ts';
import { modelFile, pedestrian } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { Path, type BusRoute } from './routes.ts';
import type { Explorer, Point, WalkGrid } from '../../../shared/game.ts';
import type { contactShadows } from './contact.ts';
import { BusTrip, streetRoute, type Boarding } from './busTrip.ts';
import { busCabin } from './busCabin.ts';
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
type Bus = BusTrip & {
  model?: T.Group;
  sign: T.MeshBasicMaterial;
  doors?: T.Object3D[];
  crew: number;
  motion: RideMotion;
  driver?: ReturnType<typeof pedestrian>;
  wheel?: T.Object3D;
  steer: number;
  opening: number;
};
export function buses(scene: T.Scene, floor: (x: number, z: number) => number, signal: AbortSignal, audio: GameAudio) {
  const fleet: Bus[] = [];
  let template: T.Group | undefined;
  let passenger: Bus | undefined, platform: Bus | undefined;
  let inside = true;
  const cabin = busCabin();
  let look = 0;
  let services: BusRoute[] = [];
  function tourBus() {
    return fleet.find((b) => b.route.line === '1' && b.route.destination.startsWith('Heverlee'));
  }
  function face(p: Explorer) {
    if (!passenger) return;
    look = passenger.position.heading + Math.PI;
    p.yaw = look;
    p.pitch = inside ? 0.015 : -0.215;
    p.x = passenger.position.x;
    p.z = passenger.position.z;
  }
  function board(p: Explorer, tour: boolean | Boarding = false) {
    const bus = typeof tour === 'object' ? fleet.find((b) => b.route === tour.route) : tour ? tourBus() : platform;
    if (!bus) return;
    if (tour) {
      const index = tour === true ? bus.route.stops.findIndex((s) => s[1].startsWith('Station perron')) : tour.index;
      bus.arrive(index, tour === true);
      bus.motion.reset(bus.speed);
      bus.opening = 0;
    }
    passenger = bus;
    platform = undefined;
    inside = true;
    p.riding = false;
    p.velocity = 0;
    face(p);
  }
  function chime(bus: Bus) {
    const { x, z } = bus.position;
    audio.streetSound('platform', x, floor(x, z) + 1.4, z, false, true);
  }
  function skip(p: Explorer) {
    if (!passenger?.next) return;
    passenger.arrive(passenger.stop);
    passenger.motion.reset();
    face(p);
    chime(passenger);
  }
  function follow(p: Explorer, dt: number) {
    if (!passenger) return;
    // Advance only here when aboard. The camera, compass, wheels and
    // cabin must all sample exactly the same instant, even at low FPS.
    if (passenger.step(dt, true)) chime(passenger);
    const pos = passenger.position;
    const delta = pos.heading + Math.PI - look;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta)) * (inside ? 1 : 1 - Math.exp(-dt * 5));
    look += turn;
    p.yaw += turn;
    p.x = pos.x;
    p.z = pos.z;
  }
  function cancel() {
    passenger = undefined;
    cabin.clear();
  }
  const incline = new T.Euler(0, 0, 0, 'YXZ');
  function pose(bus: Bus) {
    const pos = bus.position;
    const x = Math.sin(pos.heading) * 3,
      z = Math.cos(pos.heading) * 3;
    const h0 = floor(pos.x - x, pos.z - z),
      h1 = floor(pos.x + x, pos.z + z);
    const y = Math.max(floor(pos.x, pos.z), (h0 + h1) / 2) + 0.02;
    incline.set(Math.atan2(h1 - h0, 6), pos.heading + Math.PI, 0, 'YXZ');
    return y;
  }
  const offset = new T.Vector3();
  const probe = new T.Vector3();
  let boom = 1;
  function camera(cam: T.PerspectiveCamera, nav: WalkGrid, dt: number) {
    if (!passenger) return;
    if (inside) {
      const pos = passenger.position;
      const y = pose(passenger);
      boom = 1;
      offset.set(0, 1.855, cam.aspect < 0.82 ? -2.01 : -2.58).applyEuler(incline);
      cam.position.set(pos.x, y, pos.z).add(offset);
      cam.rotation.x += incline.x * Math.cos(cam.rotation.y - incline.y);
    } else {
      offset.set(0, 1.23, 14.7).applyQuaternion(cam.quaternion);
      // Retract on narrow streets, keeping the camera outside the bus.
      const relative = cam.rotation.y - passenger.position.heading;
      const body = Math.min(6.7 / Math.abs(Math.cos(relative)), 2.1 / Math.abs(Math.sin(relative)));
      let limit = 1;
      const minimum = Math.min(1, body / Math.max(0.001, Math.hypot(offset.x, offset.z)));
      for (let t = minimum; t <= 1; t += 0.032) {
        probe.copy(cam.position).addScaledVector(offset, t);
        if (!nav.groundOpen(nav.index(probe))) {
          limit = Math.max(minimum, t - 0.046);
          break;
        }
      }
      boom = Math.min(limit, boom + dt * 1.35);
      cam.position.addScaledVector(offset, boom);
      cam.position.y = Math.max(cam.position.y, floor(cam.position.x, cam.position.z) + 1.4);
    }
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
      const glass = template.getObjectByName('Ruiten') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
      glass.material.transparent = true;
      glass.material.depthWrite = false;
      glass.material.opacity = 0.54;
      glass.material.side = T.FrontSide;
      const windscreen = template.getObjectByName('Voorruit') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
      windscreen.material.transparent = true;
      windscreen.material.depthWrite = false;
      windscreen.material.opacity = 0.26;
      const trim = template.getObjectByName('Salon') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
      if (!trim.material.userData.cabinLighting) {
        trim.material.userData.cabinLighting = true;
        trim.material.customProgramCacheKey = () => 'stadsbus-interior';
        trim.material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <emissivemap_fragment>',
            `
          #include <emissivemap_fragment>
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.29,.267,.233);
        `,
          );
        };
      }
      receiveStreetSun(template);
      services = routes.map(streetRoute);
      for (const [index, route] of services.entries()) {
        const path = new Path(route.points),
          sign = destination(route);
        screens.add(sign);
        const n = Math.ceil(path.length / 1550);
        const rector = route.stops.find((s) => s[1].startsWith('Rector'));
        for (let j = 0; j < n; j++) {
          // Simulated departures are independent of the live timetable.
          const s = ((rector?.[0] ?? 0) + index * 197 + (j * path.length) / n) % path.length;
          fleet.push(
            Object.assign(new BusTrip(route, path, s), {
              sign,
              opening: 0,
              crew: fleet.length,
              motion: new RideMotion(),
              steer: 0,
            }),
          );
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
    sign.position.set(0, 2.638, -6.04);
    sign.rotation.y = Math.PI;
    const rear = sign.clone();
    rear.rotation.set(0, 0, 0);
    rear.position.set(0, 2.35, 6.05);
    // One driver for the lifetime of the visible bus, independent of
    // the passenger cabin. Vary portraits but keep the same fitted size.
    const driver = pedestrian(bus.crew, 'driver');
    driver.root.name = 'Chauffeur';
    driver.root.position.copy(driverSeat);
    driver.root.rotation.y = Math.PI;
    bus.driver = driver;
    bus.motion.reset(bus.speed);
    bus.wheel = model.getObjectByName('Stuur')!;
    model.add(sign, rear, driver.root);
    scene.add(model);
    bus.model = model;
    bus.doors = [model.getObjectByName('DoorFront')!, model.getObjectByName('DoorBack')!];
    return model;
  }
  function remove(bus: Bus) {
    bus.driver?.dispose();
    bus.model?.removeFromParent();
    bus.model = bus.doors = bus.wheel = bus.driver = undefined;
    bus.steer = 0;
  }
  const visible: Bus[] = [];
  function covers(p: Point) {
    return visible.some((bus) => bus.covers(p));
  }
  function update(p: Point, dt: number, contacts: ReturnType<typeof contactShadows>, casters: T.Object3D[]) {
    visible.length = 0;
    platform = undefined;
    let nearest = 11;
    if (passenger) visible.push(passenger);
    for (const bus of fleet) {
      const previous = bus.position;
      let yielding = false;
      if (bus !== passenger) {
        const { x, z, heading } = bus.position;
        const dx = p.x - x,
          dz = p.z - z,
          f = Math.sin(heading),
          g = Math.cos(heading);
        const d = Math.hypot(dx, dz);
        yielding = !passenger && dx * f + dz * g > 0 && d < 8 && Math.abs(dx * g - dz * f) < 1.76;
        if (bus.step(dt, false, yielding) && d < 35) chime(bus);
      }
      const pos = bus.position,
        d = Math.hypot(p.x - pos.x, p.z - pos.z);
      if (d > 180) {
        if (bus.model) remove(bus);
        continue;
      }
      if (bus !== passenger) {
        if (
          visible.some((b) => {
            const dx = pos.x - b.position.x,
              dz = pos.z - b.position.z;
            const f = Math.sin(b.position.heading),
              g = Math.cos(b.position.heading);
            return Math.abs(dx * f + dz * g) < 12.2 && Math.abs(dx * g - dz * f) < 2.57;
          })
        ) {
          if (bus.model) bus.model.visible = false;
          continue;
        }
        if (!passenger && bus.wait > 0 && d < nearest && bus.next) {
          platform = bus;
          nearest = d;
        }
        visible.push(bus);
      }
      const model = bus.model ?? add(bus);
      // The skeleton is cloned asynchronously. Never render an empty
      // cockpit or a standing figure during the first frame of a new bus.
      model.visible = !!bus.driver!.root.children.length;
      const y = pose(bus);
      model.position.set(pos.x, y, pos.z);
      model.rotation.copy(incline);
      // Look ahead along the actual lane. Follow the short arc across
      // the heading wrap and unwind the wheel on arrival at a stop.
      const bend = bus.path.at(bus.s + 4.8).heading - pos.heading;
      const angle = bus.wait
        ? 0
        : T.MathUtils.clamp(1.6 * Math.atan2(Math.sin(bend), Math.cos(bend)), -turnLimit, turnLimit);
      bus.steer = T.MathUtils.damp(bus.steer, angle, 6, dt);
      bus.wheel!.quaternion.setFromAxisAngle(wheelAxis, bus.steer);
      bus.motion.update(yielding ? 0 : bus.speed, dt);
      bus.driver!.update(dt, 0, false, { kind: 'driver', steer: bus.steer, lean: bus.motion.lean });
      const target = bus.wait > 0.84 ? 1 : 0;
      bus.opening += T.MathUtils.clamp(target - bus.opening, -1.37 * dt, 1.37 * dt);
      const t = bus.opening;
      const shift = T.MathUtils.smoothstep(t, 0.12, 1) * 0.605;
      const out = T.MathUtils.smoothstep(t, 0, 0.24) * 0.153;
      bus.doors![0].position.set(out, 0, -shift);
      bus.doors![1].position.set(out, 0, shift);
      if (bus === passenger) cabin.update(bus, model, dt, bus.motion.lean);
      else if (d < 50) {
        // A bus yielding to a pedestrian keeps its cruising speed for
        // resuming the route. Only actual displacement makes tyre noise.
        const speed = dt ? Math.hypot(pos.x - previous.x, pos.z - previous.z) / dt : 0;
        audio.vehicle(model.id, 'bus', model.position, speed);
      }
      casters.push(model);
      if (d < 43) contacts.add(pos.x, y, pos.z, pos.heading, false, 2.5, 3.55, 14.4);
    }
    return visible;
  }
  return {
    update,
    covers,
    board,
    follow,
    cancel,
    skip,
    camera,
    view(p: Explorer) {
      inside = !inside;
      face(p);
    },
    disembark(open: (point: Point) => boolean) {
      const drop = passenger!.exit(open);
      cancel();
      return drop;
    },
    get routes() {
      return services;
    },
    get ready() {
      return !!tourBus();
    },
    get onboard() {
      return !!passenger;
    },
    get here() {
      return passenger?.here;
    },
    get position() {
      return passenger?.position;
    },
    get speed() {
      return passenger?.speed ?? 0;
    },
    get inside() {
      return inside;
    },
    get next() {
      return passenger?.next;
    },
    get platform() {
      return platform?.route.line;
    },
    get label() {
      if (!passenger) return '';
      const { route, next, here, remaining } = passenger;
      const status = !next
        ? 'Terminus ' + here
        : here
          ? 'At ' + here
          : 'Next stop ' + next + ' · ' + Math.ceil(remaining) + ' m';
      return 'Bus ' + route.line + ' · ' + status;
    },
    dispose() {
      cabin.dispose();
      for (const bus of fleet) remove(bus);
      for (const sign of screens) {
        sign.map?.dispose();
        sign.dispose();
      }
      display.dispose();
    },
  };
}
