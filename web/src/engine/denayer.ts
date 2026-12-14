import { denayer } from '../../../shared/denayer.ts';
const c = Math.cos(denayer.yaw),
  s = Math.sin(denayer.yaw);
export const denayerPaint = /* glsl */ `
vec3 denayerGround(vec2 world,vec3 base,float rough,float px){
 vec2 p=mat2(${c},${-s},${s},${c})*(world-vec2(${denayer.x},${denayer.z}));
 if((p.x>= -5.3&&p.x<=14.&&p.y>=0.&&p.y<=min(18.5,1.21*p.x+10.2))||
   (p.x>=13.9&&p.x<=75.2&&p.y>=11.5&&p.y<=(p.x<25.?18.5:21.8))){
    vec2 grid=p*2.;
    vec2 d=abs(fract(grid)-.5);
    float joint=smoothstep(.454,.5,max(d.x,d.y))*(1.-smoothstep(.013,.18,px));
    return vec3(.318,.307,.277)*(.75+.31*rough+.15*h21(floor(grid))-.25*joint);
 }
 return base;
}`;
