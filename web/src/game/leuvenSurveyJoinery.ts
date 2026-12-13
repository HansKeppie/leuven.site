import * as THREE from 'three';
import { chalk, Shopfront } from './leuvenShopfrontJoinery.ts';
import { merchandise } from './shopMerchandise.ts';

export const charcoal = '#323632', alabaster = '#d9d3c4';
export type Brush = (c: CanvasRenderingContext2D) => void;

export function bay(s: Shopfront, a: number, b: number, sill: number, top: number, frame: string, z = .53) {
  s.sash(a, b, sill, top, frame, z, .058);
  s.block(a, b, .055, sill, frame, z + .035);
  s.model.box((a + b) / 2, sill, z + .024, b - a + .045, .055, .121, '#978f7d');
}

export function pier(s: Shopfront, x: number, width: number, top: number, color: string) {
  s.block(x - width / 2, x + width / 2, .055, top, color);
}

// Boxed-in roller, angled metal struts and a rolled edge under the cloth.
export function valance(s: Shopfront, a: number, b: number, backY: number, reach: number, color: string) {
  s.model.box((a + b) / 2, backY + .06, .57, b - a, .125, .18, charcoal);
  return s.awning(a, b, backY, reach, color);
}

export function stock(
  s: Shopfront,
  a: number,
  b: number,
  sill: number,
  kind: Parameters<typeof merchandise>[1],
  accent: string,
) {
  merchandise(s.model, kind, (a + b) / 2, b - a, sill, 8, accent);
}

export function pendants(s: Shopfront, xs: number[], top: number, metal: string) {
  for (const [i, x] of xs.entries()) {
    const low = top - .49 - (i % 2) * .12, z = .35;
    s.model.rod([x, top, z], [x, low, z], .007, '#39362c');
    s.model.disk(x, low - .065, z, .032, .109, .13, metal, 12);
    s.model.disk(x, low - .136, z, .079, .077, .012, '#efd5a2', 12);
  }
}

export function buffet(s: Shopfront, a: number, b: number, material: string) {
  const x = (a + b) / 2, w = b - a;
  s.model.box(x, .61, .32, w, .66, .33, material);
  s.model.box(x, .97, .34, w + .045, .061, .41, '#c7bba2');
  for (let i = 0; i < 5; i++) {
    const sx = a + w * (i + .54) / 5, shade = ['#96734b', '#d5ba78', '#a68760', '#bd8a52', '#a6a17d'][i];
    s.model.box(sx, 1.022, .32, w * .147, .021, .22, '#78736a');
    for (let k = 0; k < 2; k++) {
      s.model.paint(
        new THREE.SphereGeometry(1, 8, 5).scale(Math.min(.103, w * .035), .05, .064)
          .translate(sx + (k - .5) * Math.min(.13, w * .065), 1.063, .33),
        shade,
      );
    }
    s.model.box(sx, 1.046, .445, .069, .061, .008, chalk);
  }
}

export function counterWall(c: CanvasRenderingContext2D, wood: string, top: string, center: number, width: number) {
  c.fillStyle = wood;
  c.fillRect(center - width / 2, 224, width, 78);
  c.fillStyle = top;
  c.fillRect(center - width / 2 - 3, 221, width + 6, 7);
  for (let i = 0; i < width; i += 14) {
    c.fillStyle = '#33292325';
    c.fillRect(center - width / 2 + i, 232, 2, 63);
  }
}

export function cafeTables(c: CanvasRenderingContext2D, wood: string, cloth?: string) {
  // Seat backs and tabletops diminish in size toward the rear wall.
  for (let i = 0; i < 6; i++) {
    const x = 127 + (i % 3) * 184 + (i < 3 ? 27 : -9), y = i < 3 ? 191 : 253, w = i < 3 ? 62 : 109, h = i < 3 ? 29 : 48;
    c.fillStyle = wood;
    c.fillRect(x - w * .47, y - 15, w * .22, h * .62);
    c.fillRect(x + w * .48, y - 15, w * .20, h * .62);
    c.fillRect(x - w * .28, y, w * .05, h);
    c.fillRect(x + w * .19, y, w * .05, h);
    c.fillStyle = cloth ?? wood;
    c.fillRect(x - w * .43, y, w * .95, i < 3 ? 4 : 8);
    c.fillStyle = '#e3d9c7';
    c.beginPath();
    c.ellipse(x, y - 2, w * .12, 2, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#e5ded2';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + w * .20, y - 3);
    c.lineTo(x + w * .20, y - 9);
    c.stroke();
  }
}

export function letteringBackdrop(
  s: Shopfront,
  x: number,
  y: number,
  w: number,
  h: number,
  bg: string,
  draw: Brush,
  z = .582,
) {
  s.art(x, y, z, w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(-w / 2, -h / 2, w, h);
    draw(c);
  });
}
