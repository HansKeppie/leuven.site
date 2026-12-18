import type { MeshStandardMaterial } from 'three';
import { wrapTime } from './bagelWrap.ts';
import { U } from '../engine/env.ts';
import { noshPlan } from '../../../shared/nosh.ts';

// Paint the tiles directly on the floor, filtering the small pattern
// with screen-space derivatives as the viewer looks down the aisle.
export function noshLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'Nosh tiles and glass';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uWrap = wrapTime;
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vNosh, vEye;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vNosh=position; vEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);',
      );
    shader.fragmentShader =
      'varying vec3 vNosh, vEye; uniform sampler2D uGrain; uniform float uDusk, uWrap;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vNosh-vec3(0.,${noshPlan.floor},0.);
      p.x+=p.z*${noshPlan.skew};
      float side=abs(p.x);
      float noiseTex=texture2D(uGrain,p.xz*vec2(.124,3.54)+p.y).r;
      float shade=.55+.45*smoothstep(.03,.72,4.91-side);
      float row=p.z+${-noshPlan.tables[0]};
      float dz=row+clamp(floor(.5-row/1.71),0.,5.)*1.71;
      float pay=p.z+${-noshPlan.pay};
      float lightBox=0.;
      vec2 tile=p.xz*3.13;
      vec2 pixel=fwidth(tile);
      // The paper mesh uses local coordinates around the centre of the board.
      if(uWrap>0. && abs(p.z)<.83 && side<.5 && p.y<.04){
        diffuseColor.rgb*=.89+.15*texture2D(uGrain,p.xz*4.2).r;
      }else if(abs(p.y)<.003) {
        vec2 f=abs(fract(tile)-.5);
        float petal=length(vec2(min(f.x,f.y),max(f.x,f.y)-.258));
        float lace=max(.007,max(pixel.x,pixel.y)*.65);
        float shape=min(abs(petal-.176),abs(f.x+f.y-.59)*.72);
        float edge=1.-smoothstep(.037-lace,.053+lace,shape);
        float ink=max(edge,1.-smoothstep(.071-lace,.095+lace,length(f)));
        ink=max(ink,smoothstep(.734-lace,.818+lace,f.x+f.y));
        ink=mix(ink,.57,smoothstep(.09,.46,lace));
        diffuseColor.rgb=mix(vec3(.678,.589,.448),vec3(.039,.047,.046),ink);
        diffuseColor.rgb*=.78+.23*noiseTex;
        float feet=min(length(vec2(side-3.928,dz)),length(vec2(side-3.189,dz))+.108);
        feet=min(feet,length(vec2(p.x-.68,p.z+2.923)));
        feet=min(feet,length(vec2(abs(p.x-.68)-.726,abs(p.z+2.923)-.46))+.104);
        shade*=.13+.87*smoothstep(.177,.776,feet);
        shade*=.18+.82*smoothstep(-.01,.8,max(side-1.08,abs(pay+1.24)-1.642));
        shade*=.27+.73*smoothstep(.0,.611,min(4.41-side,p.z+12.56));
      }else if(p.x>4.858 || p.z< -15.75 || (pay< -2.66 && pay> -3.135 && side<1.005 && p.y<1.185)){
        vec2 st=vec2(p.x>4.858?p.z:p.x,p.y)*vec2(4.625,13.43);
        st.x+=mod(floor(st.y),2.)*.5;
        float tint=texture2D(uGrain,floor(st)*.073).r;
        vec2 f=abs(fract(st)-.5);
        diffuseColor.rgb=mix(vec3(.216,.068,.025)+tint*vec3(.548,.277,.138),vec3(.57,.446,.338),
          smoothstep(.83,1.,max(f.x*1.843,f.y*2.081)));
      }else if(side>4.777 && p.x>0. && abs(p.z+8.351)<.591 && diffuseColor.b>diffuseColor.r){
        // A soft reflection in the round mirror. Project the eye ray
        // across the aisle onto the booth without a second scene render.
        vec3 wall=normalize(vec3(1.,0.,${noshPlan.skew}));
        vec3 ray=reflect(normalize(vNosh-vEye),wall);
        vec2 screen=vec2(pay,p.y)+ray.zy*(p.x-1.017)/max(.09,-dot(wall,ray)*length(vec2(1.,${noshPlan.skew})));
        float panel=1.-smoothstep(1.27,1.4,abs(screen.x+1.31));
        panel*=smoothstep(.88,1.,screen.y)*(1.-smoothstep(2.42,2.52,screen.y));
        panel*=.24+.76*smoothstep(.03,.104,abs(mod(screen.x+.3275,.655)-.3275));
        panel*=.25+.75*smoothstep(.01,.08,abs(screen.y-1.638));
        diffuseColor.rgb=mix(vec3(.123,.107,.079),vec3(.69,.379,.111),panel);
      }else if(side<1.175 && pay<.064 && pay> -2.691 && p.y>.95 && diffuseColor.r>.19){
        vec2 st=vec2(p.x+p.z,p.y);
        float ripple=texture2D(uGrain,st*vec2(.34,.112)).r;
        diffuseColor.rgb*=.57+.61*ripple;
        lightBox=(.27+1.19*smoothstep(.94,2.52,p.y))*(.46+.76*ripple);
      }else if(abs(p.z+12.789)<.23 && p.y>1.098 && p.y<1.2 && p.x> -3.2 && p.x<.88){
        // The cut halves sit on an oak board just past the display.
        // Keep the steel counter and jars out of the crumb texture.
        vec2 q=vec2(p.x-.625-(p.z+12.789)*${noshPlan.skew},p.z+12.789);
        float ring=length(vec2(abs(q.x)-.098,q.y));
        if(p.x>.32 && p.y<1.11){
          float timber=texture2D(uGrain,q*vec2(.58,12.4)).r;
          diffuseColor.rgb*=.63+.63*timber;
          float centre=smoothstep(.095,.465,uWrap);
          float feet=length(vec2(q.x+.098*(1.-centre),q.y));
          float lid=length(vec2(q.x-.098*(1.-centre),q.y));
          float bread=min(abs(feet-.055),abs(lid-.055)+.09*smoothstep(.0,.21,uWrap));
          shade*=.28+.72*smoothstep(.017,.041,bread);
        }else if((p.x>.32 && p.y<1.143) || (p.x<.12 && p.y>1.132)){
          vec2 uvBread=p.xz+vec2(.43,.91)*p.y;
          float crumb=texture2D(uGrain,uvBread*5.7).r;
          float toast=texture2D(uGrain,uvBread*1.15).r;
          diffuseColor.rgb*=.36+.65*crumb+.54*toast;
          shade*=.42+.58*smoothstep(1.11,1.128,p.y);
          if(p.x>.32)shade*=.49+.51*smoothstep(.022,.048,ring);
          if(q.x>0. && p.x>.32){
            // The lid's vertices keep their original worktop coordinates.
            float leftFold=smoothstep(.96,1.19,uWrap);
            float rightFold=smoothstep(1.16,1.39,uWrap);
            float gap=min(q.x-.098+.102-.124*leftFold,.196-q.x-.124*rightFold);
            shade*=1.-.56*smoothstep(.78,.97,uWrap)*(1.-smoothstep(-.01,.04,gap));
          }
        }
      }else if(diffuseColor.r>diffuseColor.g*1.25)diffuseColor.rgb*=.69+.59*noiseTex;
      if(abs(p.y-.783)<.07 && side>2.93 && abs(dz)<.475){
        shade*=.35+.65*smoothstep(.035,.124,length(vec2(side-4.025,dz+.213)));
      }
      float front=1.-smoothstep(.0,7.88,-p.z);
      float lamp=1.-smoothstep(.16,2.794,length(vec2(p.z+12.31,p.y-2.117)));
      float jar=1.-smoothstep(.01,.68,length(vec3(side-4.025,dz+.213,p.y-.914)));
      float glow=1.-smoothstep(.12,2.856,length(vec3(p.x,p.y-1.88,pay+.648)));
      float wallLamp=1.-smoothstep(.0,1.312,length(vec3(side-4.365,p.y-2.247,mod(p.z+3.18,2.68)-1.34)));
      vec3 colour=(1.-uDusk)*vec3(.772,.855,.98)*front;
      colour+=vec3(1.,.616,.281)*(.35+1.643*wallLamp+.69*lamp+1.35*jar+.739*glow+lightBox);
      totalEmissiveRadiance+=diffuseColor.rgb*colour*shade;
      diffuseColor.rgb*=shade;
    `,
      );
  };
}
