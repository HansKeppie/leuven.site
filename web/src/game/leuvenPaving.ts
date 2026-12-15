import { margarethaPoint } from '../../../shared/margarethaplein.ts';
import * as THREE from 'three';

type Floor = (x: number, z: number) => number;
type Point = [number, number];
type Strip = [Point, Point, number];

// Long stone drainage edges distinguish the café precincts from the middle
// of each square. On northern Parijsstraat the two channels lie within the
// paving. The narrower paved shoulders disappear at the asphalt section.
function margarethaStrip(u: number, d: number, v: number, e: number, width: number): Strip {
  const a = margarethaPoint(u, d), b = margarethaPoint(v, e);
  return [[a.x, a.z], [b.x, b.z], width];
}

const strips: Strip[] = [
  // The channels meet the bend at Diestsestraat, where the street narrows.
  margarethaStrip(-26, 15.92, -19, 13.42, .24),
  margarethaStrip(-19, 13.42, 22, 13.53, .24),
  margarethaStrip(22, 13.53, 45, 15.07, .24),
  margarethaStrip(45, 15.07, 57, 19.74, .24),
  margarethaStrip(-21, 2.92, 15, 5.08, .36),
  margarethaStrip(15, 5.08, 32, 5.65, .29),
  margarethaStrip(32, 5.65, 47, 8.53, .29),
  // Martelarenplein, between the rows of lights and station pavilions.
  [[1045.15, -210.58], [1065.8, -127.92], .27],
  [[1037.51, -208.67], [1058.14, -126.01], .19],
  [[1002.08, -188.81], [1046.87, -200.19], .17],
  [[1017.24, -127.95], [1062.21, -139.42], .17],
  [[-.3, 69.6], [33.4, 76.8], .18],
  [[33.4, 76.8], [71.4, 83.8], .18],
  [[71.4, 83.8], [93.3, 88.4], .18],
  [[-12.5, 58.8], [23.9, 67.1], .22],
  [[28.1, 68.2], [63.1, 75.1], .22],
  [[-47.6, 135.0], [-106.3, 254.7], .20],
  [[-56.62, 166.45], [-95.0, 259.9], .20],
  [[-66.0, 78.9], [-94.3, 127.9], .12],
  [[-68.9, 77.3], [-97.2, 126.3], .12],
  [[-99.0, 133.6], [-115.2, 165.1], .12],
];

// The paired gutters leave Kortestraat together. The west side bends
// towards the pump while the east side skirts the café tables.
export const entranceChannels: Point[][] = [
  [[-22.0, 90], [-28.15, 112.3], [-30.58, 115.5], [-33, 117.7], [-38.55, 120.4], [-41, 126.45], [-47.6, 135]],
  [[-18.65, 90], [-23.91, 111.65], [-26.65, 116], [-31.94, 120.53], [-46.74, 148.2], [-56.62, 166.45]],
];

