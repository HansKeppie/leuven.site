import { squareLights } from '../../../shared/beckerRemy.ts';
import * as T from 'three';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';

type Fabric = ReturnType<typeof streetModel>;
const buff = '#dbc6a2',
  cream = '#eee3ce',
  iron = '#273036',
  glass = '#263a42',
  brick = '#995342',
  slate = '#3c424c';
function sign(parent: T.Group, text: string, x: number, y: number, z: number, w: number, h: number, c = cream) {
  const panel = document.createElement('canvas');
  panel.width = 1024;
  panel.height = 128;
  const g = panel.getContext('2d')!;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.font = text === 'OPEK' ? '102px Arial' : '100px Georgia';
  g.fillText(text, 512, 66, 1004);
  const texture = new T.CanvasTexture(panel);
  texture.colorSpace = T.SRGBColorSpace;
  const plane = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  plane.position.set(x, y, z);
  parent.add(plane);
}

function opek(m: Fabric, g: T.Group) {
  const facing = '#795445';
  m.box(0, 6.51, -0.14, 39.12, 5.75, 1.14, facing);
  for (let i = 0; i < 38; i++) m.box(0, 3.8 + i * 0.147, 0.44, 39.1, 0.011, 0.01, '#94796a');
  m.box(0, 9.43, 0.2, 39.4, 0.15, 1.12, iron);
  m.box(0, 3.66, 0.08, 39.4, 0.34, 1.72, iron);
  m.box(0, 1.63, 0.18, 38.84, 3.71, 0.41, glass);
  for (let i = -16; i <= 16; i++) {
    const x = i * 1.14;
    m.box(x, 1.7, 0.421, 0.085, 3.61, 0.14, iron);
    m.box(x + 0.55, 2.77, 0.432, 1, 0.97, 0.08, ['#58666a', '#4d5b67', '#484c54', '#56605b'][i & 3]);
    if (i % 3 === 0)
      m.box(x + 0.55, 1.32, 0.42, 0.76, 1.11, 0.07, ['#f0a441', '#be452f', '#fff2c4'][(Math.abs(i) % 5) % 3]);
  }
  for (const x of [-18.94, -10, -1, 8, 18.96]) m.disk(x, 1.81, 0.68, 0.16, 0.18, 4.14, '#aca89a', 12);
  for (let i = 0; i < 4; i++) m.box(0, 4.08 + i * 1.24, 0.473, 39, 0.019, 0.018, '#69473b');
  sign(g, 'OPEK', 13.37, 5.97, 0.519, 13.3, 2.26);
  sign(g, 'OPENBAAR ENTREPOT', -7.5, 8.07, 0.518, 20, 1.16);
  // Strands of festival bunting over the stage-side apron.
  for (const z of [1.32, 3.52]) {
    for (const side of [-1, 1]) m.disk(18.9 * side, 2.66, z, 0.024, 0.049, 5.36, iron, 8);
    const curve = (x: number) => 5.31 - 0.97 * (1 - (x / 18.9) ** 2);
    for (let i = 0; i < 54; i++) {
      const x = -18.9 + i * 0.7;
      m.rod([x, curve(x), z], [x + 0.7, curve(x + 0.7), z], 0.015, iron);
      m.paint(
        new T.ConeGeometry(0.221, 0.408, 3).rotateZ(Math.PI).translate(x + 0.31, curve(x + 0.31) - 0.2, z),
        [cream, '#e68833', '#127e86', cream][i % 4],
      );
    }
  }
}

