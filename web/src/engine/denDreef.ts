import { ground } from '../../../shared/denDreef.ts';

const c = Math.cos(ground.yaw),
  s = Math.sin(ground.yaw);

// The map still paints an athletics oval through the stands. The club and
// Flemish aerials show two worn bends behind the short stands. Reveal the
// existing ground below the old straights, including the entrance corners.
export const dreefTrack = /* glsl */ `
vec3 oldDreefBends(vec2 world,vec3 base,float px) {
  vec2 offset=world-vec2(${ground.x},${ground.z});
  if(dot(offset,offset)>94.*94.) return base;
  vec2 p=mat2(${c},${s},${-s},${c})*offset;
  if(abs(p.x)<71.3 || abs(p.y)>31.) discard;
  // Unlike the modern pitch, the old oval is offset from the halfway line.
  float r=length(p-vec2(p.x<0.?-42.6:39.5,5.));
  float wear=noise(world*.046);
  vec3 rubber=mix(vec3(.228,.064,.054),vec3(.335,.142,.103),wear);
  float seam=abs(mod(r-37.25+.61,1.22)-.61);
  float stripe=(1.-smoothstep(.017,.017+px,seam))*min(1.,.049/max(px,.001));
  return mix(rubber,vec3(.623,.522,.412),stripe*(.32+.51*wear));
}
`;
