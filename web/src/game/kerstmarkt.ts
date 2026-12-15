import * as T from 'three';
import { Path } from './routes.ts';
import { U } from '../engine/env.ts';
import { modelFile, pedestrian } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import type { Point, WalkGrid } from '../../../shared/game.ts';
import {
  WheelMotion,
  centre,
  firs,
  onSquare,
  marketPoint,
  marketTop,
  pyramid,
  stalls,
  tunnel,
  wheel,
  winterWalks,
  winterFixtures,
} from '../../../shared/kerstmarkt.ts';

function timber(cutaway?: { value: number }) {
  const paint = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.72 });
  paint.customProgramCacheKey = () => (cutaway ? 'wheelStructure' : 'winterChalet');
  paint.onBeforeCompile = (shader) => {
    shader.uniforms.lit = U.uLamps;
    if (cutaway) {
      shader.uniforms.clearView = cutaway;
      shader.fragmentShader =
        'uniform float clearView;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `
       #include <clipping_planes_fragment>
       if (clearView>0.) {
         float strength=smoothstep(clearView,clearView+3.8,distance(cameraPosition,vStreetWorld));
         float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
         if (strength<=grain) discard;
       }
     `,
        );
    }
    shader.fragmentShader =
      'uniform float lit;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec3 tone=diffuseColor.rgb;
     // Keep the warm spill on the carved wood in the distance, beyond
     // the street shader's budget for individual local lights.
     outgoingLight+=tone*vec3(.28,.156,.081)*lit;
     if(vColor.r>.93&&vColor.g>.60) outgoingLight+=vec3(.175,.097,.034)*lit;
     #include <opaque_fragment>`,
      );
  };
  return paint;
}

function fairyLights(cutaway?: { value: number }) {
  const scale = { value: 540 };
  const light = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { screen: scale, lit: U.uLamps, clearView: cutaway ?? { value: 0 } },
    vertexShader: `
    uniform float screen,clearView;
    attribute vec2 lamp;
    varying float tone;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=clearView>0.&&length(p.xyz)<clearView+2.7?vec4(0.,0.,3.,1.):projectionMatrix*p;
      gl_PointSize=clamp(screen*projectionMatrix[1][1]*lamp.x/max(.1,-p.z)*1.87,2.1,63.);
      tone=lamp.y;
    }`,
    fragmentShader: `
    uniform float lit;
    varying float tone;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      float r=dot(uv,uv);
      float halo=exp(-r*5.)*.17+exp(-r*44.)*.73;
      vec3 tint=tone<.5?vec3(1.,.51,.115):vec3(.34,1.,.77);
      float spark=1.-smoothstep(.004,.069,r);
      vec3 bulb=halo*tint+vec3(1.,.885,.56)*spark*2.;
      gl_FragColor=vec4(bulb*(.47+lit*1.52),1.);
    }`,
  });
  const geos = new Map<string, T.BufferGeometry>();
  const size = new T.Vector2();
  function points(key: string, src: number[]) {
    let geo = geos.get(key);
    if (!geo) {
      geo = new T.BufferGeometry();
      const data = new T.InterleavedBuffer(new Float32Array(src), 5);
      geo.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0));
      geo.setAttribute('lamp', new T.InterleavedBufferAttribute(data, 2, 3));
      geos.set(key, geo);
    }
    const mesh = new T.Points(geo, light);
    mesh.onBeforeRender = (r) => {
      scale.value = r.getDrawingBufferSize(size).y * 0.5;
    };
    mesh.renderOrder = 2;
    return mesh;
  }
  return {
    points,
    dispose() {
      for (const g of geos.values()) g.dispose();
      light.dispose();
    },
  };
}

