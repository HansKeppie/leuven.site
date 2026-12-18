import type { MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { viaPlan } from '../../../shared/via.ts';

// The dining room changes from honey-coloured squares to patterned
// tiles at the old party wall. A warm pool sits beneath each shade.
export function viaLight(surface: MeshStandardMaterial) {
  surface.customProgramCacheKey = () => 'ViaVia pendants';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = U.uNoise;
    shader.uniforms.uDusk = U.uLamps;
    shader.vertexShader =
      'varying vec3 vCafe;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCafe=position;');
    shader.fragmentShader =
      'varying vec3 vCafe; uniform sampler2D uGrain; uniform float uDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vCafe-vec3(0.,${viaPlan.floor},0.);
      float counter=p.z+${-viaPlan.bar};
      vec2 grain=vec2(p.x+p.z,p.y+.043*p.z);
      float noiseMap=texture2D(uGrain,grain*vec2(.31,4.2)).r;
      float shade=.59+.41*smoothstep(-.05,.72,min(5.604-abs(p.x),p.z+12.37));
      float lamps=0.;
      float feet=20.;
      if(p.x<.315){
        float row=clamp(floor((-p.z-1.76)/1.562+.5),.0,3.);
        vec2 t=p.xz+vec2(4.547,1.76+row*1.562);
        lamps=1.-smoothstep(.0,2.528,length(vec3(t,(p.y-2.117)*.731)));
        feet=min(length(max(abs(t)-vec2(.5,.205),.0)),length(t)*.667);
        float bar=length(vec3(max(abs(p.x+2.812)-1.717,.0),p.y-1.761,counter+.773));
        lamps+=.822*(1.-smoothstep(.0,3.376,bar));
        feet=min(feet,length(max(abs(vec2(p.x+2.811,counter+.139))-vec2(2.282,.28),.0)));
        float seat=clamp(floor((p.x+4.292)/.709+.5),.0,4.);
        feet=min(feet,length(p.xz-vec2(-4.292+seat*.709,${viaPlan.bar + 0.554}))-.053);
      }else{
        bool map=p.z< -3.189;
        vec2 first=map?vec2(2.482,-5.203):vec2(1.759,-1.04);
        float stepX=map?1.235:1.382;
        float seat=clamp(floor((p.x-first.x)/stepX+.5),.0,2.);
        vec2 t=p.xz-first-vec2(seat*stepX,.0);
        feet=length(max(abs(t)-vec2(.214,.517),.0));
        lamps=1.-smoothstep(.0,2.845,length(vec3(t,(p.y-2.132)*.787)));
        lamps+=.913*(1.-smoothstep(.0,4.46,length(vec3(p.x-3.601,p.y-1.96,p.z+10.468))));
      }
      vec2 uv=p.xz*3.794;
      vec2 cell=abs(fract(uv)-.5);
      float feather=min(.31,fwidth(uv.x)+fwidth(uv.y));
      if(p.y<.003) {
        float grout=smoothstep(.467-feather*.33,.492+feather*.32,max(cell.x,cell.y));
        float check=mod(floor(uv.x)+floor(uv.y),2.);
        float petals=1.-smoothstep(.041,.062+feather*.4,abs(length(cell-.201)-.157));
        vec3 tile=mix(vec3(.066,.041,.039),vec3(.616,.379,.158),check);
        if(p.x>.315 || p.z< -7.) tile=mix(tile,vec3(.556,.307,.157),petals*(1.-check));
        diffuseColor.rgb=mix(tile,vec3(.143,.082,.05),grout);
        shade*=.39+.61*smoothstep(.0,.49,feet);
        shade*=.84+.26*noiseMap;
      }else if(p.y<1.135){
        shade*=.82+.39*noiseMap;
      }
      if(p.z< -9.871 && p.x<.0){
        float shelf=mod(p.y-1.071,.429);
        float contact=(1.-smoothstep(.0,.159,shelf))*step(1.071,p.y)*step(p.y,2.77);
        shade*=.667+.273*noiseMap-.41*contact;
      }
      if(p.z< -7.22 && p.z> -8.67 && p.x<.0 && abs(p.y-1.117)<.006){
        float tap=length(vec2(max(.0,abs(p.x+3.647)-.27),counter));
        float till=length(max(abs(vec2(p.x+1.156,counter))-vec2(.206,.117),.0));
        shade*=.33+.67*smoothstep(.04,.31,min(tap,till));
      }
      float sky=(1.-uDusk)*(1.-smoothstep(.0,8.2,-p.z));
      vec3 light=vec3(.67,.81,1.02)*sky+vec3(1.,.668,.371)*(.214+1.005*lamps);
      diffuseColor.rgb*=shade*.852;
      totalEmissiveRadiance+=diffuseColor.rgb*light;
      `,
      );
  };
}
