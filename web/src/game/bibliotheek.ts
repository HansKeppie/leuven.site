import * as T from 'three';
import { U, shopUniforms } from '../engine/env.ts';
import { modelFile, pedestrian } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { front, belfry, readingHall } from '../../../shared/bibliotheek.ts';

const grain = `
float hashBay(vec2 xy){
  vec3 p=fract(vec3(xy.xyx)*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}`;

function stonework() {
  const m = new T.MeshStandardMaterial({ roughness: 0.776, vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.evening = U.uLamps;
    shader.vertexShader =
      'varying vec3 vBay;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vBay=(instanceMatrix*vec4(position,1.)).xyz;`,
      );
    shader.fragmentShader =
      grain +
      '\nvarying vec3 vBay;uniform float evening;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p=vBay;
      vec2 uv=vec2(p.x+p.z,p.y);
      bool clay=diffuseColor.r>diffuseColor.g*2.7 && diffuseColor.g<.125;
      float closeup=1.-smoothstep(.017,.087,length(fwidth(p)));
      float fleck=hashBay(floor(vec2(uv.x,uv.y+p.z)*62.))-.5;
      diffuseColor.rgb*=1.+closeup*.253*fleck;
      if(clay){
        vec2 cell=uv*vec2(4.7,13.4);
        vec2 aa=fwidth(cell);
        cell.x+=.5*mod(floor(cell.y),2.);
        vec2 mortar=smoothstep(vec2(.458,.421)-.45*aa,vec2(.476,.45)+.45*aa,abs(fract(cell)-.5));
        diffuseColor.rgb*=.805+.386*hashBay(floor(cell));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.369,.245),.34*max(mortar.x,mortar.y)*closeup);
      }else if(diffuseColor.r>.31){
        diffuseColor.rgb*=.959+.082*hashBay(floor(uv*vec2(1.134,2.553)));
      }
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 amber=vec3(1.,.616,.283);
      float aisle=abs(mod(p.x+2.099,4.198)-2.099);
      float spot=exp(-.69*aisle*aisle);
      if(vColor.b>vColor.r*2. && vColor.b>.068){
        vec3 ray=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float sky=smoothstep(.12,.22,ray.y+.031*cos(ray.x*46.));
        vec2 cell=abs(fract(vec2(ray.x*34.+ray.z*25.,ray.y*19.))-.5);
        float glass=1.-.55*(1.-smoothstep(.14,.28,cell.x))*(1.-smoothstep(.13,.21,cell.y));
        outgoingLight=mix(outgoingLight*.56,mix(vec3(.151,.123,.093)*glass,.43*uSkyCol,sky),.51);
        outgoingLight+=amber*evening*(.5+.26*cos(floor(p.x*1.27)*3.29))*(p.y<15.?1.:.483);
      }
      float beam=p.y>22. && abs(p.z)<6.31?.79+.21*sin(p.y*1.75):.26+.54*spot;
      if(p.y<6. && p.z<2.61) outgoingLight+=diffuseColor.rgb*(.18+.31*spot);
      outgoingLight+=evening*amber*diffuseColor.rgb*(beam+(p.y>51.?.58:.0))*.727;
      if(vColor.r>.91&&vColor.g>.75&&vColor.b<.41)outgoingLight+=vec3(1.,.63,.32)*(1.+evening);
      if(vColor.r>.61&&vColor.g<.521&&vColor.b<.179) outgoingLight+=vec3(.34,.17,.029)*(.45+evening*1.77);
      #include <opaque_fragment>`,
        );
  };
  return m;
}

