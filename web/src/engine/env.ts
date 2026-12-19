import { brakeUniforms } from './brakePool.ts';
import { twilightAir, twilightSky, twilightUniforms } from './twilight.ts';
import { galleryLight } from './galleryLight.ts';
import { streetClouds } from './streetClouds.ts';
import { CITY } from '../../../shared/city.ts';
import * as THREE from 'three';

/** Uniforms shared by reference across every material in the city. */
const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
const map = () => ({ value: null as THREE.Texture | null });
const f = (v = 0) => ({ value: v });
export const actorShadowUniforms = {
  uActorShadowMap: map(),
  uActorShadowMat: { value: new THREE.Matrix4() },
  uActorShadowTexel: f(0),
  uPlayerTile: { value: new THREE.Vector2() },
  uPlayerShadowMat: { value: new THREE.Matrix4() },
  uPlayerShadowTexel: f(0),
};
export const STREET_LAMP_LIGHTS = 10;
export const streetLampUniforms = {
  uTorch: { value: new THREE.Vector4(0,0,0,0) }, uTorchDir: v3(),
  uDipped: f(0),
  uReverseLeft: { value: new THREE.Vector4(0,0,0,0) }, uReverseRight: v3(), uReverseDir: v3(),
  uStreetLampCount: f(0),
  uStreetLampLights: { value: Array.from({ length: STREET_LAMP_LIGHTS }, () => new THREE.Vector4()) },
};
// Ground-floor openings are only enabled while the corresponding interior
// group is attached. Both the building skin and rain use these same bounds.
// At Mathieu de Layensplein both sides of Jodenstraat can still be
// loaded. The four corners and nearby venues use 18 openings together.
// The shaders below visit only the active entries.
export const MAX_SHOP_ROOMS=20;
export const shopUniforms={
  uRoomCount:f(0),
  uRooms:{value:Array.from({length:MAX_SHOP_ROOMS},()=>new THREE.Vector4())},
  uRoomSize:{value:Array.from({length:MAX_SHOP_ROOMS},()=>new THREE.Vector4())},
};
export const ROOM_MASK = /* glsl */ `
  uniform int uRoomCount;
  uniform vec4 uRooms[${MAX_SHOP_ROOMS}], uRoomSize[${MAX_SHOP_ROOMS}];
  bool shopOpening(vec3 point) {
    for(int i=0; i<uRoomCount; i++){
      vec4 frame=uRooms[i], dims=uRoomSize[i];
      if(point.y<dims.y || point.y>dims.z) continue;
      vec2 rel=point.xz-frame.xy;
      float depth=dot(rel,frame.zw);
      if(depth<.44 && depth> -dims.w && abs(dot(rel,vec2(frame.w,-frame.z)))<dims.x) return true;
    }
    return false;
  }
`;
export const U = {
  ...twilightUniforms,
  ...shopUniforms,
  ...actorShadowUniforms,
  ...streetLampUniforms,
  ...brakeUniforms,
  uStreetSurface: map(), uStreetSurfaceBox: { value: new THREE.Vector4(0,0,0,0) },
  uStreetMaterials: f(0), uSetts: map(), uSettsRelief: map(), uPavers: map(), uBrick: map(), uBrickNormal: map(), uPlaster: map(), uRoofTile: map(), uAsphalt: map(),
  uPaversRelief: map(), uAsphaltRelief: map(),
  uTurfReady: f(0), uTurf: map(), uTurfRelief: map(),
  uWilseleDrive: { value: new THREE.Vector4(0, 0, 0, 0) },
  uGrensDrive: { value: new THREE.Vector4(0, 0, 0, 0) },
  uPavingDoor: v3(),
  uSpoedFloor: { value: new THREE.Vector4(0, 0, 0, 0) },
  uReceptionFloor: { value: new THREE.Vector4(0, 0, 0, 0) },
  uStreetReflOn: f(0), uStreetWaterLevel: f(0),
  uStreetReflProjection: { value: new THREE.Matrix4() },
  uStreetReflPass: f(0),
  uTownHallRelief: map(), uTownHallReady: f(0),
  uQuayReady: f(0), uQuayStone: map(), uQuayNormal: map(),
  uShower: f(0),
  uRainSlope: { value: new THREE.Vector2() },
  uWetLampCount: f(0),
  uWetLamps: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
  uWetLines: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
  uPaneTime: f(0),
  uAwningFloor: f(-100),
  uFootfalls: { value: Array.from({length: 4}, () => new THREE.Vector4(0,0,0,0)) },
  uStreet: f(0), uSunDir: v3(0.4, 0.7, 0.3), uSunCol: v3(2.6, 2.4, 2.1), uSkyCol: v3(0.5, 0.6, 0.75), uGndCol: v3(0.3, 0.28, 0.25),
  uHorizon: v3(0.8, 0.85, 0.9), uZenith: v3(0.3, 0.5, 0.8), uFogCol: v3(0.8, 0.85, 0.9), uFogDen: f(0.00002), uHaze: f(0), uFocusDist: f(5000),
  uNight: f(0), uLamps: f(0), uTime: f(0), uHour: f(12), uWet: f(0), uSnow: f(0), uLeaf: f(1), uAutumn: f(0), uSpring: f(0), uGrass: f(1),
  uShadowMap: { value: null as THREE.Texture | null }, uShadowMat: { value: new THREE.Matrix4() }, uShadowOn: f(1), uShadowTexel: f(1 / 4096), uShadowWorld: f(1),
  uNoise: { value: null as THREE.Texture | null }, uHeight: { value: null as THREE.Texture | null }, uHeightBox: { value: new THREE.Vector4(0, 0, 1, 1) },
  uCloudDeck: v3(.88, 1.12, 0),
  uCloudOff: { value: new THREE.Vector2() }, uCloud: f(0.2), uWind: { value: new THREE.Vector2(1, 0) }, uTide: f(0), uWave: f(0.4),
  uRefl: f(0), uReflOn: f(0), uReflTex: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2(1, 1) }, uTraffic: f(0.5), uTrafficOn: f(1), uXray: f(0), uPx: f(0.001), uMoonDir: v3(-0.4, 0.5, 0.2), uMoon: f(0), uFlash: f(0), uPlain: f(0),
};

