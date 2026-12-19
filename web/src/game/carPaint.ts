import { STREET_LAMP_LIGHTS } from '../engine/env.ts';

// Thin clear film over the broader painted base. Spread and attenuate
// a gloss peak as the bevel shrinks, using Three's screen normal change.
// Both lobes see the same lights, shadow maps and view as the car.
export const carPaint = /* glsl */ `
float coatGlint(vec3 ray,vec3 source,float width,float smear){
  float rough=width+smear;
  float fall=rough/(rough+max(0.,1.-dot(ray,source)));
  return fall*fall*width/rough;
}
vec3 coatResponse(vec3 base,vec3 world,vec3 n,vec3 ray,float NoV,float dirt,float variation,float sun){
  float grazing=1.-clamp(NoV,0.,1.);
  float F=.04+.96*grazing*grazing*grazing*grazing*grazing;
  float blur=min(.28,variation*variation*1.6);
  float skyline=ray.y+.065*sin(ray.x*27.)+.045*sin(ray.z*53.);
  vec3 ground=uGndCol*.33;
  vec3 broad=mix(ground,uSkyCol,smoothstep(-.21,.48,skyline));
  vec3 clear=mix(ground,uSkyCol,smoothstep(.075-blur,.145+blur,skyline));
  vec3 film=clear;
  float width=.003+.005*dirt;
  float face=max(0.,dot(n,uSunDir));
  if(face>0. && sun>0.){
    float glint=coatGlint(ray,uSunDir,width,blur);
    film+=uSunCol*(sun*smoothstep(0.,.16,face)*glint*18.);
  }
  for(int i=0;i<${STREET_LAMP_LIGHTS};i++){
    if(i>=uStreetLampCount)break;
    vec4 lamp=uStreetLampLights[i];
    vec3 v=lamp.xyz-world;
    float d2=dot(v,v);
    if(d2>=117. || v.y<=0. || dot(v,n)<=0.)continue;
    v*=inversesqrt(max(d2,.16));
    float cone=smoothstep(.05,.61,v.y)*(1.-smoothstep(40.,117.,d2));
    float intensity=lamp.w*cone*10./(4.+d2);
    float shape=coatGlint(ray,v,width+.002,blur);
    film+=vec3(1.,.63,.34)*(intensity*shape*26.);
    broad+=vec3(1.,.63,.34)*(intensity*coatGlint(ray,v,.046,blur)*1.95);
  }
  float coat=(.91-.28*dirt)*F;
  return (base+broad*.105)*(1.-coat)+film*coat;
}
`;
