import * as THREE from 'three';
import { U } from '../engine/env.ts';

type Point = [number, number];
export type MarketWall = {
  a: Point;
  b: Point;
  style: number;
  tint: number;
  eaves: Point[];
  base: number;
};

// Opening proportions vary between the narrower houses and civic blocks.
const windows: Record<number, [number, number, number, number]> = {
  0: [2.95, 1.94, 0.5, 0.56],
  1: [3.15, 2.03, 0.53, 0.58],
  3: [3.45, 2.26, 0.55, 0.57],
  9: [3.35, 2.3, 0.58, 0.58],
};

const masonry = [
  ['#ac9c87', '#d2c5ad', '#807666'],
  ['#b2aaa0', '#cac5b9', '#827e74'],
  ['#a28b72', '#c4ae8d', '#796952'],
  ['#879297', '#a5b0b1', '#646f72'],
] as const;
const joinery = ['#e0dcca', '#45534b', '#a1967c', '#d0ccbd', '#434c51', '#736c60'];

export type AddBox = (matrix: THREE.Matrix4, color: string) => void;
export type AddPane = (corners: THREE.Vector3[], axis: Point, room: number) => void;

export type AddWall = (corners: THREE.Vector3[], uv: number[], finish: number, color: THREE.Color) => void;

function panelSurface() {
  const positions: number[] = [],
    uvs: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  return {
    add(corners: THREE.Vector3[], uv: number[], color: THREE.Color) {
      const first = positions.length / 3;
      for (const p of corners) {
        positions.push(p.x, p.y, p.z);
        colors.push(color.r, color.g, color.b);
      }
      uvs.push(...uv);
      indices.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
    },
    mesh(material: THREE.MeshStandardMaterial) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      g.computeBoundingSphere();
      return new THREE.Mesh(g, material);
    },
  };
}

export function marketMasonry(ashlarMap: THREE.Texture, ashlarNormal: THREE.Texture) {
  const panels = [panelSurface(), panelSurface(), panelSurface()];
  const ashlar = new THREE.MeshStandardMaterial({
    map: ashlarMap, normalMap: ashlarNormal, vertexColors: true, roughness: 0.9,
  });
  ashlar.normalScale.set(.47, .47);
  const clay = new THREE.MeshStandardMaterial({
    map: U.uBrick.value,
    normalMap: U.uBrickNormal.value,
    vertexColors: true,
    roughness: 0.92,
  });
  clay.normalScale.set(0.4, 0.4);
  clay.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #ifdef USE_MAP
      vec3 fired=texture2D(map,vMapUv).rgb;
      float grain=dot(fired,vec3(.2126,.7152,.0722));
      diffuseColor.rgb*=mix(fired,grain*vec3(1.09,1.,.92),.54)*1.24+.022;
      #endif
    `,
    );
  };
  const lime = new THREE.MeshStandardMaterial({
    map: U.uPlaster.value,
    vertexColors: true,
    roughness: 0.96,
  });
  // Limewash covers the colour of the underlying plaster while its grain and
  // patch repairs remain visible through the paint.
  lime.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #ifdef USE_MAP
      vec3 plaster = texture2D(map, vMapUv).rgb;
      float grain=dot(plaster,vec3(.2126,.7152,.0722));
      diffuseColor.rgb*=clamp(.65+.88*grain,.66,1.12);
      #endif
    `,
    );
  };
  return {
    add: ((corners, uv, finish, color) => panels[finish].add(corners, uv, color)) as AddWall,
    meshes: () => [panels[0].mesh(clay), panels[1].mesh(lime), panels[2].mesh(ashlar)],
    dispose: () => {
      ashlar.dispose();
      clay.dispose();
      lime.dispose();
    },
  };
}