function lettering(text: string, w: number, h: number, skyline = false) {
  const canvas = document.createElement('canvas'),
    g = canvas.getContext('2d')!;
  canvas.width = 1024;
  canvas.height = skyline ? 340 : 152;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = g.strokeStyle = '#ffecac';
  g.shadowColor = '#ffad3b';
  g.shadowBlur = 15;
  g.lineWidth = 7;
  if (skyline) {
    g.save();
    g.fillStyle = 'rgba(15,46,37,0.93)';
    g.beginPath();
    g.roundRect(0, 157, 1024, 168, 12);
    g.fill();
    g.restore();
    // The illuminated skyline over the passage, drawn in one continuous run.
    g.beginPath();
    g.moveTo(6, 315);
    for (const [x, y] of [
      [6, 164],
      [64, 104],
      [115, 164],
      [151, 164],
      [151, 107],
      [174, 67],
      [188, 105],
      [208, 64],
      [222, 105],
      [244, 63],
      [267, 107],
      [267, 164],
      [339, 164],
      [339, 96],
      [367, 13],
      [391, 96],
      [391, 164],
      [461, 164],
      [461, 120],
      [552, 120],
      [552, 164],
      [616, 164],
      [645, 94],
      [687, 164],
      [756, 164],
      [756, 108],
      [769, 92],
      [769, 56],
      [797, 9],
      [822, 56],
      [822, 92],
      [838, 108],
      [838, 164],
      [886, 164],
      [934, 97],
      [988, 164],
      [1017, 164],
      [1017, 315],
      [6, 315],
    ])
      g.lineTo(x, y);
    g.stroke();
    g.font = 'bold 131px Arial';
    g.strokeText('L E U V E N', 512, 247, 814);
    for (const x of [88, 937]) {
      g.beginPath();
      for (let i = 0; i < 11; i++) {
        const a = (i * Math.PI) / 5,
          r = i % 2 ? 24 : 56;
        g.lineTo(x + Math.sin(a) * r, 239 - Math.cos(a) * r);
      }
      g.stroke();
    }
  } else {
    g.font = 'bold 119px Georgia';
    g.fillText(text, 512, 84, 940);
    for (const x of [24, 1000]) g.fillRect(x - 7, 71, 14, 14);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    color: new T.Color(1.65, 1.36, 1.08),
  });
  return new T.Mesh(new T.PlaneGeometry(w, h), mat);
}

