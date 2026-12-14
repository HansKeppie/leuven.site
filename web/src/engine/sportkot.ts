import { field, oval, sportkotFrame, training } from '../../../shared/sportkot.ts';

const { x, z, lane, lanes, halfWidth, shoulder, tip } = oval;
const { c, s, straight, end, turn } = sportkotFrame;

// Paint in metres on the existing terrain. The source ring is polygonal,
// so a lane stripe can cross the edge of a land-use triangle on the bends.
export const sportkotPaint = /* glsl */ `
const vec2 trackOrigin=vec2(${x},${z});
const float laneWidth=${lane}, trackWidth=${lane * lanes};
const float halfStraight=${straight}, bendRadius=${shoulder}, bendOffset=${shoulder - halfWidth};
vec3 trackCoordinates(vec2 world) {
  vec2 p=mat2(${c},-${s},${s},${c})*(world-trackOrigin);
  vec2 f=abs(p);
  float d=f.y-${halfWidth};
  if(f.x>halfStraight){
    d=f.x-${end}<f.y*${Math.tan(turn)}
      ? length(vec2(f.x-halfStraight,f.y+bendOffset))-bendRadius
      : length(f-vec2(${end},0.))-${tip};
  }
  return vec3(p.x,p.y-${halfWidth},d);
}
float trackLine(float d, float halfSize) {
  float pixel=max(.001,fwidth(d));
  return (1.-smoothstep(halfSize-.5*pixel,halfSize+.5*pixel,abs(d))) * min(1.,2.*halfSize/pixel);
}
float laneLines(float d){
  return trackLine(d-clamp(floor(d/laneWidth+.5),0.,${lanes}.0)*laneWidth,.026);
}
vec3 rubberTrack(vec3 track, vec2 world, float px){
  float u=track.x, v=track.y, d=track.z;
  float paint=laneLines(d);
  float kerb=trackLine(d,.055);
  float pigment=noise(world*.41)*.13+(noise(world*64.)-.5)*.42*(1.-smoothstep(.009,.058,px));
  float wear=smoothstep(.15,.55,abs(fract(d/laneWidth)-.5));
  vec3 rubber=vec3(.166,.025,.025)*(.85+pigment+.11*wear);
  // The straight through the bend has broken lines across the oval.
  if(abs(u)<63. && v>-.15 && v<trackWidth+.15){
    float dash=step(.45,fract((abs(u)-halfStraight)/1.8));
    float guide=mix(dash,1.,smoothstep(trackWidth-.1,trackWidth+.1,d));
    paint=max(paint,laneLines(v)*guide);
    float start=min(abs(u+59.),abs(u+49.));
    paint=max(paint,trackLine(min(start,abs(u-51.)),.03));
  }
  // Stagger the 400 m starts along the first arc. Each outer lane
  // measures 20 cm from its line, 10 cm closer than lane one.
  if(u>halfStraight-1. && v>-15. && d>=0. && d<=trackWidth){
    float i=clamp(floor(d/laneWidth),0.,${lanes - 1}.0);
    float r=i*laneWidth+(i==0.?.30:.20);
    float angle=6.2831853*(r-.30)/(bendRadius+r);
    float line=(u-halfStraight)*cos(angle)-(v+bendRadius)*sin(angle);
    paint=max(paint,trackLine(line,.03));
  }
  paint=max(paint,kerb);
  return mix(rubber,vec3(.87,.86,.81),paint*(1.-smoothstep(.8,2.4,px)));
}
float fieldBox(vec2 p, vec2 dimensions) {
  vec2 edge=abs(p)-dimensions;
  return trackLine(max(edge.x,edge.y),.056);
}
vec3 trainingField(vec3 track, vec2 world, float px){
  vec2 local=track.xy+vec2(0.,${halfWidth});
  vec2 p=local-vec2(${field.u},${field.v}), q=abs(p);
  vec2 bounds=vec2(${field.length / 2},${field.width / 2});
  float grain=(noise(world*48.)-.5)*(1.-smoothstep(.01,.08,px));
  float strip=step(.5,fract((p.x+bounds.x)/10.22));
  vec3 turf=vec3(.049,.135,.053)*(.87+strip*.065+.25*noise(world*.4)+.43*grain);
  vec3 white=vec3(.82,.85,.77);
  float fade=1.-smoothstep(.85,2.,px);
  if(all(lessThan(q,bounds+1.5))){
    float chalk=fieldBox(p,bounds);
    float gold=0.;
    if(all(lessThanEqual(q,bounds+.05))){
      float centre=length(p);
      vec2 goal=vec2(bounds.x-q.x,q.y);
      float spot=length(goal-vec2(11.,0.));
      chalk=max(chalk,fieldBox(goal,vec2(16.5,20.16)));
      chalk=max(chalk,fieldBox(goal,vec2(5.5,9.16)));
      if(goal.x>16.5) chalk=max(chalk,trackLine(spot-9.15,.053));
      chalk=max(chalk,trackLine(length(q-bounds)-1.,.05));
      chalk=max(chalk,max(trackLine(p.x,.056),trackLine(centre-9.15,.052)));
      chalk=max(chalk,1.-smoothstep(.10,.15+min(.18,px),min(centre,spot)));
      // Two transverse practice areas share the main field.
      vec2 halfPitch=vec2(q.x-bounds.x*.5,p.y);
      gold=fieldBox(halfPitch,vec2(19.8,28.));
      gold=max(gold,trackLine(length(halfPitch)-6.,.038));
      if(abs(halfPitch.x)<19.8) gold=max(gold,trackLine(halfPitch.y,.04));
    }
    return mix(mix(turf,vec3(.71,.49,.078),gold*fade),white,chalk*fade);
  }
  vec2 court=vec2(local.x-(local.x<0. ? ${training.centres[0]} : ${training.centres[1]}),local.y);
  vec2 halfSize=vec2(${training.width / 2},${training.length / 2});
  if(all(lessThan(abs(court),halfSize+1.))){
    float line=fieldBox(court,halfSize);
    if(all(lessThan(abs(court),halfSize))){
      float arc=length(vec2(max(0.,abs(court.x)-1.83),halfSize.y-abs(court.y)));
      line=max(line,max(trackLine(arc-5.,.04),trackLine(court.y,.046)));
    }
    return mix(turf*.78,white,line*fade);
  }
  if(local.x < -51. && abs(local.y)<20.)return vec3(.184,.026,.027)*(.9+.15*grain);
  return vec3(.167,.141,.129)*(.84+.19*noise(world*2.7)+grain*.37);
}
`;
