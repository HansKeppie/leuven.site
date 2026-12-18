import type { MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { coffeePlan } from '../../../shared/madmum.ts';

// Use the same positions as the globe lights and tiled counter in madmum.py.
export function coffeeLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'Tiensestraat coffee';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vCafeLocal;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCafeLocal=position;');
    shader.fragmentShader =
      'varying vec3 vCafeLocal; uniform sampler2D uGrain; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vCafeLocal-vec3(0.,${coffeePlan.floor},0.);
      float side=${coffeePlan.halfWidth}-p.x-p.z*${coffeePlan.splay};
      vec2 bench=mat2(.3858,.9226,-.9226,.3858)*vec2(p.x-${coffeePlan.halfWidth},p.z);
      float noise=texture2D(uGrain,p.xz*1.4+p.y).r;
      float shade=.68+.32*smoothstep(.03,.46,min(p.x+${coffeePlan.halfWidth},min(p.z+${coffeePlan.depth},side)));
      if(abs(p.y)<.001){
        // Eight-pointed navy stars and red diamonds on warm cream tiles.
        vec2 st=p.xz*3.75;
        vec2 q=abs(fract(st)-.5);
        float petal=max(max(q.x,q.y),.7071*(q.x+q.y));
        vec3 tile=mix(vec3(.673,.549,.38),vec3(.033,.115,.144),1.-smoothstep(.277,.298,petal));
        tile=mix(tile,vec3(.538,.194,.075),1.-smoothstep(.157,.173,q.x+q.y));
        tile*=.42+.58*smoothstep(0.,.019,.5-max(q.x,q.y));
        float bar=smoothstep(.0,.45,p.z-(${coffeePlan.counter}));

        vec2 base=bench-vec2(1.622, -1.106);
        base.x-=clamp(floor(.5+base.x/1.101),0.,2.)*1.101;
        float contact=length(base);
        contact=min(contact,length(p.xz-vec2(-2.119,p.z< -4.245?-5.26:-3.23)));
        shade*=.47+.53*smoothstep(.21,.473,contact);
        float seat=smoothstep(.06,.68,p.x+2.6);
        float drum=smoothstep(.55,1.34,distance(p.xz,vec2(-2.341,-1.274)));
        shade*=(.33+.67*min(bar,min(seat,drum)))*(.3+.7*smoothstep(.79,1.72,side));
        diffuseColor.rgb=tile*(.56+.73*noise);
      }else if(p.z>-6. && p.y>${coffeePlan.worktop + coffeePlan.bowl} && p.y<${coffeePlan.worktop + 0.17}){
        // The thick lip shades the inside wall of the cup.
        float inset=${coffeePlan.worktop + 0.17}-p.y;
        vec2 cup=p.xz-vec2(${coffeePlan.machine + coffeePlan.group},${coffeePlan.counter - coffeePlan.tray});
        if(length(cup)<.045-inset*${coffeePlan.slope})
          shade*=mix(1.,.26,smoothstep(.0,.038,inset)*(1.+cup.y*4.));
      }else if(p.z < -6.67){
        vec2 b=p.xy*vec2(4.32,12.08);
        b.x+=mod(floor(b.y),2.)*.5;
        float value=texture2D(uGrain,floor(b)*.056).r;
        vec2 f=abs(fract(b)-.5);
        float joint=smoothstep(.415,.492,max(f.x,f.y)+noise*.04);
        diffuseColor.rgb=mix(vec3(.53,.19,.084)*(.41+.97*value),vec3(.475,.327,.278),joint)*(.4+noise);
      }else diffuseColor.rgb*=.78+.42*noise;
      vec3 lit=p-vec3(.12,2.356,${coffeePlan.counter}-.236);
      lit.x-=clamp(floor(lit.x/1.673+.5),0.,3.)*1.673;
      vec3 nook=p-vec3(-2.119,2.102,p.z< -4.245?-5.26:-3.23);
      vec3 globe=vec3(bench.x-1.622,p.y-2.059,bench.y+1.106);
      globe.x-=clamp(floor(.5+globe.x/1.101),0.,2.)*1.101;
      float lamp=1.-smoothstep(.14,2.68,min(min(length(lit),length(nook)),length(globe)*1.13));
      float sunlight=(1.-uDusk)*(1.-smoothstep(.14,4.81,min(-p.z,side)));
      shade*=mix(.48+.52*smoothstep(.0,.75,p.y),1.,1.-smoothstep(.01,.06,abs(p.y)));
      totalEmissiveRadiance+=diffuseColor.rgb*shade*(vec3(.229,.185,.146)
        +lamp*vec3(1.,.714,.413)*1.46+sunlight*vec3(.619,.677,.743));
      diffuseColor.rgb*=shade;
      `,
      );
  };
}
