import type { MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { mokPlan } from '../../../shared/mok.ts';

// Local positions match the four pendants and the bent arms over the shelf.
export function mokLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'Mok counter';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vMok;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMok=position;');
    shader.fragmentShader =
      'varying vec3 vMok; uniform sampler2D uGrain; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vMok-vec3(0.,${mokPlan.floor},0.);
      float grain=texture2D(uGrain,p.xz*1.67+p.y*.41).r;
      float spread=max(length(dFdx(p.xz)),length(dFdy(p.xz)));
      float shade=.57+.43*smoothstep(.03,.61,min(2.11-abs(p.x),p.z+9.87));
      if(abs(p.y)<.001){
        // Small ivory and charcoal patterned tiles, with a warmer insert at the back.
        vec2 st=p.xz*5.;
        vec2 q=abs(fract(st)-.5);
        float radius=length(q-.25);
        float petals=abs(radius-.167);
        vec3 tile=mix(vec3(.103,.087,.073),vec3(.632,.533,.404),smoothstep(.021,.048,petals));
        tile*=.42+.58*smoothstep(.015,.039,.5-max(q.x,q.y));
        if(p.z < ${mokPlan.arch}) tile=mix(tile,vec3(.434,.198,.087),.53);
        diffuseColor.rgb=mix(tile,vec3(.409,.337,.252),smoothstep(.007,.065,spread));
        float counter=length(max(abs(p.xz-vec2(1.02,-4.435))-vec2(1.09,2.125),vec2(0.)));
        vec2 seat=p.xz-vec2(-.416,-.34);
        seat.x-=clamp(floor(seat.x/.628+.5),0.,3.)*.628;
        float stool=min(length(seat),min(distance(p.xz,vec2(.34,-6.93)),distance(p.xz,vec2(1.12,-6.93))));
        shade*=(.33+.67*smoothstep(.04,.44,stool))*(.36+.64*smoothstep(.0,.54,counter));
      }else {
        shade*=.47+.53*smoothstep(.0,.44,p.y);
        if(p.x>2.065) {
          float shelf=abs(p.y-1.865)+max(0.,abs(p.z+4.43)-2.046);
          shade*=.31+.69*smoothstep(.02,.4,shelf);
        }
      }
      float distanceToBulb=12.;
      ${mokPlan.lights.map((z, i) => `distanceToBulb=min(distanceToBulb,distance(p,vec3(${i === 3 ? '-.44' : '-.82'},2.126,${z}))); `).join('\n')}
      vec3 spot=p-vec3(1.758,2.352,-4.46);
      spot.z-=clamp(floor(spot.z/1.43+.5),-1.,1.)*1.43;
      float lamp=1.-smoothstep(.06,3.21,distanceToBulb);
      float localLight=(1.-smoothstep(.05,1.98,length(spot)))*smoothstep(.0,.44,spot.x+.53);
      float day=(1.-uDusk)*(1.-smoothstep(-.2,5.83,-p.z));
      float beam=1.-smoothstep(.05,.46+.32*abs(spot.y),length(spot.xz));
      localLight*=.45+1.5*beam*smoothstep(.0,.21,-spot.y);
      diffuseColor.rgb*=shade*(.904+.197*grain);
      vec3 group=p-vec3(1.462,1.306,-3.49);
      group.z=abs(group.z)-.176;
      float blue=1.-smoothstep(.0,.242,length(group));
      totalEmissiveRadiance+=vec3(.024,.274,.464)*blue;
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.298,.267,.235)
        +lamp*vec3(.893,.632,.449)+localLight*vec3(1.4,1.32,1.18)+day*vec3(.61,.701,.788));`,
      );
  };
}
