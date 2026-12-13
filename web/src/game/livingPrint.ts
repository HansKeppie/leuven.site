import { streetDay } from './livingTime.ts';
import * as T from 'three';
import { dimensions, district, Neighbourhood, seedFor, type Detail, type Site } from '../../../shared/livingCity.ts';
import { receiveStreetSun } from './streetLighting.ts';

type Stamp = [
  x: number,
  z: number,
  yaw: number,
  along: number,
  out: number,
  y: number,
  width: number,
  height: number,
  print: number,
  ground?: boolean,
];
type Draw = CanvasRenderingContext2D;
function paint(c: Draw, n: number) {
  const random = (i: number) => seedFor(n + 29, i + 3) / 65536;
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const text = (message: string, y: number, size: number, color: string) => {
    c.fillStyle = color;
    c.font = 'bold ' + size + 'px sans-serif';
    c.textAlign = 'center';
    c.fillText(message, 128, y, 228);
  };
  if (n < 4) {
    // Lichen, oil, patch asphalt and a flaking tide mark.
    const color = ['#536137', '#181a1b', '#484844', '#31241b'][n];
    for (let i = 0; i < 320; i++) {
      const x = random(i) * 216 + 20,
        y = random(400 + i);
      c.globalAlpha = 0.12 + 0.48 * y;
      if (n === 3) rect(x, 235 - y * y * 142, 16, 155, color);
      else if (n === 2) rect(x * 0.9, 22 + y * 185, 21, 24, color);
      else if ((x - 128) ** 2 + (y * 256 - 128) ** 2 < 9500) {
        c.beginPath();
        c.arc(x, y * 256, random(900 + i) * 19 + 2, 0, Math.PI * 2);
        c.fillStyle = color;
        c.fill();
      }
    }
  } else if (n === 4) {
    c.strokeStyle = '#242221';
    c.lineWidth = 2;
    for (let j = 0; j < 4; j++) {
      c.beginPath();
      c.moveTo(132, 124);
      for (let i = 1; i <= 9; i++)
        c.lineTo(
          132 + i * (j % 2 ? 11 : -11) + random(i + j) * 12,
          124 + i * (j < 2 ? 9 : -9) + random(i * j + 5) * 17,
        );
      c.stroke();
    }
  } else if (n === 5) {
    for (let i = 0; i < 47; i++) rect(5 + i * 5, 12, 4, 50 + random(i) * 177, '#382d2580');
  } else if (n === 6 || n === 7) {
    const tag = new Path2D(
      'M18 146 Q12 34 48 67 L46 170 L78 61 Q91 30 88 159 L114 120 Q154 44 131 149 L161 70 L142 179 L208 51 L182 137 L224 98 M38 210 Q125 158 235 167 M98 50 L109 28 L127 44 L148 19 L144 52 Z',
    );
    c.lineJoin = c.lineCap = 'round';
    c.lineWidth = 16;
    c.strokeStyle = '#282131';
    c.stroke(tag);
    c.lineWidth = 8;
    c.strokeStyle = n === 6 ? '#5cccc2' : '#e48264';
    c.stroke(tag);
    for (let i = 0; i < 11; i++) rect(36 + random(i) * 158, 161, 1.8, random(i + 21) * 54, c.strokeStyle);
  } else if (n === 8) {
    rect(4, 4, 248, 248, '#ebc45b');
    rect(14, 15, 228, 86, '#292633');
    text('NACHT', 83, 66, '#eed88c');
    text('LIVE', 178, 81, '#96382a');
    text('LEUVEN  •  22 U', 220, 24, '#262632');
  } else if (n === 9) {
    for (let i = 0; i < 17; i++) rect(random(i) * 197, random(i + 27) * 208, 11 + random(i + 43) * 25, 23, '#d7cdb5a8');
  } else if (n === 10) {
    rect(0, 0, 256, 256, '#923829');
    text('KOT', 125, 86, '#fee6bc');
    text('CLUB', 195, 70, '#fee6bc');
  } else if (n === 11) {
    rect(0, 0, 256, 256, '#e1d7bc');
    text('STUDENT', 145, 46, '#232129');
  } else if (n === 12) {
    rect(10, 36, 236, 190, '#f0e2b37a');
  }
  if (n === 31) {
    c.save();
    c.translate(128, 128);
    const shade = c.createRadialGradient(0, 0, 10, 0, 0, 125);
    shade.addColorStop(0, '#120e0ad9');
    shade.addColorStop(0.57, '#160e0b93');
    shade.addColorStop(1, '#130f0a00');
    c.fillStyle = shade;
    c.fillRect(-128, -128, 256, 256);
    c.restore();
    return;
  }
  if (n >= 13) {
    const labels = [
      ['KOT', 'TE HUUR', '#efd14e', '#262433'],
      ['VERMIST', 'POES • MIE', '#fbf3dc', '#362b34'],
      ['STELLA', 'ARTOIS', '#b83b2b', '#fbeaab'],
      ['FRITUUR', 'VERSE FRIET', '#c13928', '#fff4ba'],
      ['KEBAB', 'OPEN LAAT', '#226856', '#fff2c2'],
      ['KU LEUVEN', 'FACULTEIT →', '#1977a3', '#ffffff'],
      ['STATION', 'i   •   PERRONS →', '#1f3554', '#e5ebee'],
      ['P  ×', 'TIJDELIJK', '#edc02e', '#292923'],
      ['LIJST 7', 'SAMEN', '#68334a', '#f7edd1'],
      ['FIETS', 'ATELIER', '#2d4351', '#e1b83f'],
      ['TAXI', 'LEUVEN', '#e6b83e', '#131614'],
      ['DAGMENU', 'SOEP • STOOFVLEES', '#243630', '#e9dcb6'],
      ['NIEUW', 'COLLECTIE', '#986250', '#f9ecd4'],
      ['VRIJDAG', 'MARKT', '#eec867', '#282834'],
      [], // mural
      ['KERST', '3–20 DEC', '#1c5249', '#f8eaca'],
      ['CORRIDA', '27 DEC', '#992b34', '#fed878'],
    ];
    if (n === 30) {
      c.strokeStyle = '#eabba3';
      c.lineWidth = 12;
      c.stroke(new Path2D('M32 173 L21 54 L88 108 L128 24 L170 108 L235 54 L218 173 Z M32 207 L220 207'));
    } else if (n === 27) {
      rect(0, 0, 256, 256, '#194354');
      for (let j = 0; j < 7; j++) {
        c.fillStyle = ['#e59847', '#874058', '#57b1a3'][j % 3];
        c.beginPath();
        c.arc(22 + 35 * j, 104 + 47 * Math.sin(j), 46, 0, Math.PI * 2);
        c.fill();
      }
      text('VAART', 216, 68, '#f3d996');
    } else if (labels[n - 13]) {
      const [a, b, bg, fg] = labels[n - 13];
      rect(0, 0, 256, 256, bg);
      rect(14, 14, 228, 228, fg);
      rect(18, 18, 220, 220, bg);
      if ([15, 16, 17, 18, 19, 22, 23, 28, 29].includes(n)) {
        c.translate(128, 0);
        c.scale(0.66, 1);
        c.translate(-128, 0);
      }
      text(a, 113, 68, fg);
      text(b, 184, 39, fg);
    }
  }
  if (n >= 6 && n < 13) {
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < (n === 7 ? 420 : 55); i++)
      rect(random(i) * 256, random(i + 511) * 256, 3 + random(i + 844) * 12, 4, '#000');
    if (n === 8) for (let i = 0; i < 64; i++) rect(i * 4, 223 - random(i) * 34, 5, 80, '#000');
  }
}