function kruidtuin(m: Fabric, g: T.Group) {
  const sage = '#486056';
  m.box(0, 3.68, -0.08, 9.74, 7.89, 0.63, brick);
  for (let j = 0; j < 53; j++) m.box(0, j * 0.14, 0.25, 9.8, 0.011, 0.018, '#bd856e');
  m.box(0, 3.95, 0.31, 10, 0.21, 0.33, buff);
  m.box(0, 7.38, 0.33, 10.22, 0.34, 0.52, buff);
  for (const s of [-1, 1]) {
    for (const x of [1.9, 4.52])
      for (let i = 0; i < 20; i++) m.box(x * s, 0.17 + i * 0.36, 0.334, i % 2 ? 0.62 : 0.87, 0.346, 0.29, cream);
    for (let i = 0; i < 16; i++) {
      const w = 9.76 - i * 0.574;
      m.box(0, 7.62 + i * 0.136, 0.27, w, 0.14, 0.53, buff);
    }
    m.rod([0, 9.96, 0.586], [s * 5.25, 7.54, 0.586], 0.144, cream);
  }
  m.box(0, 1.97, 0.44, 3.29, 4.01, 0.16, sage);
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      m.box(s * 0.799, 0.65 + i * 1.28, 0.53, 1.46, 1.13, 0.106, '#374f45');
      m.box(s * 0.799, 0.65 + i * 1.28, 0.596, 1.31, 1.02, 0.079, sage);
    }
  const arch = new T.CircleGeometry(1.63, 36, 0, Math.PI).translate(0, 3.97, 0.47);
  m.paint(arch, cream);
  for (let i = 0; i < 25; i++) {
    const a = (i * Math.PI) / 25,
      b = ((i + 1) * Math.PI) / 25;
    m.rod(
      [1.73 * Math.cos(a), 3.97 + 1.73 * Math.sin(a), 0.579],
      [1.73 * Math.cos(b), 3.97 + 1.73 * Math.sin(b), 0.579],
      0.171,
      buff,
    );
  }
  for (let j = -14; j <= 14; j++) m.box(j * 0.34, 7.1, 0.51, 0.157, 0.26, 0.23, cream);
  sign(g, 'K R U I D T U I N', 0, 8.39, 0.591, 6.2, 0.73, iron);
  sign(g, 'HORTUS BOTANICUS', 0, 6.56, 0.36, 7.45, 0.41, '#f3e5bf');
}

function castle(m: Fabric) {
  // East elevation of Arenberg Castle. A steep slate roof, pale sandstone
  // courses and roof dormers connect the two lantern-crowned corner towers.
  const window = (x: number, y: number, z: number, w: number, h: number) => {
    m.box(x, y, z, w + 0.31, h + 0.25, 0.19, buff);
    m.box(x, y, z + 0.13, w, h, 0.14, glass);
    m.box(x, y, z + 0.22, 0.106, h, 0.107, cream);
    m.box(x, y + h * 0.17, z + 0.22, w, 0.117, 0.103, cream);
    m.box(x, y - h * 0.51, z + 0.194, w + 0.34, 0.127, 0.38, buff);
  };
  m.box(0, 5.6, -4.88, 72.3, 11.67, 11.8, brick);
  for (let j = 0; j < 25; j++) m.box(0, 0.29 + j * 0.455, 1.052, 72.3, 0.037, 0.086, j % 3 === 0 ? buff : '#a97864');
  for (const y of [0.5, 5.47, 11.31]) m.box(0, y, 1, 72.4, 0.38, 0.73, buff);
  for (const s of [-1, 1]) {
    m.paint(new T.BoxGeometry(69.7, 0.57, 9.86).rotateX(s * 0.814).translate(0, 14.85, -4.92 + s * 3.23), slate);
  }
  for (let j = -7; j <= 7; j++) {
    const x = j * 3.87;
    window(x, 8.41, 1.14, 1.78, 3.91);
    if (Math.abs(j) > 1) window(x, 3.11, 1.14, 1.71, 2.76);
    m.box(x, 12.57, 0.14, 1.61, 2.72, 1.92, brick);
    window(x, 12.72, 1.14, 0.91, 1.71);
    m.disk(x, 14.57, 0.26, 0.03, 1.52, 1.62, slate, 4);
    m.disk(x, 15.51, 0.26, 0.031, 0.129, 0.71, buff, 8);
  }
  for (const s of [-1, 1]) {
    const x = 32.64 * s;
    m.box(x, 9.57, -2.36, 8.36, 19.65, 8.27, brick);
    for (const y of [0.61, 5.46, 10.6, 15.57, 19.39]) m.box(x, y, -2.36, 8.58, 0.29, 8.48, buff);
    for (let j = 0; j < 25; j++)
      for (const a of [-1, 1]) m.box(x + a * 3.87, 0.33 + j * 0.77, 1.8, j % 2 ? 0.58 : 0.93, 0.73, 0.226, buff);
    for (const y of [3.03, 8.11, 13.12, 17.42])
      for (const a of [-1, 1]) window(x + 1.55 * a, y, 1.812, 1.57, y > 15 ? 2.54 : 3.37);
    m.paint(new T.ConeGeometry(6.31, 8.15, 4).rotateY(Math.PI / 4).translate(x, 23.41, -2.36), slate);
    m.disk(x, 26.26, -2.36, 1.32, 0.89, 2.06, iron, 12);
    m.paint(new T.SphereGeometry(1.66, 18, 14).scale(1, 1.32, 1).translate(x, 28.59, -2.36), slate);
    m.disk(x, 31.72, -2.36, 0.044, 0.66, 3.85, iron, 12);
    m.disk(x, 33.73, -2.36, 0.066, 0.208, 0.81, '#eab83f');
    for (const i of [-1, 1]) m.disk(x + i * 3.67, 20.44, 1.32, 0.035, 0.43, 3.45, buff, 8);
  }
  for (let i = 0; i < 9; i++) {
    m.box(-15.53, 12 + i * 1.19, 1.58, 9.27 - i * 0.96, 1.24, 2.47, brick);
    m.box(-15.53, 12.55 + i * 1.19, 1.61, 9.47 - i * 0.96, 0.17, 2.59, buff);
  }
  for (const y of [3.24, 8.58, 13.59, 17.07]) window(-15.53, y, 2.88, 2.23, 2.53);
  m.box(0, 2.63, 1.51, 7.1, 5.64, 0.98, buff);
  m.box(0, 2.09, 2.07, 3.03, 4.42, 0.09, '#38241b');
  for (const s of [-1, 1]) m.disk(2.61 * s, 2.72, 2.15, 0.42, 0.45, 5.58, cream);
  m.box(0, 5.55, 1.86, 7.34, 0.42, 1.81, buff);
}

