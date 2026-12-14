import { kapel, riverCourts, centreCourt } from '../../../shared/kapel.ts';
const c = Math.cos(kapel.yaw),
  s = Math.sin(kapel.yaw);
const [a, b, d, e] = riverCourts;
export const kapelPaint = /* glsl */ `
vec3 kapelGround(vec2 world,vec3 base,float rough,float px){
 vec2 p=mat2(${c},${-s},${s},${c})*(world-vec2(${kapel.x},${kapel.z}));
 if(p.x> -13.6&&p.x<10.5&&p.y> -6.1&&p.y<59.63){
    float row=p.y<5.? ${a.v} : p.y<26.5? ${b.v} : p.y<48.? ${d.v} : ${e.v};
    vec2 q=vec2(p.x,p.y-row);
    if(p.y>16.5&&p.y<36.5)q=(p-vec2(${centreCourt.u},${centreCourt.v})).yx;
    if(abs(q.x)<10.&&abs(q.y)<5.)return courtSurface(q,true,vec3(.066,.234,.135),rough,px);
 }else if(p.x< -4.||p.x>8.5||abs(p.y-68.24)>2.65)return base;
 vec2 grid=p*vec2(4.,8.);
 grid.x+=.5*mod(floor(grid.y),2.);
 vec2 d=abs(fract(grid)-.5);
 float joint=smoothstep(.419,.492,max(d.x,d.y))*(1.-smoothstep(.015,.095,px));
 return vec3(.271,.26,.24)*(.83+.293*rough-.168*joint);
}`;
