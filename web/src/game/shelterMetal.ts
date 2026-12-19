import type { MeshStandardMaterial } from 'three';
import { bikeShelters, clinicRoof } from '../../../shared/gasthuisberg.ts';
import { rackRoof, slabRise } from './bikeRack.ts';
import { filterSlats } from './slats.ts';

function local(yaw: number) {
  const c = Math.cos(yaw).toFixed(8),
    s = Math.sin(yaw).toFixed(8);
  return `mat2(${c},${s},${-Number(s)},${c})`;
}

const { half, depth, bottom } = rackRoof;

// The bottom face splits from (-x,-z) to (+x,+z). Fit its
// triangles through the raised corners, including the crease at West.
export function roofPlane(west: boolean, corner: 1 | -1) {
  const x = half * corner,
    z = -depth * corner;
  const h = slabRise(west, x, z);
  const a = (h - slabRise(west, -x, z)) / (2 * x);
  const b = (h - slabRise(west, x, -z)) / (2 * z);
  return [a, b, bottom + h - a * x - b * z];
}

function plane(west: boolean, corner: 1 | -1 = 1) {
  return (
    'vec3(' +
    roofPlane(west, corner)
      .map((v) => v.toFixed(7))
      .join(',') +
    ')'
  );
}

// Work in the same inclined frames used to build the shelters. Negative
// finish tags select Oost, West and the platform. Positive tags still
// describe the timber slats, so these details share the existing batches.
const reflection = /* glsl */ `
  varying vec3 vShelterPos;
  float shelterCover(vec3 p, vec3 ray, float site, float spread){
    bool platform=site>2.5;
    vec2 v=platform ? ${local(clinicRoof.yaw)}*ray.xz :
           site>1.5 ? ${local(bikeShelters[1].yaw)}*ray.xz : ${local(bikeShelters[0].yaw)}*ray.xz;
    vec2 halfRoof=platform ? vec2(${(clinicRoof.half + 0.135).toFixed(3)},${(clinicRoof.width / 2).toFixed(3)}) : vec2(${half},${depth});
    vec3 grade=platform?vec3(-.045,0.,3.035):site>1.5?${plane(true)}:${plane(false)};
    float up=ray.y-dot(grade.xy,v);
    if(up<.001)return 0.;
    float t=(grade.z+dot(grade.xy,p.xz)-p.y)/up;
    if(site>1.5 && !platform){
      // West rises on two planes. The higher one sets the exit.
      vec3 bank=${plane(true, -1)};
      float lift=ray.y-dot(bank.xy,v);
      if(lift<.001)return 0.;
      t=max(t,(bank.z+dot(bank.xy,p.xz)-p.y)/lift);
    }
    vec2 edge=abs(p.xz+v*t)-halfRoof;
    float width=.035+min(.32,.08+.14*spread)*t;
    return 1.-smoothstep(-width,width,max(edge.x,edge.y));
  }
`;

export function shelterMetal(m: MeshStandardMaterial) {
  filterSlats(m, 'timber');
  const slats = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'campus shelter metal 1';
  m.onBeforeCompile = (shader, renderer) => {
    slats.call(m, shader, renderer);
    shader.vertexShader =
      'varying vec3 vShelterPos;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vShelterPos=position;');
    shader.fragmentShader =
      reflection +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        if(vSlat.y<-.5){roughnessFactor=.315; metalnessFactor=.56;}
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 railRay=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float spread=fwidth(railRay.y);
        if(vSlat.y<-.5){
          float edge=min(.85,.42*spread);
          float sky=smoothstep(.03-edge,.24+edge,railRay.y);
          float cover=shelterCover(vShelterPos,railRay,-vSlat.y,spread);
          // Only the sky lobe is blocked. Leave direct lamps and the torch alone.
          vec3 ceiling=mix(uSkyCol,uGndCol*vec3(.46,.395,.33),cover);
          vec3 env=mix(uGndCol*.33,ceiling,sky);
          outgoingLight+=.29*env;
        }
        #include <opaque_fragment>
      `,
        );
  };
}
