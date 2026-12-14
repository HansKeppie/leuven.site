import { U } from '../engine/env.ts';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { streetModel } from './streetModel.ts';

const stone = '#c9baa1', pale = '#e0cfad', shadow = '#887662', brick = '#884738';
const slate = '#303947', dark = '#151d21', gold = '#cb963b';

// The front edge of the survey runs from (495.75,158.875) to (448.94,212.75).
// Local +X is right when looking from the market. +Z faces the viewer.
export function universityLibrary() {
  const m = streetModel();
  const width = 71.36, bay = width / 17;
  function arch(x: number, spring: number, depth: number, radius: number, trim: number) {
    m.paint(new THREE.CircleGeometry(radius, 16, 0, Math.PI).translate(x, spring, depth), dark);
    m.paint(new THREE.TorusGeometry(radius, trim, 5, 16, Math.PI).translate(x, spring, depth + .04), pale);
  }
  function pinnacle(x: number, y: number, z: number, h: number) {
    m.disk(x, y + h / 2, z, .045, .12 * h, h, stone, 6);
    m.paint(new THREE.SphereGeometry(.14, 6, 5).translate(x, y + h, z), gold);
  }
  m.box(0, 7.6, -.15, width, 18.4, .58, stone);
  m.box(0, 11, .13, width, 7.6, .13, brick);
  for (const y of [6.25, 7.4, 8, 10.8, 13.35, 14.15, 15, 16.65])
    m.box(0, y, .29, width + .15, y === 15 ? .38 : .16, .42, y === 6.25 ? shadow : pale);

  for (let i = -8; i <= 8; i++) {
    const x = bay * i;
    const central = Math.abs(i) < 2;
    // Dark inner doors, worn brass fanlights and the continuous arcade.
    m.box(x, 1.15, .22, 3.14, 5.3, .08, dark);
    arch(x, 3.8, .26, 1.57, .17);
    m.box(x, 1.6, .28, 2.45, 3.85, .08, '#312a26');
    for (const dx of [-1.23, 0, 1.23]) m.box(x + dx, 1.6, .35, .08, 4, .09, shadow);
    for (const y of [.5, 2.85, 3.6]) m.box(x, y, .36, 2.55, .1, .1, shadow);
    for (let j = 1; j < 8; j++) {
      const t = j * Math.PI / 8;
      m.rod([x, 3.8, .31], [x + 1.53 * Math.cos(t), 3.8 + 1.53 * Math.sin(t), .31], .025, shadow);
    }
    m.box(x, 5.43, .44, .36, .55, .32, pale);
    m.box(x, 6.85, .27, 1.07, .59, .25, shadow);
    m.disk(x, 6.86, .42, .24, .12, .48, central ? gold : stone, 6);
    m.box(x, 10.68, .25, 3.12, 5.42, .14, dark);
    for (let j = -1; j <= 1; j++) {
      const pane = x + j * .96;
      m.box(pane, 10.7, .33, .85, 5.1, .04, (i + j) % 4 ? '#384142' : '#536064');
      if (i === -3 && j === 1 || i === 6 && j === -1) m.box(pane, 11.55, .37, .82, 1.18, .04, '#cf8541');
    }
    for (const dx of [-1.48, -.48, .48, 1.48]) m.box(x + dx, 10.7, .42, .13, 5.55, .19, stone);
    for (const y of [9.24, 10.84, 12.35]) m.box(x, y, .43, 3.1, .12, .2, stone);
    for (const dx of [-1.5, 0, 1.5]) m.box(x + dx, 15.85, .37, .16, 1.6, .25, pale);
    m.box(x, 15.86, .22, 3.85, 1.26, .07, shadow);
    for (let j = -3; j <= 3; j++) m.box(x + .47 * j, 15.85, .32, .11, 1.27, .16, stone);
  }
  for (let i = 0; i <= 17; i++) {
    const x = (i - 8.5) * bay;
    m.box(x, 2, .34, .82, 6.8, .61, stone);
    m.box(x, .08, .39, 1.03, 1.84, .72, '#706f69');
    for (const y of [1.01, 3.54, 3.81, 5.86]) m.box(x, y, .47, 1.08, .18, .65, pale);
    m.box(x, 10.56, .34, .44, 8.45, .39, stone);
    for (let j = 0; j < 8; j++) m.box(x, 7.76 + .83 * j, .42, .74, .19, .39, pale);
    if (Math.abs(i - 8.5) < 2) {
      m.disk(x, 11.3, .66, .32, .4, 7.5, pale);
      for (const y of [7.6, 14.67]) m.box(x, y, .67, 1.06, .48, 1, stone);
    }
  }

  // Slate pitch and three staggered ranks of leaded dormers.
  m.paint(new THREE.BoxGeometry(width, 12.9, .44).rotateX(-.68).translate(0, 21.67, -3.64), slate);
  m.box(0, 26.65, -7.7, width, .32, .52, '#525957');
  for (let row = 0; row < 3; row++) {
    const y = 18.1 + row * 2.53, z = -.29 - row * 2.05;
    for (let j = -8; j <= 8; j++) {
      const x = (j + (row % 2) * .5) * bay;
      if (Math.abs(x) < 6 || Math.abs(x) > 34) continue;
      m.box(x, y, z - .62, 1.29, 1.51, 1.5, shadow);
      m.box(x, y, z + .16, .95, 1.28, .1, dark);
      m.box(x, y, z + .24, .12, 1.32, .1, stone);
      m.disk(x, y + 1.22, z - .38, 0, 1.35, 1.22, '#48515b', 4);
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 21;
    m.box(x, 26, -5.7, 1.2, 10, 1.46, brick);
    for (const dx of [-.57, .57]) m.box(x + dx, 26, -4.95, .15, 10, .15, stone);
    for (const y of [30.1, 30.9]) m.box(x, y, -5.7, 1.75, .32, 1.94, stone);
    for (let j = 0; j < 6; j++) {
      m.box(side * 35.55, 17 + j * 1.62, -j * 1.32, .61, 2.6, 1.52, stone);
      pinnacle(side * 35.55, 18.3 + j * 1.62, -j * 1.32, j === 5 ? 2 : .73);
    }
  }
  // Gilded central frontispiece with three recessed sculptural niches.
  for (const [y, w, h] of [[17.4, 13.2, 1.7], [20.3, 10, 4.7], [23, 7.5, 1.6], [25.9, 5.3, 5.2]]) {
    m.box(0, y, -.21, w, h, 1.36, stone);
    m.box(0, y + h / 2, .59, w + .45, .29, .54, pale);
    for (const side of [-1, 1]) {
      m.box(side * w / 2, y, .61, .32, h, .34, gold);
      pinnacle(side * w / 2, y + h / 2, .62, 1.8);
    }
  }
  for (const x of [-3.45, 0, 3.45]) {
    m.box(x, 19.89, .52, 1.86, 3.21, .15, shadow);
    arch(x, 21.49, .62, .93, .12);
    m.disk(x, 19.6, .85, .35, .64, 2.54, pale, 8);
    m.paint(new THREE.SphereGeometry(.39, 8, 6).translate(x, 21.19, .89), stone);
  }
  m.box(0, 26, .55, 4.06, 3.76, .27, shadow);
  m.box(0, 26, .73, 3.62, 3.33, .17, pale);
  // Relief tablet, curled shoulders and scalloped crown.
  for (const side of [-1, 1]) {
    m.paint(new THREE.TorusGeometry(.63, .18, 5, 15).translate(side * 3.17, 24.36, .44), stone);
    m.rod([side * 4.12, 24.04, .52], [side * 2.58, 26.72, .52], .15, pale);
    m.rod([side * 2.7, 28.5, .61], [0, 29.84, .61], .22, stone);
    m.disk(side * 2.05, 26, .85, .14, .2, 4.07, pale);
    for (let j = 0; j < 5; j++) {
      const t = j * .43;
      m.paint(new THREE.SphereGeometry(.22, 6, 5).scale(.7, 1.6, .6)
        .rotateZ(-side * t).translate(side * 1.27 * Math.sin(t), 26 - 1.27 * Math.cos(t), .89), gold);
    }
  }
  m.disk(0, 26, .92, .78, .43, 1.71, shadow, 6);
  m.box(0, 26, 1.63, .13, 1.58, .08, gold);
  m.box(0, 26.23, 1.67, 1.14, .14, .08, gold);
  m.paint(new THREE.CircleGeometry(1.61, 20, 0, Math.PI).translate(0, 28.45, .45), stone);
  m.paint(new THREE.TorusGeometry(1.59, .24, 6, 20, Math.PI).translate(0, 28.5, .47), gold);
  pinnacle(0, 30, .48, 2.2);
  return m.finish();
}

// Set back behind the reading room, with a clock on each face.
export function carillon() {
  const m = streetModel();
  m.box(0, 34, 0, 10.1, 38, 10.1, brick);
  for (const y of [26, 31, 36, 41, 46, 49, 51, 52.3, 53]) {
    const w = y > 50 ? 11.6 : 10.39;
    m.box(0, y, 0, w, y > 50 ? .49 : .19, w, stone);
  }
  const face = streetModel();
  for (const x of [-4.94, -1.65, 1.65, 4.94]) {
    face.box(x, 38, 5.09, .29, 29, .33, pale);
    for (let j = 0; j < 19; j++) face.box(x, 26 + j * 1.4, 5.12, .68, .23, .42, stone);
  }
  for (const y of [28, 33, 38, 42]) for (const x of [-.56, .56]) {
    face.box(x, y, 5.13, .86, 2.26, .21, pale);
    face.box(x, y, 5.27, .61, 1.97, .13, dark);
  }
  face.paint(new THREE.CircleGeometry(2.28, 32).translate(0, 46.5, 5.47), '#191c20');
  face.paint(new THREE.TorusGeometry(2.27, .15, 6, 32).translate(0, 46.5, 5.5), gold);
  for (let j = 0; j < 12; j++) {
    const t = j * Math.PI / 6;
    face.paint(new THREE.BoxGeometry(.14, .44, .12).rotateZ(-t).translate(1.86 * Math.sin(t), 46.5 + 1.86 * Math.cos(t), 5.56), gold);
  }
  face.rod([0, 46.5, 5.65], [-1.23, 47.15, 5.65], .109, gold);
  face.rod([0, 46.5, 5.65], [1.73, 47.43, 5.65], .084, gold);
  face.disk(4.85, 56.4, 4.85, .05, .73, 6.7, stone, 6);
  face.disk(4.85, 59.9, 4.85, .07, .19, 1.5, gold, 6);
  for (const [base, r, h] of [[53, 4.65, 6], [60, 3.75, 6.6], [68, 2.32, 4.8]]) {
    m.disk(0, base + h / 2, 0, r * .88, r, h, dark, 12);
    for (let j = 0; j < 12; j++) {
      const t = Math.PI * j / 6;
      const x = r * Math.cos(t), z = r * Math.sin(t);
      m.disk(x, base + h / 2, z, .29, .45, h, pale, 6);
      m.disk(x, base + h + .8, z, .04, .36, 2, stone, 6);
    }
    m.disk(0, base + .5, 0, r + .31, r + .48, .77, stone, 12);
    m.disk(0, base + h - 1.12, 0, r + .13, r, .28, gold, 12);
    m.disk(0, base + h - .3, 0, r + .54, r + .17, .7, pale, 12);
    m.disk(0, base + h + .7, 0, r * .55, r + .22, 1.55, shadow, 12);
  }
  m.disk(0, 74, 0, .6, 2.54, 2.5, stone);
  m.disk(0, 77.5, 0, .07, .19, 5.2, slate);
  m.paint(new THREE.SphereGeometry(.55, 10, 7).translate(0, 75.6, 0), gold);
  m.rod([-.92, 78.9, 0], [.92, 78.9, 0], .095, gold);
  const front = face.finish();
  const parts = [m.finish(), front, ...[1, 2, 3].map(i => front.clone().rotateY(i * Math.PI / 2))];
  const tower = mergeGeometries(parts)!;
  for (const part of parts) part.dispose();
  return tower;
}

export function totem() {
  const m = streetModel();
  m.disk(0, .08, 0, .39, .44, .26, shadow);
  m.disk(0, 11.45, 0, .094, .225, 22.9, '#c2b9a2');
  m.disk(0, 22.9, 0, .012, .1, 1.5, gold);
  const y = 20.6;
  function shell(x: number, dy: number, z: number, w: number, h: number, d: number, color: string, tilt = 0) {
    m.paint(new THREE.SphereGeometry(1, 16, 10).scale(w, h, d).rotateZ(tilt).translate(x, y + dy, z), color);
  }
  shell(-.68, 0, 0, 1.37, .64, .75, '#12877b', .18);
  shell(.78, .2, 0, .82, .71, .91, '#0aa094');
  shell(1.62, .37, 0, .49, .43, .56, '#07504d');
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = -.49 - j * .32;
      m.rod([x, y + .62 - j * .11, 0], [x, y - .12 - j * .11, side * (.74 - .05 * j)], .036, '#aa8046');
    }
    shell(-.48, -.51, side * .84, 1.78, .2, .54, '#08615c', .34);
    shell(1.76, .52, side * .43, .16, .15, .16, dark);
    for (const x of [-.59, .54, 1.26]) {
      const knee = x * 1.42;
      m.rod([x, y + .42, side * .45], [knee, y + 1.26, side * .91], .086, '#745535');
      m.rod([knee, y + 1.26, side * .91], [knee * 1.38, y + 1.57, side * 1.54], .052, '#392c21');
    }
    m.rod([1.93, y + .41, side * .21], [2.41, y + .82, side * .66], .043, dark);
  }
  return m.finish();
}

