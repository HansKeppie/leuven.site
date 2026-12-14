import * as T from 'three';
import { U, shopUniforms } from '../engine/env.ts';
import { modelFile, pedestrian } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import type { GameAudio } from './audio.ts';
import { ground, localPitch, penaltySpot, stadiumPoint, riverside } from '../../../shared/denDreef.ts';
import type { Explorer } from '../../../shared/game.ts';
import { Football, ballRadius, scoreKey, keeperLine, kickDuration } from './football.ts';

function grass(ball: T.Vector3, player: T.Vector3, keeper: T.Vector3) {
  const m = new T.MeshStandardMaterial({ roughness: 0.976 });
  m.customProgramCacheKey = () => 'dreef-grass';
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      roundBall: { value: ball },
      boots: { value: player },
      defender: { value: keeper },
      afterDark: U.uLamps,
    });
    shader.vertexShader =
      'varying vec3 local;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocal=position;');
    shader.fragmentShader =
      `
varying vec3 local;
uniform vec3 roundBall,boots,defender;
uniform float afterDark;
float border(float d,float w,float aa){return 1.-smoothstep(w-aa,w+aa,abs(d));}
float rectLine(vec2 p,vec2 size,float a){
  vec2 q=abs(p)-size;
  return border(max(q.x,q.y),.062,a);
}
float fibre(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
  vec2 p=local.xz,q=abs(p);
  float aa=clamp(.65*length(fwidth(p)),.001,.33);
  float mowed=step(.5,fract((p.x+52.5)/10.5))*.157+step(.5,fract(p.y/11.16))*.064;
  float noise1=fibre(floor(p*vec2(71.,36.)));
  float noise2=fibre(floor(p*vec2(9.,6.)));
  float detail=.531*(noise1-.5)*(1.-smoothstep(.007,.062,aa))+.12*(noise2-.5);
  vec3 turf=mix(vec3(.047,.214,.043),vec3(.21,.435,.047),.38+detail);
  float margin=max(q.x-52.5,q.y-33.5);
  turf*=.911+mowed+detail*.36;
  if(margin>0.) turf*=.771;
  float paint=rectLine(p,vec2(52.5,33.5),aa);
  if(margin<.04){
    float circle=length(p);
    float area=length(q-vec2(41.5,0.));
    paint=max(paint,rectLine(q-vec2(52.5,0.),vec2(16.5,20.16),aa));
    paint=max(paint,rectLine(q-vec2(52.5,0.),vec2(5.5,9.16),aa));
    if(q.x<36.)paint=max(paint,border(area-9.15,.058,aa));
    paint=max(paint,border(p.x,.057,aa));
    paint=max(paint,border(circle-9.15,.059,aa));
    paint=max(paint,border(length(q-vec2(52.5,33.5))-1.,.06,aa));
    paint=max(paint,1.-smoothstep(.134-aa,.134+aa,min(circle,area)));
  }
  float shade=1.-.73*exp(-48.*dot(p-roundBall.xz,p-roundBall.xz))/(1.+roundBall.y*2.);
  shade*=1.-.512*exp(-7.*dot(p-boots.xz,p-boots.xz));
  shade*=1.-.48*exp(-6.*dot(p-defender.xz,p-defender.xz));
  diffuseColor.rgb=mix(turf,vec3(.86,.917,.768),paint*.963)*shade;
`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
  outgoingLight+=diffuseColor.rgb*(.128+afterDark*.954);
  #include <opaque_fragment>`,
        );
  };
  return m;
}

// The same gauge as the Blender terraces. Read the letters from the pitch.
const letters: Record<string, string[]> = {
  O: ['01110', '11011', '11011', '11011', '11011', '11011', '01110'],
  H: ['11011', '11011', '11011', '11111', '11011', '11011', '11011'],
  L: ['11000', '11000', '11000', '11000', '11000', '11000', '11111'],
  E: ['11111', '11000', '11000', '11110', '11000', '11000', '11111'],
  U: ['11011', '11011', '11011', '11011', '11011', '11011', '01110'],
  V: ['11011', '11011', '11011', '11011', '01010', '01010', '00100'],
  N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
};
function lettering(line: string, column: number, row: number) {
  const i = column - (102 - line.length * 12);
  if (i < 0 || row < 0 || row >= 7) return false;
  return letters[line[Math.floor(i / 24)]]?.[6 - row]?.[Math.floor((i % 24) / 4)] === '1';
}

