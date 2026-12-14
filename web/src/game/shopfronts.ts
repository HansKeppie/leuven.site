import * as THREE from 'three';
import { loadStreetMaterials, loadStreetStone } from './materials.ts';
import { dressMarketWall, marketMasonry, type MarketWall } from './marketFacade.ts';
import { dressEasternFront } from './easternFront.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { U } from '../engine/env.ts';

type Front = [number, number, number, number, string, number, MarketWall?];

// Paint and canvas swatches in sRGB. Muted joinery and contrasting sign
// lettering keep even the narrow, four-metre houses readable down the square.
const finishes = [
  ['#284237', '#a5976c', '#485b45'],
  ['#4e302a', '#b69c75', '#92503d'],
  ['#514b43', '#c4b498', '#82795f'],
  ['#243f45', '#a69c7d', '#436469'],
  ['#4c3730', '#b29975', '#79765a'],
  ['#35454d', '#c0ad89', '#566479'],
];
const signs: Record<string, string[]> = {
  pub: ['BIERHUIS', 'ESTAMINET', 'BIERCAFÉ'],
  bar: ['BAR', 'APERITIEF'],
  restaurant: ['BRASSERIE', 'EETHUIS', 'BISTRO'],
  cafe: ['KOFFIEHUIS', 'KOFFIE'],
  fast_food: ['FRITUUR', 'KEUKEN'],
};

// Simple, original enamel emblems at a resolution of 64 × 64.
const emblems = [
  'M21 14 L43 14 L40 27 Q39 34 32 34 Q25 34 24 27 Z M32 34 V45 M24 46 H40 M24 20 H40',
  'M19 23 H40 V32 Q40 41 30 41 Q20 41 20 32 Z M40 24 Q50 23 46 31 Q44 34 40 33 M16 45 H45 M25 19 Q29 16 26 12 M32 19 Q36 16 33 12',
  'M20 15 V27 Q20 32 25 32 Q30 32 30 27 V15 M25 15 V47 M40 15 Q34 21 35 33 H40 M40 15 V48',
  'M32 13 Q29 17 24 21 Q15 28 24 39 Q27 44 32 48 Q37 44 41 39 Q49 30 42 21 Q37 17 32 13 Z M21 25 L32 33 L43 25 M22 33 L32 42 L42 33 M32 13 V23',
];
function fasciaAtlas() {
  const keys = Object.values(signs).flat();
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  const plaqueRow = keys.length + emblems.length;
  const rows = plaqueRow + 1;
  canvas.height = rows * 64;
  const g = canvas.getContext('2d')!;
  keys.forEach((text, i) => {
    const y = i * 64 + 32;
    g.font = 'bold 34px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#211e18';
    g.fillText(text.split('').join(' '), 257, y + 2);
    g.fillStyle = '#ead3a2';
    g.fillText(text.split('').join(' '), 256, y);
    const half = g.measureText(text.split('').join(' ')).width / 2 + 19;
    g.strokeStyle = '#c9ad77';
    g.lineWidth = 2;
    for (const side of [-1, 1]) {
      const x = 256 + side * half;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + side * 19, y);
      g.stroke();
      g.beginPath();
      g.arc(x, y, 2.5, 0, Math.PI * 2);
      g.fill();
    }
  });
  emblems.forEach((glyph, i) => {
    g.save();
    g.translate(224, (keys.length + i) * 64);
    g.strokeStyle = '#e5c992';
    g.lineWidth = 2.2;
    g.beginPath();
    g.ellipse(32, 32, 28, 30, 0, 0, Math.PI * 2);
    g.stroke();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.stroke(new Path2D(glyph));
    g.restore();
  });
  g.textAlign = 'left';
  g.fillStyle = '#eceadf';
  g.font = 'bold 15px sans-serif';
  g.fillText('Universiteitshal', 199, plaqueRow * 64 + 24);
  g.font = '12px sans-serif';
  g.fillText('Oude Markt 13', 199, plaqueRow * 64 + 43);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, keys, rows, plaqueRow };
}