function park(m: Fabric) {
  m.disk(0, 5.13, 0, 5.97, 6.26, 10.76, '#877461', 36);
  for (let j = 0; j < 33; j++) {
    const r = 6.273 - j * 0.009;
    m.disk(0, 0.17 + j * 0.321, 0, r, r, 0.037, '#b09a7d', 36);
    for (let i = 0; i < 25; i++) {
      const a = (i * Math.PI * 2) / 25 + (j % 2) * 0.127;
      m.box(r * Math.sin(a), 0.17 + j * 0.321, r * Math.cos(a), 0.056, 0.29, 0.066, '#695742');
    }
  }
  for (const y of [0.86, 6.57, 10.57]) m.disk(0, y, 0, 6.37, 6.46, 0.32, '#ab9b85', 36);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    m.paint(
      new T.BoxGeometry(0.21, 1.41, 0.4).rotateY(a).translate(6.03 * Math.sin(a), 8.08, 6.03 * Math.cos(a)),
      iron,
    );
  }
}

export function districts(scene: T.Scene, floor: (x: number, z: number) => number) {
  const sites: [string, number, number, number, (m: Fabric, g: T.Group) => void][] = [
    ['OPEK', -14.68, -872.02, 1.458, opek],
    ['Poortgebouw Kruidtuin', -647.85, 217.1, 1.276, kruidtuin],
    ['Arenbergkasteel', -1192.9, 1814.55, 2.137, castle],
    ['Sint-Donatustoren', 159.7, 494.7, 0, park],
  ];
  for (const [x, z] of squareLights)
    sites.push([
      'Pleinlamp ' + x,
      x,
      z,
      0.391,
      (m) => {
        m.disk(0, 3.8, 0, 0.056, 0.104, 7.8, '#909b9c', 12);
        m.disk(0, 0.35, 0, 0.119, 0.125, 0.81, '#697372', 12);
        m.disk(0, 7.83, 0, 0.52, 0.52, 0.095, '#3b4342', 24);
        m.disk(0, 7.76, 0, 0.444, 0.408, 0.051, '#fff8df', 24);
      },
    ]);
  const models = new Map<string, T.Group>(),
    casters: T.Mesh[] = [];
  let lastX = Infinity,
    lastZ = Infinity;
  return {
    casters,
    update(x: number, z: number) {
      if (Math.hypot(lastX - x, lastZ - z) < 6) return;
      lastX = x;
      lastZ = z;
      casters.length = 0;
      for (const [name, a, b, yaw, build] of sites) {
        let group = models.get(name);
        const near = Math.hypot(x - a, z - b) < (name === 'Arenbergkasteel' ? 390 : 190);
        if (near && !group) {
          const m = streetModel();
          group = new T.Group();
          build(m, group);
          group.add(new T.Mesh(m.finish(), new T.MeshStandardMaterial({ vertexColors: true })));
          group.name = name;
          group.position.set(a, floor(a, b), b);
          group.rotation.y = yaw;
          receiveStreetSun(group);
          models.set(name, group);
          scene.add(group);
          group.updateMatrixWorld(true);
        }
        if (group) {
          group.visible = near;
          if (near)
            for (const obj of group.children) if (obj instanceof T.Mesh && !obj.material.transparent) casters.push(obj);
        }
      }
    },
    dispose() {
      for (const g of models.values()) {
        for (const o of g.children)
          if (o instanceof T.Mesh) {
            o.material.map?.dispose();
            o.material.dispose();
            o.geometry.dispose();
          }
        g.removeFromParent();
      }
    },
  };
}
