import { hertogGate } from '../../../shared/hertogstraat.ts';

const { x, z, angle } = hertogGate;
const c = Math.cos(angle),
  s = Math.sin(angle);
// The crossing is offset from the wicket and level with the ramp.
// Keep its stripes in world coordinates through the road/kerb seam.
export const hertogPaint = /* glsl */ `
vec3 hertogApproach(vec2 world,vec3 base,float rough,float px){
 vec2 p=mat2(${c},${-s},${s},${c})*(world-vec2(${x},${z}));
 if(abs(p.x-2.1)<1.76 && abs(p.y+7.15)<3.15) {
   float line=step(.51,fract((p.y+7.15)*1.12+.75));
   return mix(base,vec3(.69,.66,.571),line*(.76+.15*rough)*(1.-smoothstep(.15,.55,px)));
 }
 if(p.x< -5.76 || p.x>5.1 || p.y< -3.64 || p.y>8.6)return base;
 vec2 brick=p*vec2(4.5,9.);
 brick.x+=step(.5,fract(brick.y*.5))*.5;
 vec2 joint=abs(fract(brick)-.5);
 float worn=smoothstep(.35,.49,max(joint.x,joint.y));
 float fade=1.-smoothstep(.018,.11,px);
 float grout=1.-fade*(.21*worn+.15*h21(floor(brick)));
 vec3 paving=vec3(.324,.302,.286)*grout*(.78+.38*rough);
 if(abs(p.x-2.1)<1.65 && p.y< -3.14)paving*=1.24;
 return paving;
}`;
