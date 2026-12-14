import { hart, schoolCourts, shelter } from '../../../shared/heiligHart.ts';

const { x, z, yaw, straight, radius, lane, lanes } = hart;
const c = Math.cos(yaw),
  s = Math.sin(yaw);
const edge = radius + lane * lanes;
const sprint = edge - lane * 8;

// Three through lanes share the south straight with five shorter
// sprint lanes. Keep their edges coincident through the tangent point.
export const hartPaint = /* glsl */ `
vec3 coveredCourt(vec2 q,float grain,float px) {
  vec2 p=abs(q);
  vec3 blue=vec3(.014,.064,.276)*grain;
  if(p.x>24.9 || p.y>13.7) return vec3(.34,.328,.295)*grain;
  if(p.x>22. || p.y>12.) blue*=.49;
  float white=fieldBox(q,vec2(20.,10.));
  if(p.y<10.) white=max(white,trackLine(p.x,.032));
  white=max(white,trackLine(length(q)-3.,.029));
  vec2 court=vec2(p.x-10.,q.y);
  float red=fieldBox(court,vec2(7.5,12.));
  if(abs(court.x)<7.5) red=max(red,trackLine(p.y,.031));
  red=max(red,trackLine(length(court)-1.8,.032));
  red=max(red,fieldBox(vec2(court.x,p.y-9.17),vec2(2.45,2.83)));
  float yellow=fieldBox(court,vec2(4.5,9.));
  if(abs(court.x)<4.5) yellow=max(yellow,trackLine(p.y-3.,.026));
  float fade=1.-smoothstep(.42,1.2,px);
  blue=mix(blue,vec3(.72,.104,.045),red*fade);
  blue=mix(blue,vec3(.89,.82,.16),yellow*fade);
  return mix(blue,vec3(.84,.86,.84),white*fade);
}
vec3 hartGround(vec2 world,vec3 base,float rough,float px){
  vec2 p=mat2(${c},${-s},${s},${c})*(world-vec2(${x},${z}));
  if(p.x< -97.3){
    vec2 padel=p-vec2(${schoolCourts[0].u},p.y< -5.5?${schoolCourts[0].v}:p.y<6.4?${schoolCourts[1].v}:${schoolCourts[2].v});
    if(abs(padel.x)<10. && abs(padel.y)<5.)return irisSurface(padel,true,rough,px);
    return base;
  }
  float along=max(0.,abs(p.x)-${straight});
  float r=length(vec2(along,p.y));
  float d=r-${radius};
  float across=p.y-${sprint.toFixed(2)};
  bool home=p.x<8.5 && p.x> -94.5 && across>-.1 && p.y<${edge}+.1;
  bool apron=p.x< -${straight} && abs(p.y)<${edge}+.34;
  if(!apron && r>${edge}+.35)return base;
  float grain=.8+.24*rough+.15*noise(p*.67)+.44*(noise(p*44.)-.5)*(1.-smoothstep(.015,.083,px));
  if(p.x>22.5 && d<-.09) {
    if(p.x<76.1 && p.y<15.2) return coveredCourt(p-vec2(${shelter.u},${shelter.v}),grain,px);
    return vec3(.383,.363,.331)*grain;
  }
  if(d<-.08 && p.x<6.2 && across<-.08)
    return vec3(.094,.159,.041)*grain*(.93+.14*noise(p*2.7));
  // Green landing pit cover at the end of the pair of approach strips.
  vec2 cover=abs(p-vec2(14.,10.1))-vec2(5.14,5.04);
  if(max(cover.x,cover.y)<0.)
    return mix(vec3(.011,.103,.071)*grain,vec3(.024,.068,.043),smoothstep(-.17,-.09,max(cover.x,cover.y)));
  float chalk=arenaLines(d,${lanes}.);
  if(home){
    float guide=p.x< -${straight}?step(.47,fract((p.x+92.)/1.94)):1.;
    chalk=max(chalk,arenaLines(across,8.)*guide);
    float u=p.x-5.3;
    chalk=max(chalk,trackLine(min(abs(u),min(abs(u+80.),abs(u+90.))),.033));
    if(abs(u+.96)<.62 && across>=0. && across<9.76 && px<.52) {
      int n=1+int(across/arenaLane);
      vec2 q=vec2(mod(across,arenaLane)-.61,u+.96);
      if(n==1)q.x+=.185;
      chalk=max(chalk,laneDigit(q,n)*(1.-smoothstep(.12,.48,px)));
    }
  }
  if(p.x>6.2 && p.x<21. && p.y> -15.45 && p.y<5.08){
    float a=abs(p.x-16.61);
    chalk=max(chalk,trackLine(min(a,abs(a-1.22)),.028));
    if(a<1.22)chalk=max(chalk,trackLine(p.y-3.54,.103));
  }
  if(p.x< -96.92 || (r>${edge}+.14 && !apron))return vec3(.453,.434,.395)*grain;
  vec3 rubber=vec3(.209,.037,.034)*grain;
  return mix(rubber,vec3(.914,.872,.791),chalk*(1.-smoothstep(.78,1.7,px)));
}`;
