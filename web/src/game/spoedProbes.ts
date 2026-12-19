import { BufferAttribute, type Mesh, type MeshStandardMaterial } from 'three';
import { skinWrap } from './skinWrap.ts';
import { spoed, spoedPlan } from '../../../shared/spoed.ts';

const c = Math.cos(spoed.yaw).toFixed(8),
  s = Math.sin(spoed.yaw).toFixed(8);
// First-order diffuse lighting in the hospital frame. Each region stores a
// constant colour and gradients along local axes. The long panels above
// the two rooms mostly light upward-facing surfaces. Light from the street
// reaches the front of the chair in the bay and fades before the seats.
export const visitorProbes = /* glsl */ `
  uniform vec3 visitorSky;
  vec3 visitorFill(vec3 world,vec3 worldNormal) {
    mat2 local=mat2(${c},${s},-${s},${c});
    vec2 p=local*(world.xz-vec2(${spoed.x},${spoed.z}));
    vec3 n=worldNormal;
    n.xz=local*n.xz;
    float inside=1.-smoothstep(${spoedPlan.door - 1.6},${spoedPlan.door + 1.6},p.y);
    vec3 bay=vec3(.306,.372,.444)+n.y*vec3(.153,.183,.217);
    vec3 daylight=clamp(visitorSky,vec3(0.),vec3(1.));
    bay+=daylight*(.17+.13*n.z)*smoothstep(-12.9,-4.5,p.y);
    vec3 lobby=vec3(.493,.454,.393)+n.y*vec3(.212,.191,.155);
    // Cool spill from the doors, amber bounce under the orange seats
    // and a weaker reflection along the pale oak counter.
    lobby+=vec3(.034,.060,.094)*(.7+.6*n.z)*smoothstep(-16.,-12.4,p.y);
    vec2 row=max(abs(p-vec2(-4.53,-17.51))-vec2(1.14,2.4),vec2(0.));
    vec2 bench=max(abs(p-vec2(4.361,-16.31))-vec2(.21,1.26),vec2(0.));
    float seats=1.-smoothstep(.15,2.15,min(length(row),length(bench)));
    float desk=1.-smoothstep(.35,2.31,length(max(abs(p-vec2(0.,-19.32))-vec2(2.4,.4),vec2(0.))));
    lobby+=seats*(.66-.56*n.y)*vec3(.165,.050,.009);
    lobby+=desk*(.69-.45*n.z)*vec3(.092,.049,.022);
    return mix(bay,lobby,inside);
  }
`;

// These are the six solid paints in the visitor, transfer and desk
// generators. Match them in the same linear space as blender_mesh.py.
// Hair, glasses and lips share the draw with the face.
const paints = new Map([
  ['Staff', 0xc98c6c],
  ['Reader', 0xab694d],
  ['Guest', 0xe6b492],
  ['Rider', 0x865037],
  ['Lead', 0xa16445],
  ['Guide', 0xe5b68f],
]);
export function visitorHead(mesh: Mesh) {
  const name = /^Spoed_(\w+)Head_Visitor$/.exec(mesh.name);
  if (!name) return false;
  const paint = paints.get(name[1]);
  if (paint === undefined) return false;
  const g = mesh.geometry;
  if (g.hasAttribute('faceSkin')) return true;
  const c = g.getAttribute('color');
  const weights = new Uint8Array(c.count);
  const [r, green, b] = [16, 8, 0].map((shift) => (((paint >> shift) & 255) / 255) ** 2.2);
  for (let i = 0; i < c.count; i++) {
    if (Math.abs(c.getX(i) - r) < 0.003 && Math.abs(c.getY(i) - green) < 0.003 && Math.abs(c.getZ(i) - b) < 0.003)
      weights[i] = 1;
  }
  g.setAttribute('faceSkin', new BufferAttribute(weights, 1));
  return true;
}

// Evaluate on the posed vertices. A shoulder, wheel or hand has its own
// model matrix, and rotating the camera must not relight any of them.
export function visitorLight(
  surface: MeshStandardMaterial,
  env: Pick<typeof import('../engine/env.ts').U, 'uSkyCol'>,
  head = false,
) {
  surface.customProgramCacheKey = () => (head ? 'Spoed visitor faces' : 'Spoed visitor probes');
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.visitorSky = env.uSkyCol;
    const varying = 'varying vec3 vVisitorFill;\n';
    shader.vertexShader =
      varying +
      (head ? 'attribute float faceSkin;\n' + skinWrap : '') +
      visitorProbes +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vec3 panelNormal=transformDirectionByInverseViewMatrix(transformedNormal,viewMatrix);
      vVisitorFill=visitorFill((modelMatrix*vec4(transformed,1.)).xyz,panelNormal);
      ${head ? 'vVisitorFill+=faceSkin*vec3(.39,.36,.33)*skinWrap(panelNormal.y);' : ''}`,
      );
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vVisitorFill;',
      );
  };
}