export const ACTOR_SHADOW_FRAG = /* glsl */ `
precision highp sampler2DShadow;
uniform sampler2DShadow uActorShadowMap;
uniform mat4 uActorShadowMat;
uniform float uActorShadowTexel;
uniform vec2 uPlayerTile;
uniform mat4 uPlayerShadowMat;
uniform float uPlayerShadowTexel;
float crowdShadowAt(vec3 world, vec3 normal){
  if(uActorShadowTexel<=0.) return 1.;
  vec3 s=(uActorShadowMat*vec4(world+normal*.035,1.)).xyz*.5+.5;
  float edge=min(min(s.x,1.-s.x),min(s.y,1.-s.y));
  if(edge<=0.||s.z<0.||s.z>=1.) return 1.;
  float z=s.z-.0005;
  float rows=1.-uPlayerTile.y;
  s.y*=rows;
  float fade=smoothstep(0.,.09,edge);
  if(uActorShadowTexel>=1./512.) return mix(1.,texture(uActorShadowMap,vec3(s.xy,z)),fade);
  vec2 stepUV=vec2(uActorShadowTexel*.76,0.);
  float lit=texture(uActorShadowMap,vec3(s.xy+stepUV,z));
  lit+=texture(uActorShadowMap,vec3(s.xy-stepUV,z));
  lit+=texture(uActorShadowMap,vec3(s.xy+stepUV.yx*rows,z));
  lit+=texture(uActorShadowMap,vec3(s.xy-stepUV.yx*rows,z));
  return mix(1.,lit*.25,fade);
}
float actorShadowAt(vec3 world, vec3 normal){
  float crowd=crowdShadowAt(world,normal);
  if(uPlayerShadowTexel<=0.||crowd<=.001) return crowd;
  vec3 s=(uPlayerShadowMat*vec4(world+normal*.013,1.)).xyz*.5+.5;
  float edge=min(min(s.x,1.-s.x),min(s.y,1.-s.y));
  if(edge<=0.||s.z<0.||s.z>=1.) return crowd;
  // A fixed tent filter in the player's light plane. Hardware comparison
  // interpolates at each tap. There is no screen-space noise or frame jitter.
  float lit=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 offset=vec2(x,y)*(1.36*uPlayerShadowTexel);
    float weight=(x==0?2.:1.)*(y==0?2.:1.);
    vec2 uv=vec2(0.,1.-uPlayerTile.y)+(s.xy+offset)*uPlayerTile;
    lit+=weight*texture(uActorShadowMap,vec3(uv,s.z-.00029));
  }
  return min(crowd,mix(1.,lit/16.,smoothstep(0.,.06,edge)));
}
`;

