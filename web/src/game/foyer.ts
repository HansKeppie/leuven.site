import * as T from 'three';
import { h } from '../ui/dom.ts';
import { printTexture } from './exhibition.ts';
import './foyer.css';

// The four fictional titles also appear on the existing Bondgenotenlaan bills.
export const bills = [
  ['Ritme', 'jazz', '19.00', 'A piano trio picks up the rhythm of the last train.'],
  ['Echo', 'theater', '19.40', 'Two voices meet on opposite banks of the Dijle.'],
  ['Zon', 'dans', '20.30', 'Dancers follow a patch of sunlight across the square.'],
  ['Nacht', 'concert', '21.15', 'Strings answer the bells of the library tower.'],
];

export function theatreProgramme(stop: () => void, focus: () => void) {
  const start = h('button', { hidden: true }, 'Read programme (F)');
  const back = h('button', {}, 'Back to foyer');
  const panel = h('dialog', { class: 'theatre-programme', 'aria-labelledby': 'programme-heading' },
    h('header', {}, h('span', {}, '30CC   /   Leuven'), back),
    h('h2', { id: 'programme-heading' }, 'One evening in Leuven'),
    h('p', {}, 'A fictional programme for the game'),
    h('ol', {}, bills.map(([title, genre, time, note]) =>
      h('li', {}, h('time', {}, time), h('div', {}, h('b', {}, title), h('small', { lang: 'nl' }, genre), h('p', {}, note))))),
    h('footer', {}, 'Stadsschouwburg   ·   Bondgenotenlaan 21'));
  start.onclick = () => {
    stop();
    panel.showModal();
    back.focus();
  };
  back.onclick = () => panel.close();
  panel.onclose = focus;
  return { start, panel };
}

// A constant warm indoor exposure, with local pools of light around the sconces.
// Keep the parquet, the bronze and the marble readable after dark.
export function foyerFinish() {
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 foyerPoint;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `
      #include <project_vertex>
      foyerPoint=transformed;
      #ifdef USE_INSTANCING
        foyerPoint=(instanceMatrix*vec4(transformed,1.)).xyz;
      #endif
    `);
    shader.fragmentShader = `
    varying vec3 foyerPoint;
    float fleck(vec2 st) {
      vec3 p=fract(st.xyx*vec3(.1031,.1030,.0973));
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float swirl(vec2 st) {
      vec2 i=floor(st), f=fract(st);
      f=f*f*(3.-2.*f);
      return mix(mix(fleck(i),fleck(i+vec2(1.,0.)),f.x),
                 mix(fleck(i+vec2(0.,1.)),fleck(i+1.),f.x),f.y);
    }
    ` + shader.fragmentShader.replace(
      '#include <color_fragment>', `
      #include <color_fragment>
      vec3 p=foyerPoint;
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      float shade=.56+.44*abs(dot(n,normalize(vec3(.4,.91,.26))));
      float light=.92+1.12*exp(-.038*dot(p-vec3(0.,4.,-5.45),p-vec3(0.,4.,-5.45)));
      vec3 delta=abs(abs(p.x)-vec3(1.732,3.837,7.389));
      float side=min(delta.x,min(delta.y,delta.z));
      light+=1.36*exp(-.71*(side*side+pow(abs(p.y-3.42),2.)+pow(abs(p.z+10.),2.)));
      light+=.61*exp(-.17*pow(abs(abs(p.x)-7.62),2.));
      vec2 uv=vec2(p.x+p.z,p.y);
      if(vColor.r>.21 && vColor.r<.27 && p.y>1.) {
        float ripple=swirl(uv*1.6)+.41*swirl(uv*5.7)+.21*swirl(uv*19.);
        float marble=smoothstep(.82,1.,sin(7.*uv.x+5.*uv.y+19.*ripple));
        diffuseColor.rgb*=.49+.43*ripple;
        diffuseColor.rgb+=vec3(.073,.057,.049)*marble;
      }
      if(p.y<.19) {
        float grain=sin((p.z+.4*p.x)*181.+sin(p.x*11.)*sin(p.z*31.));
        diffuseColor.rgb*=.91+grain*.081+.15*fleck(floor(p.xz*vec2(4.,25.)));
        diffuseColor.rgb*=.46+.54*smoothstep(0.,1.55,min(8.3-abs(p.x),4.96-abs(p.z+5.45)));
      }
      diffuseColor.rgb*=light*shade;
      if(vColor.r>.98 && vColor.g>.76) diffuseColor.rgb+=vec3(2.4,1.56,.74);
    `);
  };
  return mat;
}

// Original decorative panels for the foyer. A sunburst and a moonlit skyline
// echo the two final shows without reproducing the paintings in the real room.
export function decorateFoyer(room: T.Group, outside: T.Group) {
  function panel(w: number, h: number, x: number, y: number, z: number, yaw: number, group = room) {
    const { texture, c, canvas } = printTexture(512, Math.round(512 * h / w));
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture }));
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    group.add(mesh);
    c.scale(canvas.width, canvas.height);
    return c;
  }
  const sign = panel(3.43, 0.278, 0, 2.95, 0.581, 0, outside);
  sign.fillStyle = '#3e151e';
  sign.fillRect(0, 0, 1, 1);
  sign.fillStyle = '#f6d990';
  sign.scale(1 / 512, 1 / 42);
  sign.font = 'bold 29px Georgia';
  sign.textAlign = 'center';
  sign.fillText('F  O  Y  E  R', 256, 31);
  for (const side of [-1, 1]) {
    const day = side < 0;
    const warm = day ? '#da7452' : '#385476';
    const dark = day ? '#8f2f25' : '#151d37';
    const ink = '#f8cc7f';
    const tall = panel(1.69, 4.294, side * 2.771, 4.012, -10.043, 0);
    tall.fillStyle = dark;
    tall.fillRect(0, 0, 1, 1);
    for (let i = 0; i < 19; i++) {
      tall.fillStyle = i % 2 ? ink : warm;
      tall.beginPath();
      tall.moveTo(.5, .286);
      const a = i * Math.PI / 9.5;
      tall.lineTo(.5 + Math.cos(a), .286 + Math.sin(a) * .81);
      tall.lineTo(.5 + Math.cos(a + .13), .286 + Math.sin(a + .13) * .81);
      tall.fill();
    }
    tall.fillStyle = ink;
    tall.beginPath();
    tall.ellipse(.5, .286, .277, .108, 0, 0, 2 * Math.PI);
    tall.fill();
    const wide = panel(7.119, 3.769, side * 8.019, 4.191, -5.38, -side * Math.PI / 2);
    wide.fillStyle = warm;
    wide.fillRect(0, 0, 1, 1);
    wide.fillStyle = ink;
    wide.beginPath();
    wide.ellipse(.35, .37, .168, .311, 0, 0, Math.PI * 2);
    wide.fill();
    for (const c of [tall, wide]) {
      for (let i = 0; i < 16; i++) {
        const x = i / 16, y = .69 + .103 * Math.sin(i * 12.3);
        c.fillStyle = dark;
        c.fillRect(x, y, .064, 1 - y);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + .031, y - (i === 6 ? .281 : .058));
        c.lineTo(x + .064, y);
        c.fill();
        c.fillStyle = ink;
        for (let k = 0; k < 3; k++) c.fillRect(x + .012 + .015 * k, y + .02, .006, .029);
      }
    }
  }
}
