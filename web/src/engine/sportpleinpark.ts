import { clayBounds, clayCourts, padelCourts, skate } from '../../../shared/sportpleinpark.ts';

const c = Math.cos(skate.yaw),
  s = Math.sin(skate.yaw);
const decimal = (n: number) => n.toFixed(3);
// Keep the surface on the actual terrain. The base pitch polygons still
// describe five clay courts, predating the conversion to two padel courts.
export const skatePaint = /* glsl */ `
vec3 courtSurface(vec2 q,bool padel,vec3 paint,float rough,float px){
  float grain=(noise(q*4.8)-.5)*(1.-smoothstep(.01,.13,px));
  vec3 surface=paint*(.82+.24*rough+.49*grain+.13*noise(q*.16));
  vec2 size=padel?vec2(10.,5.):vec2(11.885,5.485);
  vec2 d=abs(q);
  vec2 edge=d-size;
  float line=trackLine(max(edge.x,edge.y),.028);
  float service=padel?6.95:6.4;
  float singles=padel?5.:4.115;
  if(d.y<singles)line=max(line,trackLine(d.x-service,.025));
  if(!padel && d.x<size.x)line=max(line,trackLine(d.y-singles,.025));
  if(d.x<service || (!padel && d.x>11.76 && d.x<size.x))line=max(line,trackLine(d.y,.025));
  return mix(surface,vec3(.91,.891,.813),line*(1.-smoothstep(.44,1.4,px)));
}
vec3 irisSurface(vec2 q,bool padel,float rough,float px){
  return courtSurface(q,padel,padel?vec3(.025,.236,.453):vec3(.385,.115,.056),rough,px);
}
vec3 sportpleinSurface(vec2 world,vec3 base,float rough,float px) {
  vec2 p=mat2(${c},${s},-${s},${c})*(world-vec2(${skate.x},${skate.z}));
  ${clayCourts
    .map(({ u, v, across }, index) => {
      const [a, b, d, e] = clayBounds[Math.max(0, index - 1)];
      return `if(p.x>${decimal(a)} && p.x<${decimal(d)} && p.y>${decimal(b)} && p.y<${decimal(e)}${index === 0 ? ' && p.y< -29.105' : ''})
      return irisSurface((p-vec2(${decimal(u)},${decimal(v)})).${across ? 'xy' : 'yx'},false,rough,px);`;
    })
    .join('\n')}
  if(p.x> -8.3 && p.x<14.4 && p.y> -32. && p.y< -8.){
    vec2 q=p-vec2(${padelCourts[0].u},p.y< -20.? ${padelCourts[0].v} : ${padelCourts[1].v});
    if(abs(q.x)<10. && abs(q.y)<5.)return irisSurface(q,true,rough,px);
    return vec3(.391,.367,.331)*(.84+.27*rough);
  }
  if(p.x>0. && p.x<38.4 && p.y>(p.x<29.8?-.28:7.6) && p.y<min(14.4,3.7+.626*p.x)){
    return vec3(.155,.157,.171)*(.72+.43*rough+.23*noise(p*6.));
  }
  if(p.x> -73.6 && p.x< -9.6 && p.y> -10.25 && p.y< -5.7)
    return vec3(.162,.221,.07)*(.74+.31*rough+.24*noise(p*2.7));
  return base;
}`;
