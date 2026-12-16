import { heverleeCrossing } from './heverlee.ts';
import { roofClearance } from './roofClearance.ts';
import { heverleeGrade, rampTop, rampMiddle } from '../../../shared/heverlee.ts';
import { leuvenPassengers } from './railPassengers.ts';
import { trainMotion } from './trainMotion.ts';
import { RideMotion } from './rideMotion.ts';
import * as T from 'three';
import { trainCut } from '../engine/ground.ts';
import { U, shopUniforms } from '../engine/env.ts';
import { modelFile, pedestrian } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import type { GameAudio } from './audio.ts';
import { moveRunner, type Explorer, type GameInput } from '../../../shared/game.ts';
import {
  railProfile,
  aisleStep,
  approach,
  stops,
  railPoint,
  localRail,
  platformWalk,
  motion,
  rideDuration,
  journeyLength,
} from '../../../shared/spoorlijn.ts';

type Profile = ReturnType<typeof railProfile>;

function materials() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.721, side: T.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.evening = U.uLamps;
    shader.vertexShader =
      'varying vec3 vLocal;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vLocal=position;`,
      );
    shader.fragmentShader =
      'varying vec3 vLocal;uniform float evening;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p=vLocal;
      vec2 uv=vec2(p.x+p.z,p.y);
      if(vColor.r>vColor.g*3.1 && vColor.g>.022&&vColor.g<.143 && vColor.r<.62){
        vec2 st=uv*vec2(4.5,12.);
        vec2 aa=fwidth(st);
        st.x+=mod(floor(st.y),2.)*.5;
        vec2 lines=smoothstep(vec2(.437)-aa*.31,vec2(.48)+aa*.31,abs(fract(st)-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.692,.477,.317),.36*max(lines.x,lines.y)*(1.-smoothstep(.15,.83,aa.y)));
      }
      if(vColor.b>vColor.r*1.2 && vColor.r>.066&&vColor.b<.14){
        vec2 dotGrid=uv*vec2(40.,27.);
        float dots=1.-smoothstep(.054,.14,length(fract(dotGrid)-.5));
        diffuseColor.rgb+=vec3(.34,.164,.091)*dots*(1.-smoothstep(.11,.64,length(fwidth(dotGrid))));
      }`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      outgoingLight+=diffuseColor.rgb*(.18+.367*evening);
      if (vColor.r>.98 && vColor.g>.91)outgoingLight+=vec3(1.,.876,.63)*(.72+evening*2.39);
      if (vColor.r>.9 && vColor.g>.455 && vColor.g<.83)outgoingLight+=vec3(.27,.105,.024)*(.44+evening);
      #include <opaque_fragment>`,
        );
  };
  return m;
}

