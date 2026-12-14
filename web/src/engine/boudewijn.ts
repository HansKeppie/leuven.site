import { grounds, mellaertspad, pitchEnds } from '../../../shared/boudewijn.ts';

const c = Math.cos(grounds.yaw),
  s = Math.sin(grounds.yaw);
const positions = pitchEnds.map((p) => 'vec2(' + p.u + ',' + p.v + ')');
const sizes = pitchEnds.map((p) => 'vec2(' + (p.length / 2).toFixed(3) + ',' + (p.width / 2).toFixed(3) + ')');
// The map has a single grass polygon. Carry the lines and the seam
// between the two artificial pitches over both ground tile levels.
export const boudewijnPaint = /* glsl */ `
vec3 stadiumPaint(vec2 world,vec3 base,float px) {
  vec2 q=mat2(-${s},${c},${c},${s})*(world-vec2(${grounds.x},${grounds.z}.));
  if(q.x<=0.||q.x>236.)return base;
  if(q.y>0. && q.y<66.6 && q.x<203.5){
    bool north=q.x<106.12;
    vec2 p=q-(north?${positions[0]}:${positions[1]});
    vec2 size=north?${sizes[0]}:${sizes[1]};
    float fibre=noise(q*36.)-.5;
    float strip=step(.5,fract((p.x+size.x)/10.));
    vec3 turf=(north?vec3(.052,.109,.047):vec3(.069,.16,.085))*
      (.84+.28*noise(world*.38)+.058*strip+.34*fibre*(1.-smoothstep(.01,.08,px)));
    float paint=fieldBox(p,size);
    if(all(lessThanEqual(abs(p),size+.05)))paint=max(paint,footballLines(p,size,px));
    return mix(turf,vec3(.83,.845,.782),paint*(1.-smoothstep(.83,2.,px)));
  }
  if(q.y<0. && q.y> -22.){
    float axis=${mellaertspad[0][1]};
    ${mellaertspad
      .slice(1)
      .map(([u, v], i) => {
        const [a, b] = mellaertspad[i];
        return `axis+=(${(v - b).toFixed(3)})*clamp((q.x-(${a}))/${(u - a).toFixed(3)},0.,1.);`;
      })
      .join('\n    ')}
    float across=abs(q.y-axis);
    if(across<1.78){
      float edge=smoothstep(1.586,1.646+min(.08,px),across);
      return mix(base*.82,vec3(.306,.304,.283),edge);
    }
    if((q.y>axis && q.x<203.5) || (q.x>24.&&q.x<161.&&across<8.)){
      return vec3(.128,.182,.056)*(.76+.4*noise(world*.92));
    }
  }
  return base;
}`;