export const STREET_SOLAR_SHADOW_FRAG = /* glsl */ `
// Keep the filter in the light's texel space. Bias each sample to the
// receiver plane so it does not cut streaks into a receding road or facade.
float streetSolarAt(vec3 world, vec3 normal){
  if(uShadowOn<.5) return 1.;
  float facing=max(dot(normal,uSunDir),.05);
  float normalBias=min(.014,uShadowWorld*.085)*(.4+.6*facing);
  vec3 s=(uShadowMat*vec4(world+normal*normalBias,1.)).xyz*.5+.5;
  float edge=min(min(s.x,1.-s.x),min(s.y,1.-s.y));
  if(edge<=0.||s.z<0.||s.z>=1.) return 1.;
  vec3 right=vec3(uShadowMat[0].x,uShadowMat[1].x,uShadowMat[2].x);
  vec3 up=vec3(uShadowMat[0].y,uShadowMat[1].y,uShadowMat[2].y);
  float perMetre=.5*length(vec3(uShadowMat[0].z,uShadowMat[1].z,uShadowMat[2].z));
  // At 3.2 degrees two successive rows can be almost 18 texels apart
  // in depth. One comparison depth for a hardware bilinear lookup puts
  // part of even an empty pavement in shadow. Correct each centre first.
  vec2 slope=vec2(dot(normal,normalize(right)),dot(normal,normalize(up)))/facing;
  vec2 dz=slope*uShadowWorld*perMetre;
  vec2 grid=s.xy/uShadowTexel-.5;
  vec2 f=fract(grid);
  vec2 corner=(floor(grid)+.5)*uShadowTexel;
  float z=s.z-dot(f,dz)-perMetre*.012;
  vec2 stepUV=vec2(uShadowTexel,0.);
  float a=texture(uShadowMap,vec3(corner,z));
  float b=texture(uShadowMap,vec3(corner+stepUV,z+dz.x));
  float c=texture(uShadowMap,vec3(corner+stepUV.yx,z+dz.y));
  float d=texture(uShadowMap,vec3(corner+uShadowTexel,z+dz.x+dz.y));
  // Ease the sub-texel transition at walking distance. Restore the
  // full linear footprint gradually as details shrink on screen.
  float farWeight=smoothstep(7.,26.,distance(cameraPosition,world));
  vec2 w=mix(f*f*(3.-2.*f),f,farWeight);
  float visible=mix(mix(a,b,w.x),mix(c,d,w.x),w.y);
  return mix(1.,visible,smoothstep(0.,.06,edge));
}
`;

export const FAR_TILE_MASK = /* glsl */ `
// true where a 4 km far tile must give way to a loaded 1 km tile. Integer maths, because floating-point powers of two are not exact on every GPU.
bool farMasked(vec2 L,float mask){
  // Buildings belong to their centroid tile. An outer wall can overhang the
  // 4 km boundary and still belongs to the outermost replacement cell.
  vec2 c=clamp(floor((vec2(L.x,-L.y)+2000.)/1000.),vec2(0.),vec2(3.));
  int b=int(c.y)*4+int(c.x);
  return ((int(mask+.5)>>b)&1)==1;
}
`;

