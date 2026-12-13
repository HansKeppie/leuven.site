import * as THREE from 'three';
import { streetModel } from './streetModel.ts';

const green = '#245446', panel = '#30614e', shadow = '#18372e';
const brass = '#c49a58', gilt = '#edce88', enamel = '#eaddbd';

// The sign painter's narrow capitals, heart over the I and pointed underline.
// Artwork coordinates are shared by the fascia and the printed adverts.
export function beausiWordmark(c: CanvasRenderingContext2D) {
  c.save();
  c.strokeStyle = gilt;
  c.lineWidth = 9;
  c.lineCap = 'square';
  c.lineJoin = 'round';
  for (const outline of [
    'M18 29 L18 84 C59 88 64 58 32 56 C60 50 54 24 18 29 Z',
    'M116 29 H83 V84 H117 M84 53 H106',
    'M144 84 L175 29 H180 L180 84 M157 61 H180',
    'M213 29 V66 C213 94 253 91 253 60 V29',
    'M325 32 C293 16 269 45 301 55 C342 65 321 96 288 80',
    'M353 35 V84',
  ]) c.stroke(new Path2D(outline));
  c.fillStyle = '#e9b08d';
  c.fill(new Path2D('M353 22 C348 17 340 9 345 6 Q349 3 353 9 Q359 2 363 6 Q367 11 353 22 Z'));
  c.fillStyle = gilt;
  c.fill(new Path2D('M11 103 L57 101 L344 102 L358 104 L320 105 L42 105 Z'));
  for (const x of [3, 365]) c.fill(new Path2D('M'+x+' 103 l5 -2 5 2 -5 2 Z'));
  c.restore();
}