export function printLayer(scene: T.Scene, floor: (x: number, z: number) => number, compact: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 2048;
  const c = canvas.getContext('2d')!;
  for (let n = 0; n < 32; n++) {
    c.save();
    c.translate((n % 4) * 256 + 4, Math.floor(n / 4) * 256 + 4);
    c.scale(0.96875, 0.96875);
    c.beginPath();
    c.rect(0, 0, 256, 256);
    c.clip();
    paint(c, n);
    c.restore();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const geo = new T.PlaneGeometry();
  const limit = compact ? 240 : 640;
  const cell = new T.InstancedBufferAttribute(new Float32Array(limit * 2), 2);
  geo.setAttribute('tileOffset', cell);
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 tileOffset;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvMapUv=(vMapUv*.96875+.015625+tileOffset)*vec2(.25,.125);',
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'diffuseColor.a*=1.-smoothstep(22.,32.,length(vViewPosition));\n#include <opaque_fragment>',
    );
  };
  const mesh = new T.InstancedMesh(geo, mat, limit);
  mesh.count = 0;
  receiveStreetSun(mesh);
  scene.add(mesh);
  const index = new Neighbourhood<Stamp>();
  const { key, month } = streetDay(Date.now());
  function add([kind, x, z, yaw, seed]: Site | Detail) {
    const stamp = (at: number, out: number, y: number, w: number, h: number, n: number, g = false) =>
      index.add(x, z, [x, z, yaw, at, out, y, w, h, n, g]);
    const area = district(x, z);
    if (kind in dimensions) {
      const [width, depth] = dimensions[kind as Site[0]];
      stamp(0, 0, 0.028, width * 1.41, depth * 1.65, 31, true);
      if (kind === 'car' || kind === 'van' || kind === 'taxi') {
        const axle = (kind === 'van' ? 2.4 : 2.13) - 0.72;
        for (const i of [-1, 1]) for (const j of [-1, 1]) stamp(i * axle, j * 0.783, 0.03, 0.69, 0.52, 31, true);
      }
    }
    if (area === 'grote') return;
    if (kind === 'taxi') stamp(0, 0.098, 1.595, 0.44, 0.133, 23);
    if (kind === 'menu') stamp(0, 0.215, 0.64, 0.48, 0.43, 24);
    if (kind === 'crates') stamp(0, 0.242, 0.4, 0.47, 0.19, 15);
    if (kind === 'works') stamp(0.9, 0.48, 1, 0.49, 0.59, 20);
    if (kind === 'wall') {
      const trail = [10972, 20696, 57616].indexOf(seed);
      if (trail >= 0 && x < 0 && z > 0) {
        for (let i = 0; i <= trail; i++) stamp(i * 0.39, 0.062, 1.56, 0.35, 0.32, 30);
        return;
      }
      const campaign = Number(key.slice(0, 4)) % 6 === 0 && [9, 10].includes(month);
      if (key >= '2026-12-01' && key <= '2026-12-27' && seed % 41 === 0)
        stamp(0.42, 0.054, 1.61, 0.62, 0.84, key <= '2026-12-20' && seed % 2 ? 28 : 29);
      else if (seed % 53 === 0) stamp(0.33, 0.046, 1.6, 0.41, 0.58, 14);
      else if (campaign && seed % 19 === 0) stamp(0.37, 0.042, 1.54, 0.56, 0.77, 21);
      else if (area === 'vaart' && seed % 7 === 0) {
        stamp(0, 0.057, 1.66, 2.77, 1.9, 27);
        return;
      } else if (area === 'tiense' && seed % 5 === 0) stamp(0, 0.061, 2.14, 1.54, 0.72, seed % 2 ? 16 : 17);
      else if (area === 'tiense' && seed % 3 === 0) stamp(0.53, 0.052, 1.63, 0.49, 0.65, 8);
      else if (area === 'arenberg' && seed % 2 === 0) stamp(0, 0.062, 2.4, 1.53, 0.61, 18);
      else if (area === 'station' && seed % 4 === 0) stamp(0, 0.065, 2.53, 1.78, 0.57, 19);
      else if (area === 'bond' && seed % 3 === 0) stamp(0.55, 0.059, 1.76, 0.75, 1, 25);
      else if (seed % 29 === 0) stamp(0.42, 0.053, 1.73, 0.54, 0.42, 13);
      else if (seed % 43 === 0) stamp(0, 0.057, 2.52, 1.83, 0.54, 22);
      else if (seed % 41 === 0) stamp(0.42, 0.054, 1.61, 0.62, 0.84, 26);

    }
    else if (kind === 'cabinet') stamp(0, 0.27, 0.54, 0.88, 0.62, seed % 3 ? 7 : 9);
    else if (kind === 'lamp') {
      stamp(0, 0.048, 1.52, 0.069, 0.11, 10);
      stamp(0, 0.048, 1.27, 0.077, 0.066, 11);
      stamp(0, 0.049, 1.41, 0.066, 0.088, 9);
    }
  }
  const obj = new T.Object3D();
  function update(x: number, z: number) {
    let i = 0;
    for (const [a, b, yaw, along, out, y, w, h, n, g] of index.near(x, z, 34)) {
      const px = a + Math.cos(yaw) * along + Math.sin(yaw) * out,
        pz = b - Math.sin(yaw) * along + Math.cos(yaw) * out;
      if ((x - px) ** 2 + (z - pz) ** 2 > 34 ** 2) continue;
      obj.position.set(px, floor(px, pz) + y, pz);
      obj.scale.set(w, h, 1);
      obj.rotation.set(g ? -Math.PI / 2 : 0, yaw, 0, 'YXZ');
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      cell.setXY(i, n % 4, 7 - Math.floor(n / 4));
      if (++i === limit) break;
    }
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = cell.needsUpdate = true;
    mesh.computeBoundingSphere();
  }
  return {
    add,
    update,
    dispose() {
      scene.remove(mesh);
      texture.dispose();
      mesh.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
