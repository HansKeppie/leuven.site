import type { RectorCrossing } from './rectorCrossing.ts';
import { RideMotion } from './rideMotion.ts';
import * as T from 'three';
import { gameAsset } from './assets.ts';
import { busChassis, busPose } from './busMotion.ts';
import { driverSeat } from './driverPose.ts';
import { modelFile, pedestrian } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { Path, type BusRoute } from './routes.ts';
import type { Explorer, Point, WalkGrid } from '../../../shared/game.ts';
import type { contactShadows } from './contact.ts';
import { BusTrip, streetRoute, type Boarding } from './busTrip.ts';
import { callText } from './busAnnouncement.ts';
import { stationQueue } from './busBoarding.ts';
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
  chassis?: ReturnType<typeof busChassis>;
  crew: number;
  motion: RideMotion;
  driver?: ReturnType<typeof pedestrian>;
};
export function buses(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  signal: AbortSignal,
  audio: GameAudio,
  zebra: RectorCrossing,
  prepareBus?: (bus: T.Group) => void,
) {
  const fleet: Bus[] = [];
  let template: T.Group | undefined;
  let passenger: Bus | undefined, platform: Bus | undefined;
  let inside = true;
  const cabin = busCabin();
  let queue: ReturnType<typeof stationQueue> | undefined;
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
    audio.busChime();
  }
  function follow(p: Explorer, dt: number) {
    if (!passenger) return;
    // Advance only here when aboard. The camera, compass, wheels and
    // cabin must all sample exactly the same instant, even at low FPS.
    const atStop = !!passenger.here;
    const arrived = passenger.step(dt, true, false, zebra.room(passenger.position, passenger.position.heading, 'bus'));
    // Ring when the display changes to the next stop, and once on
    // reaching the terminus. Skipping has its own immediate cue.
    if ((atStop && !passenger.here) || (arrived && !passenger.next)) audio.busChime();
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
  const offset = new T.Vector3();
  const probe = new T.Vector3();
  let boom = 1;
  function camera(cam: T.PerspectiveCamera, nav: WalkGrid, dt: number) {
    if (!passenger) return;
    if (inside) {
      const pos = passenger.position;
      const y = busPose(pos, floor, incline);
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
      const line = services.find((r) => r.line === '1' && r.stops.some(([, name]) => name === 'Station perron 4'));
      if (line) queue = stationQueue(scene, line, floor);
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
              crew: fleet.length,
              motion: new RideMotion(),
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
    model.add(sign, rear, driver.root);
    // The cockpit stays hidden until its driver has a seated pose.
    // Use this interval to link the fleet's shared glass and cabin shaders.
    if (prepareBus) {
      prepareBus(model);
      prepareBus = undefined;
    }
    scene.add(model);
    bus.model = model;
    bus.chassis = busChassis(model, floor);
    return model;
  }
  function remove(bus: Bus) {
    bus.driver?.dispose();
    bus.model?.removeFromParent();
    bus.model = bus.chassis = bus.driver = undefined;
  }
  const visible: Bus[] = [];
  function covers(p: Point) {
    return visible.some((bus) => bus.covers(p));
  }
  function update(
    p: Point,
    dt: number,
    contacts: ReturnType<typeof contactShadows>,
    casters: T.Object3D[],
    occupied?: (p: Point, kind: string) => boolean,
  ) {
    visible.length = 0;
    platform = undefined;
    let nearest = 11;
    if (passenger) visible.push(passenger);
    for (const bus of fleet) zebra.vehicle(bus.position, 'bus', bus.position.heading);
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
        // Keep the same gap through braking, stepping off and walking
        // away. Starting again as soon as the rider puts a foot down
        // would push the shoulder camera into the player. Allow a full
        // frame of forward travel even on a slow device.
        const along = dx * f + dz * g;
        yielding = !passenger && along > 0 && along < 9 + bus.speed * dt && Math.abs(dx * g - dz * f) < 1.76;
        // Leave the rear of a newly taken car clear. Stopping at the
        // seated player's feet would put the bus through its bumper.
        if (occupied && d < 16)
          for (const side of [-1.23, 0, 1.23]) {
            if (occupied({ x: x + f * 7.24 + g * side, z: z + g * 7.24 - f * side }, 'walking')) yielding = true;
          }
        if (bus.step(dt, false, yielding, zebra.room(bus.position, heading, 'bus')) && d < 35) chime(bus);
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
      const steer = bus.chassis!(bus, dt);
      bus.motion.update(yielding ? 0 : bus.speed, dt);
      bus.driver!.update(dt, 0, false, { kind: 'driver', steer, lean: bus.motion.lean });
      if (bus === passenger) cabin.update(bus, model, dt, bus.motion.lean);
      else if (d < 50) {
        // A bus yielding to a pedestrian keeps its cruising speed for
        // resuming the route. Only actual displacement makes tyre noise.
        const speed = dt ? Math.hypot(pos.x - previous.x, pos.z - previous.z) / dt : 0;
        audio.vehicle(model.id, 'bus', model.position, speed);
      }
      casters.push(model);
      if (d < 43) contacts.add(pos.x, model.position.y, pos.z, pos.heading, false, 2.5, 3.55, 14.4);
    }
    queue?.update(p, visible, dt);
    return visible;
  }
  return {
    update,
    covers,
    // Include a bus approaching during the time it takes to step off.
    stepClearance(p: Point) {
      let room = 3;
      for (const bus of visible) {
        const { x, z, heading } = bus.position;
        const dx = p.x - x, dz = p.z - z;
        const along = dx * Math.sin(heading) + dz * Math.cos(heading);
        if (along < -6.5 || along > 8 + bus.speed * 1.6) continue;
        if (bus.covers(p)) return 0;
        room = Math.min(room, Math.abs(dx * Math.cos(heading) - dz * Math.sin(heading)));
      }
      return room;
    },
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
    get actionBus() {
      return passenger ?? platform;
    },
    get announcement() {
      return passenger ? 'Bus ' + passenger.route.line + ' · ' + callText(passenger).spoken : '';
    },
    get label() {
      return this.announcement + (passenger?.next && !passenger.here ? ' · ' + Math.ceil(passenger.remaining) + ' m' : '');
    },
    dispose() {
      queue?.dispose();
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