// The road bike aims 0.083 below the local grade. Measure the beam in
// that moving frame so its top edge follows hills and steering. Scale
// the widths by forward distance instead of dividing by a grazing ray.
export const DIPPED_BEAM = /* glsl */ `
uniform float uDipped;
float dippedBeam(vec3 dir, vec3 aim, float axis) {
  if (axis <= 0.) return 0.;
  float side = abs(dot(dir.xz, vec2(aim.z, -aim.x)));
  float rise = dir.y - axis * aim.y;
  float cutoff = 1. - smoothstep(.032 * axis, .082 * axis, rise);
  float spread = (1. - smoothstep(.29 * axis, .82 * axis, side))
               * (1. - smoothstep(.25 * axis, .76 * axis, -rise));
  float centre = (1. - smoothstep(.04 * axis, .40 * axis, side))
               * (1. - smoothstep(.025 * axis, .36 * axis, abs(rise + .073 * axis)));
  return cutoff * (.68 * spread + .98 * centre);
}
`;

export const STREET_LAMP_FRAG = /* glsl */ `
${DIPPED_BEAM}
uniform int uStreetLampCount;
uniform vec4 uTorch;
uniform vec3 uTorchDir;
uniform vec4 uStreetLampLights[${STREET_LAMP_LIGHTS}];
uniform vec4 uReverseLeft;
uniform vec3 uReverseRight,uReverseDir;
float streetBeam(vec3 dir,float axis) {
  return uDipped>0. ? dippedBeam(dir,uTorchDir,axis)
                    : .32*smoothstep(.72,.955,axis)+smoothstep(.936,.992,axis);
}
float reversePool(vec3 ray, vec3 normal) {
  float d2 = dot(ray,ray);
  if (d2 >= 36.) return 0.;
  vec3 dir = ray*inversesqrt(max(.01,d2));
  float cone = smoothstep(.49,.91,dot(dir,uReverseDir));
  float facing = max(0.,dot(-dir,normal));
  return facing*cone*(1.-smoothstep(12.,36.,d2))*3.8/(1.6+d2);
}
vec3 streetLampAt(vec3 world, vec3 normal) {
  float light = 0.;
  for (int i = 0; i < ${STREET_LAMP_LIGHTS}; i++) {
    if (i >= uStreetLampCount) break;
    vec4 lamp = uStreetLampLights[i];
    vec3 ray = lamp.xyz - world;
    float squared = dot(ray, ray);
    if (squared >= 117. || ray.y < -.65) continue;
    float facing = max(0., dot(normal, ray) * inversesqrt(max(.16, squared)));
    float cone = smoothstep(.05, .61, ray.y * inversesqrt(max(.16, squared)));
    float edge = 1. - smoothstep(40., 117., squared);
    light += lamp.w * facing * cone * edge * 10. / (4. + squared);
  }
  vec3 illumination=vec3(1., .63, .34) * min(2., light);
  if(uTorch.w>0.) {
    vec3 beam=world-uTorch.xyz;
    float d2=max(.01,dot(beam,beam));
    vec3 dir=beam*inversesqrt(d2);
    float axis=dot(dir,uTorchDir);
    float spot=streetBeam(dir,axis);
    float facing=max(.0,dot(-dir,normal));
    float intensity=spot*(.18+.82*facing)*uTorch.w*smoothstep(.42,1.4,d2)/(12.+d2);
    illumination+=vec3(1.,.93,.74)*intensity;
  }
  if(uReverseLeft.w>0.) {
    float pool=reversePool(world-uReverseLeft.xyz,normal)+reversePool(world-uReverseRight,normal);
    illumination+=vec3(.86,.95,1.)*pool;
  }
  return illumination;
}
`;

