import { hallDetails, hallSurface } from './brouwzaal.ts';
import { cafeOpening, hallOpening } from '../../../shared/hoornVisit.ts';
import * as T from 'three';
import { deHoorn, breweryPoint, breweryTerrace, breweryLocal } from '../../../shared/deHoorn.ts';
import { shopUniforms, U } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { historicSurface } from './begijnhof.ts';
import { marketWindows } from './marketWindows.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { roofClearance } from './roofClearance.ts';

// Cool sky and broken roof silhouettes move with the viewer. Drawn blinds
// are opaque and the upper workspaces light up selectively at dusk.
function extensionWindows() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.16 });
  mat.customProgramCacheKey = () => 'De Hoorn tower';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLitWindows = U.uLamps;
    shader.fragmentShader =
      'uniform float uLitWindows;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 sight = normalize(vViewPosition);
      vec3 reflected = transformDirectionByInverseViewMatrix(reflect(-sight,normal),viewMatrix);
      float azimuth = atan(reflected.x,reflected.z);
      float roof = floor(azimuth*7.);
      float ridge = .08+.15*fract(sin(53.*roof)*88.) + .085*abs(fract(azimuth*7.)-.5);
      float sky = smoothstep(ridge-.011,ridge+.011,reflected.y);
      float fresnel = pow(1.-clamp(dot(normal,sight),0.,1.),3.);
      vec3 panes = mix(vec3(.139,.121,.108),uSkyCol,sky);
      float shade = smoothstep(.18,.31,diffuseColor.r);
      vec2 cell = floor(vec2((vStreetWorld.x+vStreetWorld.z)/4.,(vStreetWorld.y-19.25)/3.96));
      float occupied = step(.56,fract(57.15*sin(dot(cell,vec2(7.43,19.87)))));
      outgoingLight = mix(outgoingLight*.61+panes*(.31+.46*fresnel)*(1.-.85*uLitWindows),outgoingLight,shade);
      outgoingLight += uLitWindows*occupied*vec3(.44,.286,.139)*(.8-.5*shade);
      #include <opaque_fragment>
    `,
      );
  };
  return mat;
}

// The street shadow map covers the room. Keep diffuse light from the
// windows, with local pools from the pendants even after dark.
function cafeSurface() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.65 });
  mat.customProgramCacheKey = () => 'Grand Café';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLitCafe = U.uLamps;
    shader.fragmentShader =
      'uniform float uLitCafe;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 local=mat2(.99358,.11317,.11317,-.99358)*(vStreetWorld.xz-vec2(-31.07,-806.34));
      vec3 tint=diffuseColor.rgb;
      float falloff=exp(-.216*min(-local.x,local.y))*(1.-uLitCafe);
      float lights=1.-smoothstep(.2,2.4,length(vec2(mod(local.x,3.)-1.5,mod(local.y-.17,3.54)-1.77)));
      float grainFloor=fract(37.83*sin(dot(floor(local*126.),vec2(37.1,14.2))));
      float wood=step(tint.g*1.52,tint.r);
      float grain=sin(local.x*376.+1.78*sin(local.x*87.+vStreetWorld.y*12.));
      vec3 shade=vec3(.535,.445,.366)+vec3(.35,.47,.617)*falloff+vec3(.51,.369,.221)*lights;
      float amber=smoothstep(3.,4.82,local.y)*(1.-smoothstep(8.9,10.6,local.y));
      shade+=vec3(.286,.202,.103)*amber;
      vec3 eye=transformDirectionByInverseViewMatrix(normalize(vViewPosition),viewMatrix);
      float shine=pow(max(0.,dot(reflect(-eye,transformDirectionByInverseViewMatrix(normal,viewMatrix)),vec3(.09,.76,.64))),11.);
      outgoingLight=outgoingLight*.158+tint*shade*(.91+.058*wood*grain)+vec3(.22,.156,.095)*shine*(.4+wood);
      if (vStreetWorld.y<19.502 && local.y>0.){
        vec2 tile=fract(local/.96);
        vec2 bevel=smoothstep(vec2(0.),fwidth(local)+.004,min(tile,1.-tile));
        outgoingLight*=(.829+.121*grainFloor)*(.82+.18*min(bevel.x,bevel.y));
      }
      #include <opaque_fragment>
    `,
      );
  };
  return mat;
}

