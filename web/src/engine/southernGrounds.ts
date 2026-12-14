import { clayRows, rugby, tennis } from '../../../shared/southernGrounds.ts';
const local = (ground: typeof rugby | typeof tennis) => {
  const { x, z, yaw } = ground;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return `mat2(${c},${-s},${s},${c})*(world-vec2(${x},${z}))`;
};
export const southernPaint = /* glsl */ `
vec3 southernSurface(vec2 world,vec3 base,float rough,float px){
 vec2 p=${local(tennis)};
 float row=p.y< -8.22? ${clayRows[0]} : (p.y<8.78? ${clayRows[1]} : ${clayRows[2]});
 if(abs(p.x)<=${tennis.half}&&abs(p.y)<=${tennis.end}){
   return courtSurface(p-vec2(0.,row),false,vec3(.295,.084,.053),rough,px);
 }
 if(p.x>${tennis.half}&&p.x<20.33-.104*p.y&&abs(p.y-row)<1.12)
   return vec3(.321,.252,.18)*(.72+.48*rough);
 vec2 field=${local(rugby)};
 vec2 q=abs(field);
 vec2 limits=vec2(${rugby.width / 2},${rugby.length / 2});
 if(any(greaterThan(q,limits+.86)))return base;
 float grain=noise(world*.72);
 float wear=smoothstep(.41,.89,noise(world*.035)+grain*.092);
 vec3 turf=mix(vec3(.085,.156,.047),vec3(.173,.15,.062),wear*.43)*(.6+.58*rough+.21*grain);
 // Worn grass under each post. The sidelines are faint under the trees.
 float bare=1.-smoothstep(.26,1.55,length(q-vec2(2.8,limits.y))+.42*grain);
 turf=mix(turf,vec3(.294,.179,.104),bare);
 float mark=fieldBox(q,limits);
 if(q.x<=limits.x) {
   mark=max(mark,trackLine(q.y,.06));
   mark=max(mark,trackLine(limits.y-q.y-22.,.06));
   if(mod(q.x+2.25,9.)<4.5)mark=max(mark,trackLine(q.y-10.,.052));
 }
 float paint=(1.-smoothstep(.2,1.3,px))*mark*(.22+.42*grain);
 vec2 excess=q-limits;
 return mix(mix(turf,vec3(.82,.804,.673),paint),base,smoothstep(.11,.84,max(excess.x,excess.y)));
}
`;