export const FOG_FRAG = /* glsl */ `
float fogAmount(vec3 wp, vec3 cam){
  float d=distance(wp,cam), k=1./(1.+uFocusDist/7000.);
  float x=max(0.,d-uFocusDist*.8);
  float f=1.-exp(-x*uFogDen*(.25+.75*k));
  if(uStreet>.5){
    f=max(f,uHaze*(1.-exp(-d/uFocusDist*1.1))*(.35+.65*k));
  }else{
    // Surface visibility describes a horizontal sightline. A steep aerial
    // sightline crosses only a shallow layer of mist near the city.
    float mistPath=d*min(1.,40./max(abs(cam.y-wp.y),1.));
    f=max(f,1.-pow(1.-uHaze,mistPath/100.));
  }
  f*=mix(1.,exp(-max(wp.y,0.)*.0016),.6);
  if(uStreet>.5)return f;
  vec4 b=uHeightBox;
  float e=min(wp.x-b.x-700.,min(wp.z-b.y-1200.,b.y+b.w-1700.-wp.z));
  e-=(texture2D(uNoise,wp.xz*.00017).r-.5)*2600.;
  f=max(f,1.-smoothstep(-200.,3000.,e));
  float east=b.x+b.z-wp.x;
  return max(f,1.-smoothstep(-30000.,3000.,east));
}
`;

