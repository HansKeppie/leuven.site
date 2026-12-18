import type { MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { valckPlan } from '../../../shared/valck.ts';

// Use the same coordinates as the chairs and the centre aisle in the bake.
// The smaller red tiles beyond the transom are set on the diagonal.
export function valckLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'De Valck hearth and chequered tiles';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vTable, vEye;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vTable=position; vEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);',
      );
    shader.fragmentShader =
      'varying vec3 vTable, vEye; uniform sampler2D uGrain; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vTable-vec3(0.,${valckPlan.floor},0.);
      p.x+=min(p.z,0.)*${valckPlan.skew};
      float hearth=p.z+${-valckPlan.hearth};
      float arch=p.z+${-valckPlan.arch};
      float row=p.z+${-valckPlan.tables[0]};
      float table=row+clamp(floor(.5-row/1.35),0.,3.)*1.35;
      float grain=texture2D(uGrain,vec2(p.x+p.z,p.z*.035+p.y)*vec2(.31,5.17)).r;
      float shade=.42+.58*smoothstep(-.1,.609,min(3.24-abs(p.x),p.z+12.29));
      float side=3.14-p.x;
      float glow=0.;
      vec2 tile=p.xz*2.844;
      if(arch<0.) tile=mat2(1.,-1.,1.,1.)*tile;
      vec2 fw=max(fwidth(tile),vec2(.0001));
      if(abs(p.y)<.003 && p.z<.001){
        vec2 edge=min(fract(tile),1.-fract(tile));
        vec2 solid=smoothstep(vec2(0.),fw,edge);
        float check=mod(floor(tile.x)+floor(tile.y),2.);
        check=mix(.5,check,solid.x*solid.y);
        vec3 dark=arch<0.?vec3(.237,.044,.032):vec3(.023,.017,.024);
        diffuseColor.rgb=mix(dark,vec3(.844,.778,.673),check)*(.778+.278*grain);
        float border=min(min(edge.x,edge.y),abs(arch)*.085);
        diffuseColor.rgb*=.54+.46*smoothstep(.0,.011,border);
        float seat=length(vec2(p.x-1.477,table))-.071;
        seat=min(seat,length(vec2(abs(p.x)-1.911,p.z+9.692))-.127);
        seat=min(seat,length(vec2(p.x+.593,p.z+.593))-.571);
        float top=length(vec2(p.x-2.22,table))-.271;
        float left=length(vec2(p.x+2.446,min(abs(p.z+1.61),min(abs(p.z+3.308),abs(p.z+7.535)))))-.377;
        float right=max(2.42-p.x,abs(p.z+5.24)-2.814);
        float fire=max(p.x+1.815,abs(hearth)-1.345);
        shade*=.105+.895*smoothstep(-.09,.612,min(min(top,seat),min(min(right,fire),left)));
        shade*=.18+.82*smoothstep(.02,.81,p.z+10.21);
        vec3 r=normalize(vTable-vEye);
        vec2 hit=p.xz+r.xz*2.481/max(.16,-r.y);
        glow=.565*(1.-smoothstep(.096,1.321,length(hit-vec2(0.,-4.739))));
      }else if(p.x< -3.251 || (p.x< -2.596 && abs(hearth)<1.132 && p.y>1.635)){
        vec2 st=vec2(p.x< -3.251?p.z:p.z*.65+p.x,p.y)*vec2(4.361,12.7);
        st.x+=mod(floor(st.y),2.)*.5;
        float tint=texture2D(uGrain,floor(st)*.073).r;
        vec2 f=abs(fract(st)-.5);
        diffuseColor.rgb=mix(vec3(.149,.056,.031)+tint*vec3(.504,.242,.112),vec3(.61,.487,.351),
          smoothstep(.83,1.,max(f.x*1.852,f.y*2.093)));
      }else if(p.x>2.491 && p.y<1.047 && p.y>.423 && arch>.036 && row<.831 && diffuseColor.b>diffuseColor.r){
        vec2 dotGrid=abs(fract(vec2(p.y+p.x*.72,p.z)*10.83)-.5);
        float star=1.-smoothstep(.078,.158,min(length(dotGrid),length(.5-dotGrid)));
        diffuseColor.rgb=mix(vec3(.023,.017,.031),vec3(.623,.449,.294),star);
      }else if(p.x>3.043 && p.x<3.099 && abs(p.z+5.472)<1.178 && abs(p.y-2.227)<.448 && diffuseColor.b>diffuseColor.r){
        vec3 wall=normalize(vec3(1.,0.,${valckPlan.skew}));
        vec3 ray=reflect(normalize(vTable-vEye),wall);
        vec2 opposite=vec2(hearth,p.y)+ray.zy*5.61/max(.16,-dot(ray,wall));
        float shelf=1.-smoothstep(.05,.134,abs(opposite.y-1.516));
        float opening=1.-smoothstep(.752,1.113,abs(opposite.x));
        vec2 brick=opposite*vec2(4.361,12.7);
        brick.x+=mod(floor(brick.y),2.)*.5;
        vec2 edge=abs(fract(brick)-.5);
        float mortar=smoothstep(.382,.491,max(edge.x,edge.y));
        vec3 wallTint=mix(vec3(.212,.096,.053),vec3(.441,.35,.226),mortar);
        float beam=1.-smoothstep(.052,.124,abs(mod(opposite.x+.278,.556)-.278));
        if(opposite.y>2.931)wallTint*=.215+.64*beam;
        if(opposite.y<1.486)wallTint=mix(wallTint,vec3(.079,.036,.021),opening);
        if(abs(opposite.y-2.32)<.473 && abs(opposite.x)<.38)wallTint=vec3(.636,.485,.32);
        diffuseColor.rgb=wallTint*(1.-.91*shelf*opening)+vec3(.059,.047,.044);
        vec2 fixture=vec2(hearth-.871,p.y-2.414)+ray.zy*3.06/max(.16,-dot(ray,wall));
        float crown=length(vec2(fixture.x,fixture.y*2.7));
        glow=2.723*(1.-smoothstep(.154,.796,crown));
        if(crown<.66) diffuseColor.rgb+=vec3(.495,.278,.102);
      }else if(diffuseColor.r>diffuseColor.g*1.27){
        diffuseColor.rgb*=diffuseColor.g>.362?.921+.15*grain:.682+.574*grain;
      }
      if(p.y>1.178 && p.y<1.19 && p.z< -10.094){
        vec2 q=vec2(p.x,p.z+10.525);
        float pot=min(length(q+vec2(.279,0.)),length(q-vec2(.129,0.)));
        shade*=.13+.87*smoothstep(.062,.194,min(pot,length(vec2(abs(q.x)-1.069,q.y+.055))+.047));
      }
      if(p.y>.77 && p.y<.806 && p.x>1.56 && p.x<2.78){
        float vase=length(vec2(p.x-2.163,table+.246));
        float plate=length(vec2(abs(p.x-2.163)-.291,table));
        shade*=.294+.706*smoothstep(.005,.086,min(vase-.024,plate-.066));
      }
      float front=1.-smoothstep(.0,8.514,-p.z);
      float lamp=1.-smoothstep(.04,3.825,length(vec3(p.x,p.y-2.41,p.z+4.739)));
      float back=1.-smoothstep(.042,2.597,length(vec2(p.z+10.267,p.y-2.11)));
      float wallLamp=1.-smoothstep(.0,1.511,length(vec3(side,p.y-2.193,abs(p.z+4.906)-2.124)));
      vec3 colour=(1.-uDusk)*vec3(.748,.847,.982)*front;
      colour+=vec3(1.,.616,.281)*(.229+1.544*wallLamp+1.044*lamp+1.639*back+glow);
      totalEmissiveRadiance+=diffuseColor.rgb*colour*shade;
      diffuseColor.rgb*=shade;
    `,
      );
  };
}
