import { motorwayPoint, motorwayBearing, rennesBearing, rennesPoint } from '../../../shared/rennes.ts';

const west = motorwayPoint(0,0);
const cw = Math.cos(motorwayBearing).toFixed(8), sw = (-Math.sin(motorwayBearing)).toFixed(8);
const centre = rennesPoint(0, 0);
const c = Math.cos(rennesBearing).toFixed(8);
const s = (-Math.sin(rennesBearing)).toFixed(8);

// The lower street crosses the deck obliquely. The approach ramps also
// have pavement ribbons baked on the lower terrain. Keep those markings
// out of the street below and carry its kerbs through the whole opening.
export const rennesStreet = /* glsl */ `
  vec2 gate=vec2(99.);
  vec2 westGate=vec2(99.);
  float lane=99.;
  float cover=0.;
  if (all(lessThan(abs(vW.xz-vec2(${centre.x},${centre.z})),vec2(46.)))) {
    vec2 uv=mat2(${c},${s},${s},-${c})*(vW.xz-vec2(${centre.x},${centre.z}));
    gate=vec2(uv.x,uv.y-.066*uv.x+.284);
    if(vW.y<52.65 && abs(gate.y)<10.7 && abs(gate.x)<11.1 && m!=38) {
      cover=1.-smoothstep(5.,11.1,abs(gate.x));
      m=abs(gate.y)<4.32 ? 30 : 27;
      feature=m; baseSurface=false; finish=0;
    }
  } else if (all(lessThan(abs(vW.xz-vec2(${west.x},${west.z})),vec2(49.)))) {
    vec2 uv=mat2(${cw},${sw},${sw},-${cw})*(vW.xz-vec2(${west.x},${west.z}));
    westGate=vec2(uv.x,uv.y-.108*uv.x);
    if(vW.y<63.1 && abs(westGate.y-.41)<21.8 && abs(westGate.x)<11.08 && m!=38) {
      lane=min(abs(westGate.y-6.1),abs(westGate.y+7.42));
      float cycle=min(abs(westGate.y-17.57),abs(westGate.y+16.88));
      cover=1.-smoothstep(5.,11.06,abs(westGate.x));
      m=lane<5.12?30:cycle<1.46?28:27;
      feature=m; baseSurface=false; finish=0;
    }
  }`;

// Original riverside mural. A row of gables, a setting sun and two
// interwoven ribbons run along the walls below the ring on both sides.
export const rennesConcrete = /* glsl */ `
  if(m==38 && abs(westGate.x)<11.16 && abs(westGate.y)<45.){
    float h=vW.y-64.2275+.029*(westGate.y+.108*westGate.x);
    bool roof=abs(westGate.y-.41)<21.78 && abs(h)<.066;
    vec2 p=roof?westGate:vec2(abs(westGate.x)>10.95?westGate.y:westGate.x,h);
    vec2 seam=abs(fract(p*vec2(.48,.83))-.5);
    float grout=1.-smoothstep(.006,.011+px*.5,min(seam.x,seam.y));
    alb=vec3(.29,.284,.272)*(.83+.18*noise(p*15.)+.16*noise(p*.47)-.25*grout);
    if(roof){
      vec2 lamp=abs(vec2(abs(westGate.y)-11.9,mod(westGate.x+2.75,5.5)-2.75));
      float panel=1.-smoothstep(.115,.166+px,max(lamp.x,lamp.y-.79));
      emit+=vec3(1.,.82,.58)*panel*(1.46+uNight);
    }else if(h<-.6 && abs(westGate.y-.41)>21.55){
      float stripe=abs(h+1.93+.49*sin(p.x*.48));
      alb=mix(alb,vec3(.068,.27,.25),1.-smoothstep(.12,.15+px,stripe));
      alb=mix(alb,vec3(.79,.54,.11),1.-smoothstep(.026,.05+px,abs(stripe-.25)));
    }
  }
  if(m==38 && abs(gate.x)<11.2 && abs(gate.y)<42.){
    float h=vW.y-47.46+.028*gate.y;
    bool soffit=abs(gate.y)<10.69 && h>5.47 && h<5.86;
    float along=soffit ? gate.x : abs(gate.x)>10.95 ? gate.y : gate.x;
    float up=soffit ? gate.y : h;
    float join=min(abs(fract(along*.33)-.5)*3.,abs(fract(up*.72)-.5)*1.39);
    float grain=noise(vec2(along,up)*19.);
    float seam=1.-smoothstep(.004,.019+px,join);
    alb=vec3(.29,.284,.272)*(.84+.19*grain+.13*noise(vec2(along,up)*.77)-.29*seam);
    if(h<5.52 && abs(gate.y)>10.58){
      float a=along*sign(gate.y);
      vec3 ink=mix(vec3(.94,.56,.14),vec3(.096,.347,.449),smoothstep(.69,5.2,h));
      float sun=length(vec2(a-3.59,h-3.32));
      ink=mix(ink,vec3(1.,.706,.243),1.-smoothstep(1.14,1.14+px,sun));
      float house=floor(a*.87);
      float roof=1.86+.84*h11(house+74.)+1.12*max(0.,.49-abs(fract(a*.87)-.5));
      float spire=4.94-4.9*abs(a+2.123);
      if(abs(a+2.123)<.321) roof=max(roof,max(spire,3.54));
      if(h<roof){
        ink=mix(vec3(.028,.079,.12),vec3(.084,.187,.241),h11(house+39.));
        vec2 win=abs(fract(vec2(a*2.61,h*2.1))-.5);
        if(h<roof-.46 && win.x<.19 && win.y<.31) ink=vec3(.868,.482,.149);
      }
      float wave=1.24+.32*sin(a*1.173)+.16*sin(a*2.08);
      if(h<wave) ink=mix(vec3(.021,.165,.266),vec3(.036,.488,.531),smoothstep(.01,.32,wave-h));
      if(abs(h-wave+.17)<.049) ink=vec3(.734,.886,.814);
      float painted=smoothstep(.15,.43,h)*(1.-smoothstep(4.85,5.15,h));
      alb=mix(alb,ink*(.9+.11*grain-.16*seam),painted);
    }
    if(soffit){
      vec2 lamp=abs(vec2(abs(gate.y)-4.96,mod(gate.x+2.75,5.5)-2.75));
      float panel=1.-smoothstep(.089,.125+px,max(lamp.x,lamp.y-.569));
      emit+=vec3(.99,.835,.598)*panel*(1.46+uNight);
    }
  }`;