// The same cross-sections drive ballast, sleepers, rails and the suspension
// points of each car. Break at 180 metres for frustum culling along the line.
function rails(profile: Profile, root: T.Group) {
  const box = new T.BoxGeometry();
  const mat = new T.MeshStandardMaterial({ roughness: 0.78 });
  const spans: T.InstancedMesh[] = [];
  const stamp = new T.Object3D(),
    color = new T.Color();
  const { path } = profile;
  // This part of the survey runs continuously south, including the bend.
  let index = 0;
  for (const [k, pair] of trainCut.uRailEdges.value.entries()) {
    const z = 552 + k * 24;
    while (path[index + 1].z < z) index++;
    const a = path[index],
      b = path[index + 1];
    const x = a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z);
    const scale = 1 / -Math.sin(a.yaw);
    pair.set(x - 8.94 * scale, x + 6.034 * scale);
  }
  for (let base = 0; base < path.length - 1; base += 60) {
    const mesh = new T.InstancedMesh(box, mat, 2040);
    let count = 0;
    for (let i = base; i < Math.min(base + 60, path.length - 1); i++) {
      const a = path[i],
        b = path[i + 1];
      const yaw = Math.atan2(a.z - b.z, b.x - a.x);
      const pitch = Math.atan2(b.y - a.y, 3);
      const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      function add(t: number, h: number, d: number, w: number, l: number, depth: number, hex: string) {
        stamp.rotation.set(0, yaw, pitch, 'YXZ');
        stamp.position.set(
          a.x + (b.x - a.x) * t + Math.sin(yaw) * d,
          a.y + (b.y - a.y) * t + h,
          a.z + (b.z - a.z) * t + Math.cos(yaw) * d,
        );
        stamp.scale.set(w, l, depth);
        stamp.updateMatrix();
        mesh.setMatrixAt(count, stamp.matrix);
        mesh.setColorAt(count++, color.set(hex));
      }
      const m = i * 3 - approach;
      // The walls overlap both sides of the clipping boundary and have
      // separate coloured caps, supports and a gravel maintenance strip.
      if ((a.z > 536 && a.z < 1012) || (a.z > 1280 && a.z < 1628)) {
        add(0.5, -0.681, 1.42, len + 0.032, 1, 16.75, '#726b60');
        for (const s of [-1, 1]) {
          const d = s > 0 ? 8.987 : -6.073;
          const h = (a.top + b.top - a.y - b.y) * 0.5 + 0.796;
          add(0.5, h * 0.5 - 0.3, d, len + 0.224, h + 0.6, 1.514, '#b1aa94');
          add(0.5, h, d, len + 0.189, 0.22, 1.748, '#e1d7bc');
          add(0.5, 0.112, d - s * 0.825, len + 0.107, 0.283, 0.419, '#9b988e');
          if (i % 2 === 0) add(0.05, h * 0.5 - 0.122, d - s * 0.772, 0.32, h + 0.213, 0.32, '#898779');
        }
      }
      // Support the road decks and carry the wires under their girders.
      if (m === 972 || m === 1722) {
        const half = m === 972 ? 14.12 : 2.08;
        add(0, 7.292, 1.44, half * 2, 0.618, 14.12, '#858374');
        for (const s of [-1, 1]) {
          const x = (s * half) / 3;
          add(x, 7.03, 1.44, 0.218, 0.818, 14.11, '#385659');
          add(x, 6.646, 1.44, 0.572, 0.124, 14.26, '#436f73');
          add(x, 7.452, 1.44, 0.572, 0.132, 14.26, '#58787a');
          for (const d of [-5.254, 7.968]) {
            add(x, 3.346, d, 1.027, 6.693, 0.68, '#85857d');
            add(x, 6.224, d, 1.166, 0.687, 1.224, '#adaca1');
          }
        }
      }
      const bank = m > 96 && m < journeyLength - 64;
      add(0.5, bank ? -1.678 : -0.455, 0, len + 0.048, bank ? 3.13 : 0.674, 3.376, '#655d55');
      if (bank) add(0.5, -1.827, 0, len + 0.125, 2.382, 4.192, '#827766');
      for (let j = 0; j < 4; j++) add(j * 0.25, -0.139, 0, 0.226, 0.098, 2.411, j % 2 ? '#766957' : '#615d58');
      for (const s of [-1, 1]) add(0.5, -0.047, s * 0.718, len + 0.027, 0.094, 0.084, '#acaeaf');
      if (m > 930) {
        const d = 3.825;
        add(0.5, -1.685, d, len + 0.073, 3.126, 3.56, '#5f5853');
        add(0.5, -0.511, d / 2, len + 0.078, 0.618, 2.273, '#786d61');
        for (let j = 0; j < 4; j++) add(j * 0.25, -0.139, d, 0.22, 0.1, 2.47, '#796d60');
        for (const s of [-1, 1]) add(0.5, -0.047, d + s * 0.718, len + 0.027, 0.094, 0.084, '#acaeaf');
        add(0.5, 5.668, d, len + 0.036, 0.031, 0.029, '#3c434b');
        if (i % 15 === 0) {
          add(0, 2.262, d + 3.46, 0.201, 8.851, 0.218, '#586162');
          add(0, 6.31, d + 1.251, 0.111, 0.14, 4.418, '#727b7a');
          add(0, 5.98, d, 0.058, 0.686, 0.054, '#666765');
        }
      }
      if (m > 96) {
        add(0.5, 5.668, 0, len + 0.036, 0.031, 0.029, '#3c434b');
        add(0.5, 6.331, 0.066, len + 0.036, 0.026, 0.026, '#475353');
        if (i % 15 === 0) {
          // Carry the wire from the track side of the ramp railing.
          const post = Math.abs(m - (journeyLength - 44.53)) < 1 ? -2.046 : -3.3;
          add(0, 2.262, post, 0.201, 8.851, 0.218, '#586162');
          add(0, 6.31, (post + 1.006) / 2, 0.111, 0.14, 1.118 - post, '#727b7a');
          add(0, 5.98, 0, 0.058, 0.686, 0.054, '#666765');
        }
      }
    }
    mesh.count = count;
    mesh.name = 'Spoorbedding';
    mesh.computeBoundingSphere();
    root.add(mesh);
    spans.push(mesh);
  }
  return () => {
    for (const span of spans) span.dispose();
    box.dispose();
    mat.dispose();
  };
}

