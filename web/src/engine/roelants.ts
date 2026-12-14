import { arena, arenaFrame, arenaStarts } from '../../../shared/roelants.ts';

const { x, z, radius, lane, lanes, homeLanes, homeStart, homeEnd, strip } = arena;
const { c, s, straight } = arenaFrame;
const starts = arenaStarts.map(({ angle }) => `vec2(${Math.cos(angle).toFixed(8)},${(-Math.sin(angle)).toFixed(8)})`);

// Work in metres on the existing terrain so both ground layers use identical
// line positions, including where the straight overlaps the start of a bend.
export const arenaPaint = /* glsl */ `
const vec2 arenaOrigin=vec2(${x},${z});
const float arenaLane=${lane}, arenaWidth=${lanes * lane}, arenaRadius=${radius};
const float arenaFinish=${straight};
vec3 arenaCoordinates(vec2 world) {
  vec2 p=mat2(${c},${-s},${s},${c})*(world-arenaOrigin);
  float d=length(vec2(max(0.,abs(p.x)-arenaFinish),p.y))-arenaRadius;
  return vec3(p,d);
}
bool homeStraight(vec2 p) {
  return p.x>${homeStart} && p.x<${homeEnd.toFixed(2)} && p.y>arenaRadius-.2 && p.y<arenaRadius+${homeLanes * lane}+.2;
}
bool warmingUp(vec2 p) {
  return p.x>${strip.start.toFixed(2)} && p.x<${strip.end} && p.y>${strip.base}-.2 && p.y<${strip.base + strip.lanes * lane}+.2;
}
float arenaLines(float d,float lanes) {
  return trackLine(d-arenaLane*clamp(floor(d/arenaLane+.5),0.,lanes),.026);
}
// Stencilled lane numbers. Horizontal strokes are bits 0–2, then the
// upper and lower halves of the left and right uprights.
float laneDigit(vec2 p,int digit) {
  const int strokes[10]=int[10](125,96,55,103,106,79,95,97,127,111);
  int mask=strokes[clamp(digit,0,9)];
  float d=2.;
  if((mask&1)!=0)d=min(d,length(vec2(max(0.,abs(p.x)-.185),p.y-.37)));
  if((mask&2)!=0)d=min(d,length(vec2(max(0.,abs(p.x)-.185),p.y)));
  if((mask&4)!=0)d=min(d,length(vec2(max(0.,abs(p.x)-.185),p.y+.37)));
  int vertical=p.y>0.?8:16;
  if((mask&vertical)!=0)d=min(d,length(vec2(p.x+.185,max(0.,abs(p.y)-.37))));
  if((mask&(vertical*4))!=0)d=min(d,length(vec2(p.x-.185,max(0.,abs(p.y)-.37))));
  return trackLine(d,.061);
}
vec3 arenaRubber(vec3 p,vec2 world,float px) {
  bool strip=warmingUp(p.xy);
  float d=strip?p.y-(${strip.base}):p.z;
  float chalk=arenaLines(d,${lanes}.);
  float blue=0.;
  float wear=smoothstep(.15,.55,abs(fract(d/arenaLane)-.5));
  if(strip) {
    chalk=max(chalk,trackLine(abs(p.x+5.)-50.,.032));
  } else {
    chalk=max(chalk,trackLine(d,.064));
    if(homeStraight(p.xy)){
      float across=p.y-arenaRadius;
      float guide=abs(p.x)<arenaFinish?1.:mix(step(.52,fract((abs(p.x)-arenaFinish)/1.8)),1.,smoothstep(arenaWidth-.1,arenaWidth+.1,d));
      chalk=max(chalk,arenaLines(across,${homeLanes}.)*guide);
      float u=p.x-arenaFinish;
      float transverse=min(abs(u),min(abs(u+110.),abs(u+100.)));
      chalk=max(chalk,trackLine(transverse,.033));
      // Short hurdle ticks and blue exchange marks inside the lane.
      float v=fract(across/arenaLane)*arenaLane;
      if(u<0. && u> -100. && v<.24) {
        float tick=mod(u+87.+4.25,8.5)-4.25;
        chalk=max(chalk,trackLine(tick,.028));
        if(v>.08)blue=trackLine(u+20.-v*.65,.05);
      }
      if(abs(u+.88)<.64 && across>=0. && across<${homeLanes * lane} && px<.6){
        int n=int(floor(across/arenaLane))+1;
        vec2 q=vec2(v-.5*arenaLane,u+.88);
        if(n==1)q.x+=.185;
        float number=n==10?max(laneDigit(q+vec2(.51,0.),1),laneDigit(q-vec2(.124,0.),0)):laneDigit(q,n);
        chalk=max(chalk,number*.89*(1.-smoothstep(.15,.6,px)));
      }
    }
    if(p.x>arenaFinish && p.y>0. && d>=0. && d<arenaWidth) {
      const vec2 starts[${lanes}]=vec2[${lanes}](${starts.join(',')});
      vec2 normal=starts[clamp(int(d/arenaLane),0,${lanes - 1})];
      float line=dot(vec2(p.x-arenaFinish,p.y),normal);
      chalk=max(chalk,trackLine(line,.03));
    }
  }
  float grain=(noise(world*65.)-.5)*(1.-smoothstep(.01,.058,px));
  vec3 colour=vec3(.164,.028,.026)*(.81+.09*wear+.17*noise(world*.38)+.48*grain);
  float fade=1.-smoothstep(.85,2.,px);
  return mix(mix(colour,vec3(.03,.16,.34),blue*fade),vec3(.83,.79,.69),chalk*fade);
}
`;
