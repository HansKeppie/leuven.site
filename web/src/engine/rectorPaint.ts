import { rectorEdges, rectorZebra } from '../../../shared/rector.ts';

// Carry the same edge across the terrain, the road and the overlapping
// pedestrian polygons. The platform and the bus doors share metre units.
export const rectorPaint = `
vec2 rectorSection(float x){
  ${rectorEdges
    .slice(1)
    .map(([v, n, s], i) => {
      const [u, a, b] = rectorEdges[i];
      const f = (v: number) => v.toFixed(3);
      return `if(x<=${f(v)}) return mix(vec2(${f(a)},${f(b)}),vec2(${f(n)},${f(s)}),(x-${f(u)})/${f(v - u)});`;
    })
    .join('\n')}
  return vec2(0.);
}
`;

// The pavement rises 26 cm between the tactile strips. Paint these
// details on the existing surface so all nine bars follow the grade.
const c = (-Math.cos(rectorZebra.yaw)).toFixed(7), s = (-Math.sin(rectorZebra.yaw)).toFixed(7);
export const rectorMarkings = `
  if(platform && vW.x>201. && vW.x<207.){
    vec2 zebra=abs(mat2(${c},${s},-${s},${c})*(vW.xz-vec2(${rectorZebra.x.toFixed(2)},${rectorZebra.z})));
    float fade=1.-smoothstep(.15,.55,px);
    if(zebra.x<1.38 && zebra.y<3.12 && m==30){
      float bars=abs(fract(zebra.y/.68+.5)-.5)*.68;
      float mark=band(zebra.x,0.,1.26,px)*band(bars,0.,.18,px);
      whiteLine=mark*.88*fade;
      alb=mix(alb,vec3(.86,.82,.71),whiteLine);
    }else if(zebra.x<.66 && abs(zebra.y-3.8)<.30){
      vec2 dotGrid=(fract((zebra-vec2(0.,3.8))/vec2(.105,.094)+.5)-.5)*vec2(.105,.094);
      float dots=1.-smoothstep(.015,.023+px,length(dotGrid));
      alb=mix(alb,vec3(.58,.42,.21)+vec3(.25*dots),.83*fade);
    }
  }`;