function opening(i: number, centre: number, limit: number, d: number, width: number, low: number, high: number) {
  const pos = railPoint(i, centre, d);
  const a = stops[i].yaw;
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  if (uRoomCount.value >= uRooms.value.length) return;
  const n = uRoomCount.value++;
  uRooms.value[n].set(pos.x, pos.z, Math.sin(a), Math.cos(a));
  uRoomSize.value[n].set(limit, low, high, width);
}

export function railway(
  scene: T.Scene,
  terrain: (x: number, z: number) => number,
  audio: GameAudio,
  changed: () => void,
  shed?: T.Mesh,
) {
  const root = new T.Group();
  root.name = 'Leuven – Heverlee';
  const locations = stops.map((s) => {
    const g = new T.Group();
    g.name = s.name + ' · station';
    g.position.set(s.x, s.y, s.z);
    g.rotation.y = s.yaw;
    root.add(g);
    return g;
  });
  const mat = materials();
  const panes = new T.MeshStandardMaterial({
    color: 0x709aab,
    transparent: true,
    opacity: 0.184,
    roughness: 0.157,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const clocks: { hand: T.Mesh; side: number; period: number }[] = [];
  const instances: T.InstancedMesh[] = [];
  const riders: ReturnType<typeof pedestrian>[] = [];
  const groups: T.Group[] = [];
  let train: ReturnType<typeof trainMotion>, opposite: ReturnType<typeof trainMotion>;
  let platformParty: ReturnType<typeof leuvenPassengers> | undefined;
  const sway = new RideMotion();
  const engineers: ReturnType<typeof pedestrian>[] = [];
  const passing = new T.Group();
  const shrubs: T.InstancedMesh[] = [];
  const oppositeSigns: T.Mesh[][] = [[], []];
  const meet = 2100;
  const moving = new T.Group(),
    line = new T.Group();
  passing.name = 'Counter train';
  moving.add(passing);
  moving.name = 'Desiro';
  root.add(moving, line);
  const leaves: { mesh: T.Mesh; x: number; sign: number; side: number }[] = [];
  const displays: T.Mesh[][] = [[], []];
  const shade: T.Mesh[][] = [[], []];
  let loading = false,
    disposed = false,
    retry = 0,
    profile: Profile;
  const grade = heverleeGrade(terrain);
  let crossing: ReturnType<typeof heverleeCrossing> | undefined;
  let freeRails: (() => void) | undefined;
  let station = -1,
    onboard = false,
    time = 0,
    view = 0,
    aisle: number | undefined,
    previousYaw = 0,
    noise = 0,
    announce = false;
  const dir = () => (station === 1 ? -1 : 1);
  let state = motion(0, 0);
  let y = 0;

  function passengers(parent: T.Group, seat: number, x: number, h: number, z: number, yaw: number, bench = false) {
    const actor = pedestrian(370 + seat, bench ? 'bench' : 'passenger');
    actor.root.name = bench ? 'Waiting' : 'Passenger';
    parent.add(actor.root);
    riders.push(actor);
    actor.root.position.set(x, h, z);
    actor.root.rotation.y = yaw;
  }
  function batch(parent: T.Group, source: T.Object3D, keys?: string[]) {
    const batches = new Map<T.BufferGeometry, T.Mesh[]>();
    for (const child of source.children) {
      if (!(child instanceof T.Mesh)) continue;
      if (child.name.endsWith('wijzer')) continue;
      if (
        keys &&
        !keys.some((key) => child.name === key || child.geometry === (source.getObjectByName(key) as T.Mesh)?.geometry)
      )
        continue;
      if (!batches.has(child.geometry)) batches.set(child.geometry, []);
      batches.get(child.geometry)!.push(child);
    }
    for (const [g, parts] of batches) {
      const mesh = new T.InstancedMesh(g, mat, parts.length);
      mesh.name = parts[0].name.replace(/_\d+$/, '');
      for (const [i, p] of parts.entries()) {
        p.updateMatrix();
        mesh.setMatrixAt(i, p.matrix);
      }
      instances.push(mesh);
      parent.add(mesh);
      const index = locations.indexOf(parent);
      if (index !== -1) shade[index].push(mesh);
    }
  }
  function verges(geometry: T.BufferGeometry) {
    // Leave the crossings and the approaches to the stations clear.
    const gaps = [455, 794, 972, 1145, 1722, 2100, 2350, 2890];
    const stamp = new T.Object3D();
    let seed = 139;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let base = 180; base < 3050; base += 175) {
      const centre = profile.at(base + 87);
      const verge = new T.InstancedMesh(geometry, mat, 96);
      verge.name = 'Spoorberm';
      verge.position.set(centre.x, 0, centre.z);
      let count = 0;
      for (let m = base; m < base + 175; m += 3.7) {
        if (gaps.some((c) => Math.abs(c - m) < 29)) continue;
        const q = profile.at(m);
        for (const side of [-1, 1]) {
          if (random() < 0.292) continue;
          const cutting = (q.z > 534 && q.z < 1014) || (q.z > 1278 && q.z < 1630);
          const limit = cutting ? (side > 0 ? 11.6 : 8.53) : side > 0 && m > 930 ? 9.8 : 5.7;
          const d = side * (limit + random() * 1.85);
          const x = q.x + Math.sin(q.yaw) * d,
            z = q.z + Math.cos(q.yaw) * d;
          stamp.position.set(x - centre.x, terrain(x, z) - 0.112, z - centre.z);
          stamp.scale.set(0.748 + random() * 0.85, 0.51 + random() * 1.17, 0.815 + random() * 0.364);
          stamp.rotation.y = q.yaw + random() * 0.54 - 0.27;
          stamp.updateMatrix();
          verge.setMatrixAt(count++, stamp.matrix);
        }
      }
      verge.count = count;
      instances.push(verge);
      shrubs.push(verge);
      line.add(verge);
    }
  }
  let cornerRoof: ((x: number, z: number) => number) | undefined;
  function build(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    const source = (id: string) => file.scene.getObjectByName(id)!;
    for (const [i, g] of locations.entries()) {
      batch(g, source(stops[i].name));
      const seats = i === 0 ? [-40, 0, 40] : [-25, -6];
      for (const [k, x] of seats.entries()) {
        passengers(g, k + 10 * i, x + 0.57, 0.742, i ? -5.521 : 5.937, i ? 0 : Math.PI, true);
        if (k !== 1) passengers(g, k + 34 + 9 * i, x - 1.14, 0.742, i ? -5.521 : 5.937, i ? 0 : Math.PI, true);
      }
    }
    locations[1].updateMatrixWorld(true);
    const roof = roofClearance();
    roof.add((source('Naamsesteenweg') as T.Mesh).geometry, locations[1].matrixWorld);
    cornerRoof = roof.finish();
    for (const x of [-30, 30])
      for (const side of [-1, 1])
        for (const period of [1, 12]) {
          const key = period === 1 ? 'Minuutwijzer' : 'Uurwijzer';
          const hand = new T.Mesh((source(key) as T.Mesh).geometry, mat);
          hand.position.set(x + side * (period === 1 ? 0.203 : 0.18), 4.188, 4.317);
          hand.name = key;
          locations[0].add(hand);
          clocks.push({ hand, side, period });
        }
    for (const [k, offset] of [-1, 0, 1].entries()) {
      const car = new T.Group();
      car.name = 'Coach ' + (k + 1);
      groups.push(car);
      moving.add(car);
      batch(car, source('Motorstel'), ['Rijtuig', 'Zetel']);
      car.add(new T.Mesh((source('Treinraam') as T.Mesh).geometry, panes));
      function module(id: string, x: number, z: number, yaw = 0) {
        const m = new T.Mesh((source(id) as T.Mesh).geometry, mat);
        m.name = id;
        m.position.set(x, 0, z);
        m.rotation.y = yaw;
        car.add(m);
        return m;
      }
      if (offset !== 0) {
        const a = offset > 0 ? 0 : Math.PI;
        module('Stuurpost', offset * 12.029, 0, a);
        module('Cabineruit', offset * 12.029, 0, a).material = panes;
        for (const [i, stop] of stops.entries())
          displays[i].push(module('Richting' + stop.name, offset * 12.029, 0, a));
      }
      for (const side of [-1, 1])
        for (const x of [-7.318, 7.318])
          for (const sign of [-1, 1]) {
            const mesh = module(
              sign * side < 0 ? 'SchuifdeurL' : 'SchuifdeurR',
              x,
              1.49 * side,
              side > 0 ? 0 : Math.PI,
            );
            leaves.push({ mesh, x, side, sign });
          }
      // Share static parts, leaving the doors shut and passengers on our train.
      const other = car.clone();
      other.name = 'Passing coach ' + (k + 1);
      for (const part of other.children) {
        if (part instanceof T.InstancedMesh) instances.push(part);
        if (part instanceof T.Mesh && part.name.startsWith('Richting')) {
          const i = stops.findIndex((s) => part.name === 'Richting' + s.name);
          oppositeSigns[i].push(part);
        }
      }
      passing.add(other);
      for (const [j, s] of [
        [-2, -1],
        [1, 1],
        [2, -1],
      ]) {
        passengers(car, 100 + 4 * k + j, j * 2.114 + s * 0.454, 0.976, s * 1.102, (s * Math.PI) / 2);
      }
    }
    platformParty = leuvenPassengers(locations[0], groups[1]);
    for (const seed of [13, 26]) {
      const driver = pedestrian(seed, 'driver');
      driver.root.name = 'Machinist';
      engineers.push(driver);
    }
    profile = railProfile(terrain);
    const part = (id: string) => {
      const m = new T.Mesh((source(id) as T.Mesh).geometry, mat);
      m.name = id;
      return m;
    };
    train = trainMotion(groups, profile, 0, part);
    opposite = trainMotion(passing.children, profile, 3.825, part);
    freeRails = rails(profile, line);
    crossing = heverleeCrossing(grade);
    root.add(crossing.surface, crossing.railings);
    shade[1].push(crossing.railings);
    verges((source('Berm') as T.Mesh).geometry);
    receiveStreetSun(root);
    scene.add(root);
    changed();
  }

  function pose(p: Explorer) {
    const c = profile.at(state.metres),
      s = state.direction;
    let facing = c.yaw - (s * Math.PI) / 2;
    if (view === 0 && aisle === undefined) facing -= 1.074;
    else if (view === 1) facing += 0.331;
    p.yaw = facing;
    p.pitch = view === 0 ? -0.098 : view === 1 ? -0.169 : -0.086;
  }
  function stand(next: number) {
    station = next;
    aisle = undefined;
    onboard = false;
    time = 0;
    state = motion(station, 0);
    sway.reset();
    view = 0;
    y = stops[station].y + 0.742;
  }
  function wait(p: Explorer, next: number, arriving = false) {
    stand(next);
    const s = stops[station];
    Object.assign(p, railPoint(station, arriving ? -7.318 : station ? 14 : -53, 4.212 * s.side), {
      yaw: arriving ? s.yaw + (s.side < 0 ? Math.PI : 0) : s.yaw - (s.side * Math.PI) / 2 + (station ? 0.24 : 0.199),
      pitch: arriving ? 0.013 : 0.131,
      riding: false,
      velocity: 0,
    });
    audio.streetSound('platform', p.x, y + 1, p.z);
  }
  function board(p: Explorer) {
    if (onboard) {
      if (state.arrived) wait(p, 1 - station, true);
      return;
    }
    onboard = true;
    if (station === 1) platformParty?.arrive();
    time = 0;
    view = 0;
    announce = false;
    noise = 0;
    previousYaw = profile.at(state.metres).yaw;
    pose(p);
    audio.bell();
  }
  // Switch on the overlap between the walk grid and the platform. Keep
  // position and heading intact so walking back up works the same way.
  function joinRamp(p: Explorer) {
    if (!crossing || p.x < -345 || p.x > -342 || Math.abs(p.z - 1942) > 2) return;
    const { u, d } = localRail(1, p);
    if (u > -42.2 && u < rampTop && Math.abs(d - rampMiddle) < 1.12) {
      stand(1);
      y = grade.ramp(u, d);
    }
  }
  function follow(p: Explorer, input: GameInput, dt: number) {
    if (!onboard) {
      moveRunner({ move: (target, dx, dz) => platformWalk(station, target, dx, dz, !!crossing) }, p, input, dt);
      if (station === 1) {
        const { u, d } = localRail(1, p);
        y = u < rampTop ? grade.ramp(u, d) : stops[1].y + 0.742;
        if (u < -42.36) station = -1;
      }
      return;
    }
    // A quick return trip must leave the step extended until everyone
    // has reached the platform. Keep the aisle camera responsive.
    const holding = station === 0 && platformParty?.crossing;
    if (!holding) time += dt;
    state = motion(station, holding ? 0 : time);
    const c = profile.at(state.metres);
    p.x = c.x;
    p.z = c.z;
    p.yaw += c.yaw - previousYaw;
    if (aisle !== undefined && view === 0) aisle = aisleStep(aisle, p.yaw - c.yaw, input.forward, input.strafe, dt);
    previousYaw = c.yaw;
    y = c.y + 0.518;
    if (state.speed > 1) {
      noise -= dt;
      if (noise <= 0) {
        audio.streetSound('rail', p.x, y, p.z, view === 0);
        noise = 1.926;
      }
    }
    if (time >= rideDuration && !announce) {
      announce = true;
      audio.streetSound('platform', p.x, y, p.z);
    }
  }
  function camera(cam: T.PerspectiveCamera, p: Explorer) {
    if (!onboard) return;
    const direction = state.direction;
    const anchor = view === 0 ? 0 : view === 1 ? -55 : 39.44;
    const q = profile.at(state.metres + anchor * direction);
    const offset = view === 0 ? 1.041 * direction : view === 1 ? 4.677 * direction : 0;
    const rise = view === 1 && direction > 0 ? 1 - T.MathUtils.smoothstep(Math.abs(state.metres - meet), 85, 229) : 0;
    const height = view === 0 ? 2.185 : view === 1 ? 4.853 + rise * 3.1 : 3.119;
    if (view === 0) {
      if (aisle !== undefined) cam.position.set(aisle, 2.638, 0);
      else cam.position.set(0.531 * direction, height, offset);
      cam.position.applyMatrix4(groups[1].matrixWorld);
    } else {
      cam.position.set(q.x + offset * Math.sin(q.yaw), q.y + height, q.z + offset * Math.cos(q.yaw));
    }
    cam.rotation.set(p.pitch - 0.146 * rise, p.yaw, 0, 'YXZ');
    cam.updateMatrixWorld();
  }
  function animate() {
    const at = state.metres;
    passing.visible = Math.abs(at - meet) < 320;
    train.move(at);
    const platform = state.remaining < 0.02 ? 1 - station : station;
    train.steps(platform, state.doors);
    if (passing.visible) opposite.move(2 * meet - at);
    if (passing.visible) for (const [i, set] of oppositeSigns.entries()) for (const m of set) m.visible = i === station;
    for (const { mesh, sign, x, side } of leaves) {
      const amount = stops[platform].side === side ? state.doors : 0;
      mesh.position.x = x + sign * 0.926 * T.MathUtils.smoothstep(amount, 0.1, 1);
      mesh.position.z = side * (1.49 + 0.169 * T.MathUtils.smoothstep(amount, 0, 0.22));
    }
    for (const [i, set] of displays.entries()) for (const m of set) m.visible = i !== station;
    moving.updateMatrixWorld(true);
  }
  function update(p: Explorer, dt: number) {
    const distances = stops.map((s) => Math.hypot(s.x - p.x, s.z - p.z));
    if (!root.parent) {
      if (!loading && Math.min(...distances) < 385 && performance.now() > retry) {
        loading = true;
        void modelFile('Perrons')
          .then(build)
          .catch((e) => {
            loading = false;
            retry = performance.now() + 8000;
            if (!disposed) console.warn('Railway unavailable', e);
          });
      }
      return;
    }
    locations[0].visible = distances[0] < 495;
    locations[1].visible = distances[1] < 332;
    if (crossing) crossing.railings.visible = crossing.surface.visible = locations[1].visible;
    if (shed) shed.visible = !locations[0].visible;
    // Remove the survey shells beneath the station roofs and the frituur.
    if (locations[0].visible) {
      opening(0, -2, 110, 9.033, 74.55, 24.5, 41.55);
      for (const { hand, side, period } of clocks)
        hand.rotation.set(0, (side * Math.PI) / 2, (-U.uHour.value * Math.PI * 2) / period, 'YXZ');
    }
    if (locations[1].visible) {
      opening(1, -19, 20.72, 17.598, 12.407, 31, 42.937);
      opening(1, -25, 15.59, -5.631, 9.662, 32.214, 39.12);
      opening(1, -48.26, 4.35, 16.97, 5.2, 36.1, 41);
    }
    moving.visible = station !== -1;
    trainCut.uByTrain.value = onboard;
    line.visible = moving.visible || distances[1] < 180 || distances[0] < 157;
    if (line.visible) for (const h of shrubs) h.visible = Math.hypot(p.x - h.position.x, p.z - h.position.z) < 245;
    if (moving.visible) {
      animate();
      sway.update(state.direction * state.speed, dt);
      for (const [i, driver] of engineers.entries()) {
        if (i && !passing.visible) continue;
        const direction = i ? -dir() : dir();
        const car = i ? passing.children[1 + direction] : groups[1 + direction];
        if (driver.root.parent !== car) {
          car.add(driver.root);
          driver.root.position.set(direction * (12.029 + 1.16), 1.52, 0);
          driver.root.rotation.y = (direction * Math.PI) / 2;
        }
        driver.update(dt, 0, false, {
          kind: 'passenger',
          seat: 'cab',
          size: 1,
          lean: i ? 0 : sway.lean * direction * 0.57,
        });
      }
    }
    platformParty?.update(dt, moving.visible && station === 1 && state.arrived);
    for (const r of riders) {
      if (!r.root.parent?.visible || (!moving.visible && r.root.parent.parent === moving)) continue;
      if (r.root.parent.parent !== moving) r.update(dt, 0, false, 'seated');
      else
        r.update(dt, 0, false, {
          kind: 'passenger',
          seat: 'rail',
          size: r.size,
          lean: sway.lean * Math.sign(r.root.rotation.y) * (0.76 + 0.04 * (r.jacket % 7)),
        });
    }
  }
  return {
    heightAt(x: number, z: number) {
      return locations[1].visible && cornerRoof ? cornerRoof(x, z) : -Infinity;
    },
    joinRamp,
    wait,
    board,
    follow,
    camera,
    update,
    get ready() {
      return !!root.parent;
    },
    get station() {
      return station;
    },
    get active() {
      return station !== -1;
    },
    get speed() {
      return onboard ? state.speed : 0;
    },
    get onboard() {
      return onboard;
    },
    get walking() {
      return onboard && view === 0 && aisle !== undefined;
    },
    changeSeat(p: Explorer) {
      if (!onboard || view !== 0) return;
      aisle = aisle === undefined ? 0 : undefined;
      pose(p);
    },
    get seated() {
      return onboard && view === 0;
    },
    get label() {
      return ['Outside view', 'Front view', 'Window seat'][view];
    },
    get height() {
      return y;
    },
    get destination() {
      return stops[1 - station];
    },
    get arrived() {
      return state.arrived;
    },
    get status() {
      if (!onboard) return 'Platform ' + stops[station].track + ' · Simulated train';
      if (state.arrived) return 'Arrived · Platform ' + stops[1 - station].track;
      if (state.remaining < 0.1) return 'Doors opening';
      if (station === 0 && platformParty?.crossing) return 'Passengers stepping off';
      if (!state.speed) return 'Doors closing';
      return Math.round(3.6 * state.speed) + ' km/h · ' + Math.ceil(state.remaining) + ' m to go';
    },
    get casters() {
      if (!root.parent) return [];
      return shade.flatMap((list, i) => (locations[i].visible ? list : []));
    },
    skip() {
      if (time < rideDuration - 10) {
        time = rideDuration - 10;
        const next = motion(station, time);
        sway.reset(next.speed * next.direction);
      }
    },
    switchView(p: Explorer) {
      aisle = undefined;
      view = (view + 1) % 3;
      pose(p);
    },
    leave() {
      platformParty?.reset();
      aisle = undefined;
      station = -1;
      onboard = false;
    },
    dispose() {
      disposed = true;
      trainCut.uByTrain.value = false;
      root.removeFromParent();
      freeRails?.();
      crossing?.dispose();
      platformParty?.dispose();
      train?.dispose();
      opposite?.dispose();
      for (const actor of [...riders, ...engineers]) actor.dispose();
      for (const m of instances) m.dispose();
      mat.dispose();
      panes.dispose();
    },
  };
}