// The timber interior is enclosed by the map shell. Evaluate the daylight,
// wood grain and pendant lights in hall space, including linked furniture.
export const hallLayer = 5;
function interior() {
  const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.evening = U.uLamps;
    shader.vertexShader =
      'varying vec3 vRoom,vN;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vRoom=(instanceMatrix*vec4(position,1.)).xyz;
      vN=mat3(instanceMatrix)*normal;`,
      );
    shader.fragmentShader =
      grain +
      '\nvarying vec3 vRoom,vN;uniform float evening;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 p=vRoom;
      vec3 n=normalize(vN);
      bool windowLight=diffuseColor.b>.962 && p.z> -1.14;
      bool brassLamp=diffuseColor.r>.986&&diffuseColor.g>.879&&p.y>4.;
      float along=mod(p.x+2.66,5.32)-2.66;
      vec3 delta=vec3(-along,4.91-p.y,(p.z> -6.?-3.393:-8.849)-p.z);
      float lamp=13./(5.2+dot(delta,delta))*(.294+.876*max(0.,dot(n,normalize(delta))));
      float sun=(1.-evening)*smoothstep(-14.,-1.,p.z)*(.51+.54*max(n.z,0.));
      vec2 uv=abs(n.y)>.65?p.xz:vec2(p.x+p.z,p.y);
      float grain=hashBay(floor(uv*vec2(3.,178.)));
      float chip=hashBay(floor(uv*vec2(94.,85.)));
      vec3 shade=vec3(.419,.355,.32)+sun*vec3(.936,1.053,1.247)+lamp*vec3(1.313,1.043,.781);
      shade*=.839+.223*grain+.135*chip;
      float desk=1.-smoothstep(.46,1.267,abs(mod(p.x+1.33,2.66)-1.33));
      if(p.y<.46&&abs(p.x)<22.41&&abs(p.z+6.)<3.319)shade*=1.-.69*desk;
      shade*=.648+.352*smoothstep(.0,.68,min(abs(p.z+12.88),abs(p.z+1.009)));
      if(p.z< -10.425&&p.y<3.87)shade*=.699;
      outgoingLight*=shade*vec3(.783,.964,1.226);
      outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.2126,.7152,.0722))),.088);
      if(p.y<.03&&abs(p.x)<22.41) {
        float gap=abs(mod(p.x+1.33,2.66)-1.33);
        vec2 legs=vec2(abs(gap-.92),abs(mod(p.z+3.861,1.048)-.524));
        outgoingLight*=1.-.44*exp(-dot(legs,legs)*14.);
      }
      if(windowLight){
        float trees=smoothstep(.0,.37,p.y-2.978-.39*sin(p.x*2.83));
        outgoingLight=mix(mix(vec3(.65,.756,.536),vec3(1.989,2.131,2.315),trees),vec3(.063,.082,.135),evening);
      }
      if(brassLamp)outgoingLight=vec3(3.363,2.619,1.927);
      #include <opaque_fragment>`,
      );
  };
  return m;
}

