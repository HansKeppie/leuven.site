import { oval, sportkotFrame } from '../../../shared/sportkot.ts';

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
`;