function skin() {
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = [];
  return {
    add(corners: THREE.Vector3[], u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
      const i = positions.length / 3;
      for (const p of corners) positions.push(p.x, p.y, p.z);
      uvs.push(u0, v0, u1, v0, u0, v1, u1, v1);
      indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
    },
    geometry() {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    },
  };
}

function build(fronts: Front[], floor: (x: number, z: number) => number, interior: THREE.Texture, stone: THREE.Texture, stoneNormal: THREE.Texture, replaced: ReadonlySet<number>) {
  const group = new THREE.Group();
  group.name = 'Market shopfronts';
  const masonry = marketMasonry(stone, stoneNormal);
  const panes = skin(),
    letters = skin(),
    atlas = fasciaAtlas();
  // Cull whole blocks at street level. A view across one doorway need not
  // submit the cornices, sashes and awnings on the far side of the market.
  const blocks = new Map<string, { matrices: THREE.Matrix4[]; colors: THREE.Color[] }>();
  const glassAxes: number[] = [],
    rooms: number[] = [];
  const previous: { x: number; z: number; room: number; word: string }[] = [];
  const lights: THREE.Vector3[] = [];
  const stamp = new THREE.Object3D();
  for (const [ax, az, bx, bz, kind, id, wall] of fronts) {
    // Both the hotel arches and restaurant entry belong to the Tafelrond model.
    if (id === 4489500706) continue;
    const w = Math.hypot(bx - ax, bz - az) - 0.22;
    const dx = (bx - ax) / (w + 0.22),
      dz = (bz - az) / (w + 0.22);
    const x = (ax + bx) / 2,
      z = (az + bz) / 2,
      y = floor(x - dz * 0.45, z + dx * 0.45);
    const key = Math.floor(x / 32) + ',' + Math.floor(z / 36);
    let block = blocks.get(key);
    if (!block) {
      block = { matrices: [], colors: [] };
      blocks.set(key, block);
    }
    const { matrices, colors } = block;
    const bearing = -Math.atan2(dz, dx),
      half = w / 2;
    const seed = Math.imul(id | 0, 2654435761) >>> 0;
    const [paint, brass, canvas] = finishes[(seed >>> 8) % finishes.length];
    const project = (u: number, v: number, d: number) =>
      new THREE.Vector3(x + dx * u - dz * d, y + v, z + dz * u + dx * d);
    const box = (
      u: number,
      v: number,
      d: number,
      sx: number,
      sy: number,
      sz: number,
      color: string,
      pitch = 0,
    ) => {
      stamp.position.copy(project(u, v, d));
      stamp.rotation.set(pitch, bearing, 0, 'YXZ');
      stamp.scale.set(sx, sy, sz);
      stamp.updateMatrix();
      matrices.push(stamp.matrix.clone());
      colors.push(new THREE.Color(color));
    };
    const rect = (left: number, right: number, bottom: number, top: number, depth: number) => [
      project(left, bottom, depth),
      project(right, bottom, depth),
      project(left, top, depth),
      project(right, top, depth),
    ];
    const top = 2.95 + ((seed >>> 24) % 4) * 0.11;
    if (wall) {
      const addBox = (matrix: THREE.Matrix4, color: string) => {
        matrices.push(matrix.clone());
        colors.push(new THREE.Color(color));
      };
      const addPane = (corners: THREE.Vector3[], [alongX, alongZ]: [number, number], room: number) => {
        panes.add(corners);
        for (let i = 0; i < 4; i++) {
          glassAxes.push(alongX, alongZ);
          rooms.push(room);
        }
      };
      if (id < 0) {
        if (replaced.has(id)) continue;
        dressEasternFront(wall, kind, seed, y, addBox, addPane, masonry.add, (corners) =>
          letters.add(corners, 192 / 512, 0, 320 / 512, 1 / atlas.rows));
        continue;
      }
      dressMarketWall(wall, seed, y + top - wall.base, addBox, addPane, masonry.add);
    }
    if (replaced.has(id)) continue;
    // The full front covers the shader's anonymous windows. Inset glazing,
    // stiles, raised timber fielding and a weathered stone plinth sit in front.
    lights.push(project(0, 2.13, .55));
    box(0, top / 2 - 0.16, 0.045, w, top + 0.32, 0.1, paint);
    box(0, 0.09, 0.16, w + 0.06, 0.22, 0.33, '#77746b');
    box(0, 0.19, 0.15, w, 0.065, 0.3, '#a8a095');
    const doorSide = seed & 1 ? -1 : 1;
    const door = doorSide * (half - 0.78);
    const post = door - doorSide * 0.61;
    // Interior extends behind both the door and the display glass. A shared
    // façade-wide UV keeps views through adjacent panes continuous.
    const nearby = previous.filter((v) => Math.hypot(v.x - x, v.z - z) < 12);
    const choices =
      kind === 'restaurant' ? [2, 1, 0, 3] : kind === 'cafe' ? [1, 0, 2, 3] : [0, 3, 2, 1];
    const roomStart = (seed >>> 18) % choices.length;
    const preferred = [...choices.slice(roomStart), ...choices.slice(0, roomStart)];
    const room = preferred.find((n) => nearby.every((v) => v.room !== n)) ?? preferred[0];
    panes.add(rect(-half + 0.12, half - 0.12, 0.5, top - 0.36, 0.108));
    for (let i = 0; i < 4; i++) {
      glassAxes.push(dx, dz);
      rooms.push(room + (seed & 8 ? 4 : 0));
    }
    box(door, 0.34, 0.154, 1.1, 0.36, 0.15, paint);
    box(door, 0.32, 0.232, 0.81, 0.21, 0.028, brass);
    box(door, 0.32, 0.251, 0.76, 0.17, 0.028, paint);
    box(door + doorSide * 0.36, 1.02, 0.246, 0.035, 0.23, 0.069, brass);
    box(door + doorSide * 0.36, 1.02, 0.289, 0.036, 0.16, 0.036, brass);
    const left = doorSide < 0 ? post : -half,
      right = doorSide < 0 ? half : post;
    const bays = Math.max(1, Math.round((right - left) / 1.52)),
      unit = (right - left) / bays;
    box((left + right) / 2, 0.4, 0.153, right - left, 0.52, 0.16, paint);
    box((left + right) / 2, 0.64, 0.2, right - left, 0.074, 0.29, brass);
    for (let i = 0; i < bays; i++) {
      const u = left + unit * (i + 0.5);
      box(u, 0.41, 0.243, unit - 0.22, 0.29, 0.035, brass);
      box(u, 0.41, 0.267, unit - 0.27, 0.24, 0.029, paint);
      if (i) box(left + unit * i, top * 0.49, 0.163, 0.077, top - 0.62, 0.16, paint);
      // Narrow fixed transom and paired casement leaves.
      if (unit > 1.3) box(u, top - 0.61, 0.161, 0.036, 0.5, 0.12, brass);
    }
    const transom = top - 0.88;
    box(0, transom, 0.169, w, 0.085, 0.16, paint);
    box(door, 2.16, 0.183, 1.1, 0.078, 0.18, paint);
    for (const u of [-half + 0.1, post, half - 0.1]) {
      box(u, top / 2, 0.165, 0.2, top, 0.24, paint);
      box(u, 0.52, 0.22, 0.27, 0.68, 0.26, paint);
      box(u, top - 0.41, 0.209, 0.28, 0.13, 0.27, brass);
      box(u, top - 0.31, 0.22, 0.32, 0.11, 0.31, paint);
      for (const v of [-0.045, 0.045]) box(u + v, 1.55, 0.29, 0.015, 1.27, 0.018, brass);
    }
    box(0, top - 0.16, 0.17, w + 0.04, 0.39, 0.26, paint);
    box(0, top - 0.34, 0.25, w + 0.07, 0.04, 0.32, brass);
    box(0, top + 0.04, 0.21, w + 0.14, 0.12, 0.43, paint);
    box(0, top + 0.104, 0.23, w + 0.23, 0.045, 0.48, '#938c7d');
    const words = signs[kind] ?? signs.cafe;
    const wordStart = (seed >>> 12) % words.length;
    const alternatives = [...words.slice(wordStart), ...words.slice(0, wordStart)];
    const name = alternatives.find((w) => nearby.every((v) => v.word !== w)) ?? alternatives[0];
    const row = atlas.keys.indexOf(name);
    previous.push({ x, z, room, word: name });
    const sw = Math.min(w - 0.49, 3.8);
    letters.add(
      rect(-sw / 2, sw / 2, top - 0.322, top - 0.006, 0.31),
      0,
      1 - (row + 1) / atlas.rows,
      1,
      1 - row / atlas.rows,
    );
    if ((seed >>> 4) % 3 === 0) {
      // A blade sign reads lengthwise down the row. The same enamel emblem is
      // painted on both faces of the sign below its iron bracket.
      const u = doorSide * (half - 0.47),
        base = top + 0.58;
      box(u, base + 0.43, 0.094, 0.13, 0.68, 0.14, paint);
      box(u, base + 0.8, 0.66, 0.054, 0.06, 1.2, brass);
      box(u, base + 0.61, 0.48, 0.034, 0.038, 0.87, paint, -0.41);
      for (const d of [0.58, 1.08]) box(u, base + 0.69, d, 0.024, 0.2, 0.024, brass);
      box(u, base + 0.21, 0.83, 0.082, 0.72, 0.72, brass);
      box(u, base + 0.21, 0.83, 0.093, 0.65, 0.65, paint);
      const glyph =
        kind === 'cafe' ? 1 : kind === 'restaurant' || kind === 'fast_food' ? 2 : seed & 32 ? 3 : 0;
      const r = atlas.keys.length + glyph;
      for (const side of [-1, 1]) {
        const left = 0.83 + side * 0.272,
          right = 0.83 - side * 0.272,
          plane = u + side * 0.048;
        letters.add(
          [
            project(plane, base - 0.077, left),
            project(plane, base - 0.077, right),
            project(plane, base + 0.497, left),
            project(plane, base + 0.497, right),
          ],
          224 / 512,
          1 - (r + 1) / atlas.rows,
          288 / 512,
          1 - r / atlas.rows,
        );
      }
    }
    // Folding arms suspend a shallow canopy above head height.
    if (seed % 5 < 3 && w > 3.5) {
      const aw = w - 0.44,
        reach = 0.8 + ((seed >>> 6) % 6) * 0.12,
        rise = 0.31;
      const front = top + 0.14,
        pitch = Math.atan2(rise, reach),
        length = Math.hypot(reach, rise);
      const stripes = (seed >>> 16) % 3 !== 0,
        count = stripes ? Math.max(9, Math.round(aw / 0.235) | 1) : 1;
      const fabricH = front + rise / 2;
      for (let i = 0; i < count; i++) {
        const color = i % 2 || !stripes ? canvas : '#bcb09a';
        const u = ((i + 0.5) * aw) / count - aw / 2;
        box(u, fabricH, 0.2 + reach / 2, aw / count + 0.003, 0.028, length, color, pitch);
        box(u, front - 0.066, 0.2 + reach, aw / count + 0.003, 0.13, 0.031, color);
      }
      for (const u of [-aw * 0.39, aw * 0.39]) {
        const lower = front - 0.46;
        box(
          u,
          lower + 0.215,
          0.2 + reach / 2,
          0.026,
          0.026,
          Math.hypot(reach, 0.43),
          brass,
          -Math.atan2(0.43, reach),
        );
        box(u, lower + 0.1, 0.2, 0.06, 0.22, 0.12, paint);
      }
    }
  }
  const structural = new THREE.MeshStandardMaterial({
    roughness: 0.8,
    metalness: 0.06,
  });
  const geometry = new THREE.BoxGeometry();
  const solids: THREE.InstancedMesh[] = [];
  for (const [key, { matrices, colors }] of blocks) {
    const mesh = new THREE.InstancedMesh(geometry, structural, matrices.length);
    mesh.name = 'Market joinery ' + key;
    for (let i = 0; i < matrices.length; i++) {
      mesh.setMatrixAt(i, matrices[i]);
      mesh.setColorAt(i, colors[i]);
    }
    mesh.computeBoundingSphere();
    solids.push(mesh);
  }
  const surfaces = [...solids, ...masonry.meshes()];
  group.add(...surfaces);

  const glazing = new THREE.ShaderMaterial({
    uniforms: { interior: { value: interior }, uNight: U.uNight, uFogCol: U.uFogCol },
    vertexShader: `
      attribute vec2 facadeAxis;
      attribute float room;
      varying vec2 vUV,vAxis;
      varying float vRoom;
      varying vec3 vWorld;
      void main(){
        vUV=uv; vAxis=facadeAxis; vRoom=room;
        vWorld=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
      }`,
    fragmentShader: `
      uniform sampler2D interior;
      uniform float uNight;
      uniform vec3 uFogCol;
      varying vec2 vUV,vAxis;
      varying float vRoom;
      varying vec3 vWorld;
      void main(){
        vec3 eye=normalize(cameraPosition-vWorld);
        vec2 normal=vec2(-vAxis.y,vAxis.x);
        float face=max(.02,dot(eye.xz,normal));
        vec2 slide=vec2(dot(eye.xz,vAxis),eye.y)*min(.18,.065/face);
        vec2 uv=clamp(.05+.9*vUV-slide,.004,.996);
        if(vRoom>3.5)uv.x=1.-uv.x;
        vec2 tile=vec2(mod(vRoom,2.),1.-floor(mod(vRoom,4.)*.5));
        vec3 room=texture2D(interior,(tile+uv)*.5).rgb;
        float reflection=.070+.69*pow(1.-face,3.);
        float darkness=mix(1.,.18,uNight);
        vec3 sky=mix(vec3(.12,.15,.154),vec3(.39,.49,.53),smoothstep(-.30,.16,-eye.y))*darkness;
        vec3 color=mix(room*.68,sky,reflection);
        if(vRoom>=8. && vRoom<40.){
          // Recessed upper casements catch the sky at oblique angles. Behind
          // their sashes, different rooms show a linen curtain, roller or blind.
          float key=vRoom-8.;
          vec2 inner=clamp(.05+.9*vUV-slide*.5,.005,.995);
          float clothWidth=.09+.16*fract(key*.427);
          float tie=1.-.53*exp(-pow((inner.y-.39)*4.7,2.));
          float edge=min(inner.x,1.-inner.x);
          float curtain=1.-smoothstep(clothWidth*tie-.009,clothWidth*tie+.009,edge);
          if(mod(key,5.)<1.) curtain=0.;
          float folds=.69+.21*cos(inner.x*146.+inner.y*3.)+.09*cos(inner.x*285.);
          vec3 cloth=mix(vec3(.30,.27,.20),vec3(.50,.46,.39),fract(key*.741))*folds;
          float blindHeight=.10+.74*fract(key*.37);
          float blind=step(3.,mod(key,7.))*smoothstep(1.-blindHeight-.012,1.-blindHeight,inner.y);
          float slat=fract(inner.y*31.);
          vec3 shade=mix(vec3(.22,.193,.14),vec3(.38,.343,.26),smoothstep(.06,.32,slat));
          vec3 background=mix(room*.115+vec3(.019,.024,.024),cloth,curtain);
          background=mix(background,shade,blind);
          float ray=dot(eye.xz,vAxis);
          float streetline=.52+.105*sin(ray*5.+key*.234)-.035*cos(ray*16.);
          float upperSky=smoothstep(streetline-.06,streetline+.035,inner.y-.24*eye.y);
          vec3 street=mix(vec3(.057,.073,.070),vec3(.29,.38,.42),upperSky);
          color=mix(background,street,.19+.59*pow(1.-face,2.4))*mix(darkness,1.,step(.84,fract(key*.677)));
          color*=.75+.25*smoothstep(0.,.17,min(inner.x,1.-inner.y));
        }
        if(vRoom>=40.){
          // The hall has uncurtained, fine-paned sash windows. Keep the
          // interior dim and reflect the street trees and sky in the glass.
          float skyLine=smoothstep(.35,.68,vUV.y-eye.y*.4+.08*sin(dot(eye.xz,vAxis)*7.));
          vec3 reflected=mix(vec3(.067,.080,.072),vec3(.31,.36,.38),skyLine);
          float angle=1.-face;
          color=mix(room*.14+vec3(.023,.026,.026),reflected,.33+.49*angle*angle)*darkness;
        }
        float distanceToEye=distance(cameraPosition,vWorld);
        color=mix(color,uFogCol,1.-exp(-.000026*distanceToEye*distanceToEye));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const pg = panes.geometry();
  pg.setAttribute('facadeAxis', new THREE.Float32BufferAttribute(glassAxes, 2));
  pg.setAttribute('room', new THREE.Float32BufferAttribute(rooms, 1));
  group.add(new THREE.Mesh(pg, glazing));
  const signage = new THREE.MeshBasicMaterial({
    map: atlas.texture,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.16,
  });
  group.add(new THREE.Mesh(letters.geometry(), signage));
  return {
    group,
    surfaces,
    lights,
    dispose() {
      group.removeFromParent();
      for (const mesh of solids) mesh.dispose();
      const geometries = new Set(group.children.map((obj) => (obj as THREE.Mesh).geometry));
      for (const item of geometries) item.dispose();
      structural.dispose();
      masonry.dispose();
      glazing.dispose();
      signage.dispose();
      atlas.texture.dispose();
    },
  };
}

/** The map continues using its original single city-scale building material. */
export function addShopfronts(
  renderer: THREE.WebGLRenderer,
  camera: THREE.Camera,
  scene: THREE.Scene,
  floor: (x: number, z: number) => number,
  signal: AbortSignal,
  replaced: ReadonlySet<number>,
) {
  let art: ReturnType<typeof build> | undefined;
  let textures: THREE.Texture[] = [];
  let removed = false;
  void (async () => {
    const response = await fetch('/game/shopfronts.json', { signal });
    if (!response.ok) return;
    const fronts: Front[] = await response.json();
    if (signal.aborted || removed) return;
    const loader = new THREE.TextureLoader();
    const [image, [stone, stoneNormal]] = await Promise.all([
      loader.loadAsync('/game/materials/market-interiors.webp'),
      loadStreetStone(renderer),
      loadStreetMaterials(renderer),
    ]);
    if (signal.aborted || removed) {
      image.dispose();
      return;
    }
    textures = [image];
    image.colorSpace = THREE.SRGBColorSpace;
    image.anisotropy = 6;
    const prepared = build(fronts, floor, image, stone, stoneNormal, replaced);
    receiveStreetSun(prepared.group);
    try {
      await renderer.compileAsync(prepared.group, camera, scene);
      if (!signal.aborted && !removed) {
        scene.add(prepared.group);
        art = prepared;
      }
    } finally {
      if (!art) prepared.dispose();
    }
  })().catch((e: unknown) => {
    if (!signal.aborted && !removed) console.warn('Market shopfronts unavailable', e);
  });
  return {
    get surfaces() { return art?.surfaces ?? []; },
    get lights() { return art?.lights ?? []; },
    dispose() {
      removed = true;
      art?.dispose();
      for (const texture of textures) texture.dispose();
    },
  };
}
