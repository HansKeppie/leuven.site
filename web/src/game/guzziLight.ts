import type { MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { trattoriaPlan as plan } from '../../../shared/guzzi.ts';

export function guzziLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'Guzzi dining rooms';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vDining;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDining=position;');
    shader.fragmentShader =
      'varying vec3 vDining; uniform sampler2D uGrain; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vDining-vec3(0.,${plan.floor},0.);
      float grain=texture2D(uGrain, p.xz*1.72+p.y*.563).r;
      float shade=.56+.44*smoothstep(.03,.54,min(p.x+4.1,2.19-p.x));
      vec2 nearTable=vec2(20.),delta;
      ${plan.tables.map(([x, z]) => `delta=p.xz-vec2(${x},${z}); if(dot(delta,delta)<dot(nearTable,nearTable)) nearTable=delta;`).join('\n')}
      float spot=length(nearTable);
      float spread=max(length(dFdx(p.xz)),length(dFdy(p.xz)));
      if(abs(p.y)<.001){
        vec2 st=p.xz*2.35;
        vec2 joint=abs(fract(st)-.5);
        float seam=.49+.51*smoothstep(.0,.017,.5-max(joint.x,joint.y));
        vec3 tile=mix(vec3(.33,.281,.217),vec3(.558,.461,.349),texture2D(uGrain,(floor(st)+.5)*.381).r);
        diffuseColor.rgb=tile*mix(seam,1.,smoothstep(.004,.033,spread));
        vec2 seat=abs(vec2(nearTable.x,abs(nearTable.y)-.635));
        float chair=length(seat);
        shade*=.24+.76*smoothstep(.02,.117,length(seat-vec2(.213,.205)));
        float shadow=min(chair*1.6,spot);
        shade*=(.15+.85*smoothstep(.06,.98,shadow));
        shade*=.38+.62*smoothstep(.06,.68,length(vec2(p.z+${-plan.arch},max(0.,1.24-abs(p.x+${-plan.axis})))));
      }else shade*=.46+.54*smoothstep(.0,.45,p.y);
      float lamp=1.-smoothstep(.04,2.67,length(vec3(nearTable,p.y-2.21)));
      lamp*=.39+1.41*(1.-smoothstep(.04,.31+.53*abs(2.21-p.y),spot))*step(p.y,2.22);
      float mural=(1.-smoothstep(.04,.67,abs(p.x+4.081)))*(1.-smoothstep(.03,.42+.45*abs(2.96-p.y),abs(abs(p.z+3.795)-.835)));
      float garden=(1.-uDusk)*(1.-smoothstep(-.21,3.8,9.43+p.z));
      float day=(1.-uDusk)*(1.-smoothstep(.18,4.27,-p.z));
      if(p.z < -10.07) shade*=.34+1.12*texture2D(uGrain,p.xy*2.7).r;
      diffuseColor.rgb*=shade*(.875+.25*grain);
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.292,.24,.209)
        +lamp*vec3(1.,.693,.419)+mural*vec3(.998,.904,.813)
        +(day+garden)*vec3(.591,.663,.735));
      `,
      );
  };
}
