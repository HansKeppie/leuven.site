import { MathUtils, type Vector3 } from 'three';
import { werf } from '../../../shared/fittedFronts.ts';
import { cafePlan } from '../../../shared/werf.ts';
import { cafeBays } from './roomVisibility.ts';

const s = Math.sin(werf.yaw),
  c = Math.cos(werf.yaw);

// Change in local horizontal and vertical position per metre towards
// the façade. The last component fades the beam near grazing incidence.
export function cafeRay(target: Vector3, sun: Vector3, cloud: number, shower: number) {
  const front = s * sun.x + c * sun.z;
  if (front <= 0.06 || sun.y <= 0.06) return target.set(0, 0, 0);
  const visibility = (1 - MathUtils.smoothstep(cloud, 0.46, 0.91)) * (1 - MathUtils.smoothstep(shower, 0, 0.57));
  const strength = MathUtils.smoothstep(front, 0.06, 0.34) * MathUtils.smoothstep(sun.y, 0.06, 0.28);
  return target.set((c * sun.x - s * sun.z) / front, sun.y / front, strength * visibility);
}

// Same four pairs of sashes, front valance and table sizes as
// hogeschool_fronts.py. Intersect the ray at each different depth.
export const cafeSun = /* glsl */ `
uniform vec3 uCafeRay, uCafeColour;
float cafeSash(float x,float centre,float width,float penumbra) {
  float offset=abs(x-centre);
  return smoothstep(-penumbra,penumbra,min(offset-.024,width*.5-.038-offset));
}
float cafeTable(vec2 p) {
  vec2 edge=abs(p)-vec2(.4585,.618);
  return max(edge.x,edge.y);
}
// Distance to the sunward ray segment below each object's rim.
float cafeUtensil(vec2 p,vec2 ray,float radius,float height) {
  float reach=clamp(-dot(p,ray)/dot(ray,ray),0.,height);
  return length(p+ray*reach)-radius;
}
float cafeStillLife(vec2 local,vec2 ray) {
  float edge=cafeUtensil(local-vec2(0.,.24),ray,.071,.226);
  edge=min(edge,cafeUtensil(local-vec2(0.,-.085),ray,.056,.17));
  for (int i=0;i<2;i++){
    float side=i==0?-1.:1.;
    edge=min(edge,cafeUtensil(local-side*vec2(.226,.06),ray,.043,.13));
    edge=min(edge,cafeUtensil(local-side*vec2(.241,.312),ray,.109,.064));
  }
  return smoothstep(-.012,.022,edge);
}
float cafePatch(vec3 p){
  if(uCafeRay.z<=.001) return 0.;
  float tableTop=${cafePlan.floor}+.8195;
  bool boards=abs(p.y-${cafePlan.floor})<.002;
  if(!boards && abs(p.y-tableTop)>.002) return 0.;
  vec2 pane=p.xy+(.212-p.z)*uCafeRay.xy;
  float edge=.008+.009*max(0.,-p.z);
  float mask=0.;
  if (pane.y>.86 && pane.y<3.) {
    ${cafeBays.map(([u, width]) => 'mask+=cafeSash(pane.x,' + u + ',' + width + ',edge);').join('\n    ')}
    mask*=smoothstep(-edge,edge,min(pane.y-.907,2.962-pane.y));
    mask*=smoothstep(-edge,edge,abs(pane.y-1.9345)-.031);
  }
  // The door has no sill. The bottom of the valance sits at 2.978 m.
  float door=min(.64-abs(pane.x),2.71-pane.y);
  mask=max(mask,smoothstep(-edge,edge,door));
  vec2 lip=p.xy+(1.611-p.z)*uCafeRay.xy;
  if(lip.x>-9.19 && lip.x<7.22) mask*=1.-smoothstep(2.978-edge,2.978+edge,lip.y);
  if(mask>.001) {
    vec2 ray=vec2(uCafeRay.x,1.)/uCafeRay.y;
    vec2 atTable=p.xz+(tableTop-p.y)*ray;
    float nearest=100.;
    vec2 local=vec2(0.);
    ${cafePlan.tables
      .map(
        ([u, d]) => `{
      vec2 delta=atTable-vec2(${u},${d});
      float gap=cafeTable(delta);
      if(gap<nearest){nearest=gap;local=delta;}
    }`,
      )
      .join('\n    ')}
    if(boards) mask*=smoothstep(-edge,edge,nearest);
    else mask*=cafeStillLife(local,ray);
  }
  return mask*uCafeRay.z;
}
`;
