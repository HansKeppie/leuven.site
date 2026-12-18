import type { MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { otomatPlan } from '../../../shared/otomat.ts';

// The polished floor, wall lamps and highlights on the overhead tap
// lines share the dining room's draw. Work in the skewed shop frame.
export function otomatLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'Otomat pipes and floor';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vHall;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHall=position;');
    shader.fragmentShader =
      'varying vec3 vHall; uniform sampler2D uGrain; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vHall-vec3(0.,${otomatPlan.floor},0.);
      p.x+=p.z*${otomatPlan.skew};
      float side=abs(p.x);
      float shade=.42+.58*smoothstep(.04,.64,4.35-side);
      float pass=p.z+${-otomatPlan.counter};
      float table=p.z+${-otomatPlan.table};
      float plaster=texture2D(uGrain,p.xz*.48+p.y).r;
      float stool=p.z+2.96;
      stool+=.84*clamp(floor(.5-stool/.84),0.,5.);
      vec3 reflection=vec3(0.);
      float board=p.x*5.2;
      vec2 seam=vec2(board,p.z*.489+fract(floor(board)*.379));
      vec2 px=fwidth(seam);
      if(abs(p.y)<.003) {
        if(p.z< -8.) {
          vec2 uv=abs(fract(seam)-.5);
          float gap=max(smoothstep(.475,.499,uv.x),smoothstep(.492,.5,uv.y));
          float grain=texture2D(uGrain,vec2(p.x*3.47,p.z*.21)).r;
          float tint=texture2D(uGrain,floor(seam)*.035).g;
          diffuseColor.rgb=vec3(.409,.254,.156)*(.35+grain*.64+tint*.51);
          diffuseColor.rgb*=1.-.49*gap*(1.-smoothstep(.02,.23,px.x));
          shade*=.24+.76*smoothstep(.02,.81,3.18-side);
        } else {
          diffuseColor.rgb=vec3(.259,.224,.19)*(.71+.53*plaster);
          float foot=length(vec2(side-1.036,stool));
          shade*=.24+.76*smoothstep(.065,.427,foot);
          shade*=.29+.71*smoothstep(.03,.833,max(side-.77,abs(table)-2.34));
          shade*=.24+.76*smoothstep(.05,.69,3.44-side);
          float window=pow(max(0.,dot(normal,normalize(vViewPosition))),.42);
          reflection=vec3(.18,.212,.244)*(1.-window)*(1.-uDusk);
        }
        shade*=.25+.75*smoothstep(.0,.633,pass);
      }else if(side>4.243 && p.z> -7.993 && p.y<2.974){
        vec2 st=vec2(p.z*4.481,p.y*12.3);
        st.x+=mod(floor(st.y),2.)*.5;
        float tint=texture2D(uGrain,floor(st)*.075).r;
        vec2 f=abs(fract(st)-.5);
        float mortar=smoothstep(.828,.99,max(f.x*1.873,f.y*2.045));
        diffuseColor.rgb=mix(vec3(.171,.068,.038)+tint*vec3(.498,.255,.142),vec3(.453,.372,.289),mortar)*(.68+.57*plaster);
      }else if(p.y>1.732 && p.z> -7.15 && p.z< -5.79 && p.x<.375 && diffuseColor.r>.23){
        // Narrow strips of window light move with the eye on each bend.
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        float strip=pow(max(0.,1.-abs(ray.y-.215)),14.);
        reflection+=vec3(1.,.934,.847)*(strip+.49*pow(max(0.,1.-abs(ray.y+.54)),21.))*(.88+.53*ray.x);
      }else if(diffuseColor.r>diffuseColor.g*1.3){
        diffuseColor.rgb*=.71+.48*texture2D(uGrain,vec2(p.x*2.23+p.y,p.z*.213)).r;
      }
      float spot=1.-smoothstep(.07,1.66,length(vec3(side-3.956,p.y-2.016,mod(p.z+2.82,2.52)-1.26)));
      float pend=1.-smoothstep(.043,1.811,length(vec3(side-1.433,p.y-2.143,mod(p.z+9.92,1.92)-.96)));
      float bar=1.-smoothstep(.03,2.12,length(vec2(p.y-1.671,pass+.249)));
      float line=1.-smoothstep(.06,1.83,length(vec2(side,p.y-1.561)));
      float daylight=1.-smoothstep(.262,7.648,-p.z);
      vec3 pool=vec3(1.,.616,.342)*(.256+1.79*spot+.933*bar);
      pool+=vec3(.93,.68,.458)*(p.z< -8.?1.1*pend:.713*line);
      pool+=vec3(.864,.903,.921)*daylight*(1.-.874*uDusk);
      totalEmissiveRadiance+=(diffuseColor.rgb*pool+reflection)*shade;
      diffuseColor.rgb*=shade;
    `,
      );
  };
}
