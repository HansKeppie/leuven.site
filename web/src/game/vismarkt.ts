import * as T from 'three';
import { bakery, marketSpot, officeSpot, pickup, planeTrees } from '../../../shared/vismarkt.ts';
import { marketWindows } from './marketWindows.ts';
import { officeWindows } from './officeWindows.ts';
import { shopUniforms, U } from '../engine/env.ts';
import { modelFile, pedestrian } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { historicSurface } from './begijnhof.ts';
import { streetModel } from './streetModel.ts';
import { deliveries } from './deliveries.ts';
import type { Cycle } from './cycling.ts';

export function vismarkt(scene: T.Scene, floor: (x: number, z: number) => number, changed: () => void) {
  const root = new T.Group(),
    bike = new T.Group(),
    fork = new T.Group();
  root.name = 'Vismarkt';
  bike.name = 'Vismarkt · Bakfiets';
  root.position.set(bakery.x, 0, bakery.z);
  root.rotation.y = bakery.yaw;
  const painted = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.72 });
  const metal = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.18,
    side: T.DoubleSide,
  });
  const stone = historicSurface('stone'),
    brick = historicSurface('clay');
  const roof = historicSurface('tile');
  // Cut the tile only behind the loaded model. The first four cuts replace
  // a roof or an upper floor. The fifth opens the café and jeweller at eye level.
  const cuts = [
    [marketSpot(-5.96, 1.48, 0.054), 3.345, 30.004, 37.54, 14.61],
    [officeSpot(7.7, 0), 16.37, 19.35, 36.3, 5.2],
    [marketSpot(-56.025, 1.895, 0.315), 3.28, 19.61, 41.06, 18.735],
    [marketSpot(5.44, -0.607, 0.162), 3.105, 30.664, 37.165, 6.401],
    [marketSpot(-35.42, 0.96, 0.013), 7.617, 19.82, 23.549, 4.12, 84],
  ] as const;
  const windows = marketWindows();
  const lobby = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.79 });
  lobby.customProgramCacheKey = () => 'office-lobby';
  lobby.onBeforeCompile = (shader) => {
    shader.uniforms.uLobbyLight = U.uLamps;
    shader.fragmentShader =
      'uniform float uLobbyLight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      outgoingLight += diffuseColor.rgb * vec3(1.,.72,.47) * (.13 + uLobbyLight * .53);
      #include <opaque_fragment>
      `,
      );
  };
  const glass = new T.MeshStandardMaterial({ vertexColors: true, emissive: 0xffc37b, side: T.DoubleSide });
  const casters: T.Mesh[] = [],
    pedal: T.Mesh[] = [],
    bags: T.Mesh[] = [],
    guests: ReturnType<typeof pedestrian>[] = [],
    orders: T.Mesh[] = [];
  const gold = new T.MeshBasicMaterial({
    color: 0xffd06a,
    side: T.DoubleSide,
    depthWrite: false,
    transparent: true,
    opacity: 0.91,
  });
  const rim = new T.RingGeometry(2.42, 2.567, 72);
  const zone = new T.Mesh(rim, gold);
  zone.name = 'Bread delivery';
  zone.rotation.x = -Math.PI * 0.5;
  const crumb = new T.CircleGeometry(0.111, 12);
  const trail = new T.InstancedMesh(crumb, gold, 48);
  trail.frustumCulled = false;
  const pose = new T.Object3D();
  const lights = [
    [-41, 1.96],
    [-36.9, 1.96],
    [-33, 1.95],
    [-5.7, 1.92],
    [0, 1.97],
    [5.49, 1.93],
  ].map(([u, d]) => {
    const p = marketSpot(u, d);
    return new T.Vector3(p.x, 0, p.z);
  });
  let officePanes: ReturnType<typeof officeWindows> | undefined;
  let rear: T.Mesh, front: T.Mesh, crank: T.Mesh;
  let paving: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> | undefined;
  let revision = -1,
    busy = false,
    retry = 0,
    disposed = false;
  function build(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    function part(name: string, material = metal, parent = bike) {
      const geometry = (file.scene.getObjectByName(name) as T.Mesh).geometry;
      const o = new T.Mesh(geometry, material);
      o.name = name;
      parent.add(o);
      return o;
    }
    officePanes = officeWindows();
    for (const [name, mat] of [
      ['Gevel', painted],
      ['Baksteen', brick],
      ['Steen', stone],
      ['Licht', glass],
      ['Ramen', windows],
      ['Leien', roof],
      ['Terras', painted],
      ['OfficeStone', painted],
      ['OfficeMetal', metal],
      ['OfficeGlass', officePanes.upper],
      ['OfficeEntry', metal],
      ['OfficeSign', painted],
      ['OfficeInterior', lobby],
      ['OfficeLight', glass],
    ] as const) {
      casters.push(part(name, mat, root));
    }
    part('OfficePanes', officePanes.lower, root);
    part('Bakfiets');
    bike.add(fork);
    fork.position.set(0, 0.254, 1.525);
    part('Voorvork', metal, fork);
    front = part('Voorwiel', metal, fork);
    rear = part('Achterwiel');
    rear.position.set(0, 0.344, -0.53);
    crank = part('Trapas');
    crank.position.set(0, 0.317, 0);
    pedal.push(part('Trapper'), part('Trapper'));
    for (let i = 0; i < deliveries.length - 1; i++) {
      const bag = part('Broodzak', painted);
      bag.position.set(0, 0.258, 0.574 + i * 0.26);
      bags.push(bag);
    }
    receiveStreetSun(bike, true);
    receiveStreetSun(root, true);
    scene.add(root, bike, zone, trail);
    zone.visible = trail.visible = false;
    root.updateMatrixWorld(true);
    changed();
  }
  function makeStreet() {
    const m = streetModel();
    function y(u: number, d: number) {
      const { x, z } = marketSpot(u, d);
      return floor(x, z);
    }
    for (const [u, d] of planeTrees) {
      m.disk(u, y(u, d) + 0.039, d, 0.94, 0.96, 0.073, '#686656', 18);
      for (let i = 0; i < 18; i++) {
        const a = (i * Math.PI) / 9,
          b = ((i + 1) * Math.PI) / 9;
        m.rod(
          [u + 0.916 * Math.cos(a), y(u, d) + 0.071, d + 0.916 * Math.sin(a)],
          [u + 0.916 * Math.cos(b), y(u, d) + 0.071, d + 0.916 * Math.sin(b)],
          0.061,
          '#aea893',
          5,
        );
      }
    }
    for (const row of [13.84, 23.97])
      for (let i = 0; i < 18; i++) {
        const u = -65.125 + 2.85 * i;
        for (const offset of [-1.76, -0.88, 0, 0.88, 1.76]) {
          m.box(u, y(u, row + offset) + 0.022, row + offset, 0.089, 0.014, 0.67, '#ded4b3');
        }
      }
    const next = m.finish();
    if (paving) {
      paving.geometry.dispose();
      paving.geometry = next;
    } else {
      paving = new T.Mesh(next, painted);
      paving.name = 'Vismarkt · Parking';
      root.add(paving);
    }
  }
  function updateOrders(cycle: Cycle | undefined, dt: number) {
    const round = cycle?.round;
    if (round && !guests.length) {
      for (let i = 0; i < bags.length; i++) {
        const guest = pedestrian(219 + i, 'bystander');
        guest.root.name = 'Vismarkt · Customer ' + (i + 1);
        const food = new T.Mesh(bags[i].geometry, painted);
        food.name = 'Bread order ' + (i + 1);
        food.scale.setScalar(0.68);
        guests.push(guest);
        orders.push(food);
        scene.add(guest.root, food);
      }
    }
    for (const [i, guest] of guests.entries()) {
      const point = deliveries[i].guest;
      const food = orders[i];
      guest.root.visible = !!round && root.visible;
      food.visible = guest.root.visible && i < round!.index;
      if (!guest.root.visible) continue;
      guest.root.position.set(point.x, floor(point.x, point.z), point.z);
      guest.root.rotation.y = point.yaw + Math.PI;
      guest.update(dt, 0);
      if (food.visible) {
        food.rotation.y = guest.root.rotation.y;
        food.position.copy(guest.root.position);
        food.translateX(0.304);
        food.translateY(0.5);
        food.translateZ(0.087);
      }
    }
    zone.visible = trail.visible = !!round?.pin;
    if (!round?.pin) return;
    const { x, z } = round.pin;
    zone.position.set(x, floor(x, z) + 0.095, z);
    let count = 0;
    let a = bike.position;
    for (const b of [...round.stop.via.slice(round.waypoint), round.pin]) {
      const length = Math.hypot(a.x - b.x, a.z - b.z);
      for (let d = 2; d < length && count < 48; d += 1.71) {
        const x = a.x + ((b.x - a.x) * d) / length,
          z = a.z + ((b.z - a.z) * d) / length;
        pose.position.set(x, floor(x, z) + 0.073, z);
        pose.rotation.x = -Math.PI * 0.5;
        pose.updateMatrix();
        trail.setMatrixAt(count++, pose.matrix);
      }
      a = new T.Vector3(b.x, 0, b.z);
    }
    trail.count = count;
    trail.instanceMatrix.needsUpdate = true;
  }
  return {
    bike,
    get ready() {
      return !!root.parent;
    },
    get casters() {
      return root.visible ? casters : [];
    },
    get lights() {
      return root.visible && root.parent ? lights : [];
    },
    update(x: number, z: number, grade: number, dt: number, cycle: Cycle | undefined, rider: T.Group) {
      root.visible = Math.hypot(x + 41, z + 192) < 235;
      if (!busy && root.visible && performance.now() > retry) {
        busy = true;
        void modelFile('Vismarkt')
          .then(build)
          .catch((e) => {
            if (!disposed) console.warn('Vismarkt unavailable', e);
            busy = false;
            retry = performance.now() + 8000;
          });
      }
      if (!root.parent) return;
      const riding = cycle?.round;
      bike.visible = root.visible || !!riding;
      if (!bike.visible) {
        if (zone.visible || guests[0]?.root.visible) updateOrders(undefined, dt);
        return;
      }
      if (root.visible) {
        const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
        for (const [site, width, bottom, top, depth, range] of cuts) {
          if (uRoomCount.value >= uRooms.value.length) break;
          if (range && Math.hypot(site.x - x, site.z - z) >= range) continue;
          const i = uRoomCount.value++;
          uRooms.value[i].set(site.x, site.z, Math.sin(site.yaw), Math.cos(site.yaw));
          uRoomSize.value[i].set(width, bottom, top, depth);
        }
      }
      if (root.visible && grade !== revision) {
        for (const p of lights) p.y = floor(p.x, p.z) + 2.427;
        makeStreet();
        revision = grade;
      }
      glass.emissiveIntensity = 0.08 + U.uLamps.value * 1.35;
      if (riding) {
        bike.position.copy(rider.position);
        bike.rotation.copy(rider.rotation);
      } else {
        bike.position.set(pickup.x, floor(pickup.x, pickup.z), pickup.z);
        bike.rotation.set(0, pickup.yaw + Math.PI, 0, 'YXZ');
      }
      fork.rotation.y = riding ? cycle.turn * 0.82 : 0.113;
      rear.rotation.x = riding ? cycle.wheel : 0;
      front.rotation.x = riding ? cycle.frontWheel : 0;
      crank.rotation.x = riding ? cycle.crank : 1.034;
      for (const [i, mesh] of pedal.entries()) {
        const side = i * 2 - 1;
        mesh.position.set(
          0.144 * side,
          0.317 + 0.153 * side * Math.cos(crank.rotation.x),
          0.153 * side * Math.sin(crank.rotation.x),
        );
      }
      for (const [i, bag] of bags.entries()) bag.visible = !riding || i < riding.bags;
      updateOrders(cycle, dt);
    },
    dispose() {
      disposed = true;
      for (const guest of guests) guest.dispose();
      for (const o of [zone, trail, bike, root, ...orders]) o.removeFromParent();
      paving?.geometry.dispose();
      lobby.dispose();
      officePanes?.dispose();
      for (const mat of [metal, painted, brick, stone, glass, windows, roof, gold, rim, crumb, trail]) mat.dispose();
    },
  };
}
