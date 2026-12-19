import { rush, type BikeExposure } from './bikeLens.ts';
import { cabinRain, cabinUniforms } from './cabinRain.ts';
import { bloomDown, bloomRange } from './bloom.ts';
import { twilightAir, twilightUniforms } from './twilight.ts';
import { CITY } from '../../../shared/city.ts';
import * as THREE from 'three';
import { FOG_FRAG, U } from './env.ts';
import { rainCover } from './rainCover.ts';
import type { EdgeLook } from './modes.ts';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

// A half-resolution AO texel represents a single full-resolution surface.
// Choose exactly the same depth in the normal estimate and bilateral blur,
// including when an odd-sized canvas rounds the AO target down.
const aoSource = /* glsl */ `
  vec2 surfaceUV(vec2 uv) {
    vec2 size=vec2(textureSize(d,0));
    return (floor(uv*size+.25)+.5)/size;
  }
`;

/**
 * HDR pipeline. The scene renders at an internal resolution; grading happens there; a final pass resamples to the
 * display's full resolution with contrast-adaptive sharpening, so a large window costs sharpness gracefully instead of detail.
 *
 *   scene (HDR, MSAA) → AO → bloom pyramid → grade (AO, focus, bloom, AgX) → [edges] → sharpen + upscale → canvas
 *
 * The edge stage belongs to a display mode. Its shader and target are made the first time a mode asks for it.
 */
export type GlassOverlay = (r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, colour: THREE.Texture, depth: THREE.DepthTexture, exposure: number) => void;

export class Post {
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  rt!: THREE.WebGLRenderTarget; refl!: THREE.WebGLRenderTarget; private ao!: THREE.WebGLRenderTarget; private ao2!: THREE.WebGLRenderTarget; private ldr!: THREE.WebGLRenderTarget;
  private mips: THREE.WebGLRenderTarget[] = []; private ups: THREE.WebGLRenderTarget[] = [];
  /** edge stage: the look to draw, how far it is faded in (0..1), and whether it had to be abandoned */
  edges: EdgeLook | null = null; edgeK = 0; edgeFailed = false; private mEdge: THREE.ShaderMaterial | null = null; private ldr2: THREE.WebGLRenderTarget | null = null;
  aoOn = true; bloomOn = true; reflOn = true; dof = 1; dofMax = 1; samples = 4; sharp = 0.5; w = 1; h = 1; ow = 1; oh = 1;