// Architectural uplights, lamps in the reading room and the clock picked
// out in gold. Both library meshes have their local origin at pavement level.
export function libraryLight() {
  const flood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
  flood.customProgramCacheKey = () => 'library-night';
  flood.onBeforeCompile = shader => {
    shader.uniforms.libraryNight = U.uLamps;
    shader.vertexShader = 'varying vec3 vBay;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vBay=position;');
    shader.fragmentShader = 'varying vec3 vBay; uniform float libraryNight;\n' + shader.fragmentShader
      .replace('#include <opaque_fragment>', `
        vec3 p=vBay;
        float y=p.y;
        vec3 stone=diffuseColor.rgb;
        vec3 gold=vec3(1.,.693,.384);
        float bay=abs(mod(p.x,71.36/17.)-2.099);
        float beam=1.-smoothstep(.17,1.91,bay);
        float width=1.-smoothstep(14.,21.,y);
        float arch=1.-smoothstep(2.,6.2,abs(y-4.1));
        vec3 light=stone*gold*(.18+.86*width*(.32+.59*beam)+arch*.65);
        if(y>7.95 && y<13.45 && p.z>.27 && p.z<.39 && vColor.b>vColor.r){
           float pane=floor(p.x+29.);
           light+=gold*.92*(.77+.22*sin(pane*12.69));
        }
        if(y>16.6 && y<22.5 && p.z>.21 && p.z<.36 && vColor.b>vColor.r)light+=gold*.88;
        if(y>15.9 && abs(p.x)<5.9 && p.z>0.)light+=stone*gold*1.1;
        if(y>25. && max(abs(p.x),abs(p.z))<6.7){
          float crown=smoothstep(51.,54.,y);
          light=gold*stone*(.54+.34*cos((y-26.)*1.25)+crown*.87);
          if(crown>.5 && vColor.r<.018)light+=gold*.49;
          if(y>43.8 && y<49.1 && vColor.r>.51 && vColor.g<.42)light+=gold*1.86;
        }
        outgoingLight+=light*libraryNight*.49;
        #include <opaque_fragment>`);
  };
  return flood;
}