export function university(scene: T.Scene, changed: () => void, fallback: T.Mesh[] = []) {
  const root = new T.Group();
  root.name = 'Universiteitsbibliotheek';
  const exterior = stonework(),
    wood = interior();
  const casters: T.InstancedMesh[] = [],
    meshes: T.InstancedMesh[] = [];
  const clocks: { hand: T.InstancedMesh; period: number; z: number }[] = [];
  const students: ReturnType<typeof pedestrian>[] = [];
  const stamp = new T.Object3D();
  let hall: T.Group,
    loading = false,
    disposed = false,
    retry = 0,
    lastHour = -1;
  function build(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    for (const name of ['Ladeuzeplein', 'Beiaard', 'GroteLeeszaal']) {
      const group = new T.Group();
      group.name = name;
      const origin = name === 'Beiaard' ? belfry : front;
      const indoor = name === 'GroteLeeszaal';
      if (indoor) hall = group;
      group.position.set(origin.x, origin.y + (indoor ? readingHall.floor : 0), origin.z);
      group.rotation.y = front.yaw;
      const sets = new Map<T.BufferGeometry, T.Mesh[]>();
      for (const src of file.scene.getObjectByName(name)!.children) {
        if (!(src instanceof T.Mesh)) continue;
        let set = sets.get(src.geometry);
        if (!set) sets.set(src.geometry, (set = []));
        set.push(src);
      }
      for (const [geo, parts] of sets) {
        const id = parts[0].name.replace(/_\d+$/, '');
        const clock = id === 'Uur' || id === 'Minuut';
        const mesh = new T.InstancedMesh(geo, indoor ? wood : exterior, clock ? 4 : parts.length);
        mesh.name = id;
        if (clock) clocks.push({ hand: mesh, period: id === 'Uur' ? 12 : 1, z: id === 'Uur' ? 5.645 : 5.781 });
        else
          parts.forEach((p, i) => {
            p.updateMatrix();
            mesh.setMatrixAt(i, p.matrix);
          });
        meshes.push(mesh);
        if (!indoor && !clock) casters.push(mesh);
        group.add(mesh);
      }
      if (!indoor) receiveStreetSun(group);
      root.add(group);
    }
    // The hall is closed on all sides. Its own camera layer avoids drawing
    // thousands of hidden façades, trees and passers-by behind the stacks.
    const soft = new T.HemisphereLight(0xffefd7, 0xf2bc71, 1.55);
    const window = new T.DirectionalLight(0xfff3d9, 1.68);
    window.position.set(-6, 4, 9);
    window.target = hall;
    hall.add(soft, window);
    hall.traverse((node) => node.layers.set(hallLayer));
    hall.visible = false;
    for (const m of fallback) m.visible = false;
    scene.add(root);
    changed();
  }
  function time(hour: number) {
    if (hour === lastHour) return;
    lastHour = hour;
    for (const { hand, period, z } of clocks) {
      for (let i = 0; i < 4; i++) {
        const yaw = i * Math.PI * 0.5;
        stamp.position.set(z * Math.sin(yaw), 46.521, z * Math.cos(yaw));
        stamp.rotation.set(0, yaw, (-hour * Math.PI * 2) / period, 'YXZ');
        stamp.updateMatrix();
        hand.setMatrixAt(i, stamp.matrix);
      }
      hand.instanceMatrix.needsUpdate = true;
      hand.computeBoundingSphere();
    }
  }
  function readers(dt: number) {
    if (!students.length) {
      for (const [i, s, j] of [
        [7, 1, 1],
        [6, -1, 4],
        [4, 1, 0],
        [4, 1, 1],
        [2, 1, 5],
        [1, -1, 2],
        [-1, 1, 4],
        [-3, -1, 0],
        [-4, 1, 1],
        [-5, 1, 4],
        [-7, -1, 5],
        [-8, -1, 3],
      ]) {
        const actor = pedestrian(students.length + 123);
        actor.root.name = 'Reader';
        actor.root.position.set(i * readingHall.gap + s * 0.932, 0.47 * (1 - actor.size / 1.019), -3.337 - j * 1.048);
        actor.root.rotation.y = (-s * Math.PI) / 2;
        students.push(actor);
        hall.add(actor.root);
      }
    }
    for (const person of students) {
      // The character model is attached asynchronously.
      if (person.root.children[0]?.layers.mask === 1) person.root.traverse((node) => node.layers.set(hallLayer));
      person.update(dt, 0, false, 'seated');
    }
  }
  return {
    get ready() {
      return !!root.parent;
    },
    get casters() {
      return root.visible ? casters : [];
    },
    update(x: number, z: number, dt: number, inside: boolean) {
      const distance = Math.hypot(x - front.x, z - front.z);
      if (!root.parent) {
        if (!loading && distance < 486 && performance.now() > retry) {
          loading = true;
          void modelFile('Bibliotheek')
            .then(build)
            .catch((e) => {
              loading = false;
              retry = performance.now() + 8000;
              if (!disposed) console.warn('Library unavailable', e);
            });
        }
        return;
      }
      root.visible = distance < 575;
      for (const m of fallback) m.visible = !root.visible;
      if (!root.visible) return;
      hall.visible = inside;
      if (inside) readers(dt);
      time(U.uHour.value);
      // The façade meets the original building at the arcade and the
      // new roof meets its two side wings at the courtyard.
      const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
      if (uRoomCount.value < uRooms.value.length) {
        const i = uRoomCount.value++;
        uRooms.value[i].set(front.x, front.z, Math.sin(front.yaw), Math.cos(front.yaw));
        uRoomSize.value[i].set(36.19, front.y + 15.7, front.y + 27.601, 17.114);
      }
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      for (const m of meshes) m.dispose();
      for (const p of students) p.dispose();
      exterior.dispose();
      wood.dispose();
    },
  };
}