  private glow = bloomRange(1, 1, 1);
  private mDown = this.mat(bloomDown, { t: null, px: new THREE.Vector2(), first: 0 });
  private mUp = this.mat(/* glsl */ `uniform sampler2D t,b; uniform vec2 px; uniform float contribution; varying vec2 vUv;
    void main(){ vec3 c=vec3(0.); float w=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ float k=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(t,vUv+vec2(x,y)*px).rgb*k; w+=k; }
      gl_FragColor=vec4(texture2D(b,vUv).rgb+contribution*c/w,1.); }`, { t: null, b: null, px: new THREE.Vector2(), contribution: 1 });
  private mAo = this.mat(/* glsl */ `precision highp float; uniform highp sampler2D d; uniform vec2 px; uniform mat4 ip; uniform float rad,contact; varying vec2 vUv;
    ${aoSource}
    float aoFalloff(float separation,float radius){return 1.-smoothstep(0.,radius,separation);}
    vec3 vp(vec2 u){ u=surfaceUV(u); float z=texture2D(d,u).r; vec4 p=ip*vec4(vec3(u,z)*2.-1.,1.); return p.xyz/p.w; }
    void main(){ float z=texture2D(d,surfaceUV(vUv)).r; if(z>=.99999){ gl_FragColor=vec4(1.); return; }
      vec3 P=vp(vUv);
      if(contact>.5&&-P.z>38.){ gl_FragColor=vec4(1.); return; }
      vec3 r=vp(vUv+vec2(px.x,0.))-P, l=P-vp(vUv-vec2(px.x,0.)), u=vp(vUv+vec2(0.,px.y))-P, b=P-vp(vUv-vec2(0.,px.y));
      vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l, abs(u.z)<abs(b.z)?u:b));
      float a=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283, occ=0., sr=clamp(rad/(-P.z)*.9/px.y,3.,64.);
      float samples=mix(10.,8.,contact);
      for(int i=0;i<10;i++){ if(float(i)>=samples) break;
        float t=(float(i)+.5)/samples, an=a+float(i)*2.39996; vec3 v=vp(vUv+vec2(cos(an),sin(an))*sr*sqrt(t)*px)-P; float L=length(v);
        occ+=max(0.,dot(N,v/max(L,1e-3))-mix(.07,.12,contact))*aoFalloff(L,rad*mix(2.4,1.8,contact)); }
      float nearFade=contact>.5?smoothstep(.22,.4,-P.z)*(1.-smoothstep(18.,38.,-P.z)):1.;
      gl_FragColor=vec4(vec3(clamp(1.-nearFade*occ/samples*2.6,0.,1.)),1.); }`, { d: null, px: new THREE.Vector2(), ip: new THREE.Matrix4(), rad: 20, contact: 0 });
  private mBlur = this.mat(/* glsl */ `uniform sampler2D t; uniform highp sampler2D d; uniform vec2 px; uniform float near,far; varying vec2 vUv;
    ${aoSource}
    float linearDepth(vec2 uv) {
      float z=texture2D(d,surfaceUV(uv)).r;
      return near*far/(far-z*(far-near));
    }
    void main() {
      // A thin foreground detail can have no neighbours at its depth.
      // Keep its own AO, then add a 3x3 tent of compatible surfaces.
      float centre=linearDepth(vUv);
      float c=texture2D(t,vUv).r,w=1.;
      for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) {
        if(x==0 && y==0) continue;
        vec2 uv=clamp(vUv+vec2(x,y)*px,.5*px,1.-.5*px);
        float spatial=(x==0 || y==0) ? .5 : .25;
        float k=spatial*exp(-abs(linearDepth(uv)-centre)/(centre*.006));
        c+=texture2D(t,uv).r*k;
        w+=k;
      }
      gl_FragColor=vec4(vec3(c/w),1.);
    }`, { t: null, d: null, px: new THREE.Vector2(), near: 1, far: 2 });
  private mGrade = this.mat(/* glsl */ `precision highp float; uniform sampler2D t,a,b,m1,m2; uniform highp sampler2D d; uniform float bloom,aoK,night,soft,dof,time,expo,near,far,foc,flash; varying vec2 vUv;
    uniform mat4 worldFromClip,clipFromWorld; uniform float reflections; uniform vec3 eye,uFogCol; uniform float uStreet,uFogDen,uHaze,uFocusDist;
    uniform vec4 uHeightBox; uniform sampler2D uNoise;
    uniform highp sampler2DShadow uShadowMap;
    uniform float mistGain;
    uniform mat4 uShadowMat;
    uniform float uShadowOn,uShower,streetClock;
    uniform vec4 uFootfalls[4];
    uniform vec3 uSunCol,uSunDir;
    ${twilightAir}
    ${FOG_FRAG}
    ${rainCover}
    ${cabinRain}
    float lz(float z){ return near*far/(far-z*(far-near)); }
    ${rush}
    vec3 agx(vec3 v){
      const mat3 M=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
      const mat3 I=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
      v=M*v; v=clamp((log2(max(v,1e-10))+12.47393)/16.5,0.,1.); vec3 x2=v*v,x4=x2*x2; v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
      // look: a firmer toe by day for clarity, a gentler one at night so the dark keeps its colour
      float l=dot(v,vec3(.2126,.7152,.0722)); v=pow(max(v,0.),vec3(mix(1.44,1.27,soft))); v=l+(v-l)*mix(1.34,1.42,night); return I*clamp(v,0.,1.); }
    // Integrate light through the city shadow atlas. Transform the ray once.
    float sunMist(vec3 dir,float distanceToSurface) {
      if(distanceToSurface<2.)return 0.;
      float forward=max(0.,dot(dir,uSunDisc));
      float phase=.12+.34*pow(forward,4.)+1.12*pow(forward,22.);
      float reach=min(distanceToSurface,68.);
      vec3 start=(uShadowMat*vec4(eye,1.)).xyz*.5+.5;
      vec3 delta=(uShadowMat*vec4(dir*reach,0.)).xyz*.5;
      // A fixed two-axis sequence spreads the four offsets in each
      // fragment quad without adding another texture or temporal noise.
      float jitter=fract(dot(gl_FragCoord.xy,vec2(.262731,.41421356)));
      float light=0.;
      for(int i=0;i<9;i++){
        float f=(float(i)+jitter)/9.;
        vec3 q=start+delta*f;
        light+=texture(uShadowMap,q)*(1.-f*.45);
      }
      return (light*mistGain/45.)*phase*(1.-exp(-reach*.008))*(1.-.7*uShower);
    }
    float softenMist(float v,float z){
      // Reconstruct from the two adjacent lanes of this quad. Derive
      // their directions from parity so flipped and odd targets agree.
      vec2 side=1.-2.*mod(floor(gl_FragCoord.xy),2.);
      vec2 delta=-.5*side*vec2(dFdx(side.x),dFdy(side.y));
      vec2 dz=vec2(dFdx(z),dFdy(z))*delta;
      // Use the pair's shared mean depth on both sides of a silhouette.
      vec2 gate=1.-smoothstep(vec2(.003),vec2(.02),abs(dz)/max(vec2(1.),z+.5*dz));
      return v+.22*dot(gate*delta,vec2(dFdx(v),dFdy(v)));
    }
    // A randomly timed capillary wave in each world-space patch of standing water.
    vec2 ripple(vec2 p){
      vec2 cell=floor(p);
      vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
      h+=dot(h,h.yzx+33.33);
      vec3 seed=fract((h.xxy+h.yzz)*h.zyx);
      vec2 d=fract(p)-(.32+.36*seed.xy);
      float r=length(d),age=fract(time*.97+seed.z);
      float wave=r-age*.32;
      float envelope=(1.-smoothstep(.2,.32,r))*(1.-age)*smoothstep(0.,.09,age);
      return d/max(.001,r)*sin(wave*150.)*exp(-abs(wave)*35.)*envelope;
    }
    // Rain rings and footfalls both give a horizontal normal offset.
    // Tilt the water surface in XZ before reflecting the incoming ray.
    vec3 puddleRay(vec3 incident, vec2 offset){
      vec3 normal=normalize(vec3(offset.x,1.,offset.y));
      return reflect(normalize(incident),normal);
    }
    // Up to 16 depth reads. Bracket the first crossing with 12 probes,
    // bisect three times, then check the interpolated surface itself.
    vec3 wetReflection(vec3 world,vec3 direction){
      vec3 start=(clipFromWorld*vec4(world,1.)).xyw;
      vec3 stepRay=(clipFromWorld*vec4(direction,0.)).xyw;
      // Stop at the frustum edge. The last coarse step can straddle a
      // window and the screen boundary as the camera turns.
      vec2 leave=min((start.z-start.xy)/max(stepRay.xy-stepRay.z,vec2(.00001)),
                     (start.z+start.xy)/max(-stepRay.xy-stepRay.z,vec2(.00001)));
      float end=min(48.,min(leave.x,leave.y));
      float low=.12,front=0.,high=.32;
      for(int i=0;i<12;i++){
        high=min(end,high*1.435+.14);
        vec3 p=start+stepRay*high;
        if(p.z<=near || high<=low)break;
        vec2 uv=p.xy/p.z*.5+.5;
        float back=p.z-lz(texture2D(d,uv).r);
        if(back<=0.){
          low=high;
          front=back;
          continue;
        }
        for(int j=0;j<3;j++){
          float mid=.5*(low+high);
          p=start+stepRay*mid;
          float gap=p.z-lz(texture2D(d,p.xy/p.z*.5+.5).r);
          if(gap>0.){high=mid;back=gap;}
          else{low=mid;front=gap;}
        }
        // A foreground silhouette can cross the ray without touching it.
        // On a miss keep the sky and local lights already in the paving.
        float hit=mix(low,high,-front/max(.00001,back-front));
        p=start+stepRay*hit;
        uv=p.xy/p.z*.5+.5;
        float error=abs(p.z-lz(texture2D(d,uv).r));
        float thickness=min(.38,.075+.011*hit);
        float edge=max(abs(uv.x-.5),abs(uv.y-.5));
        float certainty=(1.-smoothstep(.41,.5,edge))*(1.-smoothstep(.33*thickness,thickness,error));
        return vec3(uv,certainty*(1.-smoothstep(36.,48.,hit)));
      }
      return vec3(0.);
    }
    vec3 streetLight(vec3 c,float depth,float z,float film){
      vec4 w=worldFromClip*vec4(vUv*2.-1.,depth*2.-1.,1.);
      vec3 world=w.xyz/w.w, ray=world-eye;
      vec3 N=normalize(cross(dFdx(world),dFdy(world)));
      vec3 shafts=vec3(0.);
      if(mistGain>0. && uShadowOn>.5){
        float reach=length(ray);
        shafts=uSunCol*softenMist(sunMist(normalize(ray),reach),reach);
      }
      if(depth>=1.)return c+shafts;
      // Only trace through depressions on upward facing pavement. Fade at the
      // border and reject foreground objects that occlude the reflected ray.
      if(reflections>.5 && uShower>.01 && z<38. && N.y>.92 && ray.y<-.95 && ray.y> -5.){
        float fine=texture2D(uNoise,world.xz*.63).r-.5;
        float basin=texture2D(uNoise,world.xz*.039).r+.32*texture2D(uNoise,world.zx*.17).r+.15*fine;
        float wet=smoothstep(.695,.84,basin+uShower*.116)*(1.-smoothstep(25.,38.,z))*film;
        if(wet>.01 && !inCabin(world) && !underCover(world)){
          vec2 rain=vec2(0.);
          if(uShower>.01 && z<14.) {
            rain=(ripple(world.xz*1.6)+ripple(world.zx*2.15+.38).yx)*uShower*(1.-smoothstep(6.,14.,z));
          }
          if(z<10.){
            for(int i=0;i<4;i++){
              vec4 foot=uFootfalls[i];
              float age=mod(streetClock-foot.z+3600.,3600.);
              if(foot.w<=0.||age>.95)continue;
              vec2 offset=world.xz-foot.xy;
              float r=length(offset),dr=r-.065-.59*age;
              float wake=cos(91.*dr)*exp(-abs(dr)*19.)*foot.w*(1.-age);
              rain+=offset/max(.01,r)*wake;
            }
          }
          c+=vec3(.15,.19,.22)*wet*length(rain);
          vec3 reflected=puddleRay(ray,rain*.039+vec2(.007,.009)*fine);
          // A steep wave at grazing incidence can send a ray back into
          // the ground. Keep the existing paving light on that side.
          vec3 hit=reflected.y>0. ? wetReflection(world,reflected) : vec3(0.);
          hit.z*=smoothstep(0.,.025,reflected.y);
          if(hit.z>0.){
            vec3 light=texture2D(m1,hit.xy).rgb;
            c=mix(c,light,wet*hit.z*(.22+.48*pow(1.-abs(reflected.y),3.)));
          }
        }
      }
      float dist=length(ray);
      // Looking down from the balloon or canopy crosses a shallow layer
      // of mist. Keep the existing falloff along horizontal streets.
      float layer=exp(-max(0.,ray.y)*.13)*min(1.,35./max(1.,-ray.y));
      float bank=texture2D(uNoise,world.xz*.008-vec2(time*.004,time*.001)).r;
      float mist=1.-exp(-max(0.,dist-4.)*(.00021+(.0002+bank*.00024+uShower*.009)*layer));
      vec3 atmosphere=mix(hazeColour(ray),vec3(.29,.375,.46)*(1.-night*.82),uShower*.67);
      return mix(c,atmosphere,mist*.71)+shafts;
    }
    void main(){ vec2 p=vUv-.5; float depth=texture2D(d,vUv).r, z=lz(depth); vec4 scene=texture2D(t,vUv); vec3 c=scene.rgb;
      if(shutter>0.)c=bikeEdges(c,depth,z);
      float occlusion=depth<.99999 ? (1.-texture2D(a,vUv).r)*aoK : 0.;
      vec3 surface=c;
      if(uStreet<.5 && depth<1. && occlusion>0.){
        vec4 world=worldFromClip*vec4(vUv*2.-1.,depth*2.-1.,1.);
        // The scene already includes fog. Only light from the surface receives contact shadows.
        surface=max(vec3(0.),c-hazeColour(world.xyz/world.w-eye)*fogAmount(world.xyz/world.w,eye));
      }
      c-=surface*vec3(1.,.985,.96)*occlusion;
      if(uStreet>.5)c=streetLight(c,depth,z,clamp(scene.a,0.,1.));
      float df=dof*.8*smoothstep(.22,.74,abs(z-foc)/foc*1.6+abs(p.y)*.3-.10);
      // A drone lens keeps more of the frame in focus than a tilt-shift lens.
      if(${CITY.id === 'leuven'} && uStreet<.5) df*=.28;
      if(df>.01){ vec3 bl=mix(c,texture2D(m1,vUv).rgb,smoothstep(0.,.55,df)); c=mix(bl,texture2D(m2,vUv).rgb,smoothstep(.55,1.2,df)); }
      c+=texture2D(b,vUv).rgb*bloom; c*=expo; c+=flash*vec3(.05,.055,.07);
      c*=1.-dot(p*vec2(.9,1.),p*vec2(.9,1.))*.36; c=agx(c); c=mix(c,c*vec3(1.025,1.,.965)+vec3(0.,.002,.005),1.-night*.6);
      if(uStreet>.5){
        float l=dot(c,vec3(.2126,.7152,.0722));
        c=mix(vec3(l),c,1.08);
        c=(c-.42)*1.04+.42+vec3(.004,.009,.012);
      }
      if(${CITY.id === 'leuven'} && uStreet<.5){
        float l=dot(c,vec3(.2126,.7152,.0722));
        // Daylight white balance and a deeper photographic toe. Preserve
        // the colour of the low sun during real-time dawn and dusk.
        float daylight=1.-soft;
        vec3 balanced=mix(vec3(l),c,.92)*vec3(.958,1.016,1.091);
        balanced=(balanced-.53)*1.14+.53;
        balanced+=vec3(.008,.025,.035)*(1.-smoothstep(.15,.55,l));
        // Beyond the focal plane, let distant districts recede into blue air.
        float air=smoothstep(.90,1.53,z/foc)*smoothstep(180.,1550.,z);
        balanced=mix(balanced,vec3(.64,.74,.84),.30*air);
        c=mix(c,balanced,daylight);
      }
      float n=fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(clamp(c,0.,1.)+(n-.5)*.009,1.); }`,
    { t: null, a: null, b: null, m1: null, m2: null, d: null, bloom: 0.05, aoK: 1, night: 0, soft: 0, dof: 1, time: 0, expo: 1, near: 1, far: 2, foc: 1, flash: 0, reflections: 0, clipFromWorld: new THREE.Matrix4(), worldFromClip: new THREE.Matrix4(), eye: new THREE.Vector3() });
  /** Contrast-adaptive sharpening while resampling to the display. */
  private mFinal = this.mat(/* glsl */ `precision highp float; uniform sampler2D t; uniform vec2 px; uniform float sharp; varying vec2 vUv;
    void main(){ vec3 c=texture2D(t,vUv).rgb, n=texture2D(t,vUv+vec2(0.,px.y)).rgb, s=texture2D(t,vUv-vec2(0.,px.y)).rgb, e=texture2D(t,vUv+vec2(px.x,0.)).rgb, w=texture2D(t,vUv-vec2(px.x,0.)).rgb;
      vec3 mn=min(c,min(min(n,s),min(e,w))), mx=max(c,max(max(n,s),max(e,w)));
      vec3 k=sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(1e-4)),0.,1.))*(-1./mix(8.,5.,sharp));
      gl_FragColor=vec4((c+(n+s+e+w)*k)/(1.+4.*k),1.); }`, { t: null, px: new THREE.Vector2(), sharp: 0.5 });