function terraces(root: T.Group, source: (s: string) => T.Mesh, instances: T.InstancedMesh[], mat: T.Material) {
  const object = new T.Object3D();
  let seed = 827;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (a: number[]) => a[Math.floor(random() * a.length)];
  const jackets = [
    0xe9e5d7, 0xf2f0ed, 0xe9e9dc, 0xf7f8fc, 0x293853, 0x254557, 0xb23434, 0x4c8258, 0x1e252a, 0x6d9077, 0xb9975a,
  ];
  const hair = [0x302526, 0x291e1a, 0x5b3931, 0x785643, 0xbaa772, 0x8c8075];
  const skin = [0xc5885d, 0xbc8157, 0x8e573d, 0xf3b695, 0xd18d67, 0x724230];
  const cheers: T.InstancedMesh[] = [];
  const placements = [
    [8, 0, -37.4, 0],
    [8, 0, 37.4, Math.PI],
    [5, -58.55, 0, Math.PI * 0.5],
    [5, 58.55, 0, -Math.PI * 0.5],
  ];
  for (const [which, [blocks, x, z, yaw]] of placements.entries()) {
    const stand = new T.Group();
    stand.name = ['OH Leuven', 'OHL OHL', 'West', 'East'][which];
    stand.position.set(x, 0, z);
    stand.rotation.y = yaw;
    root.add(stand);
    const batches = new Map<string, { matrix: T.Matrix4; color: number }[]>();
    const push = (id: string, color: number) => {
      const list = batches.get(id) ?? [];
      list.push({ matrix: object.matrix.clone(), color });
      batches.set(id, list);
    };
    for (let i = 0; i < blocks; i++)
      for (let row = 0; row < (which === 1 ? 21 : which === 0 ? 13 : 12); row++) {
        const tier = which === 1 && row >= 9;
        const j = tier ? row - 9 : row;
        const y = 0.72 + j * 0.416 + (tier ? 5.62 : 0);
        const depth = -0.34 - 0.806 * j - (tier ? 10.1 : 0);
        for (let k = 0; k < 26; k++) {
          const side = (k - 12.5) * 0.51;
          const u = (i - (blocks - 1) / 2) * 13.64 + side;
          if (Math.abs(side) < 0.77 || (!tier && which === 1 && Math.abs(u) < 2.33)) continue;
          const logo =
            (which === 0 && lettering('OHLEUVEN', i * 26 + k, Math.floor((j - 1) * 0.632))) ||
            (tier && lettering('OHL OHL', i * 26 + k, Math.floor((j - 1) * 0.68)));
          object.position.set(u, y, depth);
          object.rotation.y = 0;
          object.scale.setScalar(1);
          object.updateMatrix();
          push('Zitje', logo ? 0xfffbf0 : pick([0x26313d, 0x2d3740, 0x454954, 0x353942, 0x47535d]));
          if (random() > (which >= 2 ? 0.705 : tier || which === 0 ? 0.104 : 0.557)) continue;
          const cheer = random() < 0.228 ? '1' : '0';
          object.scale.setScalar(random() * 0.188 + 0.881);
          object.position.y += random() * 0.06;
          object.rotation.y = random() * 0.48 - 0.24;
          object.updateMatrix();
          push('Broek' + cheer, 0xffffff);
          push('Trui' + cheer, logo ? 0xfefefa : pick(jackets));
          push('Gezicht' + cheer, pick(skin));
          push('Kapsel' + cheer, pick(hair));
        }
      }
    for (const [name, set] of batches) {
      const mesh = new T.InstancedMesh(source(name).geometry, mat, set.length);
      mesh.name = name;
      for (const [i, v] of set.entries()) {
        mesh.setMatrixAt(i, v.matrix);
        mesh.setColorAt(i, new T.Color(v.color));
      }
      stand.add(mesh);
      instances.push(mesh);
      if (name.endsWith('1')) cheers.push(mesh);
    }
  }
  return cheers;
}