export const COMMON_FRAG = /* glsl */ `
precision highp float; precision highp sampler2D; precision highp sampler2DShadow;
${ACTOR_SHADOW_FRAG}
${STREET_LAMP_FRAG}
uniform vec3 uSunDir,uSunCol,uSkyCol,uGndCol,uHorizon,uZenith,uFogCol,uMoonDir;
uniform float uStreet,uFogDen,uHaze,uFocusDist,uNight,uLamps,uTime,uHour,uWet,uSnow,uLeaf,uAutumn,uSpring,uGrass,uShadowOn,uShadowTexel,uShadowWorld,uCloud,uXray,uPx,uMoon,uFlash,uPlain,uTide,uWave,uRefl,uReflOn;
uniform vec2 uCloudOff,uWind; uniform vec4 uHeightBox;
uniform sampler2DShadow uShadowMap; uniform sampler2D uNoise,uHeight; uniform mat4 uShadowMat;
${FAR_TILE_MASK}
// the mirrored pass for water reflections keeps only what stands above the water
#define REFLCLIP if(uRefl>.5&&vW.y<uTide+.05) discard;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float noise(vec2 p){return texture(uNoise,p).r;}
${STREET_SOLAR_SHADOW_FRAG}
float shadowAt(vec3 wp, vec3 N){
  if(uStreet>.5) return streetSolarAt(wp,N);
  if(uShadowOn<.5) return 1.;
  float ndl=clamp(dot(N,uSunDir),0.,1.);
  vec3 p=wp+N*uShadowWorld*(1.4-ndl)*1.6;
  vec4 c=uShadowMat*vec4(p,1.); vec3 s=c.xyz/c.w*.5+.5;
  if(s.z>1.||s.x<0.||s.x>1.||s.y<0.||s.y>1.) return 1.;
  float e=min(min(s.x,1.-s.x),min(s.y,1.-s.y)); float fade=smoothstep(0.,.06,e);
  // Bias relative to the texel footprint. A fixed depth offset detached
  // shadows by several metres in close aerial views.
  s.z-=${CITY.id === 'leuven' ? 'min(.0006,uShadowTexel*.16)' : '.0006'}; float a=h21(gl_FragCoord.xy)*6.283; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)); float r=0.;
  for(int i=0;i<7;i++){float t=(float(i)+.5)/7.;vec2 o=R*(vec2(cos(float(i)*2.4),sin(float(i)*2.4))*sqrt(t)*2.1);r+=texture(uShadowMap,vec3(s.xy+o*uShadowTexel,s.z));}
  return mix(1.,r/7.,fade);
}
${streetClouds}
float cloudAt(vec2 xz){
  vec2 p=xz*.000055+uCloudOff; float n=noise(p)*.62+noise(p*2.7+.3)*.26+noise(p*7.1+.7)*.12;
  return smoothstep(.74-uCloud*.5,.98-uCloud*.42,n+.06);
}
float cloudShadow(vec3 wp){ return 1.-.5*cloudAt(wp.xz-uSunDir.xz/max(uSunDir.y,.25)*1400.)*smoothstep(0.,.15,uCloud)*(1.-smoothstep(.8,1.,uCloud)); }
${twilightAir}
${twilightSky}
// A power lobe has angular variance close to 1 / exponent. Add the
// unresolved slope variance, then scale the broadened peak to keep its
// integral over a hemisphere (2 pi / (exponent + 1)) unchanged.
float filteredGlint(float cosine,float exponent,float variance){
  float spread=exponent/(1.+exponent*variance);
  return pow(max(cosine,0.),spread)*((spread+1.)/(exponent+1.));
}
vec3 sky(vec3 d,float variance){
  vec3 c=skyGradient(d,mix(uHorizon,uZenith,1.-exp(-max(d.y,0.)*3.6)));
  float s=max(dot(d,uSunDisc),0.);
  return c+uSunCol*(filteredGlint(s,350.,variance)*1.2+pow(s,9.)*.055)*(1.-uCloud*.85)*discVisibility(d);
}
vec3 sky(vec3 d){return sky(d,0.);}
${galleryLight}
vec3 litSurface(vec3 alb, vec3 N, vec3 wp, float ao, vec3 geometryNormal){
  float ndl=max(dot(N,uSunDir),0.); float sh=0.;
  if(ndl>0.){
    sh=shadowAt(wp,uStreet>.5?geometryNormal:N);
    if(uStreet>.5&&sh>.015) sh=min(sh,actorShadowAt(wp,geometryNormal));
    sh*=uStreet>.5 ? cloudLight(wp) : cloudShadow(wp);
  }
  vec3 amb=mix(uGndCol,uSkyCol,N.y*.5+.5);
  if(uStreet>.5)amb*=galleryFill(wp,geometryNormal,uSunCol);
  vec3 moon=vec3(.10,.14,.24)*uMoon*max(dot(N,uMoonDir),0.);
  vec3 lamps=(uStreetLampCount>0||uTorch.w>0.||uReverseLeft.w>0.)?streetLampAt(wp,N):vec3(0.);
  return alb*(uSunCol*ndl*sh+(amb+moon)*ao+lamps+uFlash*vec3(1.6,1.7,2.1));
}
vec3 lit(vec3 alb, vec3 N, vec3 wp, float ao){return litSurface(alb,N,wp,ao,N);}
${FOG_FRAG}
vec3 fog(vec3 c, vec3 wp, vec3 cam){ return mix(c,hazeColour(wp-cam),fogAmount(wp,cam)); }
vec3 terrainN(vec2 xz,float k){
  vec2 uv=(xz-uHeightBox.xy)/uHeightBox.zw, e=1./vec2(textureSize(uHeight,0));
  float l=texture(uHeight,uv-vec2(e.x,0.)).r,r=texture(uHeight,uv+vec2(e.x,0.)).r,d=texture(uHeight,uv-vec2(0.,e.y)).r,t=texture(uHeight,uv+vec2(0.,e.y)).r;
  return normalize(vec3((l-r)*k,62.5,(d-t)*k));
}
`;
export const COMMON_VERT = /* glsl */ `precision highp float; uniform float uTime,uTide;`;

/** Tileable value-noise texture: cheap clouds, water and surface variation. */
export function makeNoise(n = 256): THREE.DataTexture {
  const d = new Uint8Array(n * n), oct = [8, 16, 32, 64], acc = new Float32Array(n * n);
  let seed = 1337; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  oct.forEach((k, o) => {
    const g = Float32Array.from({ length: k * k }, rnd), amp = 0.5 ** o;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = (x / n) * k, fy = (y / n) * k, ix = Math.floor(fx), iy = Math.floor(fy);
      let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const G = (a: number, b: number) => g[((b % k) * k) + (a % k)];
      acc[y * n + x] += amp * ((G(ix, iy) * (1 - u) + G(ix + 1, iy) * u) * (1 - v) + (G(ix, iy + 1) * (1 - u) + G(ix + 1, iy + 1) * u) * v);
    }
  });
  let lo = Infinity, hi = -Infinity; for (const a of acc) { lo = Math.min(lo, a); hi = Math.max(hi, a); }
  for (let i = 0; i < acc.length; i++) d[i] = ((acc[i] - lo) / (hi - lo)) * 255;
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
