import * as THREE from 'three';
import { COMMON_FRAG, COMMON_VERT, U } from '../engine/env.ts';

const spacing = .30;
const radius = 9;
const span = Math.ceil((radius + 2) / spacing);

function random(x: number, z: number, channel: number) {
  let seed = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(channel, 1274126177);
  seed = Math.imul(seed ^ (seed >>> 13), 1274126177);
  return ((seed ^ (seed >>> 16)) >>> 0) / 4294967296;
}

function tuftGeometry() {
  const vertices: number[] = [];
  const heights: number[] = [];
  for (let blade = 0; blade < 5; blade++) {
    const angle = blade * 2.4;
    const height = .047 + random(blade, 0, 7) * .063;
    const width = .003 + random(blade, 0, 8) * .0035;
    const lean = height * (.15 + random(blade, 0, 9) * .55);
    const root = .012 + random(blade, 0, 10) * .075;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const point = (t: number, side: number) => [
      (root + lean * t * t) * cos - width * side * sin,
      -.008 + height * t,
      (root + lean * t * t) * sin + width * side * cos,
    ];
    const a = point(0, -1), b = point(0, 1);
    const c = point(.53, -.72), d = point(.53, .72), tip = point(1, 0);
    vertices.push(...a, ...b, ...c, ...c, ...b, ...d, ...c, ...d, ...tip);
    heights.push(0, 0, .53, .53, 0, .53, .53, .53, 1);
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('bladeHeight', new THREE.Float32BufferAttribute(heights, 1));
  geometry.instanceCount = 0;
  return geometry;
}

const vertex = COMMON_VERT + /* glsl */ `
attribute vec4 tuft;
attribute float bladeHeight;
varying vec3 vW;
varying vec2 vRoot;
varying float vHeight,vSeed;
void main(){
  float phase=tuft.w*6.28318;
  mat2 rotate=mat2(cos(phase),sin(phase),-sin(phase),cos(phase));
  float scale=(.65+tuft.w*.75)*(1.-smoothstep(6.6,9.,distance(cameraPosition.xz,tuft.xz)));
  vec3 local=position.xyz;
  local.xz=rotate*local.xz;
  vHeight=bladeHeight;
  vSeed=tuft.w;
  vRoot=tuft.xz;
  float gust=sin(uTime*2.8+dot(tuft.xz,vec2(.71,.32)))+.44*sin(uTime*4.1-tuft.z*.76+phase);
  local.xz+=vec2(.014,.007)*gust*vHeight*vHeight;
  vW=tuft.xyz+local*scale;
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
}`;

const fragment = COMMON_FRAG + /* glsl */ `
uniform sampler2D uTurf;
varying vec3 vW;
varying vec2 vRoot;
varying float vHeight,vSeed;
void main(){
  vec3 scan=texture2D(uTurf,vRoot/2.51).rgb;
  float growth=noise(vRoot*.011+vec2(.31,.74));
  vec3 stem=mix(vec3(.11,.14,.036),vec3(.11,.21,.046),growth);
  vec3 tip=mix(vec3(.23,.22,.076),vec3(.20,.33,.083),growth);
  vec3 pigment=mix(stem,tip,vHeight*.72+vSeed*.22);
  pigment=mix(pigment,scan*vec3(.88,1.52,1.05),.28);
  pigment=mix(pigment,pigment*vec3(1.25,1.03,.96),1.-uGrass);
  vec3 terrain=terrainN(vRoot,2.1);
  vec3 normal=normalize(terrain+vec3(cos(vSeed*38.),0.,sin(vSeed*38.))*.33);
  vec3 c=litSurface(pigment,normal,vW,.74+.26*vHeight,terrain);
  gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);
}`;

/** Place short grass on the same mapped soil that drives walking and impact sounds. */
export function streetTurf(
  scene: THREE.Scene,
  height: (x: number, z: number) => number,
  canPlant: (x: number, z: number) => boolean,
) {
  const geometry = tuftGeometry();
  const roots = new Float32Array((2 * span + 1) ** 2 * 4);
  const tuft = new THREE.InstancedBufferAttribute(roots, 4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('tuft', tuft);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: vertex,
    fragmentShader: fragment,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Street turf';
  mesh.visible = false;
  mesh.frustumCulled = false;
  scene.add(mesh);
  let lastX = Infinity, lastZ = Infinity;
  return {
    mesh,
    update(x: number, z: number, enabled: boolean) {
      // A zero-instance mesh still makes Three bind the program and
      // attributes. Keep the cached patch on a brief disable and return.
      mesh.visible = enabled && geometry.instanceCount > 0;
      if (!enabled) return;
      if (Math.hypot(x - lastX, z - lastZ) < 1.15) return;
      lastX = x;
      lastZ = z;
      const startX = Math.floor(x / spacing), startZ = Math.floor(z / spacing);
      let n = 0;
      for (let j = startZ - span; j <= startZ + span; j++) {
        for (let i = startX - span; i <= startX + span; i++) {
          const px = (i + random(i, j, 1)) * spacing, pz = (j + random(i, j, 2)) * spacing;
          if ((px - x) ** 2 + (pz - z) ** 2 > (radius + 1.4) ** 2) continue;
          const seed = random(i, j, 3);
          const patch = .5 + .5 * Math.sin(px * .89 + pz * .38) * Math.cos(px * .39 - pz * .82);
          if (seed < .10 + .52 * patch || !canPlant(px, pz)) continue;
          roots.set([px, height(px, pz), pz, random(i, j, 4)], n * 4);
          n++;
        }
      }
      geometry.instanceCount = n;
      mesh.visible = n > 0;
      tuft.clearUpdateRanges();
      if (n) {
        tuft.addUpdateRange(0, n * 4);
        tuft.needsUpdate = true;
      }
    },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
