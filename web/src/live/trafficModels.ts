import * as THREE from 'three';
import { MiniatureBuilder } from './models.ts';

type Point = [number, number, number];
class Miniature extends MiniatureBuilder {
  shape(shape: THREE.BufferGeometry, color: string, tint = 0) {
    const p = shape.getAttribute('position'), n = shape.getAttribute('normal'), c = new THREE.Color(color);
    for (let i = 0; i < (shape.index?.count ?? p.count); i++) {
      const j = shape.index?.getX(i) ?? i;
      this.p.push(p.getX(j), p.getY(j), p.getZ(j));
      this.n.push(n.getX(j), n.getY(j), n.getZ(j));
      this.c.push(c.r, c.g, c.b, tint);
      this.g.push(0);
    }
    shape.dispose();
  }
  rod(a: Point, b: Point, radius: number, color: string, tint = 0, sides = 6) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const dir = end.clone().sub(start), mid = start.lerp(end, .5);
    const shape = new THREE.CylinderGeometry(radius, radius, dir.length(), sides);
    shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    this.shape(shape.translate(mid.x, mid.y, mid.z), color, tint);
  }
  oval(x: number, y: number, z: number, w: number, h: number, l: number, color: string, tint = 0) {
    this.shape(new THREE.SphereGeometry(1, 10, 8).scale(w, h, l).translate(x, y, z), color, tint);
  }
}

function car(wagon: boolean) {
  const b = new Miniature(), paint = '#f6f5f0', wheels = '#25282a', glass = '#405560';
  const length = wagon ? 4.65 : 4.22, cab = wagon ? 3.05 : 2.48, roof = wagon ? 1.68 : 1.49;
  b.box(0, .28, 0, 1.66, .25, length - .19, '#36383a', {tx: -.05});
  b.box(0, .48, 0, 1.83, .41, length, paint, {tint: 1, tx: .055, tz: .13});
  b.box(0, .89, .23, 1.72, roof - .89, cab, glass, {tx: .18, tz: .44, dz: .14});
  b.box(0, roof - .01, .37, 1.39, .09, cab - .84, paint, {tint: 1, tx: .07, tz: .08});
  for (const sign of [-1, 1]) {
    for (const end of [-1, 1]) {
      b.rod([sign * .85, .90, .23 + end * (cab / 2 - .04)],
        [sign * .68, roof, .37 + end * (cab / 2 - .45)], .052, paint, 1);
    }
    b.rod([sign * .85, .89, .3], [sign * .68, roof, .37], .051, paint, 1);
    b.box(sign * .94, .94, -.69, .18, .13, .22, paint, {tint: 1});
    for (const z of [-length * .30, length * .30]) {
      b.rod([sign * .70, .34, z], [sign * .95, .34, z], .34, wheels, 0, 14);
      b.rod([sign * .94, .34, z], [sign * .958, .34, z], .185, '#abb2b2', 0, 12);
    }
    b.box(sign * .61, .61, -length / 2 + .03, .37, .16, .11, '#fff3cb', {glow: 2});
    b.box(sign * .65, .61, length / 2 - .03, .29, .17, .11, '#b72e28', {glow: 3});
  }
  b.box(0, .47, -length / 2 + .02, .72, .12, .09, '#30373a');
  return b.build();
}

function person(riding: boolean) {
  const b = new Miniature(), coat = '#faf5e8', skin = riding ? '#c28e68' : '#d8a580';
  const hip = riding ? .96 : .87, lean = riding ? -.17 : -.02;
  b.oval(0, hip + .27, lean * .55, .235, .35, .154, coat, 1);
  b.oval(0, hip + .70, lean, .15, .20, .15, skin);
  b.oval(0, hip + .80, lean + .018, .157, .125, .154, riding ? '#e5c679' : '#49372f');
  for (const side of [-1, 1]) {
    const handZ = riding ? -.49 : side * .11;
    const elbow: Point = [side * .23, hip + .24, riding ? -.30 : handZ * .4];
    const hand: Point = [side * .22, hip + (riding ? .15 : .01), handZ];
    b.rod([side * .18, hip + .49, lean], elbow, .079, coat, 1);
    b.rod(elbow, hand, .061, coat, 1);
    b.oval(...hand, .064, .074, .063, skin);
  }
  if (riding) {
    const frame = '#cb563c', tire = '#24292a';
    for (const z of [-.59, .58]) {
      b.shape(new THREE.TorusGeometry(.295, .043, 6, 18).rotateY(Math.PI / 2).translate(0, .338, z), tire);
      for (let i = 0; i < 4; i++) {
        const dy = .28 * Math.cos(i * Math.PI / 4), dz = .28 * Math.sin(i * Math.PI / 4);
        b.rod([0, .338 - dy, z - dz], [0, .338 + dy, z + dz], .011, '#b5c3c0');
      }
    }
    const rear: Point = [0, .338, .58], crank: Point = [0, .36, 0];
    const seat: Point = [0, .87, .09], stem: Point = [0, .9, -.41];
    for (const [a, c] of [[rear, crank], [rear, seat], [crank, seat], [crank, stem], [seat, stem]]) b.rod(a, c, .039, frame);
    b.rod([0, .338, -.59], stem, .037, '#596269');
    b.rod(stem, [0, 1.09, -.49], .03, '#697375');
    b.rod([-.24, 1.09, -.49], [.24, 1.09, -.49], .028, tire);
    b.box(0, .88, .08, .20, .065, .27, tire);
  }
  return b.build();
}

function leg(shin: boolean) {
  const b = new Miniature();
  b.rod([0, 0, 0], [0, -.43, 0], shin ? .065 : .084, '#38444e');
  if (shin) b.oval(0, -.42, -.055, .074, .066, .13, '#3c3431');
  return b.build();
}

export const trafficModels = {
  sedan: car(false), wagon: car(true), walker: person(false), rider: person(true),
  thigh: leg(false), shin: leg(true),
};
