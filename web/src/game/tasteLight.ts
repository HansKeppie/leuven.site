import { TextureLoader, type MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { tastePlan } from '../../../shared/taste.ts';

// Keep the cove lighting, timber joints and brickwork in the dining room's draw.
export function tasteLight(surface: MeshStandardMaterial) {
  const branches = new TextureLoader().load('/game/materials/taste-branches.png');
  surface.addEventListener('dispose', () => branches.dispose());
  surface.customProgramCacheKey = () => 'Taste salon';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.uniforms.uBranches = { value: branches };
    shader.vertexShader =
      'varying vec3 vSalon;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSalon=position;');
    shader.fragmentShader =
      'varying vec3 vSalon; uniform sampler2D uGrain, uBranches; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vSalon-vec3(0.,${tastePlan.floor},0.);
      float crown=1.302+.313*(1.+cos(3.14159*min(1.,abs(p.z+2.43)/1.438)));
      float back=p.z+9.91;
      float shade=1.;
      vec2 uv=vec2(p.x+p.z,p.y);
      float plaster=texture2D(uGrain,uv*1.35).r;
      float grain=texture2D(uGrain,vec2(p.x*3.47+p.y,p.z*.21)).r;
      float plank=p.x*5.2;
      vec2 seam=vec2(plank,p.z*.49+fract(floor(plank)*.379));
      vec2 px=fwidth(seam);
      if(abs(p.y)<.003) {
        vec2 st=abs(fract(seam)-.5);
        float gap=max(smoothstep(.475,.499,st.x),smoothstep(.492,.5,st.y));
        float tint=texture2D(uGrain,floor(seam)*.035).r;
        diffuseColor.rgb=vec3(.459,.293,.177)*(.37+grain*.66+tint*.49);
        diffuseColor.rgb*=1.-.52*gap*(1.-smoothstep(.02,.23,px.x));
        float leg=length(vec2(p.x+3.272,p.z+1.31+1.56*clamp(floor(.5-(p.z+1.31)/1.56),0.,3.)));
        float right=length(vec2(p.x-3.244,p.z+1.451+1.28*clamp(floor(.5-(p.z+1.451)/1.28),0.,2.)));
        float disc=min(length(p.xz-vec2(-1.164,-1.582)),length(p.xz-vec2(-.237,-7.582)));
        float foot=min(min(leg,right),disc*.82);
        shade*=.13+.87*smoothstep(.13,.96,foot);
        shade*=.16+.84*smoothstep(.02,.781,min(back,3.892-abs(p.x)));
        shade*=.22+.78*smoothstep(.01,.56,length(max(vec2(abs(p.x+3.365)-.357,abs(p.z+8.129)-.514),0.)));
      }else if(abs(p.y-3.035)<.001 && p.z< -4.899) {
        vec2 st=(p.xz-vec2(-1.437,-6.566))*vec2(1.,-1.)/4.4+.5;
        shade*=1.-.49*texture2D(uBranches,st).r;
      }else if(p.y>1.88 && p.y<2.11 && length(p.xz-vec2(3.193,-2.379))<.39 && diffuseColor.b>.31) {
        // Reflect the high bulbs and the tall street window in the cut
        // faces. The two glass tints catch different parts of the light.
        vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float clearCut=step(diffuseColor.r,diffuseColor.b);
        float bulb=1.-smoothstep(.012,.098,abs(ray.y-mix(.62,.42,clearCut)));
        float pane=smoothstep(.88,.996,dot(normalize(ray.xz+vec2(.0001)),vec2(.9934,.1146)));
        float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
        diffuseColor.rgb*=.32+.54*rim+.18*ray.y;
        totalEmissiveRadiance+=vec3(3.8,2.7,1.53)*bulb+vec3(1.71,2.06,2.38)*pane*(1.-.74*uDusk);
      }else if(p.x>4.33 && p.y<2.931){
        vec2 st=vec2(p.z*4.481,p.y*12.3);
        st.x+=mod(floor(st.y),2.)*.5;
        float tint=texture2D(uGrain,floor(st)*.075).r;
        vec2 f=abs(fract(st)-.5);
        float mortar=smoothstep(.828,.99,max(f.x*1.873,f.y*2.045));
        diffuseColor.rgb=mix(vec3(.157,.057,.032)+tint*vec3(.431,.204,.123),vec3(.483,.39,.322),mortar)*(.73+.55*plaster);
      }else if(diffuseColor.b>diffuseColor.r*1.55 && p.y>1.003) {
        float dots=texture2D(uGrain,uv*2.41).r;
        diffuseColor.rgb+=vec3(.339,.202,.081)*smoothstep(.599,.884,dots)*plaster;
      }else if(p.y<1.267 && diffuseColor.r>diffuseColor.g*1.3) {
        diffuseColor.rgb*=.72+.57*grain;
      }
      float chandelier=1.-smoothstep(.09,2.49,length(p-vec3(3.193,2.26,-2.379)));
      float branch=1.-smoothstep(.08,2.51,length(p-vec3(-1.437,2.541,-6.566)));
      float strip=1.-smoothstep(.073,.602,length(vec2(p.x-4.194,p.y-crown-.058)));
      float counter=1.-smoothstep(.047,2.126,length(vec2(back,p.y-1.621)));
      float hall=1.-smoothstep(.16,1.823,length(vec2(p.x-1.291,p.y-2.36)));
      float daylight=1.-smoothstep(.249,7.46,-p.z);
      vec3 pool=vec3(1.,.693,.419)*(.334+1.04*chandelier+1.38*branch+1.27*counter+.917*hall);
      pool+=vec3(1.,.616,.183)*(3.7*strip*strip);
      pool+=vec3(.851,.906,.975)*daylight*(1.-.879*uDusk);
      totalEmissiveRadiance+=diffuseColor.rgb*pool*shade;
      diffuseColor.rgb*=shade;
    `,
      );
  };
}