function buildMarket(source: T.Group, ground: (u: number, d: number) => number) {
  const root = new T.Group();
  root.name = 'Leuvense Kerstmarkt';
  root.position.set(centre.x, 0, centre.z);
  root.rotation.y = centre.yaw;
  const lights: T.Vector3[] = [];
  // Cut nearby steelwork out of the cabin camera, leaving the brass
  // balustrade, canopy and the rest of the ride in frame.
  const cutaway = { value: 0 };
  const frameLights = fairyLights(cutaway),
    steel = timber(cutaway);
  const glow = fairyLights();
  const material = timber(),
    batches: T.InstancedMesh[] = [];
  const letteringMeshes: ReturnType<typeof lettering>[] = [];
  const fixed: number[] = [],
    scratch = new T.Vector3();
  const tr = new T.Object3D();
  const model = (key: string) => source.getObjectByName(key) as T.Mesh;
  function bulbs(part: T.Mesh, transform: T.Matrix4) {
    const lamps = part.userData.bulbs as number[];
    if (!lamps) return;
    for (let i = 0; i < lamps.length; i += 5) {
      scratch.fromArray(lamps, i).applyMatrix4(transform);
      fixed.push(scratch.x, scratch.y, scratch.z, lamps[i + 3] * tr.scale.x, lamps[i + 4]);
    }
  }
  function beam(u: number, d: number, h: number) {
    const { x, z } = marketPoint(u, d);
    lights.push(new T.Vector3(x, ground(u, d) + h, z));
  }
  function part(key: string, x = 0, y = 0, z = 0, moving = false) {
    const src = model(key),
      frame = key === 'Perron' || key === 'Reuzenrad',
      mesh = new T.Mesh(src.geometry, frame ? steel : material);
    mesh.name = key;
    mesh.position.set(x, y, z);
    if (frame) mesh.add(frameLights.points(key, src.userData.bulbs));
    else if (moving) mesh.add(glow.points(key, src.userData.bulbs));
    else {
      mesh.updateMatrix();
      bulbs(src, mesh.matrix);
    }
    root.add(mesh);
    return mesh;
  }
  function sign(text: string, x: number, y: number, z: number, w: number, h: number, skyline = false) {
    const mesh = lettering(text, w, h, skyline);
    mesh.position.set(x, y, z);
    root.add(mesh);
    letteringMeshes.push(mesh);
  }
  const deck = ground(wheel.u, wheel.d);
  part('Perron', wheel.u, deck, wheel.d);
  const drive = part('Reuzenrad', wheel.u, deck + wheel.height, wheel.d, true);
  const cabins = Array.from({ length: wheel.seats }, () => part('Gondel', 0, 0, 0, true));
  // The tub mesh is pivoted at its hanger. Both the bench and its rider
  // follow the hinge, including the small residual swing after braking.
  const passengers = [5, 6, 12, 3].map((seed, j) => {
    const i = 4 * j;
    const rider = pedestrian(seed, 'passenger');
    rider.root.name = 'Wensmolenreiziger';
    rider.root.position.set(0.561, -2.31, 0);
    rider.root.rotation.y = -Math.PI / 2;
    cabins[i].add(rider.root);
    return { rider, i };
  });
  sign('Wensmolen', wheel.u, deck + 3.335, wheel.d + 4.075, 4.03, 0.638);
  for (const side of [-1, 1]) beam(wheel.u + side * 2.9, wheel.d + 4.46, 3.54);
  const gallery = ground(pyramid.u, pyramid.d);
  part('Kersttoren', pyramid.u, gallery, pyramid.d);
  const sails = part('Wieken', pyramid.u, gallery + 9.34, pyramid.d, true);
  for (let i = 0; i < 6; i++)
    beam(pyramid.u + Math.sin((i * Math.PI) / 3) * 3.45, pyramid.d + Math.cos((i * Math.PI) / 3) * 3.45, 2.68);
  const base = ground(tunnel.u, tunnel.d);
  part('Lichttunnel', tunnel.u, base, tunnel.d);
  sign('Leuven', tunnel.u, base + 5.17, tunnel.d + tunnel.span / 2, 5.75, 1.91, true);
  for (let i = -1; i <= 1; i++) beam(tunnel.u, tunnel.d + i * 4.25, 2.73);
  function repeat(key: string, n: number) {
    const batch = new T.InstancedMesh(model(key).geometry, material, n);
    batch.name = key;
    root.add(batch);
    batches.push(batch);
    return (i: number, u: number, d: number, yaw = 0, size = 1) => {
      tr.position.set(u, ground(u, d), d);
      tr.rotation.y = yaw;
      tr.scale.setScalar(size);
      tr.updateMatrix();
      batch.setMatrixAt(i, tr.matrix);
      bulbs(model(key), tr.matrix);
    };
  }
  const tree = repeat('Spar', firs.length);
  firs.forEach(([u, d, s], i) => tree(i, u, d, i * 2.4, s));
  const tentAt = (d: number) => d === -34 || d === -21 || d === 18 || d === -51;
  for (const canvas of [true, false]) {
    const row = stalls.filter((s) => tentAt(s.d) === canvas);
    const shell = repeat(canvas ? 'Feesttent' : 'Kraam', row.length);
    row.forEach(({ u, d, turn }, i) => shell(i, u, d, turn));
  }
  stalls.forEach(({ u, d, turn }) => {
    beam(u, d + Math.cos(turn) * 1.86, 2.46);
  });
  const titles = ['Warme wafels', 'Glühwein', 'Speculaas', 'Chocomelk', 'Kaarsen', 'Kerstballen'];
  titles.forEach((title, k) => {
    const list = stalls.filter((s) => s.kind === k);
    const stock = repeat('Waren' + k, list.length);
    const label = lettering(title, 3.86, 0.489);
    letteringMeshes.push(label);
    const batch = new T.InstancedMesh(label.geometry, label.material, list.length);
    batch.name = title;
    root.add(batch);
    batches.push(batch);
    list.forEach(({ u, d, turn }, i) => {
      stock(i, u, d, turn);
      tr.position.set(u, ground(u, d) + 2.565, d + Math.cos(turn) * (tentAt(d) ? 2.106 : 1.983));
      tr.updateMatrix();
      batch.setMatrixAt(i, tr.matrix);
    });
  });
  // Strings run between opposing gables, following the slope of the square.
  for (const stall of stalls) {
    if (stall.turn === 0) continue;
    const pair = stalls.find(
      (b) => b.turn === 0 && Math.abs(stall.u - b.u) < 0.2 && stall.d - b.d > 0 && stall.d - b.d < 11,
    );
    if (!pair) continue;
    const { u, d } = stall;
    for (let j = 0; j <= 32; j++) {
      const v = j / 32,
        b = T.MathUtils.lerp(d - 1.94, pair.d + 1.94, v);
      fixed.push(u, ground(u, b) + 3.6 - 2.91 * v * (1 - v), b, j % 4 ? 0.093 : 0.178, 0);
    }
  }
  root.add(glow.points('Winterlicht', fixed));
  receiveStreetSun(root);
  return {
    root,
    deck,
    lights,
    tick(motion: WheelMotion, wind: number, riding: boolean, dt: number) {
      cutaway.value = riding ? 4.26 : 0;
      drive.rotation.z = motion.angle;
      sails.rotation.y = wind;
      for (const [i, tub] of cabins.entries()) {
        const { u, y, roll } = motion.cabins[i];
        tub.position.set(u, deck + y, wheel.d);
        tub.rotation.z = roll;
      }
      for (const { rider, i } of passengers) {
        const { roll, rate } = motion.cabins[i];
        rider.update(dt, 0, false, {
          kind: 'passenger',
          seat: 'wheel',
          size: rider.size,
          lean: 0.32 * roll + 0.15 * rate,
        });
      }
    },
    dispose() {
      for (const { rider } of passengers) rider.dispose();
      root.removeFromParent();
      for (const mesh of batches) mesh.dispose();
      for (const mesh of letteringMeshes) {
        mesh.material.map?.dispose();
        mesh.material.dispose();
        mesh.geometry.dispose();
      }
      material.dispose();
      steel.dispose();
      frameLights.dispose();
      glow.dispose();
    },
  };
}