// Knotted goal net. The ball pushes a local wave into the back panel.
function net() {
  const geometry = new T.BufferGeometry();
  const coords: number[] = [];
  const line = (u: number, y: number, d: number, a: number, b: number, c: number) => coords.push(u, y, d, a, b, c);
  for (let i = 0; i <= 60; i++) {
    const d = -3.66 + (7.32 * i) / 60;
    for (let j = 0; j < 20; j++) {
      const y = (j * 2.44) / 20;
      line(54.618, y, d, 54.618, y + 0.122, d);
      line(52.5 + j * 0.1059, 2.44, d, 52.5 + (j + 1) * 0.1059, 2.44, d);
    }
  }
  for (let i = 0; i <= 20; i++) {
    const y = (i * 2.44) / 20;
    for (let j = 0; j < 60; j++) {
      const d = -3.66 + j * 0.122;
      line(54.618, y, d, 54.618, y, d + 0.122);
    }
    line(52.5, 2.44 - i * 0.122, -3.66, 54.618, 2.44 - i * 0.122, -3.66);
    line(52.5, 2.44 - i * 0.122, 3.66, 54.618, 2.44 - i * 0.122, 3.66);
    line(52.5 + i * 0.1059, 2.44, -3.66, 52.5 + i * 0.1059, 2.44, 3.66);
    for (const d of [-3.66, 3.66]) line(52.5 + i * 0.1059, 0, d, 52.5 + i * 0.1059, 2.44, d);
  }
  const pos = new T.Float32BufferAttribute(coords, 3);
  geometry.setAttribute('position', pos);
  const lines = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({ color: 0xf0f0f3, transparent: true, opacity: 0.585 }),
  );
  lines.name = 'Doelnet';
  let last = 0;
  return {
    lines,
    update(n: Football['net'], side: number) {
      const t = n && n.side === side ? n.age : 0;
      if (t === last || (t > 1.3 && last > 1.3)) return;
      last = t;
      for (let i = 0; i < coords.length; i += 3) {
        if (coords[i] < 54.61) continue;
        const radius = n ? Math.hypot(n.d - coords[i + 2], n.y - coords[i + 1]) : 0;
        const phase = t - 0.041 - 0.056 * radius;
        pos.array[i] =
          coords[i] +
          (phase > 0 && t < 1.3 ? 0.63 * Math.sin(phase * 24) * Math.exp(-phase * 5.9 - radius * 1.516) : 0);
      }
      pos.needsUpdate = true;
    },
    dispose() {
      lines.material.dispose();
      geometry.dispose();
    },
  };
}

function flags(arena: T.Group) {
  const cloth = new T.PlaneGeometry(2.07, 1.39, 17, 7);
  const pos = cloth.getAttribute('position');
  const rest = pos.array.slice();
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const s = pos.getX(i) > 0,
      t = pos.getY(i) > 0;
    const c = new T.Color(s ? (t ? 0xfbfbf8 : 0x238353) : t ? 0xc4283c : 0xf9fbfc);
    colors.push(c.r, c.g, c.b);
  }
  cloth.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const mat = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.683 });
  const pole = new T.CylinderGeometry(0.026, 0.026, 2.739, 5);
  const steel = new T.MeshStandardMaterial({ color: 0xb5b6be });
  const groups: T.Group[] = [];
  for (const side of [-1, 1])
    for (const [i, d] of [-27.4, -21.45, -13.6, -7.2, 6.1, 13.43, 23.06, 29.52].entries()) {
      const row = [4, 8, 2, 6, 3, 7, 5, 8][i];
      const flag = new T.Group();
      const sheet = new T.Mesh(cloth, mat);
      sheet.position.set(1.035, 2.06, 0);
      const mast = new T.Mesh(pole, steel);
      mast.position.y = 1.37;
      flag.name = 'Sfeervlag';
      flag.add(sheet, mast);
      flag.position.set(side * (58.43 + row * 0.806), 1.53 + row * 0.416, d);
      flag.rotation.set(0, (-side * Math.PI) / 2, 0, 'YXZ');
      groups.push(flag);
      arena.add(flag);
    }
  return {
    wave(t: number) {
      for (let i = 0; i < pos.count; i++) {
        const u = rest[i * 3];
        const a = (u + 1.035) / 2.07;
        pos.setXYZ(
          i,
          u - 0.11 * a,
          rest[i * 3 + 1] - 0.224 * a * a + 0.096 * Math.sin(5.3 * t - 3 * u) * a,
          0.362 * Math.sin(6.11 * t - u * 3.71) * a,
        );
      }
      pos.needsUpdate = true;
      cloth.computeVertexNormals();
      for (const [i, g] of groups.entries()) g.rotation.z = Math.sin(t * (1.9 + (i % 3) * 0.44) + 2.16 * i) * 0.387;
    },
    dispose() {
      cloth.dispose();
      mat.dispose();
      steel.dispose();
      pole.dispose();
    },
  };
}

