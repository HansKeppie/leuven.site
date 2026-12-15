import { squareLights } from '../../../shared/beckerRemy.ts';
import * as T from 'three';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';

type Fabric = ReturnType<typeof streetModel>;
const buff = '#dbc6a2',
  cream = '#eee3ce',
  iron = '#273036',
  brick = '#995342';
function sign(parent: T.Group, text: string, x: number, y: number, z: number, w: number, h: number, c = cream) {
  const panel = document.createElement('canvas');
  panel.width = 1024;
  panel.height = 128;
  const g = panel.getContext('2d')!;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.font = '100px Georgia';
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

export function districts(scene: T.Scene, floor: (x: number, z: number) => number) {
  const sites: [string, number, number, number, (m: Fabric, g: T.Group) => void][] = [
    ['Poortgebouw Kruidtuin', -647.85, 217.1, 1.276, kruidtuin],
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
        const near = Math.hypot(x - a, z - b) < 190;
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