export function beausiFasciaPrint() {
  const page = document.createElement('canvas');
  page.width = 1024;
  page.height = 320;
  const c = page.getContext('2d')!;
  c.scale(2.7, 2.7);
  beausiWordmark(c);
  const texture = new THREE.CanvasTexture(page);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function beausiJoinery() {
  const m = streetModel();
  m.box(0, 1.72, .02, 4.40, 3.64, .16, green);
  m.box(0, 2.935, .25, 4.36, 1.06, .43, green);
  m.box(0, 3.51, .28, 4.40, .12, .57, shadow);
  m.box(0, 3.45, .29, 4.40, .045, .58, brass);

  // The gold moulding follows the elliptical fanlight above the window and door.
  for (const [radius, rise, z, thickness, color] of [
    [2.08, .95, .48, .062, brass], [2.01, .89, .53, .021, gilt],
    [1.97, .855, .49, .026, shadow],
  ] as const) {
    const curve = new THREE.CurvePath<THREE.Vector3>();
    const points = Array.from({length: 49}, (_, i) => {
      const t = Math.PI * i / 48;
      return new THREE.Vector3(radius * Math.cos(t), 2.45 + rise * Math.sin(t), z);
    });
    for (let i = 1; i < points.length; i++) curve.add(new THREE.LineCurve3(points[i-1], points[i]));
    m.paint(new THREE.TubeGeometry(curve, 60, thickness, 8, false), color);
  }
  m.box(0, 2.405, .30, 4.30, .11, .51, brass);
  m.box(0, 2.345, .33, 4.30, .026, .46, shadow);
  for (const x of [-2.10, 2.10]) {
    m.box(x, 1.21, .29, .20, 2.48, .58, green);
    m.box(x, 1.21, .57, .12, 2.20, .04, panel);
    m.box(x, .12, .31, .23, .29, .63, shadow);
    m.box(x, 2.36, .34, .25, .10, .57, brass);
  }

  // Timber stall riser and projecting sill below the plate-glass display.
  m.box(-.55, .235, .31, 2.94, .55, .55, green);
  for (const x of [-1.53, -.55, .43]) {
    m.box(x, .235, .591, .88, .33, .035, shadow);
    m.box(x, .235, .614, .80, .265, .025, panel);
  }
  m.box(-.55, .505, .33, 3.05, .065, .66, brass);
  m.box(-.55, .55, .33, 2.92, .048, .46, enamel);
  m.box(.96, 1.20, .29, .11, 2.35, .55, green);

  // Recessed entrance, horizontal shutter slats and a brass pull at the right.
  m.box(1.50, 1.17, .14, .99, 2.35, .07, '#b9aa96');
  for (let i = 0; i < 68; i++) {
    m.box(1.50, .09 + i * .032, .19, .94, .016, .027, '#d6c6b0');
  }
  m.box(1.50, .02, .34, 1.01, .06, .48, '#827a69');
  m.box(1.10, 1.08, .245, .027, .26, .055, brass);
  m.box(2.10, 1.52, .602, .16, .14, .018, enamel);
  // Enamel house number on the right pilaster.
  m.rod([2.055,1.545,.615],[2.074,1.555,.615],.0045,shadow);
  m.rod([2.074,1.555,.615],[2.074,1.485,.615],.0045,shadow);
  m.paint(new THREE.TorusGeometry(.019,.0045,6,16).translate(2.125,1.536,.615),shadow);
  m.rod([2.142,1.536,.615],[2.116,1.484,.615],.0045,shadow);
  m.box(2.10, 1.19, .61, .10, .20, .025, brass);
  for (const x of [2.073, 2.127]) m.box(x, 1.23, .628, .036, .045, .006, shadow);
  return m.finish();
}

export function beausiDisplay() {
  const m = streetModel();
  const velvet = '#16473d', silver = '#e1e6e2';
  // Shallow, oval necklace forms seen through the glazing. Curves follow the
  // changing radius of the bust so the chains rest on the linen.
  function bust(x: number, base: number, size: number, fabric: string, metal: string) {
    const z = .35;
    const profile = [[.22,0],[.26,.06],[.20,.28],[.29,.49],[.25,.56],[.12,.62],[.095,.77],[.095,.80],[0,.81]];
    const g = new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r, y)), 32);
    m.paint(g.scale(size, size, size*.45).translate(x, base, z), fabric);
    function chain(offset: number) {
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.12,.65,0), new THREE.Vector3(-.135,.51,.115),
        new THREE.Vector3(0,.35-offset,.122), new THREE.Vector3(.135,.51,.115),
        new THREE.Vector3(.12,.65,0),
      ]);
      m.paint(new THREE.TubeGeometry(path, 32, .009, 6, false).scale(size,size,size).translate(x,base,z+.006), metal);
    }
    chain(0);
    const jewel = new THREE.OctahedronGeometry(.043);
    // streetModel merges indexed geometries.
    jewel.setIndex(Array.from({ length: jewel.getAttribute('position').count }, (_, i) => i));
    m.paint(jewel.scale(size*.68,size*1.16,size*.40).translate(x,base+.30*size,z+.135*size), metal);
  }
  for (const [x, y, w] of [[-1.42,.70,.90],[-.44,.63,.88],[.50,.74,.62]]) {
    m.box(x, y, .33, w, (y-.55)*2, .37, '#c2a983');
    m.box(x, y*2-.55, .33, w+.016, .024, .39, enamel);
  }
  bust(-1.47,.86,.92,enamel,brass);
  bust(-.56,.73,1.08,velvet,gilt);
  bust(.50,.95,.77,'#d7c6af',silver);
  for (const [x,y] of [[-1.02,.985],[.05,1.025]]) {
    m.disk(x,y-.10,.40,.076,.087,.024,brass);
    m.rod([x,y-.10,.40],[x,y+.17,.40],.008,brass);
    m.rod([x-.087,y+.17,.40],[x+.087,y+.17,.40],.009,brass);
    for (const dx of [-.062,.062]) {
      m.paint(new THREE.TorusGeometry(.026,.0055,6,18).translate(x+dx,y+.143,.412),gilt);
      m.paint(new THREE.SphereGeometry(.017,8,6).translate(x+dx,y+.106,.412),enamel);
    }
  }
  const trayY = .635;
  m.box(-.58,trayY,.53,.78,.035,.15,velvet);
  for (let i = 0; i < 5; i++) {
    m.paint(new THREE.TorusGeometry(.039,.008,8,20).rotateX(-.32)
      .translate(-.86+i*.14,trayY+.043,.55), i%2 ? silver : gilt);
  }
  return m.finish();
}