// At a stall the vendor faces out, shoppers face the counter. Street
// pedestrians use the same event grid as the player in the lanes between.
function visitors(scene: T.Scene, floor: (x: number, z: number) => number) {
  const spots = stalls.flatMap(({ u, d, turn }, i) => {
    const facing = Math.cos(turn);
    const seller = { ...marketPoint(u + 0.42, d + 0.75 * facing, turn), seed: i + 30 };
    if (i % 3 === 0) return [seller];
    const shopper = { ...marketPoint(u - 0.54, d + 2.49 * facing, turn + Math.PI - 0.15), seed: i + 122 };
    return i % 4 === 0
      ? [seller, shopper, { ...marketPoint(u + 0.39, d + 2.85 * facing, turn + Math.PI + 0.24), seed: i + 178 }]
      : [seller, shopper];
  });
  const people = new Map<(typeof spots)[number], ReturnType<typeof pedestrian>>();
  const groups = winterWalks.flatMap((points, i) => {
    const lane = new Path(points);
    const count = Math.ceil(lane.length / 16);
    return Array.from({ length: count }, (_, n) => ({
      lane,
      at: (lane.length * (n + 0.17)) / count,
      seed: 311 + i * 19 + n,
      pace: 1.04 + 0.04 * i,
      walker: undefined as ReturnType<typeof pedestrian> | undefined,
    }));
  });
  let lastX = Infinity,
    lastZ = Infinity;
  function clear() {
    lastX = Infinity;
    for (const m of people.values()) m.dispose();
    people.clear();
    for (const g of groups) {
      g.walker?.dispose();
      g.walker = undefined;
    }
  }
  function update(p: Point, dt: number, aboard: boolean) {
    for (const g of groups) {
      const q = g.lane.at(g.at),
        distance = Math.hypot(p.x - q.x, p.z - q.z);
      if (aboard || distance > 0.89) g.at = (g.at + dt * g.pace) % g.lane.length;
      if (distance > 38) {
        g.walker?.dispose();
        g.walker = undefined;
      } else if (distance < 32 || g.walker) {
        if (!g.walker) {
          g.walker = pedestrian(g.seed, 'bystander');
          g.walker.root.name = 'Winterwandeling';
          scene.add(g.walker.root);
        }
        const body = g.walker.root;
        body.position.set(q.x, floor(q.x, q.z), q.z);
        body.rotation.y = q.heading;
        body.visible = aboard || distance > 0.57;
        g.walker.update(dt, aboard || distance > 0.89 ? g.pace : 0);
      }
    }
    if (Math.hypot(lastX - p.x, lastZ - p.z) > 3) {
      lastX = p.x;
      lastZ = p.z;
      const order = spots
        .map((s) => ({ s, r: Math.hypot(s.x - p.x, s.z - p.z) - (people.has(s) ? 6 : 0) }))
        .filter(({ r }) => r < 39)
        .sort((a, b) => a.r - b.r)
        .slice(0, 22);
      const keep = new Set(order.map(({ s }) => s));
      for (const [s, m] of people)
        if (!keep.has(s)) {
          m.dispose();
          people.delete(s);
        }
      for (const { s } of order)
        if (!people.has(s)) {
          const m = pedestrian(s.seed, 'bystander');
          m.root.name = 'Kerstmarktbezoeker';
          m.root.rotation.y = s.yaw;
          people.set(s, m);
          scene.add(m.root);
        }
    }
    for (const [s, m] of people) {
      m.root.position.set(s.x, floor(s.x, s.z), s.z);
      m.root.visible = Math.hypot(s.x - p.x, s.z - p.z) > 0.65;
      m.update(dt, 0);
    }
  }
  return { update, clear };
}