function scoreboard() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(new T.PlaneGeometry(10.21, 2.553), new T.MeshBasicMaterial({ map }));
  panel.name = 'Scorebord';
  panel.position.set(57.014, 8.917, 0);
  panel.rotation.y = -Math.PI * 0.5;
  let prev = '';
  function draw(game: Football) {
    const text = !game.active
      ? 'OH LEUVEN'
      : game.complete
        ? 'FULL TIME'
        : (game.result?.toUpperCase() ?? (game.challenge ? 'PENALTIES' : 'DEN DREEF'));
    const value = game.active ? [text, game.goals, game.attempts].join() : text;
    if (value === prev) return;
    prev = value;
    ctx.fillStyle = '#06132d';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = '#166bd2';
    ctx.fillRect(12, 12, 1000, 232);
    ctx.fillStyle = '#082547';
    ctx.fillRect(17, 17, 990, 222);
    ctx.fillStyle = game.active && game.result === 'Goal' ? '#ffcd57' : 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 110px Arial';
    ctx.fillText(text, 512, 97);
    ctx.font = 'bold 49px Arial';
    ctx.fillText(
      game.active
        ? game.goals + '   /   ' + (game.challenge ? 5 : game.attempts) + '      •      LEUVEN'
        : 'KING POWER AT DEN DREEF',
      512,
      192,
    );
    map.needsUpdate = true;
  }
  return {
    panel,
    draw,
    dispose() {
      panel.geometry.dispose();
      panel.material.dispose();
      map.dispose();
    },
  };
}

