import { roofRain } from './zarzaRain.ts';
import type { MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { zarzaPlan } from '../../../shared/zarza.ts';

// The room is two floors linked by a pair of steps. Keep the wash of
// daylight from the roof between the oak beams and out of the piano bar.
export function zarzaLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'Zarza roof lantern';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uPaneTime = U.uPaneTime;
    shader.uniforms.uPaneRain = U.uShower;
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vTable, vEye;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vTable=position; vEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);',
      );
    shader.fragmentShader =
      roofRain +
      'varying vec3 vTable, vEye; uniform sampler2D uGrain; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vTable-vec3(0.,${zarzaPlan.floor},0.);
      float back=1.-smoothstep(-10.14,-9.21,p.z);
      float y=p.y-back*${2 * zarzaPlan.rise};
      float side=abs(p.x);
      float daylight=1.-uDusk;
      float panePixel=max(fwidth(p.x)*1.356,fwidth(p.z));
      float shade=.43+.57*smoothstep(-.05,.64,min(2.69-side,p.z+18.47));
      float seed=texture2D(uGrain,vec2(p.x*3.47+p.y,p.z*.176)).r;
      float row=p.z+${-zarzaPlan.rounds[0]};
      float centre=row+clamp(floor(.5-row/2.3),0.,2.)*2.3;
      float booth=p.z+${-zarzaPlan.tables[0]};
      float seat=booth+clamp(floor(.5-booth/1.94),0.,3.)*1.94;
      float spot=mix(length(vec2(p.x-1.669,seat+.333)),length(vec2(side-1.605,centre-.092)),back);
      float overhead=1.-smoothstep(.76,1.58,abs(p.x-.135*(3.-y)));
      float beam=abs(fract((p.z+9.643-.17*(3.28-y))/.55+.5)-.5);
      float blur=clamp(.05+.055*(3.-y),.02,.217);
      float light=overhead*back*(.42+.58*smoothstep(.103-blur,.103+blur,beam));
      if(abs(y)<.004) {
        vec2 st=p.xz*mix(vec2(5.47,.65),vec2(1.69),back);
        st.y+=floor(st.x)*.5*(1.-back);
        vec2 f=abs(fract(st)-.5);
        float edge=smoothstep(.478,.5,max(f.x,f.y));
        diffuseColor.rgb*=(.73+.43*seed)*(1.-edge*.35);
        shade*=.13+.87*smoothstep(.241,.798,spot);
        if(back<.1)shade*=.3+.7*smoothstep(.06,.61,max(p.x+.98,abs(p.z+6.68)-1.81));
      }else if(back>.9 && p.x>2.69 && y<2.971){
        vec2 brick=p.zy*vec2(4.3,12.);
        brick.x+=.5*mod(floor(brick.y),2.);
        vec2 uv=abs(fract(brick)-.5);
        diffuseColor.rgb*=.89+.15*seed-.22*smoothstep(.416,.487,max(uv.x,uv.y));
      }else if(back>.9 && p.x< -2.69){
        vec2 q=abs(fract(p.zy*vec2(3.9,2.4))-.5);
        diffuseColor.rgb*=.81+.24*smoothstep(.019,.053,abs(q.x+q.y-.51));
      }else if(p.x>2.597 && p.x<2.693 && p.y>1.209 && p.y<1.835 && back<.1){
        // A narrow strip above the leather bench reflects the bar opposite.
        vec3 ray=normalize(vTable-vEye);
        vec2 bar=p.zy+ray.zy*(p.x+1.981)/max(.1,ray.x);
        float shelf=smoothstep(-8.66,-8.44,bar.x)*(1.-smoothstep(-4.96,-4.76,bar.x));
        float rowLight=1.-smoothstep(.034,.32,abs(bar.y-1.93));
        diffuseColor.rgb=mix(vec3(.067,.041,.039),vec3(.69,.418,.216),shelf*(.37+.63*rowLight));
      }
      float strip=1.-smoothstep(.018,.888,length(vec2(side-2.67,y-mix(3.068,2.94,back))));
      float candle=1.-smoothstep(.03,.73,length(vec2(spot,y-.943)));
      float barLight=1.-smoothstep(.09,1.44,length(vec2(p.x+1.954,y-1.894))+max(0.,abs(p.z+6.68)-1.81));
      float front=1.-smoothstep(.0,6.26,-p.z);
      vec3 sun=vec3(.828,.888,.996)*daylight*(front+.36*back+1.57*light);
      vec3 gold=vec3(1.,.714,.482)*(.312+1.125*barLight+2.62*strip+1.933*candle);
      if(back>.9 && p.y>3.417 && diffuseColor.b>diffuseColor.r*1.19){
        float cloud=texture2D(uGrain,p.xz*.19).r;
        sun=vec3(.817,.966,1.09)*daylight*(1.34+.91*cloud);
        gold=vec3(.036,.073,.192);
        sun*=1.-.145*uPaneRain;
        if(uPaneRain>.01 && panePixel<.025){
          vec2 pane=vec2(side*1.356,(-p.z-9.643)/.55+step(.0,p.x)*19.);
          vec2 water=onGlass(pane,panePixel);
          sun*=1.-.54*water.x;
          gold+=vec3(.62,.85,1.)*water.y*(.31+.78*daylight);
          diffuseColor.rgb*=1.-.29*water.x;
        }
      }else if(p.z< -18.49){
        // A soft broken canopy on the pale wall behind the real branches.
        float leaves=texture2D(uGrain,p.xy*.295+p.z*.038).r+.36*texture2D(uGrain,p.xy*1.39).r;
        float gaps=smoothstep(.512,.834,leaves);
        sun=vec3(1.34,1.52,1.58)*daylight*(.34+.85*gaps);
        gold=vec3(.39,.205,.122)*(.28+.55*gaps);
        shade=.56+.44*smoothstep(.151,.752,y);
      }
      if(p.z> -18.32 && p.z< -.65){
        float wood=texture2D(uGrain,vec2(p.x*1.89+p.y*2.7,p.z*.036)).r;
        if(diffuseColor.r>diffuseColor.g*1.19) diffuseColor.rgb*=.71+.47*wood;
        if(y<.382) {
          float stool=length(vec2(p.x+1.699,p.z+3.324));
          float seatFeet=length(vec2(abs(p.x-.959)-.21,abs(seat)-.195));
          float roundFeet=length(vec2(abs(side-1.605)-.21,abs(abs(centre)-.747)-.196));
          float feet=mix(min(stool*.39,seatFeet),roundFeet,back);
          shade*=.21+.79*smoothstep(.012,.199,feet+y);
        }
        if(y>.775 && y<.799) {
          if(back>.9 && uPaneRain>.01) sun*=1.+roofLight(vec2(side,p.z))*light;
          vec2 table=mix(vec2(p.x-1.669,seat),vec2(side-1.605,centre),back);
          float dish=mix(length(vec2(abs(table.x)-.225,table.y)),length(vec2(table.x,abs(table.y)-.341)),back);
          shade*=.46+.54*smoothstep(.115,.203,dish);
        }
      }
      totalEmissiveRadiance+=diffuseColor.rgb*(gold+sun)*shade;
      diffuseColor.rgb*=shade;
    `,
      );
  };
}