export function christmasMarket(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  still: boolean,
  changed: () => void,
) {
  let world: ReturnType<typeof buildMarket> | undefined;
  let overlay: WalkGrid | undefined;
  let source: T.Group | undefined;
  let grade = -1;
  let loading = false,
    disposed = false,
    active = false,
    failed = false;
  const people = visitors(scene, floor);
  const motion = new WheelMotion(still);
  let wind = 0,
    seat: number | undefined,
    paused = false,
    lookBack = false;
  const ground = (u: number, d: number) => {
    const at = marketPoint(u, d);
    return floor(at.x, at.z);
  };
  function leave() {
    seat = undefined;
    paused = false;
    lookBack = false;
  }
  function close() {
    leave();
    people.clear();
    world?.dispose();
    world = undefined;
    overlay = undefined;
    active = false;
    failed = false;
    changed();
  }
  function open() {
    active = true;
    if (loading || source) return;
    failed = false;
    loading = true;
    void modelFile('Kerstmarkt')
      .then((g) => {
        if (!disposed) source = g.scene;
      })
      .catch((e) => {
        failed = true;
        console.warn('Market unavailable', e);
      })
      .finally(() => {
        loading = false;
      });
  }
  function current() {
    return motion.cabins[seat ?? 0];
  }
  function enter() {
    if (!world) return;
    seat = motion.board();
    paused = still;
    lookBack = false;
  }
  function update(nav: WalkGrid, p: Point, dt: number, revision: number) {
    if (!active || !source) return nav;
    if (!world || grade !== revision) {
      grade = revision;
      world?.dispose();
      world = buildMarket(source, ground);
      scene.add(world.root);
      overlay ??= nav.withFixtures(winterFixtures());
      if (seat === undefined && !overlay.positionOpen(p) && nav.positionOpen(p)) Object.assign(p, overlay.nearest(p));
      changed();
    }
    const visible = Math.hypot(p.x - centre.x, p.z - centre.z) < 360;
    if (!visible) {
      if (world.root.visible) people.clear();
      world.root.visible = false;
      return overlay!;
    }
    world.root.visible = true;
    const moving = !paused && (!still || seat !== undefined);
    motion.update(dt, moving);
    if (!still) wind += dt * 0.285;
    world.tick(motion, wind, seat !== undefined, dt);
    if (seat !== undefined) {
      const { u, roll } = current();
      const q = marketPoint(u + Math.sin(roll) * 1.13, wheel.d + (lookBack ? 0.794 : -0.46));
      p.x = q.x;
      p.z = q.z;
    }
    people.update(p, dt, seat !== undefined);
    return overlay!;
  }
  function height(x: number, z: number) {
    if (!world || Math.abs(x - centre.x) > 86 || Math.abs(z - centre.z) > 86) return -Infinity;
    const h = marketTop({ x, z });
    return Number.isFinite(h) ? floor(x, z) + h + 0.42 : -Infinity;
  }
  function elevation() {
    const { y, roll } = current();
    return (world?.deck ?? 0) + y - 1.13 * Math.cos(roll);
  }
  function aim(reverse = false) {
    lookBack = reverse;
    return centre.yaw + (lookBack ? Math.PI - 0.756 : 0.446);
  }
  return {
    open,
    close,
    update,
    height,
    elevation,
    leave,
    enter,
    aim,
    dispose() {
      disposed = true;
      close();
    },
    get active() {
      return active;
    },
    get ready() {
      return !!world;
    },
    get failed() {
      return failed;
    },
    get aboard() {
      return seat !== undefined;
    },
    get back() {
      return lookBack;
    },
    get braking() {
      return paused && motion.speed > 0;
    },
    get stopped() {
      return paused;
    },
    get lights() {
      return world?.root.visible ? world.lights : [];
    },
    get grid() {
      return overlay;
    },
    pause() {
      paused = !paused;
    },
    here(p: Point) {
      return active && onSquare(p);
    },
  };
}
