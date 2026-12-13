import { CITY } from '../../../shared/city.ts';
import * as THREE from 'three';
import { COMMON_FRAG, COMMON_VERT, FAR_TILE_MASK, ROOM_MASK, U } from './env.ts';

const VERT = COMMON_VERT + /* glsl */ `
attribute vec4 roofNormal;
varying vec3 vRoofNormal;
attribute vec4 pos4; attribute vec4 attr; varying vec3 vW; varying vec3 vP; varying float vH; varying vec4 vA; varying vec2 vL;
void main(){ vec3 p=pos4.xyz;
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vP=p*2047.9375; vL=vP.xz; vH=pos4.w*4095.875; vA=floor(attr*255.+.5); vRoofNormal=roofNormal.xyz; gl_Position=projectionMatrix*viewMatrix*w;
 }`;

// styles: 0 wood 1 brick 2 brownstone 3 stone 4 concrete 5 glass 6 industrial 7 civic 8 structure 9 modern
const FRAG = COMMON_FRAG + ROOM_MASK + /* glsl */ `
varying vec3 vRoofNormal;
varying vec3 vW; varying vec3 vP; varying float vH; varying vec4 vA; varying vec2 vL; uniform float uMode,uMaskLo;
uniform float uStreetMaterials;
uniform sampler2D uBrick,uBrickNormal,uPlaster,uRoofTile,uTownHallRelief;
uniform float uTownHallReady;
vec3 pick(vec3 a,vec3 b,vec3 c,vec3 d,float r){return r<.25?a:r<.5?b:r<.75?c:d;}
vec3 windowRoom(vec2 pane, vec2 bay, vec2 sight, float id){
  float height=bay.y-.27;
  vec2 opening=vec2(pane.x*bay.x,pane.y*bay.y+height*.56);
  vec2 ray=-sight;
  vec2 divisor=mix(vec2(-1.),vec2(1.),step(vec2(0.),ray))*max(abs(ray),vec2(.0001));
  vec2 walls=vec2(sign(divisor.x)*bay.x*.58,divisor.y<0.?0.:height);
  vec2 crossing=(walls-opening)/divisor;
  float back=2.2+1.05*id;
  float depth=min(back,min(crossing.x,crossing.y));
  vec2 at=opening+ray*depth;
  vec3 room=mix(vec3(.147,.152,.137),vec3(.194,.155,.118),id);
  if(depth==crossing.y){
    float grain=.8+.23*noise(vec2(at.x*8.,depth*.16)+id);
    room=ray.y<0.?vec3(.139,.099,.071)*grain:vec3(.187,.181,.164);
  }else if(depth==crossing.x){
    room*=.84+.24*exp(-depth*.7);
  }else{
    vec2 print=abs(at-vec2((id-.41)*bay.x,1.52+.30*id));
    float framed=(1.-smoothstep(.20,.24,print.x))*(1.-smoothstep(.26,.31,print.y));
    room=mix(room,vec3(.069,.054,.041),framed*.87);
  }
  float fabricX=opening.x+ray.x*.22;
  float fold=.69+.31*cos(fabricX*54.+cos(fabricX*17.)*.35);
  float fabric=smoothstep(.15,.20,abs(fabricX+.15*(id-.5)))*smoothstep(.38,.60,id);
  vec3 cloth=mix(vec3(.34,.28,.21),vec3(.24,.26,.23),fract(id*7.7));
  room*=.56+.44*exp(-depth*.75);
  return mix(room,cloth*(.68+.26*fold),fabric*.94);
}
void main(){
  REFLCLIP
  if(uStreet>.5 && shopOpening(vW))discard;
  if(uMode>1.5&&farMasked(vL,uMaskLo)) discard;
  vec3 N=normalize(cross(dFdx(vP),dFdy(vP))); vec3 V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N;
  vec3 geometryNormal=N;
  int st=int(vA.x+.5); float r=floor(vA.y+.5)/255., H=floor(vA.z+.5); int tint=int(vA.w+.5); bool surveyedRoof=tint>=32; if(surveyedRoof) tint-=32; float r2=fract(r*7.31+.13), r3=fract(r*17.7+.41); float px=max(length(dFdx(vP)),length(dFdy(vP)));
  vec3 wall,roof; float fh=3.3, ww=2.6, wf=.46, wfh=.5; float glass=0.;
  if(st==0){ wall=pick(vec3(.72,.69,.60),vec3(.62,.64,.60),vec3(.76,.72,.65),vec3(.50,.55,.57),r); wall=mix(wall,pick(vec3(.62,.47,.36),vec3(.66,.60,.42),vec3(.44,.50,.43),vec3(.80,.79,.75),r2),step(.55,r3)); roof=pick(vec3(.30,.28,.27),vec3(.37,.33,.30),vec3(.34,.35,.36),vec3(.42,.34,.29),r2); fh=2.9; ww=2.9; wf=.3; wfh=.42; }
  else if(st==1){ wall=pick(vec3(.43,.235,.18),vec3(.50,.295,.225),vec3(.39,.225,.18),vec3(.54,.37,.29),r); roof=pick(vec3(.34,.32,.31),vec3(.46,.44,.42),vec3(.28,.27,.27),vec3(.52,.50,.47),r2); fh=3.2; ww=2.3; wf=.38; wfh=.52; }
  else if(st==2){ wall=pick(vec3(.40,.25,.20),vec3(.46,.30,.23),vec3(.52,.36,.28),vec3(.42,.22,.17),r); roof=pick(vec3(.30,.29,.29),vec3(.36,.36,.38),vec3(.41,.38,.35),vec3(.27,.26,.27),r2); fh=3.4; ww=2.2; wf=.42; wfh=.56; }
  else if(st==3){ wall=pick(vec3(.72,.67,.58),vec3(.66,.61,.53),vec3(.76,.72,.65),vec3(.60,.56,.50),r); roof=vec3(.48,.47,.45); fh=3.6; ww=2.4; wf=.42; wfh=.55; }
  else if(st==4){ wall=pick(vec3(.60,.58,.54),vec3(.66,.63,.57),vec3(.54,.53,.51),vec3(.58,.52,.46),r); roof=vec3(.50,.49,.47); fh=3.5; ww=2.2; wf=.62; wfh=.5; }
  else if(st==5){ wall=pick(vec3(.22,.30,.36),vec3(.28,.36,.40),vec3(.18,.24,.30),vec3(.34,.38,.40),r); roof=vec3(.42,.43,.44); fh=3.9; ww=1.6; wf=.88; wfh=.84; glass=1.; }
  else if(st==6){ wall=pick(vec3(.60,.59,.56),vec3(.52,.42,.35),vec3(.66,.64,.60),vec3(.48,.50,.52),r); roof=pick(vec3(.60,.60,.59),vec3(.70,.70,.69),vec3(.50,.50,.50),vec3(.44,.43,.42),r2); fh=4.6; ww=5.5; wf=.4; wfh=.28; }
  else if(st==7){ wall=pick(vec3(.70,.66,.58),vec3(.55,.31,.24),vec3(.64,.62,.58),vec3(.73,.70,.64),r); roof=pick(vec3(.40,.39,.38),vec3(.38,.46,.42),vec3(.45,.43,.41),vec3(.32,.33,.35),r2); fh=3.9; ww=3.; wf=.4; wfh=.56; }
  else if(st==8){ wall=vec3(.62,.60,.57); roof=vec3(.60,.585,.56); wf=0.; }
  else { wall=pick(vec3(.56,.55,.53),vec3(.64,.60,.55),vec3(.40,.38,.37),vec3(.58,.40,.31),r); roof=vec3(.52,.51,.49); fh=3.4; ww=2.1; wf=.6; wfh=.62; glass=.35; }
  if(tint==2){ wall=vec3(.13,.21,.30); fh=3.8; ww=1.5; wf=.97; wfh=.9; glass=1.; }
  if(tint==9){ wall=vec3(.84,.84,.82); roof=vec3(.80,.80,.78); }
  wall=mix(vec3(dot(wall,vec3(.333))),wall,.92); wall*=.92+.18*r3;
  if(${CITY.id === 'leuven'} && uStreet<.5 && tint==0 && st!=5 && st!=8){
    // Linear reflectance of brick, render and dressed stone.
    vec3 masonry=mix(wall,wall*wall*vec3(.92,.96,1.),.78);
    float value=dot(masonry,vec3(.2126,.7152,.0722));
    wall=mix(wall,mix(vec3(value),masonry,.72),1.-uNight);
  }
  if(surveyedRoof && vRoofNormal.y>0.){
    vec3 smoothN=normalize(vRoofNormal);
    float agreement=dot(N,smoothN);
    N=normalize(mix(N,smoothN,.64*smoothstep(.80,.96,agreement)));
  }
  float up=N.y, spec=0.; vec3 alb; vec3 emit=vec3(0.); float ao=1.;
  if(surveyedRoof && H<22. && r3>.61 && st<=3) roof=mix(roof,vec3(.46,.25,.19),.73);
  if(up>.32 || surveyedRoof){ alb=roof*(.9+.2*r3); float pitched=1.-smoothstep(.93,.985,up); alb*=.94+.1*noise(vP.xz*.07+r);
    // Aerial Leuven. Pitch separates tiled rows from the broad, bituminous
    // roofs behind them. Keep the material choice stable across tile boundaries.
    if(${CITY.id === 'leuven'} && uStreet<.5 && tint==0 && st!=8){
      vec3 fired=mix(vec3(.185,.067,.041),vec3(.49,.166,.081),r2);
      vec3 slate=mix(vec3(.056,.067,.083),vec3(.205,.222,.241),r);
      vec3 flatRoof=mix(vec3(.075,.079,.083),vec3(.36,.36,.35),r2*r2);
      float tiled=step(.54,r3)*(1.-smoothstep(20.,32.,H));
      vec3 finish=mix(flatRoof,mix(slate,fired,tiled),pitched);
      float variation=.80+.25*noise(vW.xz*.08+r)+.15*noise(vW.xz*.42);
      alb=mix(alb,finish*variation,.94*(1.-uNight));
    }
    if(uStreet>.5 && uStreetMaterials>.5 && tint==0){
      vec2 uv=(r2>.5?vW.xz:vW.zx)/2.5+vec2(r,r3);
      vec3 tile=texture2D(uRoofTile,uv).rgb;
      float slate=dot(tile,vec3(.2126,.7152,.0722));
      vec3 tileColour=mix(vec3(.8,.88,.95)*slate*.85,mix(tile*.81,vec3(slate)*vec3(1.16,.94,.86),.27),step(.49,r3));
      alb=mix(alb,tileColour,pitched);
    }
    // Let subpixel courses average into the roof tone at distance and grazing angles.
    float courses=vP.y*3.2;
    float courseDetail=1.-smoothstep(.15,.80,fwidth(courses));
    alb*=1.-.045*pitched*courseDetail*cos(courses*6.2831853);
    if(st!=0&&st!=8){ float g=h21(floor(vP.xz/5.)+r*91.); alb=mix(alb,alb*.72,(1.-pitched)*step(.94,g)*(1.-smoothstep(.8,3.,px))); } ao=1.;
  } else {
    ${'' /* the facade tangent comes from a quantized bearing, so windows hold still however noisy the derivative normal is */}
    float th=floor(atan(N.x,-N.z)*162.97466+.5)/162.97466; vec2 tq=vec2(cos(th),sin(th)); float u=dot(vP.xz,tq);
    // Derivative bearings jitter at street scale on long near-coplanar walls.
    // Dominant-axis projection keeps window bays and mullions fixed in metres.
    if(uStreet>.5)u=abs(N.x)>.713?vP.z:vP.x; float v=vH; alb=wall;
    vec3 surfaceN=N;
    if(uStreet>.5 && uStreetMaterials>.5 && st!=5 && st!=8){
      // One photo tile spans three metres, including its original mortar joints.
      vec2 uv=vec2(u,v)/3.+vec2(r,r3);
      bool clay=tint==0 && (st==1 || st==2 || ((st==0||st==3||st==7)&&r2<.58));
      if(clay){
        vec3 brick=texture2D(uBrick,uv).rgb;
        float light=dot(brick,vec3(.2126,.7152,.0722));
        alb=mix(brick,vec3(light)*vec3(1.22,1.,.86),.2+.22*r3)*(.83+.52*r);
        vec2 relief=texture2D(uBrickNormal,uv).rg*2.-1.;
        vec3 tangent=normalize(vec3(N.z,0.,-N.x));
        if((abs(N.x)>.713?tangent.z:tangent.x)<0.)tangent=-tangent;
        surfaceN=normalize(N+.42*(tangent*relief.x+vec3(0.,relief.y,0.)));
      }else{
        vec3 plaster=texture2D(uPlaster,uv*1.6).rgb;
        float grain=dot(plaster,vec3(.2126,.7152,.0722));
        alb=wall*clamp(.61+1.35*grain,.62,1.34);
      }
      // Water-darkened stone skirting, with joints and a horizontal drip edge.
      float skirting=(1.-smoothstep(.40,.48,v))*step(.035,v);
      float joint=1.-smoothstep(.008,.025,min(fract(u/.82),1.-fract(u/.82)));
      vec3 blueStone=vec3(.19,.207,.216)*(.82+.35*noise(uv*1.52))*(1.-.26*joint);
      alb=mix(alb,blueStone,skirting*.89);
      float damp=(1.-smoothstep(.24,1.45,v))*(.25+.75*noise(vec2(u*.026,r)));
      alb*=1.-damp*.34;
    }
    float win=0., lum=0., id=0.; float top=step(v,H-.5);
    if(wf>.01&&v>0.){
      float fu=u/ww, fv=v/fh; vec2 ce=floor(vec2(fu,fv)); vec2 fr=fract(vec2(fu,fv))-.5; float ax=px/ww, ay=px/fh; float lod=smoothstep(.95,.34,max(ax,ay*.8)), lodF=smoothstep(1.25,.5,ay);
      float wx=smoothstep(wf*.5+ax*.5,wf*.5-ax*.5,abs(fr.x)), wy=smoothstep(wfh*.5+ay*.5,wfh*.5-ay*.5,abs(fr.y-.04)); if(st==5&&r2<.4) wx=1.; if(st==4&&r2>.6) wx=1.;
      ${'' /* too far to resolve windows, a facade still shows its floors as bands of glazing */}
      win=mix(mix(wf*wfh*.92,wy*wf*.96,lodF),wx*wy,lod)*top;
      // The derivative bearing can straddle a quantization bin at eye level.
      // Keep every fragment in a street window on the same curtain and room.
      id=h21(ce+vec2(r*311.,uStreet>.5?0.:floor(th*20.)));
      vec3 gl=mix(vec3(.13,.15,.17),vec3(.26,.31,.35),r3); alb=mix(alb,mix(gl,wall*.55,glass*.35),win*(.86));
      if(uStreet>.5 && uStreetMaterials>.5 && st!=5 && st!=8 && tint!=11 && tint!=12){
        // Masonry reveals, a timber sash and a darker lintel remain legible down the street.
        vec2 halfPane=vec2(wf,wfh)*.5;
        vec2 pane=fr-vec2(0.,.04), edge=abs(pane);
        vec2 aa=max(vec2(ax,ay)*.65,vec2(.002));
        vec2 outer=1.-smoothstep(halfPane+vec2(.028,.022)-aa,halfPane+vec2(.028,.022)+aa,edge);
        float surround=max(0.,outer.x*outer.y-win)*lod*top;
        vec3 stoneFrame=mix(vec3(.32,.29,.24),vec3(.69,.65,.56),r2);
        alb=mix(alb,stoneFrame,surround*.89);
        vec2 inset=1.-smoothstep(halfPane-vec2(.027,.024)-aa,halfPane-vec2(.027,.024)+aa,edge);
        float glazing=inset.x*inset.y*top*lod;
        vec3 joinery=mix(vec3(.066,.077,.07),vec3(.46,.43,.36),step(.51,r3));
        alb=mix(alb,joinery,max(0.,win-glazing)*lod);
        if(glazing>.002){
          vec3 horizontal=normalize(vec3(N.z,0.,-N.x));
          if((abs(N.x)>.713?horizontal.z:horizontal.x)<0.)horizontal=-horizontal;
          float facing=clamp(dot(V,N),.09,1.);
          vec2 sight=clamp(vec2(dot(V,horizontal),V.y)/facing,-3.3,3.3);
          vec3 room=windowRoom(pane,vec2(ww,fh),sight,id);
          float glassAngle=.10+.58*pow(1.-facing,3.6);
          vec3 mirrored=reflect(-V,N);
          float high=smoothstep(-.19,.25,mirrored.y+pane.y*.18);
          vec3 reflection=mix(vec3(.073,.094,.084),vec3(.25,.32,.38),high)*(.78+.36*id);
          float headShadow=1.-.43*smoothstep(halfPane.y-.073,halfPane.y-.016,pane.y);
          vec3 glassColour=mix(room,reflection,glassAngle)*headShadow;
          vec2 sashAA=clamp(aa,vec2(.002),vec2(.012));
          float stile=(1.-smoothstep(.007-sashAA.x,.011+sashAA.x,edge.x))*step(.28,id);
          float sash=(1.-smoothstep(.008-sashAA.y,.014+sashAA.y,abs(pane.y-.045)))*step(.50,id);
          glassColour=mix(glassColour,joinery*1.03,max(stile,sash));
          alb=mix(alb,glassColour,glazing*.97);
        }
        float sillY=-halfPane.y-.037;
        float ledge=(1.-smoothstep(halfPane.x+.038,halfPane.x+.06,edge.x))*(1.-smoothstep(.012,.029+aa.y,abs(pane.y-sillY)));
        alb=mix(alb,stoneFrame*1.22,ledge*lod*top);
      }
      if(st!=5&&px<.45&&lod>.5) alb*=1.-.18*smoothstep(wf*.5+.06,wf*.5,abs(fr.x))*smoothstep(wfh*.5+.02,wfh*.5+.10,-(fr.y-.04)+.02)*(1.-win);
      ${'' /* who is awake: homes peak in the evening, offices in the day with a sparse late floor */}
      float hr=uHour, home=smoothstep(16.,19.5,hr)*(1.-smoothstep(21.8,25.,hr))+(1.-smoothstep(0.,1.2,hr))*.28+smoothstep(5.2,7.,hr)*(1.-smoothstep(7.5,9.5,hr))*.6, off=smoothstep(6.,8.5,hr)*(1.-smoothstep(17.5,21.5,hr))+.11;
      bool office=H>42.||st==5||st==4||st==7||st==6; float occ=office?off*.56+.06:home*.42+.03; if(st==6) occ*=.35; if(st==3) occ*=.8;
      occ*=mix(.12,1.15,smoothstep(.12,.55,fract(r*29.3))); ${'' /* some buildings are simply dark tonight */}
      float fl=h21(vec2(ce.y,r*97.)); float oc=office?occ*(.25+1.15*step(.45,fl)*fl)*(.45+.75*r3):occ*(.5+r3); float on=step(id,oc); float flick=h21(ce+r*13.);
      vec3 lc=office?mix(vec3(1.,.83,.60),vec3(.80,.89,1.),step(.62,h21(vec2(ce.y*.37,r*71.)))*.85):mix(vec3(1.,.58,.26),vec3(1.,.77,.50),flick); if(flick>.965&&!office) lc=vec3(.45,.6,1.);
      float blk=h21(floor(vec2(u/11.,v/(fh*3.)))+r*53.); float Lf=office?step(h21(vec2(ce.y,r*191.)),oc*1.15)*(.3+.6*blk):oc*(.3+1.2*blk*blk);
      float L=mix(mix(oc*(.25+1.3*blk*blk),Lf,lodF),on*(.35+1.1*flick*flick),lod);
      lum=win*L*uLamps*(tint==2?.4:1.); emit+=lc*lum*(office?.95:1.05)*mix(1.,.53,uStreet);
      float floorLine=smoothstep(.06,.0,abs(fract(fv)-.02))*lod; if(st==4||st==3||st==9) alb*=1.-.1*floorLine;
      ${'' /* ground-floor glow for shops */}
      if(uStreet<.5&&(st==1||st==3||st==9||st==5)&&v<4.&&r3>.45) emit+=vec3(1.,.78,.5)*uLamps*.3*smoothstep(.2,1.,v)*(h21(vec2(floor(u/7.),r*31.))>.45?1.:.1)*(1.-smoothstep(1.5,6.,px)*.6);
      if(uStreet>.5 && px<.12 && st!=8){
        float detail=1.-smoothstep(.035,.12,px);
        if(uStreetMaterials<.5){
          vec2 pane=abs(fr-vec2(0.,.04));
          float bars=max(1.-smoothstep(.009,.021,pane.x),1.-smoothstep(.009,.025,abs(fr.y-.12)));
          alb=mix(alb,wall*.52,bars*win*detail);
          float sill=(1.-smoothstep(wf*.5+.03,wf*.5+.065,pane.x))*(1.-smoothstep(.012,.035,abs(fr.y-.04+wfh*.5)));
          alb=mix(alb,wall*1.22,sill*detail);
        }
        float doorX=(fract(u/(ww*3.)+r)-.5)*ww*3.;
        if(v<2.60 && abs(doorX)<.79 && st!=5){
          float aa=max(px*.7,.004), height=2.14+.15*r2;
          float leaf=(1.-smoothstep(.49-aa,.49+aa,abs(doorX)))*(1.-smoothstep(height-aa,height+aa,v));
          float surround=(1.-smoothstep(.64-aa,.64+aa,abs(doorX)))*(1.-smoothstep(height+.12-aa,height+.12+aa,v));
          vec3 stone=vec3(.29,.293,.276)*(.92+.26*noise(vec2(u*6.,v*9.)));
          float chamfer=min(.64-abs(doorX),height+.12-v);
          stone*=mix(1.19,.92,smoothstep(.018-aa,.055+aa,chamfer));
          alb=mix(alb,stone,surround*detail);
          vec3 paint=mix(vec3(.083,.166,.14),vec3(.19,.109,.067),r3);
          vec2 rec=vec2(abs(doorX),abs(v-1.14));
          float rail=max(smoothstep(.39-aa,.44+aa,rec.x),1.-smoothstep(.045-aa,.092+aa,rec.y));
          rail=max(rail,smoothstep(1.-aa,1.08+aa,rec.y));
          float lip=1.-smoothstep(.012+aa,.053+aa,min(.49-abs(doorX),height-v));
          float wood=.94+.09*noise(vec2(doorX*153.,v*3.1));
          vec3 timber=paint*wood*(.79+.31*rail)*(1.-.40*lip);
          float pull=length(vec2((doorX-.33)*1.5,v-1.04));
          timber=mix(timber,vec3(.52,.38,.20),1.-smoothstep(.022-aa,.031+aa,pull));
          float threshold=(1.-smoothstep(.06-aa,.105+aa,v));
          alb=mix(alb,mix(timber,stone*1.06,threshold),leaf*detail);
          // The timber and its stone casing cover the brick relief underneath.
          surfaceN=normalize(mix(surfaceN,N,surround*detail));
          emit*=1.-surround*detail;
          win*=1.-surround*detail;
        }
      }
      spec+=win*((uStreet>.5&&uStreetMaterials>.5&&st!=5&&st!=8&&tint!=11&&tint!=12?.13:.35)+glass*.5);
    }
    N=normalize(mix(surfaceN,N,win));
    if(st==0&&px<.25) alb*=.95+.07*step(.5,fract(v*4.));
    if(st==2&&v<1.4) alb*=.85; if(v>H-.7&&st!=0&&st!=8&&H>6.) alb*=1.1;
    ao=mix(.52,1.,smoothstep(-1.,9.,v)); if(glass>.5) ao=mix(ao,1.,.3);
  }
  if(uStreet>.5 && up<.32 && vH<5.5 && st!=5 && st!=8){
    float horizontal=abs(N.x)>.713?vP.z:vP.x;
    vec2 brick=vec2(horizontal*3.9,vH*12.2); brick.x+=.5*mod(floor(brick.y),2.);
    vec2 seam=min(fract(brick),1.-fract(brick));
    if(uStreetMaterials<.5)alb*=mix(1.,.84+.16*smoothstep(.02,.13,min(seam.x,seam.y)),1.-smoothstep(.02,.09,px));
  }
  // Gothic civic and ecclesiastical facades. Slim lancets, mullions and
  // projecting stone courses are only resolved where the pixel scale permits.
  if(tint==11 || tint==12){
    vec3 stone=vec3(.76,.71,.61);
    vec3 slate=vec3(.255,.285,.31);
    if(uStreet<.5) {
      stone=mix(vec3(.81,.77,.68),vec3(.88,.81,.67),uNight);
      slate=mix(vec3(.123,.14,.164),vec3(.205,.27,.325),uNight);
    }
    bool pinnacle=tint==11 && !surveyedRoof && vH>24.;
    if(surveyedRoof || (tint==12 && up>.32)){
      alb=slate*(.94+.08*noise(vP.xz*.19));
      spec=.12;
    } else {
      float angle=floor(atan(N.x,-N.z)*90.+.5)/90.;
      float along=uStreet>.5?(abs(N.x)>.713?vP.z:vP.x):dot(vP.xz,vec2(cos(angle),sin(angle)));
      float pitch=tint==11?3.6:5.1;
      float storey=tint==11?6.2:13.;
      float across=abs(fract(along/pitch)-.5)*2.;
      float y=fract(max(0.,vH-.65)/storey);
      float arch=.865-.35*pow(across*1.52,1.3);
      float lancet=(1.-smoothstep(.59,.66,across))*smoothstep(.13,.17,y)*(1.-smoothstep(arch-.025,arch+.025,y));
      float mullion=smoothstep(.04,.085,across)*smoothstep(.025,.055,abs(across-.34));
      float glassMask=lancet*mullion;
      float buttress=smoothstep(.76,.89,across);
      float course=1.-smoothstep(.012,.065,min(y,1.-y));
      alb=stone*(.91+.14*buttress+.10*course+.035*noise(vP.xy*2.));
      if(uStreet>.5 && uStreetMaterials>.5){
        float stable=abs(N.x)>.713?vP.z:vP.x;
        vec2 ashlar=vec2(stable/.95,vH/.41);ashlar.x+=.5*mod(floor(ashlar.y),2.);
        vec2 edge=min(fract(ashlar),1.-fract(ashlar));
        float joints=smoothstep(.012,.036+min(.2,px),min(edge.x,edge.y));
        vec3 grain=texture2D(uPlaster,vec2(stable,vH)/2.4).rgb;
        alb*=(.77+.39*dot(grain,vec3(.3,.56,.14)))*(.82+.18*joints);
      }
      if(uStreet>.5 && uStreetMaterials>.5){
        float outer=(1.-smoothstep(.66,.72,across))*smoothstep(.115,.14,y)*(1.-smoothstep(arch+.008,arch+.045,y));
        alb=mix(alb,stone*1.14,max(0.,outer-lancet)*.76);
        float recess=1.-.41*smoothstep(arch-.10,arch-.018,y);
        vec2 lead=fract(vec2(along*.89+vH*1.67,along*.89-vH*1.67));
        vec2 leadEdge=min(lead,1.-lead);
        float lattice=1.-smoothstep(.017,.039+min(.19,px),min(leadEdge.x,leadEdge.y));
        vec3 pane=mix(vec3(.069,.103,.119),vec3(.137,.177,.168),noise(vec2(along,vH)*.59));
        alb=mix(alb,pane*recess*(1.-.34*lattice),glassMask*.95);
      }else alb=mix(alb,vec3(.145,.185,.20),glassMask*.82);
      emit=vec3(.7,.47,.23)*glassMask*uLamps*.13; spec=.10*glassMask;
      if(tint==11 && !pinnacle){
        float room=h21(vec2(floor(along/pitch),floor(vH/storey)));
        emit*=mix(.07,.82,smoothstep(.55,.93,room));
        // The ten surveyed bays of the front house face the market. Other wings
        // of the municipal complex have different elevations and fenestration.
        vec2 delta=vW.xz-vec2(48.2,97.5);
        vec2 axis=vec2(.98450,.17537);
        float longitudinal=dot(delta,axis), transverse=dot(delta,vec2(axis.y,-axis.x));
        if(uStreet>.5 && uTownHallReady>.5 && abs(longitudinal)<15.28 &&
           transverse>6.05 && transverse<6.85 && vW.y<51.22){
          // Continuous limestone plinth beneath three registers of equal bays.
          float bay=(longitudinal+15.10)/3.03, level=(vW.y-29.50)/7.24;
          vec4 carving=texture2D(uTownHallRelief,vec2(bay,level));
          float glazed=clamp(carving.a*2.-1.,0.,1.);
          vec3 limestone=uStreetMaterials>.5 ? texture2D(uPlaster,vec2(longitudinal,vW.y)/2.4).rgb : stone;
          float bed=vW.y/.34;
          vec2 block=fract(vec2(longitudinal/.76+.5*mod(floor(bed),2.),bed));
          vec2 mortar=min(block,1.-block);
          float joint=smoothstep(.008,.04+min(px,.15),min(mortar.x,mortar.y));
          alb=stone*(.76+.34*dot(limestone,vec3(.30,.55,.15)))*(.80+.20*joint);
          ao=.89;
          emit=vec3(0.); spec=.04;
          if(level>=0.){
            vec2 slope=carving.rg*2.-1.;
            vec3 alongWall=normalize(vec3(-N.z,0.,N.x));
            if(dot(alongWall.xz,axis)<0.) alongWall=-alongWall;
            N=normalize(N*sqrt(max(.02,1.-dot(slope,slope)))+alongWall*slope.x+vec3(0.,slope.y,0.));
            ao*=carving.b;
            alb*=.74+.26*carving.b;
            float reflection=.5+.5*clamp(reflect(-V,geometryNormal).y*3.,-1.,1.);
            alb=mix(alb,mix(vec3(.053,.068,.071),vec3(.107,.145,.17),reflection),glazed);
            float light=h21(vec2(floor(bay),floor(level)));
            float interior=mix(.018,.19,smoothstep(.47,.90,light));
            emit=vec3(.92,.64,.34)*glazed*uLamps*interior*carving.b;
            spec=mix(.045,.28,glazed);
          }
        }
      }
      if(pinnacle){ alb=stone*(.84+.16*abs(sin(along*4.))); emit=vec3(0.); }
    }
  }
  if(tint==1&&H>40.&&up>.12&&up<.93&&vH>H*.72){ alb=vec3(.93,.66,.17); spec=.6; emit+=vec3(1.,.72,.28)*uLamps*.3; } ${'' /* only the curved dome is gilded */}
  if(tint==3&&vH>H*.6){ alb=vec3(.88,.87,.83); emit*=0.; spec=0.; }
  if(tint==5&&up<=.32) alb=mix(alb,vec3(.09,.23,.16),.85);
  if(tint==6){ alb=vec3(.92,.92,.94); emit=mix(vec3(1.,.96,.92),vec3(1.,.12,.08),smoothstep(.22,.3,abs(vH/max(H,1.)-.55)))*uLamps*1.4; }
  if(st==8){ ao=.95; if(up>.93){ alb=mix(alb,vec3(.235,.235,.24),.72); emit+=vec3(1.,.72,.42)*uLamps*.12*(.6+.8*noise(vP.xz*.02)); } else emit+=vec3(1.,.8,.55)*uLamps*(tint==9?.09:.03); }
  if(uPlain>0.){ vec3 pc=up>.32?vec3(.80,.78,.73):vec3(.72,.70,.65); alb=mix(alb,pc,uPlain); spec*=1.-uPlain; }
  float sn=uSnow*smoothstep(.45,.8,up)*(st==8?.3:.94); alb=mix(alb,vec3(.88,.90,.94),sn); alb*=1.-.2*uWet*(1.-sn);
  vec3 c=litSurface(alb,N,vW,ao,geometryNormal);
  if(spec>.01){ vec3 R=reflect(-V,N); float fr=.06+.82*pow(1.-max(dot(N,V),0.),4.); vec3 s=sky(vec3(R.x,max(R.y,.02),R.z)); float skyK=mix(.55,1.,smoothstep(-.1,.4,R.y)); s=mix(uGndCol*1.2,s,skyK);
    c=mix(c,s*(.75+.25*r3),spec*fr*(st==5?.95:.6)); c+=uSunCol*pow(max(dot(R,uSunDir),0.),90.)*spec*.55*(1.-uCloud); }
  c+=emit*1.15;
  ${'' /* aviation beacons on the tallest roofs */}
  if(H>120.&&vH>H-3.5&&up<.5) c+=vec3(1.,.05,.02)*uLamps*.22*(.35+.65*smoothstep(-.2,.8,sin(uTime*1.6+r*20.)));
  if(uXray>.01){ c=mix(c,c*.28+vec3(.012,.018,.026),uXray); }
  gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);
}`;
export function buildingMaterial(far: boolean) {
  const material = new THREE.ShaderMaterial({ uniforms: { ...U, uMode: { value: far ? 2 : 0 }, uMaskLo: { value: 0 } }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
  Object.assign(material.defaultAttributeValues, { roofNormal: [0, 0, 0, 0] });
  return material;
}

/** Static geometry uses the same year and 1 km replacement mask in both passes. */
function cityDepthMaterial(far: boolean) {
  const material = new THREE.ShaderMaterial({
    uniforms: far ? { uMaskLo: { value: 0 } } : {},
    vertexShader: `
      attribute vec4 pos4;
      ${far ? 'varying vec2 vL;' : ''}
      void main(){
        ${far ? 'vL=pos4.xz*2047.9375;' : ''}
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos4.xyz,1.);
      }`,
    fragmentShader: far
      ? `varying vec2 vL; uniform float uMaskLo; ${FAR_TILE_MASK}
         void main(){ if(farMasked(vL,uMaskLo)) discard; }`
      : 'void main(){}',
    side: THREE.DoubleSide,
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1.6,
    polygonOffsetUnits: 2,
  });
  return material;
}
export const depthMaterial = cityDepthMaterial(false);
export const farDepthMaterial = cityDepthMaterial(true);
