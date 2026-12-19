import { shopPoint } from '../../../shared/pepas.ts';
import { ShaderChunk, type MeshStandardMaterial } from 'three';

// Average max(0, N·L) over a narrow interval, wider in red than blue.
// The smoothed cosine integrates to .5 + w²/6 over [-1,1]. Normalise
// per channel before subtracting the diffuse response we already have.
export const skinWrap = /* glsl */ `
  vec3 skinWrap(float cosine) {
    const vec3 width=vec3(.39,.28,.22);
    vec3 reach=max(width-abs(cosine),vec3(0.));
    vec3 excess=width*width/3.;
    return (reach*reach/(4.*width)-max(0.,cosine)*excess)/(1.+excess);
  }
`;

// Keep the room lights in the same frame as the Pepas mesh. The two
// short ceiling tracks run along local x. Fade to zero at the glazing
// and the diagonal entrance so the pavement cannot pick up the lamps.
export const counterFloor = { value: -1e4 };
const corner = shopPoint(0, 0);
const counterLight = /* glsl */ `
  uniform float uCounterFloor;
  vec3 counterIrradiance(vec3 world,vec3 normal){
    vec3 p=vec3(${corner.z}-world.z,world.y-uCounterFloor,world.x-(${corner.x}));
    vec3 wall=abs(p-vec3(.973,1.35,-2.31))-vec3(2.17,1.35,2.31);
    float edge=max(max(wall.x,wall.y),max(wall.z,p.z-p.x-1.11));
    if(edge>=0.)return vec3(0.);
    vec3 n=vec3(-normal.z,normal.y,normal.x);
    vec3 light=vec3(0.);
    for(int i=0;i<2;i++){
      vec3 ray=vec3(clamp(p.x,.12,2.22),2.435,i==0?-1.19:-3.32)-p;
      float d2=max(dot(ray,ray),.01);
      float c=dot(n,ray)*inversesqrt(d2);
      light+=vec3(1.,.806,.596)*(max(0.,c)+skinWrap(c))/(1.+d2);
    }
    vec3 signRay=vec3(3.,1.66,-1.67)-p;
    float d2=max(dot(signRay,signRay),.01);
    float c=dot(n,signRay)*inversesqrt(d2);
    light+=vec3(.51,.053,.058)*(max(0.,c)+skinWrap(c))/(1.+d2);
    return light*(1.-smoothstep(-.48,0.,edge));
  }
`;

// Preserve the normal map, Fresnel term, shadowed light colour and specular.
// Only the portrait program uses a different diffuse lobe.
const portraitLight =
  skinWrap +
  counterLight +
  ShaderChunk.lights_physical_pars_fragment.replace(
    'reflectedLight.directDiffuse += irradiance * diffuseBRDF',
    `vec3 softened = irradiance + directLight.color * skinWrap( dot( geometryNormal, directLight.direction ) );
  reflectedLight.directDiffuse += softened * diffuseBRDF`,
  );

export function portraitDiffuse(shader: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) {
  shader.uniforms.uCounterFloor = counterFloor;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <lights_physical_pars_fragment>', portraitLight)
    .replace(
      'irradiance*=galleryFill',
      `
      // The broad skylight still reaches the cheek in a doorway.
      irradiance+=.87*uSkyCol*skinWrap(streetReceiver.y);
      irradiance+=counterIrradiance(vStreetWorld,streetReceiver);
      irradiance*=galleryFill`,
    );
}
