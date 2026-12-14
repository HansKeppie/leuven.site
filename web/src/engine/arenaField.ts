import { cages, jump, shotRings, vault } from '../../../shared/arenaField.ts';

// The alpha channel selects the original terrain and seasonal grass where
// there is no event surface. All lines are on the ground, even on the slope.
export const fieldPaint = /* glsl */ `
vec4 eventGround(vec3 p,vec2 world,float px) {
  float grain=(noise(world*48.)-.5)*(1.-smoothstep(.01,.08,px));
  float patches=noise(world*.61);
  vec3 sand=vec3(.46,.31,.149)*(.87+.22*patches+.66*grain);
  vec3 clay=vec3(.165,.042,.034)*(.91+.14*patches+.45*grain);
  vec3 border=vec3(.08,.071,.052);
  vec3 white=vec3(.83,.79,.69);
  float fade=1.-smoothstep(.72,2.,px);
  float u=p.x, v=p.y;
  // Paired sand pits at the ends of the east runway.
  float along=min(abs(u-(${jump.start})),abs(u-${jump.end}));
  float across=abs(v-(${jump.v}));
  float pit=max(along-${jump.length / 2},across-${jump.width / 2});
  if(pit<.15)return vec4(mix(sand,border,smoothstep(-.05,.05,pit)),1.);
  if(u>${jump.start} && u<${jump.end} && across<1.53){
    float paint=max(trackLine(across-.673,.022),trackLine(across-1.397,.022));
    float takeoff=min(abs(u+27.6),abs(u-23.2));
    if(across<1.32)paint=max(paint,trackLine(takeoff,.108));
    return vec4(mix(clay,white,paint*fade),1.);
  }
  // Pole vault and the two ends of the track.
  float vault=abs(v-${vault.v});
  if(abs(u)<${vault.half} && vault<.92){
    return vec4(mix(clay,white,trackLine(vault-.68,.025)*fade),1.);
  }
  if(u>41.65){
    float guide=abs(v+1.65)-2.;
    float paint=trackLine(guide,.027);
    if(abs(v+1.65)<2.)paint=max(paint,trackLine(u-43.4,.03));
    return vec4(mix(clay,white,paint*fade),1.);
  }
  if((u< -arenaFinish && p.z> -4.13) || (u< -55.8 && v> -6.8 && v< -2.2))return vec4(clay,1.);
  // Two circles opening onto the sector fans, and the rings inside the cages.
  const vec2 centres[2]=vec2[2](${shotRings.map((p) => 'vec2(' + p.u + ',' + p.v + ')').join(',')});
  const vec2 axes[2]=vec2[2](${shotRings.map((p) => 'vec2(' + Math.cos(p.dir) + ',' + Math.sin(p.dir) + ')').join(',')});
  const vec2 nets[2]=vec2[2](${cages.map((p) => 'vec2(' + p.u + ',' + p.v + ')').join(',')});
  for(int i=0;i<2;i++){
    vec2 delta=p.xy-centres[i];
    float r=length(delta), ring=length(p.xy-nets[i]);
    if(r<1.6 || ring<1.46){
      float line=trackLine(r<1.6?r-1.068:ring-1.25,.04);
      return vec4(mix(vec3(.32,.33,.31)*(.86+.2*patches+.31*grain),white,line*fade),1.);
    }
    float d=max(r-26.2,r*.9538-dot(delta,axes[i]));
    if(d<.045)return vec4(mix(sand*.77,border,smoothstep(-.04,.0,d)),1.);
  }
  return vec4(0.);
}
`;