/** Model the window reveals in the surveyed façades; their ornament is interpretive. */
export function dressMarketWall(
  wall: MarketWall,
  seed: number,
  shopTop: number,
  addBox: AddBox,
  addPane: AddPane,
  addWall: AddWall,
) {
  const { a, b, eaves, base } = wall;
  const shape = windows[wall.style];
  if (!shape || wall.tint || eaves.length < 2) return;
  const [fh, bay, wf, wh] = shape;
  const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dx = (b[0] - a[0]) / width,
    dz = (b[1] - a[1]) / width;
  const angle = -Math.atan2(dz, dx);
  const pos = (u: number, h: number, d: number) =>
    new THREE.Vector3(a[0] + u * dx - (d + 0.078) * dz, base + h, a[1] + u * dz + (d + 0.078) * dx);
  const stamp = new THREE.Object3D();
  const box = (
    u: number,
    h: number,
    d: number,
    sx: number,
    sy: number,
    sz: number,
    color: string,
    roll = 0,
  ) => {
    stamp.position.copy(pos(u, h, d));
    stamp.rotation.set(0, angle, roll, 'YXZ');
    stamp.scale.set(sx, sy, sz);
    stamp.updateMatrix();
    addBox(stamp.matrix, color);
  };
  const topAt = (u: number) => {
    for (let i = 1; i < eaves.length; i++) {
      const [x0, y0] = eaves[i - 1],
        [x1, y1] = eaves[i];
      if (u <= x1) return THREE.MathUtils.lerp(y0, y1, (u - x0) / Math.max(0.001, x1 - x0));
    }
    return eaves[eaves.length - 1][1];
  };
  const [stone, edge, shade] = masonry[(seed >>> 18) % masonry.length];
  const wood = joinery[(seed >>> 13) % joinery.length];
  const bays = Math.max(1, Math.round(width / bay));
  const spacing = width / bays;
  const glassW = THREE.MathUtils.clamp(spacing * wf, 0.78, 1.52),
    glassH = fh * wh;
  const firstSill = shopTop + 0.47 + ((seed >>> 11) % 4) * 0.068;
  const lime = ['#e5dfcb', '#c4c6b7', '#d6bd9f', '#e3ded2', '#bac0bf', '#d3c4a4'];
  const brick = ['#eddccb', '#e2c6bb', '#e7d6ce', '#dec7bd', '#e4d7cf', '#eddcc1'];
  const finish = wall.style === 1 || (seed >>> 2) % 7 < 4 ? 0 : 1;
  const color = new THREE.Color((finish ? lime : brick)[(seed >>> 7) % lime.length]);
  // The mesh follows every DHMV eave sample. Stop just under the existing
  // shop sign and leave the tile material in place on the side walls.
  const skirt = shopTop - 0.13;
  for (let i = 1; i < eaves.length; i++) {
    const [u0, h0] = eaves[i - 1],
      [u1, h1] = eaves[i];
    if (Math.min(h0, h1) <= skirt || u1 - u0 < 0.04) continue;
    const density = finish ? 2.6 : 3.0;
    addWall(
      [pos(u0, skirt, 0), pos(u1, skirt, 0), pos(u0, h0 - 0.045, 0), pos(u1, h1 - 0.045, 0)],
      [
        u0 / density,
        skirt / density,
        u1 / density,
        skirt / density,
        u0 / density,
        h0 / density,
        u1 / density,
        h1 / density,
      ],
      finish,
      color,
    );
  }
  const casing = 0.088 + ((seed >>> 5) % 4) * 0.013;
  const decoration = seed % 4;
  const lowest = Math.min(...eaves.map(([, h]) => h));
  // The downpipe follows a party-wall edge, away from the façade centre.
  const pipeX = width - 0.19,
    pipeH = topAt(pipeX) - 0.47;
  if (pipeH > shopTop + 1 && (seed & 3) !== 0) {
    const zinc = seed & 64 ? '#858b85' : '#676964';
    box(pipeX, pipeH * 0.5, 0.156, 0.1, pipeH, 0.098, zinc);
    for (let h = 0.95; h < pipeH - 0.22; h += 2.45) {
      box(pipeX, h, 0.16, 0.15, 0.043, 0.115, '#515953');
      box(pipeX, h + 0.145, 0.158, 0.115, 0.055, 0.105, zinc);
    }
  }
  // With jagged DHMV eave heights, carry the string course round the last
  // complete storey. Never bridge the sash opening with a flat invented roof.
  const course = firstSill - 0.34 + Math.floor((lowest - firstSill - 0.29) / fh) * fh;
  if (course > shopTop + 0.48 && width <= 16) {
    box(width / 2, course - 0.09, 0.065, width - 0.1, 0.145, 0.15, shade);
    box(width / 2, course, 0.105, width - 0.07, 0.115, 0.22, stone);
    box(width / 2, course + 0.065, 0.135, width - 0.06, 0.048, 0.28, edge);
    if (decoration === 1) {
      const dentils = Math.floor(width / 0.32);
      for (let i = 0; i < dentils; i++)
        box(((i + 0.5) * width) / dentils, course - 0.15, 0.145, 0.1, 0.14, 0.12, stone);
    }
  }
  // A small metal drip and fascia trace near-level surveyed roof segments.
  for (let i = 1; i < eaves.length; i++) {
    const [x0, y0] = eaves[i - 1],
      [x1, y1] = eaves[i];
    const run = x1 - x0,
      rise = y1 - y0;
    if (run < 0.5 || Math.abs(rise / run) > 0.27 || Math.min(y0, y1) < shopTop + 1.6) continue;
    const roll = Math.atan2(rise, run),
      length = Math.hypot(run, rise);
    box((x0 + x1) / 2, (y0 + y1) / 2 - 0.18, 0.085, length, 0.22, 0.185, shade, roll);
    box((x0 + x1) / 2, (y0 + y1) / 2 - 0.065, 0.125, length, 0.09, 0.26, stone, roll);
  }

  for (let col = 0; col < bays; col++) {
    const u = (col + 0.5) * spacing;
    const reach = glassW / 2 + casing + 0.075;
    if (u < reach || u > width - reach) continue;
    const ceiling = Math.min(topAt(u - reach), topAt(u), topAt(u + reach));
    for (let row = 1; ; row++) {
      const bottom = firstSill + (row - 1) * fh,
        h = bottom + glassH / 2,
        head = bottom + glassH;
      if (head + 0.23 > ceiling) break;
      const left = u - glassW / 2,
        right = u + glassW / 2;
      const room =
        8 + (((Math.imul(col + 1, 2891336453) ^ Math.imul(row, 1597334677) ^ seed) >>> 0) % 32);
      addPane(
        [
          pos(left, bottom, 0.049),
          pos(right, bottom, 0.049),
          pos(left, head, 0.049),
          pos(right, head, 0.049),
        ],
        [dx, dz],
        room,
      );
      for (const sign of [-1, 1]) {
        const jamb = u + sign * (glassW / 2 + casing / 2);
        box(jamb, h, 0.073, casing, glassH + 0.07, 0.15, stone);
        box(u + sign * (glassW / 2 - 0.022), h, 0.083, 0.045, glassH, 0.1, wood);
      }
      // The taller Belgian casements open in two leaves below a fixed fanlight.
      const transom = h + glassH * (decoration === 3 ? 0.11 : 0.21);
      box(u, bottom + 0.025, 0.082, glassW, 0.05, 0.1, wood);
      box(u, head - 0.028, 0.082, glassW, 0.056, 0.1, wood);
      box(u, transom, 0.09, glassW, 0.048, 0.12, wood);
      box(u, (transom + bottom) / 2, 0.089, 0.047, transom - bottom, 0.118, wood);
      if (decoration === 2 || glassW > 1.4)
        box(u, (transom + head) / 2, 0.087, 0.038, head - transom, 0.108, wood);
      // A sloping drip projects past the jambs; the narrower underside stays dark.
      box(u, bottom - 0.105, 0.088, glassW + 2 * casing + 0.04, 0.105, 0.19, shade);
      box(u, bottom - 0.036, 0.142, glassW + 2 * casing + 0.14, 0.087, 0.3, edge);
      box(u, head + 0.064, 0.082, glassW + 2 * casing + 0.05, 0.14, 0.18, stone);
      if (decoration === 0 || (decoration === 3 && row === 1)) {
        const capW = glassW + 2 * casing + 0.14;
        box(u, head + 0.146, 0.115, capW, 0.07, 0.24, edge);
        // Slightly projecting keystone, with ears at the springing.
        box(u, head + 0.11, 0.133, 0.16, 0.22, 0.21, edge);
        for (const sign of [-1, 1])
          box(
            u + sign * (glassW / 2 + 0.03),
            head - 0.08,
            0.093,
            casing + 0.08,
            0.105,
            0.18,
            stone,
          );
      } else if (decoration === 1) {
        const count = 7,
          arc = glassW + 2 * casing + 0.04;
        for (let i = 0; i < count; i++) {
          const t = ((i + 0.5) / count) * 2 - 1;
          box(
            u + (t * arc) / 2,
            head + 0.115 + (1 - t * t) * 0.115,
            0.098,
            arc / count - 0.01,
            0.135,
            0.19,
            i === 3 ? edge : stone,
            Math.atan((-0.46 * t) / arc),
          );
        }
      }
    }
  }
}
