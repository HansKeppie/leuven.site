import { clinicRoof } from '../../../shared/gasthuisberg.ts';

const c = Math.cos(clinicRoof.yaw).toFixed(8),
  s = Math.sin(clinicRoof.yaw).toFixed(8);

// The canopy drops 45 mm per metre along the platform. Project the drop
// backwards along the current rain slope until it meets that roof plane.
// Negative distance means cover. The glazed rear screen blocks crosswind.
export const platformRain = /* glsl */ `
uniform vec2 uRainSlope;
const mat2 platformFrame = mat2(${c},${s},-${s},${c});
const vec2 platformCenter=vec2(${clinicRoof.x.toFixed(2)},${clinicRoof.z.toFixed(2)});
vec2 platformLocal(vec2 p){
  return platformFrame*(p-platformCenter);
}
bool byPlatform(vec3 p){
  vec2 d=abs(p.xz-platformCenter);
  return d.x<20. && d.y<12. && p.y>48. && p.y<56.;
}
float platformEdge(vec3 p) {
  vec2 q=platformLocal(p.xz);
  vec2 slope=platformFrame*uRainSlope;
  float drop=(55.1-p.y-.045*q.x)/(1.-.045*slope.x);
  if(drop<=0.) return 10.;
  vec2 at=q-slope*drop;
  float back=q.y> -1.72 ? max(at.y,-1.72) : at.y;
  return max(abs(at.x)-${(clinicRoof.half + 0.135).toFixed(3)},max(-back,at.y)-${(clinicRoof.width / 2).toFixed(2)});
}
`;

// Intersect the reflected eye ray with the sloping ceiling, then test
// the six 3.91 m lights. Widen their images with distance and roughness.
export const platformGlints = /* glsl */ `
float platformStrips(vec3 p,vec3 eye,float pixel,float grain) {
  vec2 q=platformLocal(p.xz);
  vec2 v=platformFrame*(p.xz-eye.xz);
  vec3 ray=reflect(normalize(vec3(v.x,p.y-eye.y,v.y)),normalize(vec3(.045,1.,.039)));
  float up=ray.y+.045*ray.x;
  if(up<.12)return 0.;
  float t=(54.84-p.y-.045*q.x)/up;
  if(t<=0.)return 0.;
  vec2 at=q+ray.xz*t;
  float blur=min(.61,.07+.016*t+pixel*3.);
  float along=max(abs(at.x)-14.46,abs(mod(at.x,5.)-2.5)-1.955);
  float crosslight=abs(at.y-.2);
  float strip=(1.-smoothstep(-blur,blur,along))*(1.-smoothstep(.034,.074+blur,crosslight));
  return strip*(.36+.96*grain)*.16/(.088+blur);
}
`;