export function leuvenPaving(parent: THREE.Group, floor: Floor, material: THREE.Material) {
  const pos: number[] = [], colors: number[] = [], faces: number[] = [];
  function rectangle(x: number, z: number, dx: number, dz: number, length: number, width: number, color: THREE.Color) {
    const start = pos.length / 3;
    const lift = color === dark ? .035 : color === slot || color === rib ? .041 : color === iron ? .038 : .032;
    for (const [a, u] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) {
      pos.push(x + a * length * dx + u * width * dz, lift, z + a * length * dz - u * width * dx);
      colors.push(color.r, color.g, color.b);
    }
    faces.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
  }
  const colours = ['#7f7b70', '#817f73', '#888479', '#8e897e'].map(c => new THREE.Color(c));
  const tactile = new THREE.Color('#d4c197'), rib = new THREE.Color('#f4e3bf');
  const dark = new THREE.Color('#515450');
  const slot = new THREE.Color('#303432'), iron = new THREE.Color('#5b605e');
  // Keep the bevel, intake and slotted covers in the existing paving mesh.
  // All corners follow the street grade again when elevation data arrives.
  for (const line of entranceChannels) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [u, v] = line[i];
      const length = Math.hypot(u - x, v - z);
      const dx = (u - x) / length, dz = (v - z) / length;
      const count = Math.ceil(length / .62), step = length / count;
      for (let k = 0; k < count; k++) {
        const d = (k + .5) * step;
        const a = x + d * dx, b = z + d * dz;
        rectangle(a, b, dx, dz, step - .011, .245, colours[(k + i) % 4]);
        if (k % 16 !== Math.min(7, count - 2)) {
          rectangle(a, b, dx, dz, step, .028, dark);
          continue;
        }
        rectangle(a, b, dx, dz, .39, .203, iron);
        for (let j = -4; j <= 4; j++)
          rectangle(a + j * dx * .038, b + j * dz * .038, dx, dz, .02, .152, slot);
      }
    }
  }
  strips.forEach(([[ax, az], [bx, bz], width], strip) => {
    const length = Math.hypot(ax - bx, az - bz);
    const count = Math.ceil(length / .78);
    const step = length / count;
    const dx = (bx - ax) / length, dz = (bz - az) / length;
    for (let i = 0; i < count; i++) {
      const t = (i + .5) * step;
      rectangle(ax + t * dx, az + t * dz, dx, dz, step - .017, width,
        colours[(strip + i * 7) % colours.length]);
      if ((i + strip) % 17 !== 6) continue;
      for (let l = -3; l <= 3; l++) {
        const d = t + l * .039;
        rectangle(ax + d * dx, az + d * dz, dx, dz, .014, width * .8, dark);
      }
    }
  });
  // Ribbed landing stones mark the doors and both ends of the
  // unmarked crossing to Fonske. Leave the bus lane clear of paint.
  for (const [x, z, angle, count] of [
    [178.46, 69.86, -.254, 7], [173.55, 71.14, -.254, 5],
    [101.28, 66.64, -.544, 5], [114.01, 64.68, .88, 6], [122.67, 59.83, .78, 6],
  ]) {
    const dx = Math.cos(angle), dz = Math.sin(angle);
    for (let i = 0; i < count; i++) {
      const along = (i - (count - 1) / 2) * .34;
      const a = x + dx * along, b = z + dz * along;
      rectangle(a, b, dx, dz, .331, .61, tactile);
      for (const d of [-.114, -.038, .038, .114])
        rectangle(a + d * dx, b + d * dz, dx, dz, .033, .52, rib);
    }
  }
  // The concentric stone courses around Totem follow the slope of the square.
  for (const radius of [10, 12, 14, 16]) {
    const count = Math.ceil(2 * Math.PI * radius / .72);
    const step = 2 * Math.PI / count;
    for (let i = 0; i < count; i++) {
      const dx = Math.cos(i * step), dz = Math.sin(i * step);
      rectangle(411.64 + dx * radius, 133.68 + dz * radius, -dz, dx,
        radius * step - .016, .24, colours[i % colours.length]);
    }
  }
  // Dark marble squares with pale inlaid borders in the ticket hall.
  const marble = [new THREE.Color('#383737'), new THREE.Color('#afa28b')];
  const a = 14.29 * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a);
  for (let i = -18; i < 18; i++) for (let j = 0; j < 22; j++) {
    const u = (i + .5) / 2, v = (j + .5) / 2;
    if (v < 1 && Math.abs(u) > 1.85) continue;
    rectangle(1057.69 + u * dx + v * dz, -169.61 + u * dz - v * dx, dx, dz, .496, .496,
      marble[i % 4 === 0 || j % 4 === 0 ? 1 : 0]);
  }
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.Float32BufferAttribute(pos, 3);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  const object = new THREE.Mesh(geometry, material);
  object.name = 'Leuven · stone channels';
  parent.add(object);
  return {
    regrade() {
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i), z = positions.getZ(i);
        positions.setY(i, floor(x, z) + pos[i * 3 + 1]);
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
    },
    dispose() { geometry.dispose(); },
  };
}
