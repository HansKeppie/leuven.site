import { bays } from '../../../shared/sportpleinpad.ts';

const c = Math.cos(bays.angle).toFixed(7),
  s = Math.sin(bays.angle).toFixed(7);

// Continue the red cycle crossing over the drive. The parking stripes
// and planted ends are aligned to the same grid as the cars and hedges.
export const entrancePaint = `
  if(all(lessThan(abs(vW.xz-vec2(2126.,-500.)),vec2(22.,48.)))){
    vec2 p=mat2(.99061,.13685,-.13685,.99061)*(vW.xz-vec2(2124.36,-540.95));
    if(abs(p.x)<4.03 && abs(p.y)<1.17){
      alb=mix(alb,vec3(.474,.098,.064),.72);
      float white=1.-smoothstep(.078,.097+px,abs(abs(p.y)-1.04));
      alb=mix(alb,vec3(.86,.834,.752),white*step(.48,fract(p.x/.89+.25)));
    }
    vec2 q=mat2(${c},${s},-${s},${c})*(vW.xz-vec2(${bays.x},${bays.z}));
    const float span=${(bays.width * bays.rows).toFixed(3)}, width=${bays.width}, depth=${bays.depth};
    if(abs(q.x)<depth && q.y>=-.06 && q.y<=span+.06){
      float stripe=abs(mod(q.y+.5*width,width)-.5*width);
      float line=1.-smoothstep(.034,.06+px,min(abs(q.x),stripe));
      alb=mix(alb*vec3(.71,.74,.77),vec3(.81,.784,.737),.83*line*(1.-smoothstep(.1,.45,px)));
    }else if(abs(q.x)<depth && abs(q.y-span*.5)<span*.5+width){
      float edge=length(max(abs(vec2(q.x,abs(q.y-span*.5)-span*.5-.5*width))-vec2(4.09,.22),vec2(0.)));
      alb=mix(alb,vec3(.55,.53,.48),1.-smoothstep(1.02,1.08+px,edge));
      alb=mix(alb,vec3(.206,.269,.094)*(.7+.4*rough),1.-smoothstep(.88,.94+px,edge));
    }
  }`;
