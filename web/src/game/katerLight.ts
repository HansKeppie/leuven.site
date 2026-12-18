import type { MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { katerPlan } from '../../../shared/kater.ts';

// Window light falls off before the bandstand. The low green shades
// under the gallery and the chandelier above it stay lit at dusk.
export function katerLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'Kater gallery';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vTimber;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTimber=position;');
    shader.fragmentShader =
      'varying vec3 vTimber; uniform sampler2D uGrain; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vTimber-vec3(0.,${katerPlan.floor},0.);
      float counter=p.z+${-katerPlan.counter};
      float shade=.68+.32*smoothstep(-.04,.832,min(4.744-abs(p.x),p.z+10.917));
      float seed=texture2D(uGrain,vec2(p.x+p.z,p.y+p.z*.041)*vec2(.37,3.98)).r;
      float lamp=0.;
      float row=clamp(floor((-p.z+.04)/2.861),.0,2.);
      float pool=1.-smoothstep(.0,3.439,length(vec3(p.x,p.y*.627-2.117,p.z+1.382+row*2.861)));
      float bar=1.-smoothstep(.0,3.192,length(vec3(max(.0,abs(p.x+2.882)-.726),p.y-2.36,counter+.11)));
      float stage=1.-smoothstep(.0,3.126,length(p-vec3(2.914,1.976,-8.631)));
      float gallery=1.-smoothstep(.0,4.073,length(p-vec3(.0,4.361,-8.762)));
      float left=step(p.x,.0);
      float seat=clamp(floor((-p.z-1.817)/2.221+.5),.0,2.);
      vec2 t=p.xz-mix(vec2(3.393,-1.817-seat*2.221),vec2(-2.912,-1.641),left);
      lamp=1.-smoothstep(.0,1.311,length(vec3(t-vec2(.187,.0),p.y-.946)));
      if(p.y<.003){
        vec2 uv=p.xz*vec2(6.7,.697);
        uv.y+=mod(floor(uv.x),3.)*.331;
        vec2 edge=min(fract(uv),1.-fract(uv));
        shade*=.64+.36*smoothstep(.0,.017,min(edge.x,edge.y*8.));
        float n=clamp(floor((-p.z-2.814)/2.847+.5),.0,2.);
        float post=length(max(abs(vec2(abs(p.x)-1.322,p.z+2.814+2.847*n))-.105,.0));
        float stand=length(max(abs(p.xz-vec2(2.94,-9.097))-vec2(1.769,1.473),.0));
        float foot=length(vec2(t.x,abs(t.y)-.694));
        float tables=min(length(t)-.157,foot-.1);
        float bench=length(max(abs(vec2(p.x+2.862,counter+.178))-vec2(1.811,.374),.0));
        float i=clamp(floor((p.x+3.883)/.707+.5),.0,3.);
        float stool=length(vec2(p.x+3.883-i*.707,counter-.669));
        shade*=.29+.71*smoothstep(.0,.606,min(min(post,stand),min(tables,min(bench,stool))));
        shade*=.78+.391*texture2D(uGrain,p.xz*vec2(.87,.098)).r;
      }else if(p.y<1.173||abs(abs(p.x)-1.322)<.12||p.y>3.){
        shade*=.81+.35*seed;
      }
      if(abs(p.y-.784)<.003)shade*=.411+.589*smoothstep(.034,.12,length(vec2(t.x,abs(t.y)-.224)));
      if (p.z< -7.52 && p.x< -1.117 && p.x> -4.691) {
        float shelf=mod(p.y-.951,.382);
        shade*=.52+.48*smoothstep(.0,.137,shelf);
      }
      if (abs(p.y-1.1525)<.004 && abs(counter)<.618){
        float tap=-3.883+.707*clamp(floor((p.x+3.883)/.707+.5),.0,3.);
        vec2 q=vec2(p.x-tap,counter);
        float contact=min(length(q-vec2(.187,.031)),length(q+vec2(.0,.128)));
        shade*=.301+.699*smoothstep(.025,.121,contact);
      }
      float sky=(1.-uDusk)*(1.-smoothstep(.0,6.971,-p.z));
      vec3 light=vec3(.679,.789,1.)*sky+vec3(1.,.657,.369)*(.201+.535*pool+1.121*bar+1.082*gallery+1.193*lamp);
      light+=vec3(.58,.68,1.763)*stage+vec3(.114,.242,.663)*smoothstep(9.114,10.821,-p.z);
      diffuseColor.rgb*=shade*.812;
      totalEmissiveRadiance+=diffuseColor.rgb*light;
    `,
      );
  };
}