function copper() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.31, metalness: 0.61 });
  mat.customProgramCacheKey = () => 'De Hoorn copper';
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 ray=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    float strip=pow(max(0.,cos(ray.y*3.4-.76)),9.);
    float window=pow(max(0.,cos(ray.x*15.3+ray.z*2.7)),13.)*strip;
    float band=pow(abs(cos(ray.y*7.41-.94)),7.);
    vec3 copper=diffuseColor.rgb*(.43+.32*ray.y+.81*strip+.39*band);
    copper+=vec3(.69,.51,.28)*window +vec3(.23,.18,.11)*rim;
    // The historic vessels have a darker hammered finish than the
    // polished horizontal tanks behind the ground-floor seats.
    if(vStreetWorld.y>22.96){
      vec2 p=vec2(vStreetWorld.x+vStreetWorld.z*.41,vStreetWorld.y)*52.;
      float hammer=fract(127.701*sin(dot(floor(p),vec2(8.73,23.582))));
      float age=sin(p.x*.031+sin(p.y*.067))+sin(p.y*.028+sin(p.x*.057));
      copper*=vec3(.69,.722,.836)*(.923+.112*age+.141*hammer);
      copper+=vec3(.441,.395,.362)*pow(max(0.,cos(ray.x*6.13+ray.z*2.7)),13.)*strip;
    }
    outgoingLight=outgoingLight*.21+copper*(.94+.026*sin(vStreetWorld.y*183.));
    #include <opaque_fragment>
   `,
    );
  };
  return mat;
}

export function brewery(
  scene: T.Scene,
  changed: () => void,
  floor: (x: number, z: number) => number = () => deHoorn.y,
) {
  const root = new T.Group();
  root.name = 'De Hoorn';
  root.position.set(deHoorn.x, deHoorn.y, deHoorn.z);
  root.rotation.y = deHoorn.yaw;
  root.updateMatrixWorld(true);
  const c = Math.cos(deHoorn.yaw),
    s = Math.sin(deHoorn.yaw);
  const centre = breweryPoint(-16, 17.8);
  const fixtures = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.68 });
  const light = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0xffe6bc });
  const plinth = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.83 });
  plinth.customProgramCacheKey = () => 'Artois blue stone';
  plinth.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      vec2 q = vec2(vStreetWorld.x + vStreetWorld.z, vStreetWorld.y);
      vec2 cell = q / vec2(.93,.54);
      cell.x += .5 * mod(floor(cell.y),2.);
      vec2 joint = 1.-smoothstep(vec2(.002), vec2(.006) + fwidth(cell), abs(fract(cell+.5)-.5));
      float grain = fract(42.8 * sin(dot(floor(q * 86.), vec2(124.31, 78.72))));
      diffuseColor.rgb *= 1. + .135 * (grain - .5) - .16 * max(joint.x, joint.y);
    `,
    );
  };
  const pane = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    roughness: 0.19,
  });
  const bulbs = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const doors: Array<{ mesh: T.Mesh; side: number }> = [];
  const gates: typeof doors = [];
  let opening = 0,
    hallDoor = 0;
  const copperFinish = copper();
  const hall = hallSurface();
  const glazing = marketWindows();
  const outside = glazing.onBeforeCompile;
  glazing.customProgramCacheKey = () => 'Artois iron windows';
  glazing.onBeforeCompile = function (shader, renderer) {
    outside.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'if(!gl_FrontFacing && vStreetWorld.y>23.21 && vStreetWorld.y<31.23) discard;\n#include <opaque_fragment>',
    );
  };
  const repeats: T.InstancedMesh[] = [];
  const materials = {
    CafeKoper: copperFinish,
    PoortNoord: fixtures,
    PoortZuid: fixtures,
    PoortglasNoord: pane,
    PoortglasZuid: pane,
    Brouwzaal: hall,
    Brouwlicht: bulbs,
    CafeSchaduw: new T.MeshBasicMaterial({ color: 0x241914, transparent: true, opacity: 0.32, depthWrite: false }),
    CafeGlas: pane,
    Cafe: cafeSurface(),
    CafeLicht: bulbs,
    DeurLinks: fixtures,
    DeurRechts: fixtures,
    GlasLinks: pane,
    GlasRechts: pane,
    Artois: historicSurface('clay'),
    Torensteen: historicSurface('clay'),
    Torenramen: extensionWindows(),
    Hardsteen: plinth,
    Metaal: fixtures,
    Ramen: glazing,
    Dak: fixtures,
    Licht: light,
  };
  const casters: T.Mesh[] = [];
  const terrace = new Map<T.InstancedMesh, typeof breweryTerrace>();
  let terrainRevision = -1;
  function placeTerrace() {
    function grade(u: number, d: number) {
      const p = breweryPoint(u, d);
      return floor(p.x, p.z) - deHoorn.y;
    }
    const matrix = new T.Matrix4();
    for (const [mesh, sites] of terrace) {
      for (const [i, { u, d, yaw, name }] of sites.entries()) {
        matrix.makeRotationY(yaw);
        if (name === 'Kade') {
          // Meet the adjacent two-metre rail exactly without leaning posts.
          const left = grade(u - 1, d),
            right = grade(u + 1, d);
          matrix.elements[1] = (right - left) * 0.5;
          matrix.setPosition(u, (left + right) * 0.5, -d);
        } else matrix.setPosition(u, grade(u, d), -d);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
  let loading = false,
    disposed = false,
    retry = 0;
  let height = (_x: number, _z: number) => -Infinity;
  function build(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    const roof = roofClearance();
    for (const [name, material] of Object.entries(materials)) {
      const geometry = (file.scene.getObjectByName(name) as T.Mesh).geometry;
      const mesh = new T.Mesh(geometry, material);
      mesh.name = name;
      root.add(mesh);
      if (name === 'Dak') roof.add(geometry, root.matrixWorld);
      if (name.endsWith('Links') || name.endsWith('Rechts'))
        doors.push({ mesh, side: name.endsWith('Links') ? -1 : 1 });
      else if (name.startsWith('Poort')) gates.push({ mesh, side: name.endsWith('Noord') ? -1 : 1 });
      else if (!material.transparent && material !== bulbs) casters.push(mesh);
    }
    repeats.push(...hallDetails(file.scene, hall, copperFinish));
    root.add(...repeats);
    casters.push(...repeats);
    for (const name of new Set(breweryTerrace.map((p) => p.name))) {
      const sites = breweryTerrace.filter((p) => p.name === name);
      const source = file.scene.getObjectByName(name) as T.Mesh;
      const mesh = new T.InstancedMesh(source.geometry, fixtures, sites.length);
      mesh.name = name;
      terrace.set(mesh, sites);
      root.add(mesh);
      casters.push(mesh);
    }
    placeTerrace();
    height = roof.finish();
    receiveStreetSun(root, true);
    scene.add(root);
    changed();
  }
  return {
    get ready() {
      return !!root.parent;
    },
    get hallDoor() {
      return hallDoor;
    },
    get opening() {
      return opening;
    },
    height(x: number, z: number) {
      return root.visible ? height(x, z) : -Infinity;
    },
    get casters() {
      return root.visible ? casters : [];
    },
    update(x: number, z: number, revision = 0, dt = 0, reduced = false) {
      root.visible = Math.hypot(x - centre.x, z - centre.z) < 280;
      if (!root.visible) return;
      if (!loading && performance.now() > retry) {
        loading = true;
        void modelFile('DeHoorn')
          .then(build)
          .catch((error) => {
            if (!disposed) console.warn('De Hoorn unavailable', error);
            loading = false;
            retry = performance.now() + 8000;
          });
      }
      if (!root.parent) return;
      if (terrainRevision !== revision) {
        terrainRevision = revision;
        placeTerrace();
      }
      const { u, d } = breweryLocal({ x, z });
      const target = cafeOpening(u, d) ? 1 : 0;
      if (opening !== target) {
        opening = reduced ? target : T.MathUtils.clamp(opening + dt * (target ? 2.45 : -1.67), 0, 1);
        for (const { mesh, side } of doors) mesh.position.x = side * opening * 0.953;
      }
      const gate = hallOpening(u, d) ? 1 : 0;
      if (hallDoor !== gate) {
        hallDoor = reduced ? gate : T.MathUtils.clamp(hallDoor + dt * (gate ? 2.52 : -1.6), 0, 1);
        for (const { mesh, side } of gates) mesh.position.z = side * hallDoor * 0.958;
      }
      const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
      // The deep masonry reveals and the glazed corner replace the entire
      // street skin of the rectangular tile only after the new mesh loads.
      for (const [u, w, d] of [
        [-15.63, 15.77, 36.26],
        [-40.76, 9.69, 34.38],
        [-34.89, 3.91, 36.3],
      ]) {
        if (uRoomCount.value >= uRooms.value.length) break;
        const p = breweryPoint(u, 0);
        const i = uRoomCount.value++;
        uRooms.value[i].set(p.x, p.z, s, c);
        uRoomSize.value[i].set(w, 18.3, 40.5, d);
      }
      bulbs.color.setScalar(1.35 + U.uLamps.value * 1.1);
      pane.opacity = 0.18 - 0.094 * U.uLamps.value;
      light.emissiveIntensity = 0.07 + U.uLamps.value * 1.14;
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      for (const mesh of repeats) mesh.dispose();
      for (const mesh of terrace.keys()) mesh.dispose();
      for (const material of new Set(Object.values(materials))) material.dispose();
    },
  };
}
