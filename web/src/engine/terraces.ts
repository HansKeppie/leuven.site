import * as THREE from 'three';
import type { MarketTerraces } from '../../../shared/marketTerraces.ts';
import type { Engine } from './engine.ts';
import { COMMON_FRAG, U } from './env.ts';

declare const __CAFE_TABLES__: MarketTerraces['tables'];

/** One static mesh for the outdoor tables of Oude Markt. Fabric is illustrative. */
export function summerTerraces(engine: Engine) {
  const positions: number[] = [], colors: number[] = [];
  const palette = [0xbe452b, 0x197e7e, 0xe6a13d, 0xc65342];
  for (const [x, z, angle, id] of __CAFE_TABLES__) {
    const y = engine.city.height(x, z);
    const panel = (radius: number, bottom: number, top: number, color: number, stripes = false) => {
      for (let i = 0; i < 8; i++) {
        const a = angle + i * Math.PI / 4, b = a + Math.PI / 4;
        const tint = new THREE.Color(stripes && i % 2 ? 0xfff3cf : color);
        positions.push(x, y + top, z,
          x + Math.cos(b) * radius, y + bottom, z + Math.sin(b) * radius,
          x + Math.cos(a) * radius, y + bottom, z + Math.sin(a) * radius);
        for (let j = 0; j < 3; j++) colors.push(tint.r, tint.g, tint.b);
      }
    };
    panel(.51, .79, .79, 0xb66e37);
    panel(1.66, 2.15, 2.78, palette[id % palette.length], true);
    for (const offset of [0, Math.PI / 2]) {
      const dx = .048 * Math.cos(angle + offset), dz = .048 * Math.sin(angle + offset);
      positions.push(x-dx,y-.3,z-dz, x+dx,y-.3,z+dz, x,y+2.8,z);
      for (let i = 0; i < 3; i++) colors.push(.23,.15,.08);
    }
  }
  if (!positions.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide, vertexColors: true,
    vertexShader: `
      uniform float uStreet;
      varying vec3 vW,vN,vColor;
      void main(){
        vW=position; vN=normal; vColor=color;
        gl_Position=uStreet>.5 ? vec4(2.,2.,2.,1.) : projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader: COMMON_FRAG + `
      varying vec3 vW,vN,vColor;
      void main(){
        vec3 c=lit(vColor,normalize(vN),vW,1.);
        gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);
      }`,
  }));
  mesh.name = 'Oude Markt terraces';
  engine.scene.add(mesh);
  engine.registerCaster(mesh);
  engine.onFrame.push(() => {
    mesh.visible = U.uLeaf.value > .45 && U.uSnow.value < .05 && engine.mpp < 1;
  });
}
