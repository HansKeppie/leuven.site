// The reflection of a low light lies on the line from the lamp to the
// viewer. Its position on that line depends on both heights above the
// road plane. The scanned surface relief breaks up the reflected strip.
export const wetPaving = /* glsl */ `
uniform int uWetLampCount;
uniform vec4 uWetLamps[4];
uniform vec4 uWetLines[4];
float pavingVariance(vec2 slope,float px) {
  // A pixel-wide box has variance 1/12 along each axis. Reflection
  // doubles angles, and we share the spread across two dimensions.
  vec2 dx=dFdx(slope),dy=dFdy(slope);
  return min(.023,(dot(dx,dx)+dot(dy,dy))/6.)*smoothstep(.002,.016,px);
}
vec3 wetHeadlights(vec3 world,vec3 normal,vec3 surface,float film,float grain,float spread) {
  vec3 sum = vec3(0.);
  float eyeHeight = dot(cameraPosition - world,normal);
  if(eyeHeight < .12) return vec3(0.);
  for (int i=0; i<4; i++) {
    if(i>=uWetLampCount) break;
    vec4 lamp = uWetLamps[i];
    vec4 line = uWetLines[i];
    vec2 delta = world.xz-lamp.xz;
    float along = dot(delta,line.xy);
    float across = dot(delta,vec2(-line.y,line.x));
    if(abs(across)>.68 || along<.12 || along>min(line.z,14.)) continue;
    float h = dot(lamp.xyz-world,normal);
    if(h<.08 || h>1.6) continue;
    float centre = line.z*h/(h+eyeHeight);
    float depth = (along-centre)/(.44+.58*centre);
    float width = (.103+.011*along)*(.74+.52*grain);
    // The white insert is narrower and lower than the stop lamp.
    // Keep a bright core inside the broader red reflection.
    if(line.w>0.) { width*=.58; depth*=1.53; }
    float broadened = sqrt(width*width+.18*spread);
    float lateral = (across+.24*dot((surface-normal).xz,vec2(-line.y,line.x)))/broadened;
    float falloff = exp(-1.5*depth*depth-1.6*lateral*lateral)*(width/broadened);
    float breakup = .19+1.07*smoothstep(.32,.68,grain+1.8*dot((surface-normal).xz,line.xy));
    vec3 tint = lamp.w < 0. ? vec3(1.,.026,.009) : vec3(1.,.945,.81);
    if(line.w>0.) {
      float cosine = clamp(eyeHeight / max(.12,length(cameraPosition-world)),0.,1.);
      float grazing = pow(1.-cosine,5.);
      tint = vec3(.86,.95,1.)*(.60+1.6*grazing);
    }
    sum += tint*abs(lamp.w)*falloff*breakup*smoothstep(.12,.6,along)*(1.-smoothstep(9.,14.,along));
  }
  return sum*film;
}
`;
