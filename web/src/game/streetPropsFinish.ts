import { hotels, type TerraceSite } from '../../../shared/martelarenplein.ts';
import * as THREE from 'three';
import type { CafeSeat } from './terrace.ts';
import { streetModel as model } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';
import type { MarketTerraces } from '../../../shared/marketTerraces.ts';
import { storefrontPoint, type CentralStorefront, type TerraceStyle } from '../../../shared/streetDetails.ts';

type Point3 = [number, number, number];
type Floor = (x: number, z: number) => number;
const iron = '#34423e',
  patina = '#677266',
  oak = '#a77b51',
  brass = '#ad9170';

function bistroChair(frame = iron, seat = oak, slatted = false) {
  const m = model();
  // Local +Z points out past the seat. The rear stays also support the backrest.
  for (const s of [-1, 1]) {
    const x = s * 0.191;
    m.rod([s * 0.226, 0.012, 0.234], [x, 0.443, 0.168], 0.016, frame);
    m.rod([s * 0.225, 0.012, -0.222], [x, 0.443, -0.165], 0.017, frame);
    m.rod([x, 0.443, -0.165], [s * 0.215, 0.852, -0.252], 0.015, frame);
    m.rod([x, 0.428, -0.186], [x, 0.428, 0.21], 0.017, frame);
    m.rod([s * 0.21, 0.19, -0.19], [s * 0.21, 0.19, 0.199], 0.012, frame);
  }
  m.rod([-0.207, 0.189, -0.19], [0.207, 0.189, -0.19], 0.013, frame);
  if (slatted) {
    for (let i = -4; i <= 4; i++) {
      const x = i * .046;
      m.rod([x, .456, -.183], [x, .456, .194], .012, seat);
      m.rod([x, .445, -.175], [x, .824, -.251], .009, seat);
    }
    for (const [y, z] of [[.45, .197], [.46, -.18], [.825, -.252]]) {
      m.rod([-.216, y, z], [.216, y, z], .016, frame);
    }
    return m.finish();
  }
  for (let i = 0; i < 5; i++)
    m.box(
      0,
      0.45 + (0.009 * Math.abs(2 - i)) / 2,
      -0.158 + i * 0.079,
      0.434,
      0.026,
      0.068,
      seat === oak ? ['#b98a59', oak, '#ae8257', '#b48a63', '#b08051'][i] : seat,
      1,
    );
  for (const y of [0.683, 0.772]) {
    // A continuous bent timber slat, curved around the sitter's back.
    const positions: number[] = [],
      indices: number[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 4 - 1,
        z = -0.258 + 0.05 * t * t - (y - 0.683) * 0.17;
      for (const [dy, dz] of [
        [-0.036, 0],
        [0.036, 0],
        [0.036, 0.017],
        [-0.036, 0.017],
      ])
        positions.push(t * 0.231, y + dy, z + dz);
      if (i < 8)
        for (let k = 0; k < 4; k++) {
          const a = i * 4 + k,
            b = i * 4 + ((k + 1) % 4);
          indices.push(a, b, b + 4, a, b + 4, a + 4);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    m.paint(g, seat === oak && y > 0.7 ? '#b6895c' : seat, 1);
    for (const side of [-1, 1]) {
      const pin = new THREE.SphereGeometry(0.0085, 6, 4).scale(1, 1, 0.32);
      m.paint(pin.translate(side * 0.193, y, -0.207 - (y - 0.683) * 0.17), brass);
    }
  }
  return m.finish();
}

function bistroTable(withCup: boolean, wood = false) {
  const m = model();
  if (wood) {
    m.box(0, .747, 0, .564, .033, .555, '#624733', 1);
    for (let i = 0; i < 5; i++) {
      m.box(-.224 + i * .112, .765, 0, .108, .018, .55, ['#a67c54', '#94704e', '#9d7552'][i % 3], 1);
    }
  } else {
    m.disk(0, 0.729, 0, 0.398, 0.39, 0.041, '#787c70', 32);
    m.disk(0, 0.753, 0, 0.392, 0.397, 0.012, brass, 32);
    m.disk(0, 0.763, 0, 0.383, 0.389, 0.012, '#d0c3ab', 32, 2);
  }
  m.disk(0, 0.676, 0, 0.157, 0.092, 0.053, patina);
  m.disk(0, 0.398, 0, 0.037, 0.048, 0.526, iron);
  m.disk(0, 0.176, 0, 0.049, 0.064, 0.074, patina);
  m.disk(0, 0.107, 0, 0.058, 0.082, 0.063, iron);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3,
      x = Math.cos(a),
      z = Math.sin(a);
    m.rod([0.039 * x, 0.148, 0.039 * z], [0.173 * x, 0.055, 0.173 * z], 0.026, iron);
    m.rod([0.173 * x, 0.055, 0.173 * z], [0.262 * x, 0.029, 0.262 * z], 0.022, iron);
    m.disk(0.263 * x, 0.017, 0.263 * z, 0.028, 0.035, 0.032, patina, 8);
  }
  if (withCup) {
    const x = 0.169,
      z = -0.113;
    m.disk(x, 0.777, z, 0.08, 0.048, 0.014, '#dfdbcf', 16);
    m.disk(x, 0.812, z, 0.047, 0.031, 0.066, '#e1dcd0', 16);
    m.disk(x, 0.846, z, 0.04, 0.04, 0.003, '#523b2b', 16);
    const ear = new THREE.TorusGeometry(0.026, 0.006, 5, 12).scale(1, 0.84, 1);
    m.paint(ear.translate(x + 0.048, 0.816, z), '#d2cdbd');
  }
  return m.finish();
}

function terracePlanter() {
  const m = model();
  m.box(0, .24, 0, 1.01, .43, .39, '#302d2a');
  m.box(0, .46, 0, 1.03, .06, .421, '#4d4740');
  m.box(0, .496, 0, .91, .02, .32, '#4a3c2b');
  for (const x of [-.36, -.12, .12, .36]) {
    m.rod([x, .49, 0], [x + .02, .79, -.026], .013, '#64583a');
  }
  for (let i = 0; i < 25; i++) {
    const x = ((i * 13) % 25 - 12) * .036, y = .56 + ((i * 7) % 13) * .019;
    const z = ((i * 9) % 11 - 5) * .026;
    const g = new THREE.SphereGeometry(.13, 8, 5).scale(1.11, .65 + (i % 3) * .13, 1);
    m.paint(g.translate(x, y, z), ['#485234', '#637046', '#4e623c', '#6a7347'][i % 4]);
  }
  return m.finish();
}

function parasol(canvas: string, trim: string, square = false) {
  const m = model();
  // The mast slots through a ring in the weighted pedestal table.
  m.disk(0, 0.776, 0, 0.042, 0.047, 0.014, brass);
  m.disk(0, 1.766, 0, 0.025, 0.031, 2.0, oak);
  m.disk(0, 2.17, 0, 0.045, 0.054, 0.095, brass);
  const spoke = (a: number, r: number, h: number): Point3 => {
    const x = Math.cos(a), z = Math.sin(a);
    const length = square ? r / Math.max(Math.abs(x), Math.abs(z)) : r;
    return [x * length, h, z * length];
  };
  // Each gore's bias-cut hem bows slightly between the eight rib tips.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      b = a + Math.PI / 4;
    const [xa, , za] = spoke(a, 1, 0), [xb, , zb] = spoke(b, 1, 0);
    const points: number[] = [],
      indices: number[] = [];
    for (let j = 0; j <= 4; j++) {
      const t = j / 4,
        sin = Math.sin(t * Math.PI);
      const x = (1 - t) * xa + t * xb;
      const z = (1 - t) * za + t * zb;
      for (const [r, h] of [
        [0.028, 2.78],
        [0.77, 2.644 - 0.023 * sin],
        [1.5, 2.4 - 0.038 * sin],
        [1.5, 2.333 - 0.071 * sin],
      ])
        points.push(r * x, h, r * z);
      if (j < 4)
        for (let k = 0; k < 3; k++) {
          const v = j * 4 + k;
          indices.push(v, v + 4, v + 1, v + 4, v + 5, v + 1);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    m.paint(g, i % 2 ? trim : canvas, 3);
    // Folded linen binding finishes the cut lower edge and keeps the
    // scallop distinct from the darker shaded underside of the canopy.
    const hem: number[] = [],
      hemIndices: number[] = [];
    for (let j = 0; j <= 4; j++) {
      const t = j / 4,
        r = 1.503;
      const x = r * ((1 - t) * xa + t * xb);
      const z = r * ((1 - t) * za + t * zb);
      const y = 2.333 - 0.071 * Math.sin(t * Math.PI);
      hem.push(x, y - 0.001, z, x, y + 0.014, z);
      if (j < 4) hemIndices.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
    }
    const binding = new THREE.BufferGeometry();
    binding.setAttribute('position', new THREE.Float32BufferAttribute(hem, 3));
    binding.setIndex(hemIndices);
    binding.computeVertexNormals();
    m.paint(binding, square ? trim : '#c6b99b');
    m.rod(spoke(a, 0.03, 2.749), spoke(a, 0.77, 2.617), 0.01, '#877657');
    m.rod(spoke(a, 0.77, 2.617), spoke(a, 1.5, 2.39), 0.009, '#877657');
    m.rod(spoke(a, 0.027, 2.18), spoke(a, 0.77, 2.617), 0.009, patina);
  }
  m.disk(0, 2.8, 0, 0.034, 0.062, 0.05, brass);
  return m.finish();
}

// Keep the scale of wood fibres, flecks in the stone and the canvas weave
// fixed on the object. Fade fine detail once it is smaller than a screen pixel.
function surfaceDetail(material: THREE.MeshStandardMaterial) {
  material.customProgramCacheKey = () => 'market-terrace-surface-1';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `attribute float finishKind; varying float vFinishKind; varying vec3 vSurface;
      ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vFinishKind = finishKind; vSurface = position;`,
      );
    shader.fragmentShader =
      `varying float vFinishKind; varying vec3 vSurface;
      float fleck(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 h=fract(sin(dot(i,vec2(12.13,71.79))+vec4(0.,12.13,71.79,83.92))*24546.31);
        return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
      }
      ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (vFinishKind > .5) {
          vec2 coords = vSurface.xz;
          float fade = 1.-smoothstep(.005,.032,length(fwidth(vSurface)));
          float shade;
          if(vFinishKind < 1.5) {
            coords.y += vSurface.y + .002*sin(vSurface.x*13.);
            float knot = fleck(coords*vec2(13.,86.));
            shade = .91+.15*knot+.072*sin(coords.y*650.+knot*6.2);
          } else if(vFinishKind < 2.5) {
            shade = .87+.15*fleck(coords*240.)+.10*fleck(coords*41.);
          } else {
            float warp = sin((coords.x+.3*vSurface.y)*1380.);
            float weft = sin((coords.y+.2*vSurface.y)*1380.);
            float weave = (warp+weft)*(1.-smoothstep(.001,.004,length(fwidth(vSurface))));
            shade = .94+.10*fleck(coords*58.)+.027*weave;
          }
          diffuseColor.rgb *= mix(1.,shade,fade);
        }`,
      );
  };
}