export function denDreef(scene: T.Scene, audio: GameAudio, changed: () => void, reduced: boolean) {
  const arena = new T.Group();
  arena.name = 'Den Dreef';
  arena.position.set(ground.x, ground.y, ground.z);
  arena.rotation.y = ground.yaw;
  const match = new Football(
    (cue) => audio.football(cue),
    (score) => {
      try {
        localStorage.setItem(scoreKey, String(score));
      } catch {}
    },
  );
  try {
    match.best = Math.min(5, Math.max(0, Number(localStorage.getItem(scoreKey)) || 0));
  } catch {}
  const mat = new T.MeshStandardMaterial({ roughness: 0.674, vertexColors: true, side: T.DoubleSide });
  mat.customProgramCacheKey = () => 'dreef-light';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.lighting = U.uLamps;
    shader.fragmentShader =
      'uniform float lighting;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     outgoingLight+=diffuseColor.rgb*(.154+lighting*.693);
     if(vColor.r>.99 && vColor.g>.941) outgoingLight+=vec3(1.,.959,.86)*(.352+lighting*3.);
     #include <opaque_fragment>`,
      );
  };
  const crowd = new T.MeshStandardMaterial({ roughness: 0.807, vertexColors: true, side: T.DoubleSide });
  const batched: T.InstancedMesh[] = [],
    casters: T.Mesh[] = [];
  const marker = new T.Mesh(
    new T.RingGeometry(0.183, 0.238, 42),
    new T.MeshBasicMaterial({ color: 0xffdf46, side: T.DoubleSide, depthTest: false, transparent: true }),
  );
  const border = new T.Mesh(
    new T.RingGeometry(0.152, 0.269, 42),
    new T.MeshBasicMaterial({ color: 0x112544, side: T.DoubleSide, depthTest: false, transparent: true }),
  );
  border.renderOrder = 28;
  marker.add(border);
  marker.name = 'Aim';
  marker.renderOrder = 29;
  marker.rotation.y = -Math.PI / 2;
  const ball = new T.Group();
  ball.name = 'Voetbal';
  const board = scoreboard();
  const supporters = flags(arena);
  const tower = new T.Group();
  const t = localPitch(riverside);
  tower.name = 'Riverside';
  tower.position.set(t.u, riverside.y - ground.y, t.d);
  tower.rotation.y = riverside.yaw - ground.yaw;
  arena.add(tower);
  const nets = [net(), net()];
  nets[0].lines.rotation.y = Math.PI;
  const playerPos = new T.Vector3(),
    keeperPos = new T.Vector3();
  const pitch = new T.Mesh(new T.BoxGeometry(115.84, 1.24, 73.364), grass(ball.position, playerPos, keeperPos));
  pitch.position.y = -0.62;
  pitch.name = 'Grasmat';
  const keeper = pedestrian(5, 'keeper');
  keeper.root.name = 'Doelman';
  const stand = new T.Group();
  stand.add(keeper.root);
  arena.add(stand, ball, pitch, board.panel, marker, ...nets.map((n) => n.lines));
  const axis = new T.Vector3(),
    before = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  let loading = false,
    disposed = false,
    retry = 0,
    time = 0;
  let cheers: T.InstancedMesh[] = [];
  function build(gltf: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    const source = (id: string) => gltf.scene.getObjectByName(id) as T.Mesh;
    for (const [parent, name] of [
      [arena, 'Stadion'],
      [tower, 'Riverside'],
    ] as const) {
      const linked = new Map<T.BufferGeometry, T.Mesh[]>();
      for (const node of source(name).children) {
        if (!(node instanceof T.Mesh)) continue;
        const list = linked.get(node.geometry) ?? [];
        list.push(node);
        linked.set(node.geometry, list);
      }
      for (const [g, parts] of linked) {
        const m = new T.InstancedMesh(g, mat, parts.length);
        m.name = parts[0].name.replace(/_\d+$/, '');
        for (const [i, p] of parts.entries()) {
          p.updateMatrix();
          m.setMatrixAt(i, p.matrix);
        }
        batched.push(m);
        casters.push(m);
        parent.add(m);
      }
    }
    ball.add(new T.Mesh(source('Bal').geometry, mat));
    cheers = terraces(arena, source, batched, crowd);
    receiveStreetSun(arena);
    scene.add(arena);
    changed();
  }
  function update(p: Explorer, dt: number) {
    const distance = Math.hypot(p.x - ground.x, p.z - ground.z);
    if (!arena.parent) {
      if (!loading && distance < 465 && performance.now() > retry) {
        loading = true;
        void modelFile('DenDreef')
          .then(build)
          .catch((err) => {
            loading = false;
            retry = performance.now() + 8200;
            if (!disposed) console.warn('Den Dreef unavailable', err);
          });
      }
      return;
    }
    arena.visible = distance < 546;
    if (!arena.visible) return;
    // Replace the coarse survey solids only within the four stands.
    const { uRooms, uRoomCount, uRoomSize } = shopUniforms;
    if (uRoomCount.value < uRooms.value.length) {
      const pos = stadiumPoint(0, 75),
        i = uRoomCount.value++;
      uRooms.value[i].set(pos.x, pos.z, Math.sin(ground.yaw), Math.cos(ground.yaw));
      uRoomSize.value[i].set(74.29, 21.87, 41.32, 129.44);
    }
    if (uRoomCount.value < uRooms.value.length) {
      const { x, z, yaw } = riverside,
        s = Math.sin(yaw),
        c = Math.cos(yaw);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x + s * 10.008, z + c * 10.008, s, c);
      uRoomSize.value[i].set(32, 23.944, 95, 20.36);
    }
    time += dt;
    if (!reduced && distance < 161) supporters.wave(time);
    const dark = U.uLamps.value;
    crowd.emissive.setScalar(0.032 * dark);
    const { u, d } = localPitch(p);
    playerPos.set(u, 0, d);
    const k = match.keeper;
    // The gloves reach the interception line in front of the body.
    stand.position.set(keeperLine + 0.46, 0.94 + k.lift, k.d);
    stand.rotation.set(0, -Math.PI / 2, -k.lean, 'YXZ');
    keeper.root.position.set(0, -0.94, 0);
    keeperPos.set(stand.position.x, 0, k.d);
    if (distance < 152) keeper.update(dt, 0, false, { kind: 'keeper', ...k });
    board.draw(match);
    const b = match.ball;
    ball.visible = match.active;
    before.copy(ball.position);
    ball.position.set(b.u, b.y, b.d);
    const travel = before.distanceTo(ball.position);
    if (travel > 0.0001 && travel < 2.8) {
      axis.subVectors(ball.position, before).cross(up).negate().normalize();
      ball.rotateOnWorldAxis(axis, travel / ballRadius);
    }
    marker.visible = match.challenge && !match.moving && !match.complete;
    marker.position.set(52.31, match.target.y, match.target.d);
    for (const [i, n] of nets.entries()) n.update(match.net, i === 0 ? -1 : 1);
    const jump = match.result === 'Goal' && match.moving ? 0.198 : 0.039;
    for (const [i, group] of cheers.entries())
      group.position.y = reduced ? 0 : jump * Math.abs(Math.sin(time * 4.68 + Math.floor(i / 4)));
  }
  let jacket: number | undefined;
  function camera(
    cam: T.PerspectiveCamera,
    p: Explorer,
    model: ReturnType<typeof pedestrian>,
    third: boolean,
    dt: number,
    speed: number,
  ) {
    if (!match.active) {
      if (jacket !== undefined) {
        model.setJacket(jacket);
        jacket = undefined;
      }
      return;
    }
    if (jacket === undefined) {
      jacket = model.jacket;
      model.setJacket(10);
    }
    const shoot = match.challenge;
    const { u, d } = localPitch(p);
    if (shoot) {
      const vertical = cam.aspect < 0.86;
      const pos = stadiumPoint(vertical ? 32.116 : 35.036, vertical ? 0.986 : 1.448);
      const look = stadiumPoint(52.5, 0);
      cam.position.set(pos.x, ground.y + (vertical ? 2.816 : 1.981), pos.z);
      cam.lookAt(look.x, ground.y + (vertical ? 1.373 : 1.943), look.z);
    } else if (third) {
      const margin = Math.max(
        0,
        Math.min(1, (49 - d) / 4, (57.1 - Math.abs(u)) / 4, (d + 36) / 4, Math.abs(u) < 1.76 ? 1 : (36.5 - d) / 4),
      );
      const view = new T.Vector3(0.574, 0.451, 3.717).applyQuaternion(cam.quaternion);
      cam.position.addScaledVector(view, margin);
      third = margin > 0.36;
    }
    model.root.visible = shoot || third;
    if (!model.root.visible) return;
    model.root.position.set(p.x, ground.y, p.z);
    const kick = match.kickPhase;
    const planting = kick < 1 && (match.elapsed < 0.39 || speed <= 0.19);
    const facing = shoot ? penaltySpot.yaw : planting ? match.strikeYaw : p.yaw;
    model.root.rotation.set(0, facing + Math.PI, 0, 'YXZ');
    if (planting || shoot || speed <= 0.19) model.update(dt, 0, false, { kind: 'strike', time: kick * kickDuration });
    else model.update(dt, speed, false, 'dribble');
  }
  return {
    match,
    update,
    camera,
    get ready() {
      return !!arena.parent;
    },
    get casters() {
      return arena.visible && arena.parent ? casters : [];
    },
    dispose() {
      disposed = true;
      arena.removeFromParent();
      for (const n of nets) n.dispose();
      supporters.dispose();
      board.dispose();
      keeper.dispose();
      mat.dispose();
      crowd.dispose();
      pitch.geometry.dispose();
      pitch.material.dispose();
      marker.geometry.dispose();
      marker.material.dispose();
      border.geometry.dispose();
      border.material.dispose();
      for (const m of batched) m.dispose();
    },
  };
}