  constructor(private r: THREE.WebGLRenderer) {
    const { uStreet, uFogCol, uFogDen, uHaze, uFocusDist, uHeightBox, uNoise } = U;
    Object.assign(this.mGrade.uniforms, twilightUniforms, cabinUniforms, {
      mistGain: { value: 0 }, shutter: { value: 0 }, bikeFromClip: { value: new THREE.Matrix4() },
      uFootfalls: U.uFootfalls, streetClock: U.uTime, uShadowMap: U.uShadowMap, uShadowMat: U.uShadowMat, uShadowOn: U.uShadowOn,
      uSunCol: U.uSunCol, uSunDir: U.uSunDir, uShower: U.uShower, uRainSlope: U.uRainSlope, uAwningFloor: U.uAwningFloor, uStreet, uFogCol, uFogDen, uHaze, uFocusDist, uHeightBox, uNoise });
    this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  private mat(fs: string, u: Record<string, any>) { return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false }); }

  /** w,h: internal render size · ow,oh: canvas size */
  size(w: number, h: number, ow: number, oh: number) {
    this.w = w; this.h = h; this.ow = ow; this.oh = oh; for (const x of [this.rt, this.refl, this.ao, this.ao2, this.ldr, this.ldr2, ...this.mips, ...this.ups]) x?.dispose(); this.ldr2 = null;
    const mk = (a: number, b: number, extra: any = {}) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...extra });
    this.rt = mk(w, h, { depthBuffer: true, samples: this.samples }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.refl = mk(w / 2, h / 2, { depthBuffer: true }); this.refl.texture.minFilter = this.refl.texture.magFilter = THREE.LinearFilter;
    this.ao = mk(w / 2, h / 2, { type: THREE.UnsignedByteType }); this.ao2 = mk(w / 2, h / 2, { type: THREE.UnsignedByteType }); this.ldr = mk(w, h, { type: THREE.UnsignedByteType });
    this.mips = []; this.ups = []; let a = w / 2, b = h / 2; for (let i = 0; i < 6 && (i === 0 || (a > 8 && b > 8)); i++, a /= 2, b /= 2) { this.mips.push(mk(a, b)); this.ups.push(mk(a, b)); }
    this.glow = bloomRange(w, h, this.mips.length);
  }
  /** Give the edge stage's target back once its mode has faded out. */
  dropEdges() { this.ldr2?.dispose(); this.ldr2 = null; }
  /** Surface edges from depth alone: a pixel is on an edge where the slope to its left and right (or above and below) disagree. */
  private drawEdges(cam: THREE.PerspectiveCamera, look: EdgeLook, time: number, dist: number) {
    const fresh = !this.mEdge;
    this.mEdge ??= this.mat(/* glsl */ `precision highp float; uniform sampler2D t; uniform highp sampler2D d; uniform vec2 px,tf; uniform vec3 line,back; uniform float near,far,foc,k,keep,time; varying vec2 vUv;
      float lz(float z){ return near*far/(far-z*(far-near)); }
      vec3 vp(vec2 u){ float z=lz(texture2D(d,u).r); return vec3((u*2.-1.)*tf*z,-z); }
      float bend(vec3 a,vec3 b){ return 1.-abs(dot(normalize(a),normalize(b))); }
      ${'' /* a fold in a surface is a weak edge, a jump in depth a strong one; the wider the view, the less the weak ones count */}
      float edge(vec2 u,vec2 o){ vec3 P=vp(u); float m=-P.z*tf.y*2.*o.y; vec3 r=vp(u+vec2(o.x,0.))-P, l=P-vp(u-vec2(o.x,0.)), a=vp(u+vec2(0.,o.y))-P, b=P-vp(u-vec2(0.,o.y));
        float weak=mix(.7,.07,smoothstep(.4,2.4,m)); return smoothstep(.012,.09,max(bend(r,l),bend(a,b)))*mix(weak,1.,smoothstep(1.5,9.,max(length(r-l),length(a-b))/m)); }
      void main(){ vec3 c=texture2D(t,vUv).rgb; float z=lz(texture2D(d,vUv).r);
        float e=edge(vUv,px), halo=edge(vUv,px*2.6);
        ${'' /* lines thin out behind the point of focus, where buildings shrink to a few pixels and everything would be an edge */}
        float reach=1.-.93*smoothstep(foc*1.05,foc*2.6,z), close=1.-smoothstep(foc*.7,foc*1.5,z), lum=dot(c,vec3(.2126,.7152,.0722));
        vec3 w=back+line*((e+halo*.3*close)*reach+pow(lum,2.)*keep); w+=vec3(.5,.18,.45)*e*reach*close*.5;
        ${'' /* fading in: rows of the picture switch over a few at a time */}
        float n=fract(sin(dot(vec2(floor(vUv.y*140.),floor(time*26.)),vec2(12.9898,78.233)))*43758.5453);
        gl_FragColor=vec4(mix(c,min(w,vec3(1.)),clamp(k*1.7-n*.7,0.,1.)),1.); }`, { t: null, d: null, px: new THREE.Vector2(), tf: new THREE.Vector2(), line: new THREE.Vector3(), back: new THREE.Vector3(), near: 1, far: 2, foc: 1, k: 0, keep: 0, time: 0 });
    this.ldr2 ??= new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.UnsignedByteType, depthBuffer: false });
    const u = this.mEdge.uniforms, th = Math.tan((cam.fov * Math.PI) / 360); u.t.value = this.ldr.texture; u.d.value = this.rt.depthTexture; u.px.value.set(1 / this.w, 1 / this.h); u.tf.value.set(th * cam.aspect, th);
    u.line.value.fromArray(look.line); u.back.value.fromArray(look.back); u.keep.value = look.keep; u.near.value = cam.near; u.far.value = cam.far; u.foc.value = dist; u.k.value = this.edgeK; u.time.value = time % 1000;
    this.pass(this.mEdge, this.ldr2);
    if (fresh) { const d = (this.r.properties.get(this.mEdge) as any)?.currentProgram?.diagnostics; if (d && !d.runnable) throw new Error('shader did not compile'); }
    return this.ldr2;
  }
  // Sample the frame the player actually saw, including the detailed city
  // meshes. Read a single packed pixel only on a third-person trigger press.
  private sightPixel = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private sightBytes = new Uint8Array(4);
  private sightMaterial = this.mat(`
    uniform highp sampler2D sceneDepth;
    void main() {
      float z = texture2D(sceneDepth, vec2(.5)).r;
      float packedDepth = floor(z * 16777215.);
      gl_FragColor = vec4(floor(packedDepth / 65536.), mod(floor(packedDepth / 256.), 256.),
                          mod(packedDepth, 256.), 255.) / 255.;
    }`, { sceneDepth: null });
  centerDepth(camera: THREE.PerspectiveCamera) {
    const previous = this.r.getRenderTarget();
    this.sightMaterial.uniforms.sceneDepth.value = this.rt.depthTexture;
    try {
      this.pass(this.sightMaterial, this.sightPixel);
      this.r.readRenderTargetPixels(this.sightPixel, 0, 0, 1, 1, this.sightBytes);
    } finally {
      this.r.setRenderTarget(previous);
      this.sightMaterial.uniforms.sceneDepth.value = null;
    }
    const [r, g, b] = this.sightBytes;
    const depth = (r * 65536 + g * 256 + b) / 16777215;
    return camera.near * camera.far / (camera.far - depth * (camera.far - camera.near));
  }
  /** Names for an active capture, including all levels of the bloom pyramid. */
  passName(target: THREE.WebGLRenderTarget | null) {
    if (!target) return 'output';
    if (target === this.rt) return 'scene';
    if (target === this.refl) return 'planarReflection';
    if (target === this.ao || target === this.ao2) return 'occlusion';
    if (this.mips.includes(target) || this.ups.includes(target)) return 'bloom';
    if (target === this.ldr) return 'grade';
    if (target === this.ldr2) return 'edges';
    return 'other';
  }

  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, o: { night: number; soft: number; dist: number; time: number; expo: number; flash: number; mistGain?: number; contactAO?: boolean; ride?: BikeExposure }, glass?: GlassOverlay) {
    const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); const D = this.rt.depthTexture;
    const aoEnabled = this.aoOn || o.contactAO;
    if (aoEnabled) {
      let u = this.mAo.uniforms; u.d.value = D; u.px.value.set(1 / this.w, 1 / this.h); u.ip.value.copy(cam.projectionMatrixInverse);
      u.contact.value = o.contactAO ? 1 : 0;
      // Local roof valleys cast short contact shadows. Broader occlusion gives city blocks relief at overview scale.
      const mapRadius = Math.min(90, 10 + o.dist * .0035);
      u.rad.value = o.contactAO ? .68 : mapRadius * (.5 + .5 * THREE.MathUtils.smoothstep(o.dist, 1500, 4000));
      this.pass(this.mAo, this.ao);
      u = this.mBlur.uniforms; u.t.value = this.ao.texture; u.d.value = D; u.px.value.set(1 / this.ao.width, 1 / this.ao.height); u.near.value = cam.near; u.far.value = cam.far; this.pass(this.mBlur, this.ao2);
    }
    let src: THREE.WebGLRenderTarget = this.rt;
    this.mips.forEach((m, i) => { const u = this.mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i === 0 ? 1 : 0; this.pass(this.mDown, m); src = m; });
    let up = this.mips[this.mips.length - 1];
    for (let i = this.mips.length - 2; i >= 0; i--) {
      const u = this.mUp.uniforms;
      u.t.value = up.texture;
      u.b.value = this.mips[i].texture;
      u.contribution.value = i === this.mips.length - 2 ? this.glow.last : 1;
      u.px.value.set(this.glow.radius / up.width, this.glow.radius / up.height);
      this.pass(this.mUp, this.ups[i]);
      up = this.ups[i];
    }
    const u = this.mGrade.uniforms; u.t.value = this.rt.texture; u.d.value = D; u.a.value = this.ao2.texture; u.b.value = up.texture; u.m1.value = this.mips[0].texture; u.m2.value = (this.mips[1] ?? this.mips[0]).texture;
    u.reflections.value = this.reflOn ? 1 : 0;
    u.mistGain.value = this.reflOn ? (o.mistGain ?? 1) : 0;
    u.clipFromWorld.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    u.worldFromClip.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    u.shutter.value = o.ride?.shutter ?? 0;
    if (o.ride) u.bikeFromClip.value.multiplyMatrices(o.ride.earlier, u.worldFromClip.value);
    u.eye.value.setFromMatrixPosition(cam.matrixWorld);
    u.bloom.value = this.bloomOn ? (0.012 + 0.03 * o.night) * this.glow.gain : 0; u.aoK.value = aoEnabled ? (o.contactAO ? .69 : 1 - 0.4 * o.night) : 0; u.night.value = o.night; u.soft.value = Math.max(o.night, o.soft); u.dof.value = this.dof * this.dofMax; u.time.value = o.time; u.expo.value = o.expo; u.near.value = cam.near; u.far.value = cam.far; u.foc.value = o.dist; u.flash.value = o.flash;
    this.pass(this.mGrade, this.ldr);
    // The full-size graded target is bound now. The street depth and
    // filtered half-size colour are both safe to sample without a copy.
    if (glass && D) glass(r, cam, this.mips[0].texture, D, o.expo);
    let out = this.ldr; if (this.edgeK > 0 && this.edges) { try { out = this.drawEdges(cam, this.edges, o.time, o.dist); } catch (e) { console.warn('edge stage off:', e); this.edges = null; this.edgeK = 0; this.edgeFailed = true; } }
    const f = this.mFinal.uniforms; f.t.value = out.texture; f.px.value.set(1 / this.w, 1 / this.h); f.sharp.value = this.sharp; this.pass(this.mFinal, null);
  }
}
