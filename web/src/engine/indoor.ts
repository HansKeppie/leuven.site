import { hall, hallTennis, courtBounds, theatre } from '../../../shared/indoor.ts';

const c = Math.cos(hall.yaw),
  s = Math.sin(hall.yaw);
const { west, east, north, south } = courtBounds;
const { u, v, inner } = theatre;
export const indoorPaint = /* glsl */ `
vec3 indoorGround(vec2 world,vec3 base,float rough,float px){
 vec2 p=mat2(${c},${-s},${s},${c})*(world-vec2(${hall.x},${hall.z}));
 if(p.x>${west}&&p.x<18.18&&p.y>${north}&&p.y<(p.x<${east}?${south}:-25.)){
  if(p.x<${east}){
   float mid=p.x<${(west + east) / 2}?${hallTennis[0].u}:${hallTennis[1].u};
   return irisSurface((p-vec2(mid,${hallTennis[0].v})).yx,false,rough,px);
  }
  vec2 q=abs(p-vec2(8.27,-40.13));
  float line=max(fieldBox(q,vec2(7.5,13.4)),trackLine(length(q)-1.8,.038));
  if(q.x<7.5)line=max(line,trackLine(q.y,.03));
  line=max(line,fieldBox(vec2(q.x,q.y-10.53),vec2(2.45,2.87)));
  float arc=length(vec2(q.x,q.y-12.));
  if(q.y<13.4)line=max(line,trackLine(arc-6.25,.04));
  return mix(vec3(.248,.064,.043)*(.79+.38*rough),vec3(.85,.81,.72),line*(1.-smoothstep(.35,1.2,px)));
 }
 float lawn=distance(p,vec2(${u},${v}))-${inner};
 if(lawn<0.){
   vec3 grass=vec3(.054,.112,.025)*(.68+.54*rough+.21*noise(p*2.7));
   return mix(grass,vec3(.39,.335,.268),trackLine(lawn+.36,.119));
 }
 if((p.x> -54.&&p.x<.91&&p.y>${south}&&p.y< -15.68)||
   (p.x>${east}&&p.x<37.73&&p.y> -25.&&p.y< -21.1)||
   (p.x>${east}&&p.x<1.04&&p.y> -25.&&p.y<${south})||
   (p.x>34.6&&p.x<40.&&p.y>= -21.1&&p.y<5.4)||
   (p.x> -18.&&p.x<40.&&p.y>=3.44&&p.y<=8.4)){
    vec2 grid=p*vec2(3.5,7.);
    grid.x+=.5*mod(floor(grid.y),2.);
    vec2 d=abs(fract(grid)-.5);
    float joint=smoothstep(.415,.494,max(d.x,d.y))*(1.-smoothstep(.025,.16,px));
    return vec3(.321,.293,.255)*(.85+.26*rough-.19*joint);
 }
 return base;
}`;