/** Static café furniture belongs to the pedestrian street scene and its depth pass. */
export function addMarketTerraces(
  scene: THREE.Scene,
  floor: Floor,
  layout?: MarketTerraces,
  central: readonly CentralStorefront[] = [],
) {
  const group = new THREE.Group();
  group.name = 'Leuven café terraces';
  const seats: CafeSeat[]=[];
  const casters: THREE.InstancedMesh[] = [];
  const fixtures: THREE.InstancedMesh[] = [];
  const surfaces: THREE.BufferGeometry[] = [];
  const finish = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.08 });
  const canvas = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  surfaceDetail(finish);
  surfaceDetail(canvas);

  if (layout || central.some(shop => shop.terrace)) {
    const models = {
      chair: bistroChair(),
      stone: bistroTable(false),
      cup: bistroTable(true),
      flax: parasol('#c5b697', '#d2c4ac'),
      sage: parasol('#747f72', '#94a092'),
      claret: parasol('#885e51', '#9c7160'),
      ivory: parasol('#ded2b6', '#e7dcbe', true),
      graphite: parasol('#45464a', '#4c4d4d', true),
      navy: parasol('#465464', '#4e5e70', true),
      wicker: bistroChair('#9c7d56', '#c4a878'),
      rose: bistroChair('#9f7979', '#b18a8c', true),
      charcoal: bistroChair('#3b3d3c', '#656965', true),
      blue: bistroChair('#475d75', '#6a8398', true),
      white: bistroChair('#c3c0b4', '#dad7c7', true),
      wood: bistroTable(false, true),
      coffee: bistroTable(true, true),
      trough: terracePlanter(),
    };
    surfaces.push(...Object.values(models));
    type Model = keyof typeof models;
    const batches = new Map<string, { model: Model; matrices: THREE.Matrix4[] }>();
    const stamp = new THREE.Object3D();
    function place(model: Model, x: number, z: number, yaw: number, reserved = false, occupied = false) {
      if (['chair','wicker','rose','charcoal','blue','white'].includes(model))
        seats.push({ x, z, yaw, occupied: occupied && !reserved, reserved });
      const key = model + '/' + Math.floor(x / 40) + '/' + Math.floor(z / 42);
      let batch = batches.get(key);
      if (!batch) {
        batch = { model, matrices: [] };
        batches.set(key, batch);
      }
      stamp.position.set(x, floor(x, z), z);
      stamp.rotation.y = yaw;
      stamp.updateMatrix();
      batch.matrices.push(stamp.matrix.clone());
    }
    const fabrics = ['flax', 'sage', 'claret'] as const;
    const finishes = {
      cream: ['wicker', 'ivory'], rose: ['rose', 'ivory'], charcoal: ['charcoal', 'graphite'],
      blue: ['blue', 'navy'], timber: ['charcoal', 'flax'], white: ['white', 'ivory'],
    } as const satisfies Record<TerraceStyle, readonly [Model, Model]>;
    const dressedVenues = new Map<number, TerraceStyle>();
    for (const shop of central) {
      if (!shop.terrace) continue;
      for (const id of shop.replaces ?? []) dressedVenues.set(id, shop.terrace.style);
    }
    for (const [x, z, angle, id, tagged] of layout?.tables ?? []) {
      const seed = Math.imul(id | 0, 2654435761) >>> 0;
      const rotation = ((seed % 15) - 7) * 0.015 + angle;
      const style = dressedVenues.get(id);
      place(seed & 2 ? 'cup' : 'stone', x, z, -rotation);
      // Seats face the table and leave the pavement-facing edge accessible.
      const chairAngles = [rotation, rotation + Math.PI];
      if (!style && tagged && seed & 8) chairAngles.push(rotation + Math.PI / 2);
      for (let i = 0; i < chairAngles.length; i++) {
        const a = chairAngles[i] + (((seed >>> (i * 3)) & 7) - 3) * 0.025;
        const radius = 0.64 + ((seed >>> (i * 2)) & 3) * 0.031;
        place(
          style ? finishes[style][0] : 'chair',
          x + radius * Math.cos(a),
          z + radius * Math.sin(a),
          1.5 * Math.PI - a + (((seed >>> (12 + i * 2)) & 3) - 1) * 0.052,
        );
      }
      if (!style && tagged && (seed >>> 4) % 4 !== 0) place(fabrics[(seed >>> 9) % fabrics.length], x, z, -rotation);
    }
    const venues: (TerraceSite & { id: string })[] = [...central, ...hotels];
    for (const shop of venues) {
      const terrace = shop.terrace;
      if (!terrace) continue;
      const [chair, canopy] = finishes[terrace.style];
      const heading = (180 - shop.bearing) * Math.PI / 180;
      terrace.tables.forEach(([along, outward, parasol], i) => {
        const { x, z } = storefrontPoint(shop, along, outward);
        const timber = terrace.style === 'timber' || terrace.style === 'blue';
        const reserved = i === shop.openTable;
        // Two pairs meet by the wall and under the parasol at Den Allée.
        // Identify the tables by venue, independently of the citywide seat order.
        const occupied = shop.id === 'den-allee' && (i === 1 || i === 2);
        const setting = reserved || i % 3 === 0;
        place(timber ? (setting ? 'coffee' : 'wood') : (setting ? 'cup' : 'stone'), x, z, heading);
        for (const side of [-1, 1]) {
          const seat = storefrontPoint(shop, along + side * (.62 + i % 3 * .027), outward + side * .06);
          place(chair, seat.x, seat.z, heading - side * (Math.PI / 2 + .08), reserved, occupied);
        }
        if (parasol) place(canopy, x, z, heading);
      });
      for (const [along, outward] of terrace.planters ?? []) {
        const { x, z } = storefrontPoint(shop, along, outward);
        place('trough', x, z, heading);
      }
    }
    for (const { model, matrices } of batches.values()) {
      const fabric = ['claret', 'flax', 'sage', 'ivory', 'graphite', 'navy'].includes(model);
      const mesh = new THREE.InstancedMesh(models[model], fabric ? canvas : finish, matrices.length);
      mesh.name = 'Terrace ' + model;
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.computeBoundingSphere();
      mesh.userData.depth = depth;
      mesh.castShadow = mesh.receiveShadow = true;
      casters.push(mesh);
      if (['stone', 'cup', 'wood', 'coffee', 'trough'].includes(model)) fixtures.push(mesh);
      group.add(mesh);
    }
    receiveStreetSun(group);
    scene.add(group);
    group.updateMatrixWorld(true);
  }

  return {
    casters,
    fixtures,
    seats,
    dispose() {
      group.removeFromParent();
      for (const mesh of casters) mesh.dispose();
      casters.length = 0;
      fixtures.length = 0;
      group.clear();
      for (const geometry of surfaces) geometry.dispose();
      finish.dispose();
      canvas.dispose();
      depth.dispose();
    },
  };
}
