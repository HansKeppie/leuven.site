import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { streetModel } from './streetModel.ts';
import { lettering, paintedSign } from './mechelsestraatSignArt.ts';

export const serif = '@ Georgia, serif', sans = '@ Arial, sans-serif', bold = 'bold @ Arial, sans-serif';
export const chalk = '#f2eade', iron = '#323330', brass = '#ad9467';
type Painter = (c: CanvasRenderingContext2D) => void;

export class Shopfront {
  readonly root = new THREE.Group();
  readonly model = streetModel();
  private readonly panes: THREE.BufferGeometry[] = [];

  constructor(readonly width: number) {}

  block(left: number, right: number, low: number, high: number, color: string, front = .56, back = .04) {
    this.model.box(
      (left + right) / 2,
      (low + high) / 2,
      (front + back) / 2,
      right - left,
      high - low,
      front - back,
      color,
    );
  }

  room(color: string, floor: string, paint: Painter, height = 3.2) {
    // Set the lining behind the outside edge and front face of the masonry jambs.
    const half = this.width / 2 - .02;
    this.block(-half, half, 0, height, color, .075, .015);
    this.block(-half, half, 0, .065, floor, .60, .075);
    this.block(-half, half, height - .08, height, color, .59, .075);
    for (const x of [-half + .035, half - .035]) {
      this.block(x - .035, x + .035, .065, height - .08, color, .52, .075);
    }
    this.art(0, height / 2, .081, this.width - .06, height - .045, (c) => {
      c.scale((this.width - .06) / 800, (height - .045) / 400);
      c.translate(-400, -200);
      const grad = c.createLinearGradient(0, 0, 0, 400);
      grad.addColorStop(0, '#55483b');
      grad.addColorStop(.33, color);
      grad.addColorStop(.76, color);
      grad.addColorStop(1, floor);
      c.fillStyle = grad;
      c.fillRect(0, 0, 800, 400);
      c.fillStyle = '#322a2452';
      for (const path of ['M0 0 L145 71 V315 L0 400Z', 'M800 0 L670 71 V315 L800 400Z']) {
        c.fill(new Path2D(path));
      }
      // Ceiling tracks, floor joints and a soft falloff give the stock a room behind it.
      c.lineWidth = 1.6;
      c.strokeStyle = '#4b40353b';
      for (const x of [-430, -160, 80, 319, 541, 779, 1031, 1297]) {
        c.beginPath();
        c.moveTo(414 + (x - 414) * .32, 313);
        c.lineTo(x, 400);
        c.stroke();
      }
      for (const y of [318, 328, 345, 371]) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(800, y);
        c.stroke();
      }
      c.strokeStyle = '#705d4b';
      c.lineWidth = 3;
      for (const x of [115, 681]) {
        const end = 400 + (x - 400) * .51;
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(end, 68);
        c.stroke();
        for (const t of [.18, .51, .85]) {
          const u = x + (end - x) * t, v = t * 68;
          c.fillStyle = '#594d41';
          c.fillRect(u - 4, v, 8, 7 - t * 2);
          c.fillStyle = '#edcf9f';
          c.fillRect(u - 3, v + 5 - t, 6, 2);
        }
      }
      paint(c);
      const shade = c.createRadialGradient(415, 180, 76, 397, 184, 464);
      shade.addColorStop(0, 'rgba(40,28,21,0)');
      shade.addColorStop(.71, 'rgba(40,28,21,.07)');
      shade.addColorStop(1, 'rgba(40,28,21,.35)');
      c.fillStyle = shade;
      c.fillRect(0, 0, 800, 400);
    }, 1024);
  }

  art(x: number, y: number, z: number, w: number, h: number, painter: Painter, maxPixels = 768) {
    const face = paintedSign(w, h, painter, maxPixels);
    face.position.set(x, y, z);
    this.root.add(face);
    return face;
  }

  projectingSign(x: number, y: number, z: number, width: number, height: number, painter: Painter) {
    this.model.box(x, y, z, .044, height, width, '#6d6659');
    const face = this.art(x + .024, y, z, width, height, painter);
    face.rotation.y = Math.PI / 2;
    const back = face.clone();
    back.rotation.y = -Math.PI / 2;
    back.position.x = x - .024;
    this.root.add(back);
  }

  text(words: string, x: number, y: number, z: number, w: number, h: number, ink: string, font = bold, tracking = 0) {
    return this.art(x, y, z, w, h, (c) => lettering(c, words, font, h * .82, ink, w * .97, 0, 0, tracking));
  }

  pane(a: number, b: number, bottom: number, top: number, z: number) {
    this.panes.push(new THREE.PlaneGeometry(b - a, top - bottom).translate((a + b) / 2, (bottom + top) / 2, z));
  }

  sash(a: number, b: number, sill: number, top: number, frame: string, z = .53, rail = .055) {
    this.pane(a, b, sill, top, z);
    for (const x of [a, b]) this.model.box(x, (sill + top) / 2, z, rail, top - sill, .09, frame);
    for (const y of [sill, top]) this.model.box((a + b) / 2, y, z, b - a, rail, .09, frame);
  }

  door(a: number, b: number, top: number, frame: string, z = .31) {
    this.sash(a, b, .085, top, frame, z, .073);
    this.model.box((a + b) / 2, .14, z, b - a, .14, .08, frame);
    const x = b - .135;
    this.model.rod([x, .92, z + .085], [x, 1.23, z + .085], .018, brass);
    for (const y of [.96, 1.19]) this.model.box(x, y, z + .046, .025, .026, .10, brass);
    this.block(a, b, .009, .085, '#7c7970', .63);
  }

  moulding(a: number, b: number, y: number, color: string) {
    this.model.box((a + b) / 2, y, .53, b - a, .11, .21, color);
    this.model.box((a + b) / 2, y + .065, .55, b - a, .035, .23, color);
  }

  // The pane remains open under the curved head. Indexed wedges merge with the solid joinery.
  arch(a: number, b: number, spring: number, rise: number, top: number, color: string, moulding: string) {
    const shape = new THREE.Shape(), curve: THREE.Vector3[] = [];
    shape.moveTo(a, top);
    shape.lineTo(a, spring);
    for (let i = 0; i <= 28; i++) {
      const t = Math.PI * (1 - i / 28), x = (a + b) / 2 + Math.cos(t) * (b - a) / 2, y = spring + rise * Math.sin(t);
      shape.lineTo(x, y);
      curve.push(new THREE.Vector3(x, y, .565));
    }
    shape.lineTo(b, top);
    shape.closePath();
    const stone = new THREE.ExtrudeGeometry(shape, { depth: .47, bevelEnabled: false });
    stone.setIndex(Array.from({ length: stone.getAttribute('position').count }, (_, i) => i));
    this.model.paint(stone.translate(0, 0, .065), color);
    this.model.paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve), 30, .040, 6, false), moulding);
  }

  awning(a: number, b: number, backY: number, reach: number, color: string) {
    const drop = .27, z = .53;
    this.model.paint(
      new THREE.BoxGeometry(b - a, .048, Math.hypot(reach, drop))
        .rotateX(Math.atan2(drop, reach)).translate((a + b) / 2, backY - drop / 2, z + reach / 2),
      color,
    );
    this.model.box((a + b) / 2, backY - drop - .065, z + reach, b - a, .15, .043, color);
    for (const x of [a + .17, b - .17]) {
      this.model.rod([x, backY - .49, z], [x, backY - drop - .025, z + reach], .017, iron);
    }
    return z + reach + .023;
  }

  finish() {
    this.root.add(
      new THREE.Mesh(this.model.finish(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74 })),
    );
    if (this.panes.length) {
      const glass = new THREE.MeshStandardMaterial({
        roughness: .16,
        metalness: .18,
        transparent: true,
        depthWrite: false,
      });
      // Opposite rooflines slide across the glass with the viewer. Keep the low
      // reflection transparent enough to read sleeves, fabric and food behind it.
      glass.onBeforeCompile = (shader) => {
        shader.vertexShader = 'varying vec3 vWindowPoint;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvWindowPoint=position;',
        );
        shader.fragmentShader = 'varying vec3 vWindowPoint;\n' + shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec3 eye=normalize(vViewPosition);
          float angle=1.-abs(dot(eye,normalize(vNormal)));
          float sweep=vWindowPoint.x*.62+eye.x*2.7;
          float roof=1.62+.23*sin(sweep*1.6)+.19*abs(fract(sweep*.55)-.5);
          float sky=smoothstep(roof-.06,roof+.07,vWindowPoint.y-eye.y*.65);
          float bar=step(.36,fract(sweep*1.22))*step(.57,fract(vWindowPoint.y*2.));
          diffuseColor.rgb=mix(vec3(.135,.15,.15)+.045*bar,vec3(.44,.55,.63),sky);
          diffuseColor.a=(.07+.10*sky)+.40*angle*angle;
          `,
        );
      };
      glass.customProgramCacheKey = () => 'leuven-shopfront-reflection';
      this.root.add(new THREE.Mesh(mergeGeometries(this.panes), glass));
      this.panes.forEach((p) => p.dispose());
    }
    return this.root;
  }
}

// A wall of stocked shelves catches more light toward its face than along the ceiling.
export function shelves(
  c: CanvasRenderingContext2D,
  a: number,
  b: number,
  colors: string[],
  kind: 'bottles' | 'books' | 'bags' | 'bread',
  rows = 3,
) {
  const count = kind === 'books' ? 26 : kind === 'bread' ? 10 : 16, step = (b - a) / count;
  for (let row = 0; row < rows; row++) {
    const base = 110 + (row + 1) * 159 / rows;
    const recess = c.createLinearGradient(0, base - 40, 0, base + 2);
    recess.addColorStop(0, '#2c221b8a');
    recess.addColorStop(.35, '#382b2160');
    recess.addColorStop(1, '#7154393d');
    c.fillStyle = recess;
    c.fillRect(a, base - 40, b - a, 41);
    for (let i = 0; i < count; i++) {
      const x = a + (i + .5) * step, h = 15 + (i * 7 + row * 11) % 16;
      c.fillStyle = colors[(i * 3 + row * 2) % colors.length];
      if (kind === 'bread') {
        c.beginPath();
        c.ellipse(x, base - 6, step * .43, 6 + (i % 3) * 1.8, -.08, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#f0cb87';
        for (let j = 0; j < 3; j++) c.fillRect(x - step * .24 + j * step * .18, base - 9 - j % 2, 2, 4);
      } else if (kind === 'bottles') {
        c.fillRect(x - step * .23, base - h * .68, step * .46, h * .68);
        c.fillRect(x - step * .105, base - h, step * .21, h * .36);
        c.fillStyle = '#cfb997';
        c.fillRect(x - step * .20, base - h * .44, step * .40, h * .18);
      } else {
        const w = step * (kind === 'books' ? .75 : .62);
        c.fillRect(x - w / 2, base - h, w, h);
        c.fillStyle = '#ebd9b8';
        c.fillRect(x - w * .30, base - h * .75, w * .6, kind === 'books' ? 1.5 : 5);
        c.fillStyle = '#40392966';
        c.fillRect(x + w * .32, base - h + 1, w * .15, h - 2);
        if (kind === 'bags') {
          c.fillStyle = '#d2bb92';
          c.fillRect(x - w * .45, base - h + 1, w * .9, 1.8);
        } else {
          c.fillStyle = '#dacbaa';
          c.fillRect(x - w * .32, base - 4, w * .61, 1);
        }
      }
    }
    c.fillStyle = '#9f7959';
    c.fillRect(a - 3, base, b - a + 6, 3);
  }
}

export function table(s: Shopfront, x: number, z: number, wood: string, chairs: string, round = false) {
  const m = s.model;
  if (round) m.disk(x, .72, z, .295, .295, .045, wood, 18);
  else m.box(x, .72, z, .59, .049, .46, wood);
  m.rod([x, .09, z], [x, .71, z], .030, iron);
  m.disk(x, .069, z, .15, .19, .045, iron);
  for (const side of [-1, 1]) {
    const cx = x + side * .49;
    m.box(cx, .43, z, .33, .041, .33, chairs);
    for (const d of [-1, 1]) {
      const zz = z + d * .137;
      m.rod([cx - side * .15, .04, zz], [cx - side * .11, .43, zz], .014, chairs);
      m.rod([cx + side * .16, .04, zz], [cx + side * .145, .44, zz], .014, chairs);
      m.rod([cx + side * .145, .44, zz], [cx + side * .18, .77, zz], .014, chairs);
    }
    m.box(cx + side * .175, .69, z, .042, .14, .31, chairs);
  }
}

export function board(s: Shopfront, x: number, z: number, words: string[], rim = '#886c49') {
  s.model.box(x, .49, z, .55, .84, .065, rim);
  s.model.box(x, .49, z + .039, .475, .76, .018, '#343c37');
  for (const dx of [-.25, .25]) s.model.rod([x + dx, .075, z - .28], [x + dx, .88, z], .02, rim);
  s.art(x, .49, z + .052, .46, .74, (c) => {
    words.forEach((v, i) =>
      lettering(
        c,
        v,
        i === 0 ? 'italic bold @ Georgia, serif' : serif,
        i === 0 ? .092 : .062,
        i === 0 ? '#ead9aa' : chalk,
        .436,
        0,
        -.22 + i * .147,
      )
    );
  });
}
