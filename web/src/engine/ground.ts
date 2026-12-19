import { brakePool } from './brakePool.ts';
import { roadReturn } from './roadReturn.ts';
import { platformRain, platformGlints } from './clinicRain.ts';
import { rennesStreet, rennesConcrete } from './rennes.ts';
import { spoedPlan } from '../../../shared/spoed.ts';
import { tower } from '../../../shared/provincieplein.ts';
import { wetPaving } from './wetPaving.ts';
import { stationCut } from './benedenplein.ts';
import { rectorPaint, rectorMarkings } from './rectorPaint.ts';
import { dreefTrack } from './denDreef.ts';
import { southernPaint } from './southernGrounds.ts';
import { kapelPaint } from './kapel.ts';
import { finsePaint, trailTexture } from './finse.ts';
import { lane as muntstraat } from '../../../shared/muntstraat.ts';
import { CITY } from '../../../shared/city.ts';
import { stationJunction } from '../../../shared/martelarenplein.ts';
import * as THREE from 'three';
import { COMMON_FRAG, COMMON_VERT, U } from './env.ts';
import { boudewijnPaint } from './boudewijn.ts';
import { hartPaint } from './heiligHart.ts';
import { denayerPaint } from './denayer.ts';
import { indoorPaint } from './indoor.ts';
import { hertogPaint } from './hertogstraat.ts';
import { skatePaint } from './sportpleinpark.ts';
import { entrancePaint } from './sportpleinpad.ts';
import { fieldPaint } from './arenaField.ts';
import { arenaPaint } from './roelants.ts';
import { sportkotPaint } from './sportkot.ts';
import hallPlan from '../../../shared/onthaal.json' with { type: 'json' };

// index order must match MAT in tools/bake/bake.py  [day colour]
const PAL: [string, string][] = [
  ['land', '#cdc5b3'], ['park', '#a3b57c'], ['wood', '#869b68'], ['grass', '#adbb85'], ['pitch', '#93b070'], ['cemetery', '#a9b68c'], ['golf', '#a6ba7d'], ['beach', '#e6d8b4'], ['wetland', '#a5ad84'], ['rock', '#b3ada2'],
  ['residential', '#c9c4ae'], ['commercial', '#d4cabb'], ['industrial', '#c9c3b8'], ['campus', '#d2cfb4'], ['railyard', '#b8b0a3'], ['construction', '#cdb997'], ['parking', '#b9b4aa'], ['plaza', '#d9cbb3'], ['aerodrome', '#b9bd96'], ['apron', '#bdb9b0'],
  ['pier', '#b39f84'], ['seawall', '#a1988a'], ['track', '#b56a50'], ['playground', '#cdb58b'], ['scrub', '#9ba878'], ['reserve', '#9fb07c'], ['pool', '#6fb7c4'], ['sidewalk', '#c3bbac'], ['footpath', '#d6cbb4'], ['service', '#a19b90'],
  ['street', '#86837f'], ['avenue', '#7a7774'], ['highway', '#6f6d6b'], ['runway', '#6e6f72'], ['taxiway', '#8a8987'], ['rail', '#8d8274'], ['breakwater', '#9c948a'], ['water', '#4f7f8e'], ['deckside', '#b2aca2'], ['busway', '#a0685a'], ['concourse', '#c8c0b0'],
];
const col = PAL.map(([, c]) => { const k = new THREE.Color(c); return new THREE.Vector3(k.r, k.g, k.b); });
export const MATS = Object.fromEntries(PAL.map(([n], i) => [n, i]));

// Combine the camera and tile translations before projecting. At the
// outer streets the world coordinates are several kilometres from zero.
// Rounding them first made coplanar paving flicker at walking height.
const VERT = COMMON_VERT + /* glsl */ `
attribute vec4 pos4; attribute vec4 attr; attribute float wearingCourse; varying vec3 vW; varying float vAlong; varying float vMat; varying float vW8; varying float vInfo; varying float vAcross; varying float vCourse; varying vec2 vL;
void main(){ vec4 A=floor(attr*255.+.5); vec4 w=modelMatrix*vec4(pos4.xyz,1.); vW=w.xyz; vL=pos4.xz*2047.9375; vMat=A.x; vCourse=floor(wearingCourse*255.+.5); vAcross=attr.y*2.-1.; vW8=A.z*.25; vInfo=A.w; vAlong=pos4.w*8191.75; gl_Position=projectionMatrix*(modelViewMatrix*vec4(pos4.xyz,1.)); }`
  ;

const FRAG = COMMON_FRAG + /* glsl */ `
varying vec3 vW; varying float vAlong; varying float vMat; varying float vW8; varying float vInfo; varying float vAcross; varying float vCourse; varying vec2 vL;
uniform vec3 uPal[41]; uniform float uMode; uniform vec2 uFarO; uniform float uMaskLo;
uniform float uStreetMaterials,uGroundOverlay,uPedestrianGrade;
${wetPaving}
${roadReturn}
${brakePool}
${platformRain}
${platformGlints}
uniform vec3 uPavingDoor;
uniform vec4 uSpoedFloor,uReceptionFloor,uGrensDrive,uWilseleDrive;
uniform sampler2D uSetts,uSettsRelief,uPavers,uPaversRelief,uAsphalt,uAsphaltRelief,uStreetSurface; uniform vec4 uStreetSurfaceBox;
uniform sampler2D uTurf,uTurfRelief;
uniform float uTurfReady;
uniform sampler2D uQuayStone,uQuayNormal;
uniform float uQuayReady,uStreetReflPass;
float band(float x,float c,float w,float aa){return 1.-smoothstep(w,w+aa,abs(x-c));}
float trackLine(float d, float halfSize) {
  float pixel=max(.001,fwidth(d));
  return (1.-smoothstep(halfSize-.5*pixel,halfSize+.5*pixel,abs(d))) * min(1.,2.*halfSize/pixel);
}
${CITY.id === 'leuven' ? rectorPaint : 'vec2 rectorSection(float x){return vec2(0.);}'}
${sportkotPaint}
${arenaPaint}
${fieldPaint}
${skatePaint}
${boudewijnPaint}
${CITY.id === 'leuven' ? dreefTrack : ''}
${hartPaint}
${indoorPaint}
${denayerPaint}
${kapelPaint}
${southernPaint}
${CITY.id === 'leuven' ? finsePaint : ''}
${hertogPaint}
// The two columns of this matrix are the world-XZ directions of increasing U and V.
const mat2 paverAxes=mat2(.8660254,.5,-.5,.8660254);
struct Pavement { vec2 slope; float roughness; float ao; };
Pavement pavementData(vec4 packedMap,mat2 axes){
  vec2 xy=packedMap.rg*2.-1.;
  float nz=sqrt(max(.05,1.-dot(xy,xy)));
  return Pavement(axes*(xy/nz),packedMap.b,clamp((packedMap.a*255.-128.)/127.,0.,1.));
}
void main(){
  #ifdef RAIL_CUT
  if(belowBridge(vW.xz)) discard;
  ${CITY.id === 'leuven' ? 'if(uStreet>.5 && (lowerSquare(vW.xz) || provinceSquare(vW.xz))) discard;' : ''}
  #endif
  int m=int(vMat+.5);
  ${'' /* far tiles give way, cell by cell, to loaded near tiles */}
  REFLCLIP
  // Ribbons include their full width on both sides of tile seams.
  if(uGroundOverlay>.5 && max(abs(vL.x),abs(vL.y))>(uMode>1.5?2000.:500.)) discard;
  if(uMode>1.5&&farMasked(vL,uMaskLo)) discard;
  // Only markings behind the active doorway need clipping. A zero
  // vector leaves the outdoor view, including the road through the door.
  if(uGroundOverlay>.5 && dot(vW.xz,uPavingDoor.xy)<uPavingDoor.z) discard;
  // The scanned paving rises through the back of the level entrance hall.
  // Only cut the footprint inside the walls while the replacement floor is present.
  if(uStreet>.5 && uReceptionFloor.w!=0.){
    vec2 p=vW.xz-uReceptionFloor.xy;
    float d=dot(p,uReceptionFloor.zw);
    if(d<-.45 && d>-${hallPlan.depth} && abs(dot(p,vec2(uReceptionFloor.w,-uReceptionFloor.z)))<${hallPlan.halfWidth})discard;
  }
  // Level 00 of Gasthuisberg sits below the hillside.
  if(uStreet>.5 && uSpoedFloor.w!=0.){
    vec2 p=vW.xz-uSpoedFloor.xy;
    float d=dot(p,uSpoedFloor.zw);
    if(d<.03 && d>-${spoedPlan.depth} && abs(dot(p,vec2(uSpoedFloor.w,-uSpoedFloor.z)))<${spoedPlan.halfWidth})discard;
  }
  // GBA 393870. Keep the pavement beyond the two retaining walls.
  if(uStreet>.5 && uWilseleDrive.w!=0.){
    vec2 p=vW.xz-uWilseleDrive.xy;
    float d=dot(p,uWilseleDrive.zw);
    float x=dot(p,vec2(uWilseleDrive.w,-uWilseleDrive.z));
    if(d>-.794 && d<8.16 && x> -17.57 && x< -11.445)discard;
  }
  // GRB 219003. Stay inside the retaining walls as the driveway
  // shifts left towards the footway at Grensstraat 14.
  if(uStreet>.5 && uGrensDrive.w!=0.){
    vec2 p=vW.xz-uGrensDrive.xy;
    float d=dot(p,uGrensDrive.zw);
    float x=dot(p,vec2(uGrensDrive.w,-uGrensDrive.z));
    if(d>-.368 && d<4.64 && abs(x+1.56+.059*d)<2.132)discard;
  }
  float px=max(length(dFdx(vW)),length(dFdy(vW)));
  bool streetTexture=uStreet>.5 && uStreetMaterials>.5;
  // The two nibbles describe the left and right sides in OSM way direction.
  float course=floor(vCourse+.5);
  int finish=int(vAcross<=0. ? mod(course,16.) : floor(course/16.));
  int feature=m;
  bool baseSurface=m==0||m==10||m==11||m==12||m==13||m==15||m==16;
  // The Hooverplein overlay is draped on the base triangles. Keep its
  // surveyed clay surface even inside the generic pedestrian square.
  bool hooverClay=${CITY.id === 'leuven'} && m==28 && abs(vInfo-247.)<.5 && vW8==0. &&
      all(lessThan(abs(vW.xz-vec2(398.25,269.52)),vec2(55.,64.)));
  if(!hooverClay && streetTexture && (baseSurface || uGroundOverlay>.5) && uStreetSurfaceBox.z>0.){
    vec2 grid=(vW.xz-uStreetSurfaceBox.xy)/uStreetSurfaceBox.zw;
    if(all(greaterThanEqual(grid,vec2(0.))) && all(lessThan(grid,vec2(1.)))){
      int layer=int(floor(texture2D(uStreetSurface,grid).r*255.+.5));
      // Inside a mapped pedestrian square the base already renders its paving.
      // Independently draped street ribbons intersect it at a different height,
      // shifting the projected shadows across a sharp edge at walking height.
      if(layer==1 && finish==0 && uGroundOverlay>.5 && (baseSurface || m==17 || (m>=27 && m<=30))) discard;
      if(baseSurface && finish==0){
        if(layer==1)m=17;else if(layer==2)m=3;else if(layer==3)m=28;
      }
    }
  }
  // Both surface legs of Tiensevest are tagged concrete. The square's
  // slate pass used to paint over their entire width. Follow the road
  // ribbons, rounding only the two corners between the plaza outlines.
  bool stationRoad=false;
  vec2 station=mat2(.968,.251,-.251,.968)*(vW.xz-vec2(${stationJunction.x},${stationJunction.z}));
  float kerb=0.;
  if(${CITY.id === 'leuven'} && uStreet>.5 && uPedestrianGrade<.5 &&
      station.x>=-45. && station.x<5.2 && station.y> -76.3 && station.y<65.25){
    stationRoad=m==30 && ((finish==4 && abs(station.x)<5.2) ||
      (finish==1 && abs(station.y)<4.3));
    // The north leg is one-way (6.50 m). The approach from the west
    // and the southern leg are both 7.75 m across. Measure the curved
    // kerbs from the corner centres, tangent to each straight edge.
    kerb=(1.-abs(vAcross))*vW8*.5;
    if(station.x> -8. && abs(station.y)<8. && (baseSurface || m==17 || (m>=27 && m<=30))){
      float halfWidth=mix(3.25,3.875,smoothstep(-4.,0.,station.y));
      float across=station.x-.0082*max(0.,station.y);
      vec2 inset=vec2(halfWidth+across,3.875-abs(station.y-.0044*station.x));
      kerb=min(halfWidth-across,length(max(vec2(0.),inset+3.6))-3.6);
      stationRoad=kerb>=0.;
      if(!stationRoad && m==30){m=28;finish=2;feature=28;}
    }
    if(stationRoad){finish=1;feature=30;}
  }
  if(finish>0){
    baseSurface=false;
    if(finish==1)m=(m>=30 && m<=32)?m:30;       // Asphalt
    else if(finish==2)m=28;  // Paving stones
    else if(finish==3)m=17;  // Setts and cobblestones
    else if(finish==7)m=3;   // Grass
    else m=0;
  }
  // The path through Sint-Janspoort is cobbled across the court. Keep
  // the marked roadway out of the three arches and off the gate floor.
  if(${CITY.id === 'leuven'} && all(lessThan(abs(vW.xz-vec2(1004.,1727.)),vec2(34.,8.))) &&
      (baseSurface || m==17 || (m>=27 && m<=32))){
    vec2 mill=mat2(-.998382,-.056862,.056862,-.998382)*(vW.xz-vec2(1004.2,1730.95));
    if(mill.y>=0. && mill.y<7.84 && mill.x> -32. && mill.x<29.){
      m=17; feature=m; baseSurface=false; finish=3;
    }
  }
  ${CITY.id === 'leuven' ? rennesStreet : 'float cover=0.,lane=99.; vec2 gate=vec2(99.),westGate=vec2(99.);'}
  // The Brusselsestraat carriageway turns into Lei at the edge of the
  // pedestrian zone. Carry the same curve across both banks and the deck.
  if(${CITY.id === 'leuven'} && vW.x>=-149.25 && vW.x< -126. && vW.z> -13. && vW.z<4. &&
      (baseSurface || m==17 || (m>=27 && m<=32) || finish==4)){
    vec2 p=vec2(max(vW.x+146.,0.),vW.z+16.);
    // The circular kerbs are tangent to the northbound street.
    vec2 normal=vec2(.951,.309);
    float radius=p.x*normal.y>p.y*normal.x ? dot(p,normal) : length(p);
    float edge=min(radius-12.9375,17.625-radius);
    if(edge> -1. || (vW.x< -138. && vW.z> -7.)){
      m=edge>.1875 ? 30 : 28;
      finish=edge>=0. && edge<=.1875 ? 4 : 0;
      feature=m; baseSurface=false;
    }
  }
  vec2 rector=vec2(0.);
  bool platform=false;
  if(${CITY.id === 'leuven'} && uPedestrianGrade<.5 && vW.x>=115.18 && vW.x<=208.43 &&
      vW.z>50. && vW.z<94. && (baseSurface || m==17 || (m>=27 && m<=32))){
    rector=rectorSection(vW.x)-vW.z;
    if(rector.x<=.15 && rector.y>=-6.6){
      platform=true;
      m=rector.x<=0. && rector.y>=0. ? 30 : 28;
      feature=m; baseSurface=false;
    }
  }
  // The mapped indoor pool overlaps the open drive under the Gymnasium link.
  if(${CITY.id === 'leuven'} && all(lessThan(abs(vW.xz-vec2(-565.,1167.)),vec2(62.,66.)))){
    vec2 drive=mat2(.685,-.728526,.728526,.685)*(vW.xz-vec2(-516.,1120.));
    if(drive.y>18. && drive.y<138. && drive.x>-17. && drive.x<8.){
      m=28;
      baseSurface=false;
    }
  }
  vec3 track=vec3(0.);
  bool sportkot=false, infield=false;
  if(${CITY.id === 'leuven'} && (m==22 || m<=6 || m==13) && all(lessThan(abs(vW.xz-trackOrigin),vec2(88.)))){
    track=trackCoordinates(vW.xz);
    sportkot=m==22 || (track.z>=-.13 && track.z<=trackWidth+.18)
      || (abs(track.x)<63. && track.y>=-.13 && track.y<=trackWidth+.18);
    infield=!sportkot && track.z<0.;
    if(sportkot || infield){m=22;baseSurface=false;}
  }
  bool roelants=false;
  vec4 events=vec4(0.);
  if(${CITY.id === 'leuven'} && (m==22 || m<=6 || m==13 || m==28) && all(lessThan(abs(vW.xz-arenaOrigin),vec2(76.,91.)))){
    track=arenaCoordinates(vW.xz);
    roelants=m==22 || (track.z>=-.2 && track.z<=arenaWidth+.2)
      || homeStraight(track.xy) || warmingUp(track.xy);
    // Some ground triangles inside the grass polygon carry the paved campus
    // material. Keep the centre uninterrupted as the close tiles load.
    if(track.z<-.2){
      roelants=false;
      events=eventGround(track,vW.xz,px);
      m=4;
      baseSurface=false;
    }
    if(roelants || events.a>0.){m=22;baseSurface=false;}
  }
  vec3 alb=uPal[m]; vec3 N=terrainN(vW.xz,2.1); float rough=noise(vW.xz*.011)*.6+noise(vW.xz*.0017)*.4; vec3 emit=vec3(0.); float road=0.;
  ${CITY.id === 'leuven' ? 'if(feature==22) alb=oldDreefBends(vW.xz,alb,px);' : ''}
  if(events.a>0.) alb=events.rgb;
  if(roelants) alb=arenaRubber(track,vW.xz,px);
  if(sportkot) alb=rubberTrack(track,vW.xz,px);
  if(infield) alb=trainingField(track,vW.xz,px);
  bool veg=(m>=1&&m<=6)||m==8||m==18||m==24||m==25;
  if(uPedestrianGrade>.5||m==21||m==38||m==20&&abs(normalize(cross(dFdx(vW),dFdy(vW))).y)<.4){
    N=normalize(cross(dFdx(vW),dFdy(vW)))*(uStreetReflPass>.5?-1.:1.);
    if(m==21&&uStreet<.5) alb*=.82+.18*step(.12,fract(vW.y*.8));
  }
  vec3 geometryNormal=N;
  float quayAO=1.;
  if(uStreet>.5 && m==21 && abs(N.y)<.99){
    vec3 tangent=normalize(vec3(N.z,0.,-N.x));
    vec3 up=cross(N,tangent);
    vec2 wall=vec2(dot(vW,tangent),vW.y);
    vec2 uv=wall/vec2(4.3,3.45);
    float streak=noise(wall*vec2(.31,.045)+vec2(.58,.14));
    float mottling=noise(wall*.137+vec2(.32,.68));
    if(uQuayReady>.5){
      vec3 stone=texture2D(uQuayStone,uv).rgb;
      float grey=dot(stone,vec3(.2126,.7152,.0722));
      alb=mix(alb*.75,mix(vec3(grey),stone,.42)*vec3(.70,.74,.72),.81);
      vec2 relief=texture2D(uQuayNormal,uv).rg*2.-1.;
      float visibility=1.-smoothstep(.035,.18,px);
      N=normalize(N+(tangent*relief.x+up*relief.y)*visibility*.72);
    }
    alb*=.76+.25*mottling+.18*streak;
    if(vAlong>.001){
      // The tile stores the actual water elevation at each bank endpoint,
      // independent of which reach the street camera happens to reflect.
      float wetHeight=vW.y-vAlong*.25;
      float damp=1.-smoothstep(.035,.71,wetHeight+(streak-.47)*.34);
      float growth=smoothstep(.58,.82,noise(wall*.43+vec2(.26,.82)));
      alb=mix(alb,alb*mix(vec3(.64,.70,.64),vec3(.43,.58,.40),growth),damp);
      quayAO=1.-damp*.18;
    }
    float top=texture(uHeight,(vW.xz-uHeightBox.xy)/uHeightBox.zw).r-vW.y;
    float coping=1.-smoothstep(.16,.27,top+(streak-.45)*.045);
    alb=mix(alb,alb*1.17+vec3(.022,.027,.022),coping*.80);
  }
  // Exposed soil, moss at the lip and a dark wet line on Loosbeek.
  if(${CITY.id === 'leuven'} && m==21 && all(lessThan(abs(vW.xz-vec2(4244.,2358.)),vec2(162.,25.)))){
    vec2 side=vec2(dot(vW.xz,vec2(.77,.63)),vW.y);
    float clump=noise(side*vec2(.47,.19));
    float stone=noise(side*vec2(2.4,3.8));
    float above=(vAlong>.001?vW.y-vAlong*.25:.63)+.25*(clump-.5);
    float moss=smoothstep(.35,.91,above+.26*stone);
    vec3 earth=mix(vec3(.122,.091,.065),vec3(.195,.256,.077),moss);
    alb=earth*(.58+.6*stone+.32*clump)*(.56+.44*smoothstep(.0,.42,above));
  }
  bool pavers=streetTexture && ((baseSurface && m!=17 && m!=28 && !veg) || m==27 || m==28 || m==29);
  bool setts=streetTexture && m==17;
  bool asphalt=streetTexture && m>=30 && m<=32;
  bool turf=uStreet>.5 && uTurfReady>.5 && veg;
  vec3 paverColor=vec3(0.);
  Pavement pavement=Pavement(vec2(0.),1.,1.);
  if(pavers){
    // Share metre-space UVs between adjoining road ribbons and filled surfaces.
    vec2 uv=transpose(paverAxes)*vW.xz/2.5;
    paverColor=texture2D(uPavers,uv).rgb;
    pavement=pavementData(texture2D(uPaversRelief,uv),paverAxes);
  }
  if(veg||m==10||m==13){
    float g=veg?1.:.35; float s=noise(vW.xz*.05);
    vec3 dorm=mix(vec3(.47,.45,.29),vec3(.40,.41,.27),s); alb=mix(alb,dorm,(1.-uGrass)*.5*g);
    if(m==2||m==24||m==25) alb=mix(alb,mix(vec3(.44,.25,.09),vec3(.50,.36,.12),s),uAutumn*uLeaf*.4);
    alb*=.86+.26*rough; if(m==4&&px<2.) alb*=.97+.06*step(.5,fract(dot(vW.xz,vec2(.7,.7))*.1));
  } else if(m==0||m==11||m==12||m==15||m==16) alb*=.93+.13*rough;
  if(turf){
    // Alternate the scan direction in metre space to hide repeated worn patches.
    const mat2 turn=mat2(0.,1.,-1.,0.);
    vec2 uv=vW.xz/2.51;
    vec2 rotated=transpose(turn)*uv+vec2(.31,.67);
    float growthNoise=noise(vW.xz*.011+vec2(.31,.74));
    float blend=smoothstep(.35,.65,growthNoise);
    vec3 scan=mix(texture2D(uTurf,uv).rgb,texture2D(uTurf,rotated).rgb,blend);
    vec3 wear=scan*vec3(1.02,1.20,.97);
    vec3 green=wear*vec3(.69,1.37,.78);
    vec3 growth=mix(wear,green,(.45+.49*growthNoise)*mix(.4,1.,uGrass));
    alb=mix(alb*.57,growth*(.84+.24*rough),.70+.17*(1.-smoothstep(8.,40.,distance(cameraPosition,vW))));
    if(px<.12){
      Pavement first=pavementData(texture2D(uTurfRelief,uv),mat2(1.));
      Pavement second=pavementData(texture2D(uTurfRelief,rotated),turn);
      pavement=Pavement(mix(first.slope,second.slope,blend),mix(first.roughness,second.roughness,blend),mix(first.ao,second.ao,blend));
    }
  }
  // The garden overlay carries a plot index. Give adjoining gardens
  // different growth and mowing patterns, leaving the open meadow rough.
  if(${CITY.id === 'leuven'} && m==3 && vInfo>=128. && all(lessThan(abs(vW.xz-vec2(4165.,2080.)),vec2(355.,300.)))){
    float plot=h11(floor(vInfo+.5));
    float patchTone=noise(vW.xz*.00083+plot);
    float tufts=noise(vW.xz*.0064);
    vec3 growth=mix(vec3(.44,.62,.56),vec3(.97,.88,.68),plot*.8+patchTone*.2);
    float stripe=smoothstep(.35,.65,fract(dot(vW.xz,vec2(.54,-.038))+plot));
    bool meadow=(vW.x>4245. && vW.x<4317. && vW.z<2145.) || vW.z>2234.;
    if(meadow) growth=mix(vec3(.46,.61,.53),vec3(1.11,.88,.66),smoothstep(.17,.8,patchTone*.63+tufts*.37));
    else growth*=.94+.08*stripe*(1.-smoothstep(.45,1.3,px));
    alb*=growth*(.65+.37*patchTone+.29*tufts);
  }
  if(streetTexture && baseSurface && m!=17 && m!=28 && !veg){
    vec3 fill=paverColor;
    float grit=dot(fill,vec3(.2126,.7152,.0722));
    alb=mix(fill,vec3(grit)*vec3(1.06,1.04,.98),.65)*(1.13+.24*rough);
  }
  if(m==20){ alb*=.9+.14*step(.5,fract(vW.x*.35+vW.z*.2))*smoothstep(1.5,.2,px); }
  if(m==7) alb*=.95+.1*rough;
  if(m>=28&&m<=34||m==39){
    road=1.; float ax=abs(vAcross), hw=vW8*.5, d=vAcross*hw, aa=px*.9;
    alb*=.94+.1*noise(vW.xz*.021);
    if(asphalt){
      // Change crack direction over broad, continuously blended patches.
      vec2 uv=vW.xz/3.;
      const mat2 turn=mat2(0.,1.,-1.,0.);
      vec2 rotated=transpose(turn)*uv+vec2(.31,.67);
      float blendWeight=smoothstep(.43,.57,noise(vW.xz*.0037));
      vec3 aggregate=mix(texture2D(uAsphalt,uv).rgb,texture2D(uAsphalt,rotated).rgb,blendWeight);
      Pavement first=pavementData(texture2D(uAsphaltRelief,uv),mat2(1.));
      Pavement second=pavementData(texture2D(uAsphaltRelief,rotated),turn);
      pavement=Pavement(mix(first.slope,second.slope,blendWeight),mix(first.roughness,second.roughness,blendWeight),mix(first.ao,second.ao,blendWeight));
      float gutter=stationRoad ? 1.-smoothstep(.12,.34,kerb) :
        feature>=29 && feature<=32 && hw>0. ? 1.-smoothstep(.19,.42,hw-abs(d)) : 0.;
      alb=aggregate*(.9+.3*rough)*(1.-.27*gutter);
      if(gutter>.01){
        float slots=step(.51,fract(vAlong/.055))*step(abs(fract(vAlong/16.)-.5),.016);
        alb=mix(alb,vec3(.034,.039,.037),slots*gutter*(1.-smoothstep(.035,.12,px)));
      }
    }
    if(m==33){ float c=band(d,0.,.45,aa)*step(.45,fract(vAlong/60.)); alb=mix(alb,vec3(.95),max(c,band(abs(d),hw-1.2,.4,aa))*.8*smoothstep(6.,1.,px)); float el=step(.93,fract(vAlong/60.))*step(.96,ax); emit+=vec3(1.,.95,.7)*el*uLamps*6.; }
    else if(m==34){ alb=mix(alb,vec3(.8,.62,.15),band(d,0.,.18,aa)*.8*smoothstep(2.5,.5,px)); float el=step(.9,fract(vAlong/30.))*step(.93,ax); emit+=vec3(.15,.35,1.)*el*uLamps*3.; }
    if(m==39) alb=mix(vec3(.52,.36,.31),vec3(.45),.35);
  }
  if(uStreet>.5 && (m==17||m==27||m==28||m==29)){
    if(uStreetMaterials>.5){
      // A 2.5 m scan of fan-laid setts. Fixed metre UVs align adjacent OSM polygons.
      vec2 uv=transpose(paverAxes)*vW.xz/2.5;
      if(setts){
        vec3 granite=texture2D(uSetts,uv).rgb;
        float grey=dot(granite,vec3(.2126,.7152,.0722));
        alb=mix(vec3(grey),granite,.58)*vec3(1.70,1.76,1.79);
        // Vary the tone without shifting the fans of stone or splitting their joints.
        alb*=mix(.91,1.09,noise(vW.xz*.21+vec2(.31,.67)));
        if(px<.11 && distance(cameraPosition,vW)<38.){
          pavement=pavementData(texture2D(uSettsRelief,uv),paverAxes);
        }
      }else{
        vec3 stone=paverColor;
        alb=mix(stone,vec3(dot(stone,vec3(.2126,.7152,.0722))),.23)*1.36;
      }
      alb*=.92+.19*rough;
    }else{
      alb=mix(alb,vec3(.30,.32,.31),m==17?.76:.43);
      vec2 block=vec2(vW.x*2.7+vW.z*.42,vW.z*4.4);
      block.x+=mod(floor(block.y),2.)*.5;
      vec2 edge=min(fract(block),1.-fract(block));
      float stone=smoothstep(.025,.065+min(.25,px),min(edge.x,edge.y));
      alb*=mix(1.,mix(.54,.86+.22*h21(floor(block)),stone),1.-smoothstep(.07,.38,px));
    }
  }
  if(m==35){ road=.3; float vis=smoothstep(1.4,.3,px); float tie=step(.55,fract(vAlong/1.6)); float ra=band(abs(vAcross*1.5),.72,.06,px*.6); alb=mix(mix(alb,vec3(.50,.46,.40),.5),mix(vec3(.52,.47,.41)*(.75+.35*tie),vec3(.40,.38,.37),ra),vis); }
  float panelGlass=0.;
  if(uPedestrianGrade>.5){
    // Use the facade-plane coordinate for cladding, the world metre grid for treads.
    float along=abs(N.z)>abs(N.x)?vW.x:vW.z;
    if(m==20){
      // Painted steel planting beds. The narrow seam between plates is visible up close.
      float seam=1.-smoothstep(.012,.024+px,abs(fract(along/1.82+.5)-.5)*1.82);
      float patina=noise(vec2(along*.40,vW.y*.84));
      alb=vec3(.132,.149,.143)*(.84+.28*patina)*(1.-.33*seam);
    }else if(m==40){
      if(N.y>.65){
        alb=vec3(.12,.15,.15);
      }else{
        // Opaque backing closes the underground entrance. The public-facing panels
        // pick up the sky, with intermittent dark mullions and a horizontal joint.
        vec2 uv=vec2(along/1.38,vW.y/2.08);
        vec2 joint=abs(fract(uv+.5)-.5)*vec2(1.38,2.08);
        float pane=smoothstep(.011,.026+px,min(joint.x,joint.y));
        float shade=.86+.18*h21(floor(uv));
        alb=mix(vec3(.065,.083,.086),vec3(.215,.366,.373)*shade,pane);
        panelGlass=pane;
      }
    }else if(m==38){
      float aggregate=noise(vec2(along,vW.y)*4.);
      alb=vec3(.405,.414,.404)*(.83+.25*aggregate);
    }else if(m==28 && streetTexture){
      // The stair and ramp slabs share the municipal square's grey aggregate.
      alb=mix(alb,vec3(dot(alb,vec3(.2126,.7152,.0722))),.70)*1.14;
    }
  }
  // Loose and cast surfaces have no masonry joints. Fade grain before it
  // becomes smaller than a pixel, including in the overview.
  if(finish>=4 && finish!=7){
    float grain=(noise(vW.xz*26.)-.5)*(1.-smoothstep(.012,.065,px));
    if(finish==4) alb=vec3(.39,.38,.35)*(.89+.16*rough+.11*grain);
    else if(finish==5) alb=vec3(.34,.31,.26)*(.82+.26*rough+.46*grain);
    else if(finish==6) alb=vec3(.26,.205,.15)*(.79+.32*rough+.25*grain);
    else if(finish==8) alb=vec3(.30,.225,.15)*(.90+.14*noise(vec2(vAlong*.5,vAcross*45.)));
    else if(finish==9) alb=vec3(.61,.50,.34)*(.87+.18*rough+.20*grain);
    else if(finish==10) alb=vec3(.25,.16,.095)*(.76+.31*rough+.42*grain);
    else if(finish==11) alb=vec3(.36,.38,.39)*(.87+.16*rough+.08*grain);
    else if(finish==12){
      vec2 cell=abs(fract(vW.xz*4.)-.5);
      float holes=(1.-smoothstep(.19,.28,max(cell.x,cell.y)))*(1.-smoothstep(.025,.16,px));
      alb=mix(vec3(.38,.38,.34),vec3(.21,.29,.15),holes)*(.90+.16*rough+.12*grain);
    }else alb=vec3(.37,.35,.32)*(.76+.30*rough+.22*grain);
  }
  // Keep the coverage from the paint operation itself. A pale kerb,
  // clear paving or a break in a stripe must never return the beam.
  float whiteLine=0.;
  // The river crossing uses the deck material for its dark iron balustrades.
  if(m==38 && vInfo==254.) alb=vec3(.051,.083,.086)*(.9+.13*noise(vW.xz*4.));
  if(platform){
    float edge=min(abs(rector.x),abs(rector.y))*.968;
    float join=abs(fract(vW.x*1.1+.5)-.5);
    float line=1.-smoothstep(.078,.106+min(.06,px),edge);
    float g=noise(vW.xz*4.8)-.5;
    if(m==28) alb=mix(alb,vec3(dot(alb,vec3(.2126,.7152,.0722))),.72)*.67;
    else if(vW.x>122.){
      // A broken centre stripe ends before the unmarked pedestrian crossing.
      float mark=band((rector.x+rector.y)*.5,0.,.065,px)*step(.48,fract((vW.x-121.)/6.));
      whiteLine=mark*.79*(1.-smoothstep(.12,1.,px));
      alb=mix(alb,vec3(.84,.80,.71),whiteLine);
    }
    alb=mix(alb,vec3(.52,.51,.46)*(.91+.16*g-.29*(1.-smoothstep(.0,.023+px,join))),line);
  }
  ${CITY.id === 'leuven' ? rectorMarkings : ''}
  if(stationRoad){
    float fade=smoothstep(-45.,-39.,station.x)*(1.-smoothstep(54.,65.,station.y))*smoothstep(-76.,-67.,station.y);
    alb*=mix(vec3(1.),vec3(.46,.51,.56),fade);
    float rim=1.-smoothstep(.09,.13+min(.06,px),kerb);
    alb=mix(alb,vec3(.56,.55,.49)*(.86+.20*rough),rim*fade);
    // The short broken centre line stops at the mouth of the avenue.
    if(station.y>4. && station.y<51.){
      float paint=trackLine(station.x-.0082*station.y,.061)*step(.5,fract(station.y/5.));
      whiteLine=paint*.83;
      alb=mix(alb,vec3(.68,.66,.59),whiteLine);
    }
  }
  if(lane<99.){
    if(lane<5.12){
      float dash=step(.51,fract((westGate.x+1.)/5.));
      float line=max(band(lane,4.87,.079,px),dash*band(lane,0.,.065,px));
      whiteLine=.81*line;
      alb=mix(alb,vec3(.856,.846,.803),whiteLine);
    }else if(m==28){
      alb=mix(alb,vec3(.315,.101,.079),.63);
    }
  }else if(abs(gate.y)<10.7 && abs(gate.x)<11.1 && vW.y<52.65 && m!=38){
    if(abs(gate.y)<4.32){
      float dash=step(.51,fract((gate.x+1.)/5.));
      float line=max(band(abs(gate.y),4.09,.075,px),dash*band(gate.y,0.,.059,px));
      whiteLine=.81*line;
      alb=mix(alb,vec3(.856,.846,.803),whiteLine);
    }
  }else if(!platform && feature>=30 && feature<=32 && vW8>0.){
    float hw=vW8*.5, d=vAcross*hw, aa=px*.9;
    float n=floor(mod(vInfo,16.)+.5), one=step(15.5,mod(vInfo,32.));
    float vis=1.-smoothstep(.25,1.3,px), dash=step(.6,fract(vAlong/12.));
    vec3 wl=vec3(.93,.91,.86), yl=vec3(.86,.66,.2);
    float lw=(hw*2.-(feature==32?2.4:feature==31?1.6:2.))/max(n,1.);
    for(float k=1.;k<n;k++){
      float centre=-lw*n*.5+lw*k;
      if(one<.5&&abs(k-floor(n*.5))<.1){
        float pair=band(d,centre-.16,.05,aa)+band(d,centre+.16,.05,aa);
        alb=mix(alb,yl,pair*.8*vis*step(30.5,float(feature)+.6));
      }else{
        float part=band(d,centre,.07,aa)*dash*.75*vis;
        whiteLine=max(whiteLine,part);
        alb=mix(alb,wl,part);
      }
    }
    if(feature>=31){
      float edge=band(abs(d),hw-.55,.07,aa)*.5*vis;
      whiteLine=max(whiteLine,edge);
      alb=mix(alb,wl,edge);
    }
  }
  ${CITY.id === 'leuven' ? rennesConcrete : ''}
  // The eight blue stone courses share the square's own setts and grade.
  // Stop the outer bands before the kerbs and café tables on the three sides.
  if(${CITY.id === 'leuven'} && (m==17 || m==28 || baseSurface) &&
      all(lessThan(abs(vW.xz-vec2(411.64,133.68)),vec2(41.)))){
    vec2 delta=vW.xz-vec2(411.64,133.68);
    vec2 square=mat2(-.6551,-.75555,.75555,-.6551)*delta;
    float r=length(delta);
    if(square.x> -35.6 && square.x<36. && square.y<28.9 && r<40.73){
      float inner=min(min(abs(r-5.3),abs(r-12.1)),min(abs(r-20.2),abs(r-27.9)));
      float outer=min(min(abs(r-34.8),abs(r-36.7)),min(abs(r-38.4),abs(r-40.2)));
      float edge=min(inner-.18,outer-.241);
      float aa=clamp(.65*px,.01,.46);
      float stripe=1.-smoothstep(-aa,aa,edge);
      float arc=atan(delta.y,delta.x+.0001)/6.2831853;
      float stones=r<8.7?46.:r<16.?106.:r<24.?176.:r<31.?243.:
                   r<35.7?304.:r<37.5?320.:r<39.3?335.:351.;
      float along=arc*stones;
      float gap=1.-smoothstep(.006,.021+aa,abs(fract(along)-.5));
      vec3 blue=vec3(.038,.063,.098)*(.86+.21*noise(vW.xz*1.1));
      alb=mix(alb,blue*(1.-gap*.36*(1.-smoothstep(.03,.16,px))),stripe);
      pavement.slope*=1.-stripe*.85;
    }
  }
  // Hooverplein clay pavers. Opposing runs of four brick widths meet
  // at right angles. The map and its river are flush with the square.
  if(hooverClay){
    vec2 h=mat2(.54869,.83603,-.83603,.54869)*(vW.xz-vec2(398.25,269.52));
    float radius=length(h);
    if(radius>9.){
      vec2 cell=h/.054;
      vec2 idx=floor(cell);
      float k=mod(idx.x-idx.y,8.);
      vec2 local=fract(cell);
      vec2 offset=k<4.?vec2(k,0.):vec2(0.,7.-k);
      vec2 edge=min(local+offset,(k<4.?vec2(4.,1.):vec2(1.,4.))-offset-local);
      float visible=1.-smoothstep(.013,.072,px);
      float join=1.-smoothstep(.018,.058+px*10.,min(edge.x,edge.y));
      float variation=noise((idx-offset)*.787)-.5;
      alb=vec3(.219,.136,.111)*(.86+.25*rough+.084*(noise(h*82.)-.5)+visible*(.28*variation-.32*join));
      pavement.slope*=.13;
    }else{
      vec2 slab=abs(fract(h*.8)-.5);
      float join=1.-smoothstep(.002,.006+px,min(slab.x,slab.y));
      float a=atan(h.y,h.x+.00001);
      float river=abs(h.y-.57*sin(1.09*h.x)-.27*h.x);
      float walls=min(abs(radius-3.12-.35*cos(4.*a)),abs(radius-6.97-.39*sin(5.*a)));
      float border=min(min(walls,9.-radius),river*.45);
      float line=1.-smoothstep(.041,.067+px,border);
      float spokes=1.-smoothstep(.012,.026+px,abs(sin(a*7.+.34*sin(radius)))*radius);
      alb=mix(vec3(.105,.142,.173),vec3(.026,.049,.064),max(line,spokes*.66));
      alb*=.96+.13*(noise(h*20.)-.5)-.27*join*(1.-smoothstep(.04,.18,px));
      pavement.slope=vec2(0.);
      alb*=.87+.28*noise(h*1.9);
      pavement.roughness=.22;
    }
  }
  // Clay, charcoal and grey concrete block paving on the Oudebaan drives.
  if(${CITY.id === 'leuven'} && m==28 && vInfo>246.5 && vInfo<249.5 &&
     all(lessThan(abs(vW.xz-vec2(4165.,1980.)),vec2(355.,206.)))){
    vec3 neutral=vec3(dot(alb,vec3(.21,.72,.07)));
    alb=neutral*(vInfo<247.5?vec3(.83,.82,.78):vInfo<248.5?vec3(.56,.58,.59):vec3(.89,.55,.39));
  }
  // The draped junction uses the spare information byte for road finishes.
  if(${CITY.id === 'leuven'} && vInfo>239.5 && vW8==0. && (
      all(lessThan(abs(vW.xz-vec2(1173.,1935.)),vec2(174.,32.))) ||
      all(lessThan(abs(vW.xz-vec2(4365.,1958.)),vec2(50.,71.))) ||
      all(lessThan(abs(vW.xz-vec2(90.,262.)),vec2(25.,28.))) ||
      all(lessThan(abs(vW.xz-vec2(-676.,26.)),vec2(40.,22.))) ||
      all(lessThan(abs(vW.xz-vec2(-94.,-735.)),vec2(38.,39.))) ||
      all(lessThan(abs(vW.xz-vec2(-56.,-796.)),vec2(29.,19.))) ||
      all(lessThan(abs(vW.xz-vec2(-361.,-346.)),vec2(19.,28.))) ||
      all(lessThan(abs(vW.xz-vec2(2297.,1170.)),vec2(62.,42.))) ||
      all(lessThan(abs(vW.xz-vec2(2120.,1465.)),vec2(88.,70.))) ||
      all(lessThan(abs(vW.xz-vec2(2251.,1291.)),vec2(99.,140.))) ||
      all(lessThan(abs(vW.xz-vec2(1855.,1593.)),vec2(200.,120.))) ||
      all(lessThan(abs(vW.xz-vec2(3876.,2013.)),vec2(41.,51.))) ||
      all(lessThan(abs(vW.xz-vec2(3986.,1993.)),vec2(30.,31.))) ||
      all(lessThan(abs(vW.xz-vec2(4067.,1908.)),vec2(61.,93.))) ||
      all(lessThan(abs(vW.xz-vec2(4085.,2017.)),vec2(19.,18.))) ||
      all(lessThan(abs(vW.xz-vec2(4217.,2018.)),vec2(119.,16.))) ||
      all(lessThan(abs(vW.xz-vec2(4143.,2153.)),vec2(214.,40.))) ||
      all(lessThan(abs(vW.xz-vec2(4328.,2335.)),vec2(20.,46.))) ||
      all(lessThan(abs(vW.xz-vec2(4470.,2103.)),vec2(62.,78.))) ||
      all(lessThan(abs(vW.xz-vec2(3925.,2066.)),vec2(115.,64.))))){
    int id=int(vInfo+.5);
    float wear=.84+.26*rough;
    if(id==240) alb=mix(alb,vec3(.86,.85,.78)*wear,.94);
    if(id==241) alb=mix(alb,vec3(.46,.104,.074)*wear,.84);
    if(id==242) {
      bool centralKerb=vW.x>4101.5 && vW.x<4318. && vW.z>2007. && vW.z<2030.;
      alb=(centralKerb?vec3(.282,.285,.283):vec3(.48,.46,.41))*wear;
    }
    if(id==243) alb=vec3(.142,.139,.129)*wear;
    if(id==244){
      vec2 cell=fract(vW.xz*11.)-.5;
      float dotMask=(1.-smoothstep(.20,.29+px*10.,length(cell)))*(1.-smoothstep(.01,.08,px));
      alb=vec3(.68,.62,.48)*wear*(.86+.43*dotMask);
    }
    if(id==254) alb=mix(alb,vec3(.59,.174,.129)*wear,.77);
    if(id==253) alb=mix(alb,vec3(.39,.225,.161)*wear,.46);
    if(id==250) alb=vec3(.078,.08,.075)*wear;
    if(id==251) alb=vec3(.015,.016,.018);
    if(id==245) alb*=vec3(.74,.76,.81);
    if(id==252) alb=vec3(.63,.51,.34)*wear*(.97+.39*(noise(vW.xz*26.)-.5)*(1.-smoothstep(.012,.065,px)));
    if(id==246) alb=mix(alb,vec3(dot(alb,vec3(.21,.72,.07))),.55)*.91;
  }
  // Narrow stone courses run down the middle of Muntstraat. Follow
  // the measured bends across paving tiles and kerb cuts at side streets.
  if(uStreet>.5 && !veg && !asphalt && vW.x>28.3 && vW.x<204.37 &&
      vW.z>149. && vW.z<214. && (baseSurface || m==17 || m==27 || m==28 || m==29)){
    float center=153.92;
    ${muntstraat.slice(1).map(([x,z],i)=>{
      const [a,b]=muntstraat[i];
      return `center+=${(z-b).toFixed(3)}*clamp((vW.x-${a.toFixed(3)})/${(x-a).toFixed(3)},0.,1.);`;
    }).join('\n    ')}
    float edge=abs(vW.z-center);
    if(edge<3.48){
      float along=vW.x+.087*vW.z;
      float joint=1.-smoothstep(.002,.006+min(.035,px),abs(fract(along/.57)-.5)*.57);
      float drain=1.-smoothstep(.154,.169+px,edge);
      float grout=1.-smoothstep(.005,.011+px,abs(edge-.167));
      float relief=1.-smoothstep(.02,.18,px);
      vec3 stone=vec3(.195,.188,.18)*(.84+.28*rough+.11*(h21(floor(vW.xz*4.))-.5));
      alb=mix(alb,mix(alb*.61,stone,.39),1.-smoothstep(2.22,3.43,edge));
      alb=mix(alb,stone*.57,drain);
      alb*=1.-.49*relief*max(grout,joint*drain);
      pavement.roughness*=1.-.26*drain;
    }
  }
  // Martelarenplein's grey stone follows Bondgenotenlaan, including the
  // pedestrian ribbons and bus crossing. Keep asphalt, planted beds and
  // markings intact. Calculate the joints in metres over the tile boundaries.
  vec2 square = mat2(.9692,.2463,-.2463,.9692)*(vW.xz-vec2(954.30,-140.70));
  if(uStreet>.5 && square.x>-.36 && square.x<108. && square.y<49.2 &&
      square.y>(square.x>46.?-55.4:-46.8) && !veg && !asphalt &&
      (baseSurface || m==17 || m==27 || m==28 || m==29 || m==0)){
    vec2 grid=square/vec2(.687,.426);
    grid.x+=mod(floor(grid.y),2.)*.5;
    vec2 tile=floor(grid);
    vec2 edge=min(fract(grid),1.-fract(grid))*vec2(.687,.426);
    float seam=1.-smoothstep(.002,.006+min(.067,px*.62),min(edge.x,edge.y));
    float subtle=1.-smoothstep(.06,.3,px);
    float stripe=step(.845,fract(square.y/5.112));
    float tone=h21(tile);
    vec3 slate=mix(vec3(.084,.093,.108),vec3(.192,.181,.176),tone);
    slate=mix(vec3(.135,.137,.142),slate,.46+.54*subtle);
    float grain=noise(vW.xz*4.3)-.5;
    alb=slate*(.83+.28*rough+.127*grain+.104*stripe)*(1.-.52*seam*subtle);
    pavement=Pavement(vec2(0.),.65+.25*tone,1.-seam*.37);
    if(pavers || setts){
      vec2 bevel=(step(vec2(.5),fract(grid))*2.-1.)*(1.-smoothstep(vec2(.004),vec2(.017),edge));
      pavement.slope=mat2(.9692,-.2463,.2463,.9692)*bevel*.131;
    }
  }
  ${'' /* winter */}
  road=(feature>=28 && feature<=34 || feature==39)?1.:feature==35?.3:0.;
  if(${CITY.id === 'leuven'} && uStreet<.5){
    if(veg) alb*=vec3(.46,.51,.56)*(.77+.46*rough);
    else if(m<=17 || m==27) {
      // Blue-grey setts and aggregate in the squares and courtyards.
      float grain=noise(vW.xz*.18);
      alb*=mix(vec3(1.),vec3(.39,.45,.56)*(.79+.25*rough+.18*grain),1.-uNight);
    }
    if(m==17){
      // Stone bands in the squares, filtered out before the joints alias.
      vec2 q=paverAxes*vW.xz;
      vec2 edge=abs(fract(q/4.)-.5)*4.;
      float joint=1.-smoothstep(.05,.05+max(px,.01),min(edge.x,edge.y));
      float relief=(1.-smoothstep(.15,.8,px))*(.15*joint+.065*h21(floor(q/4.+.5)));
      alb*=vec3(.91,.94,.99)*(1.-relief);
    }
  }
  if(${CITY.id === 'leuven'} && all(lessThan(abs(vW.xz-vec2(2205.,-492.)),vec2(78.,41.))))
    alb=sportpleinSurface(vW.xz,alb,rough,px);
  if(${CITY.id === 'leuven'} && all(lessThan(abs(vW.xz-vec2(2311.,-359.)),vec2(55.,134.))))
    alb=stadiumPaint(vW.xz,alb,px);
  if(${CITY.id === 'leuven'} && all(lessThan(abs(vW.xz-vec2(4.,2516.)),vec2(111.,69.))))
    alb=hartGround(vW.xz,alb,rough,px);
  if(${CITY.id === 'leuven'} && all(lessThan(abs(vW.xz-vec2(121.,2482.)),vec2(13.))))
    alb=hertogApproach(vW.xz,alb,rough,px);
  if(${CITY.id === 'leuven'} && all(lessThan(abs(vW.xz-vec2(-785.,1270.)),vec2(86.,83.))))
    alb=indoorGround(vW.xz,alb,rough,px);
  if(${CITY.id === 'leuven'} && all(lessThan(abs(vW.xz-vec2(-723.,1382.)),vec2(42.,39.))))
    alb=denayerGround(vW.xz,alb,rough,px);
  if(${CITY.id === 'leuven'} && all(lessThan(abs(vW.xz-vec2(-578.,1231.)),vec2(25.,44.))))
    alb=kapelGround(vW.xz,alb,rough,px);
  if(${CITY.id === 'leuven'} && all(lessThan(abs(vW.xz-vec2(-825.,1416.)),vec2(65.,86.))))
    alb=southernSurface(vW.xz,alb,rough,px);
  ${CITY.id === 'leuven' ? entrancePaint : ''}
  ${CITY.id === 'leuven' ? 'alb=woodchips(vW.xz,alb,rough,px);' : ''}
  float plow=road>.5?mix(.55,.12,smoothstep(28.5,31.5,float(feature))):1.; float sn=uSnow*plow*smoothstep(.2,.75,N.y)*(.72+.28*smoothstep(.2,.7,rough)); if(m==26||m==37) sn*=.15;
  // Water collects between the rounded stones. A thin film on the crowns
  // still catches light, without reflecting a puddle over every stone.
  float film=1., absorption=.34;
  if(setts){
    float crown=smoothstep(.42,.93,pavement.ao);
    film=mix(.75,.23,crown);
    absorption=mix(.48,.19,crown);
  }else if(asphalt){
    // Keep pale crossing bars and lane markings distinct from the aggregate.
    float paint=smoothstep(.18,.48,min(alb.r,min(alb.g,alb.b)));
    absorption=mix(.47,.23,paint);
    film=1.-.62*paint;
  }
  bool clinicPaving=uStreet>.5 && byPlatform(vW);
  float exposed=1.;
  if(clinicPaving){
    float edge=platformEdge(vW);
    exposed=smoothstep(-.26,.18,edge+.17*(noise(vW.xz*4.9)-.5));
    film*=exposed;
  }
  float moisture=uWet*exposed;
  alb=mix(alb,vec3(.86,.88,.92),clamp(sn,0.,1.)); alb*=1.-absorption*moisture*(1.-sn)*(road>.5||!veg?1.:.45);
  float detail=0.,surfaceAO=quayAO;
  vec2 slope=vec2(0.);
  if(pavers || setts || asphalt || turf){
    detail=(1.-smoothstep(12.,38.,distance(cameraPosition,vW)))*(1.-smoothstep(.018,.11,px))*(1.-sn);
    // Lift both axes onto the terrain plane before adding the scanned slopes.
    vec3 tangent=normalize(vec3(N.y,-N.x,0.));
    vec3 bitangent=cross(tangent,N);
    float strength=turf?.58:asphalt?1.05:setts?.89:2.1;
    slope=pavement.slope*(detail*strength);
    N=normalize(N+tangent*slope.x+bitangent*slope.y);
    float occlusion=setts?smoothstep(.14,.96,pavement.ao):pavement.ao;
    surfaceAO=mix(1.,occlusion,detail*(turf?.58:.85));
  }
  // Use only the relief slope. The geometric normal can already contain
  // derivatives. Evaluate before any material-dependent lighting branch.
  float spread=uStreet>.5 ? pavingVariance(slope,px)*moisture : 0.;
  vec3 c=litSurface(alb,N,vW,surfaceAO,geometryNormal);
  if(uBikeStop.w>0. && geometryNormal.y>.55) c+=alb*surfaceAO*brakeIrradiance(vW,N);
  if(uStreet>.5 && uTorch.w>0. && whiteLine>0. && uStreetReflPass<.5){
    float wear=smoothstep(.15,.42,min(alb.r,min(alb.g,alb.b)));
    float beads=paintReturn(vW,geometryNormal,cameraPosition,moisture);
    c+=vec3(1.,.96,.86)*beads*whiteLine*wear*surfaceAO*(1.-sn);
  }
  if(panelGlass>0.){
    vec3 R=reflect(normalize(vW-cameraPosition),N);
    c+=skyGradient(R,mix(uHorizon,uSkyCol,clamp(R.y,0.,1.)))*.075*panelGlass;
  }
  if(detail>0.){
    vec3 V=normalize(cameraPosition-vW);
    float grazing=pow(1.-clamp(dot(N,V),0.,1.),5.);
    float r=pavement.roughness;
    if(setts) r*=1.-.46*(1.-film)*moisture;
    float fresnel=.028+max(0.,1.-r-.028)*grazing;
    // A rough dielectric reflects a broad patch of sky in both sunlight and shade.
    vec3 R=reflect(-V,N);
    float skyHeight=mix(max(0.,R.y),.65,r*r);
    c+=mix(mix(uHorizon,lowAir(R),uTwilightMix),uSkyCol,skyHeight)*fresnel*surfaceAO*detail;
  }
  if(uStreet>.5 && (setts||pavers||asphalt)){
    float grime=noise(vW.xz*.026)+.36*noise(vW.zx*.24);
    c*=mix(vec3(.88,.87,.85),vec3(1.09),smoothstep(.28,.76,grime));
    vec3 V=normalize(cameraPosition-vW);
    float gloss=pow(1.-clamp(dot(N,V),0.,1.),4.);
    c+=mix(uSkyCol,uHorizon,.35)*gloss*surfaceAO*(.018+.13*moisture*smoothstep(.58,.93,grime));
    vec3 reflection=reflect(-V,N);
    c+=uSunCol*filteredGlint(dot(reflection,uSunDisc),95.,spread)*discVisibility(reflection)*surfaceAO*.26*shadowAt(vW,geometryNormal);
  }
  if(moisture>.02&&!veg&&sn<.5){ vec3 V=normalize(cameraPosition-vW); vec3 R=reflect(-V,normalize(N+vec3(noise(vW.xz*.09)-.5,0.,noise(vW.zx*.09+.4)-.5)*.05)); float fr=.03+.6*pow(1.-max(V.y,0.),5.); float pool=uStreet*smoothstep(.15,.83,moisture)*(1.-smoothstep(.14,.37,noise(vW.xz*.27)+noise(vW.zx*1.16)*.16));
    c=mix(c,c*.67+sky(R,spread)*(.087+.39*fr),pool*.64*film);
    if(uStreet<.5 || !(setts||pavers||asphalt)) c+=sky(R)*fr*moisture*(road>.5?1.:.35); }
  if(uWetLampCount>0 && uStreet>.5 && (asphalt||setts||pavers) && sn<.5 && uStreetReflPass<.5) {
    c+=wetHeadlights(vW,geometryNormal,N,film,rough,spread)*surfaceAO;
  }
  if(clinicPaving && moisture>.015 && sn<.5 && uStreetReflPass<.5){
    float glint=platformStrips(vW,cameraPosition,px,noise(vW.xz*9.));
    c+=vec3(1.,.86,.64)*glint*film*moisture*(.18+.75*uLamps)*surfaceAO;
  }
  ${'' /* street lamps */}
  if(uStreet<.5&&road>.5&&feature!=33&&feature!=34&&uLamps>.01){
    float sp=feature==32?46.:feature==31?36.:44.; float a=fract(vAlong/sp)-.5; float sd=feature==32?vAcross*.4:vAcross*vW8*.5; float q=exp(-(a*a*sp*sp+sd*sd)/(feature==32?260.:120.));
    ${'' /* arterials carry the light; side streets are dim; paths in parks are dark */}
    float far=smoothstep(1.,6.,px), lum=mix(q,.24,far), k=feature==28?0.:feature==29?.13:feature==30?.56:feature==31?.98:feature==39?.6:1.;
    vec3 lc=feature==32?vec3(1.,.70,.40):mix(vec3(1.,.62,.30),vec3(1.,.83,.60),smoothstep(.35,.65,noise(vW.xz*.0006+.37)));
    emit+=lc*lum*k*uLamps*.8*(alb+.12);
  } else if(uStreet<.5&&uLamps>.01&&(feature==27||feature==16||feature==17||feature==19||feature==20||feature==11)) emit+=vec3(1.,.75,.5)*alb*uLamps*(feature==19?.22:feature==27?.09:.045);
  if(cover>0.){
    vec2 below=lane<99.?westGate:gate;
    float pools=exp(-.29*pow(abs(abs(below.y)-(lane<99.?11.9:4.96)),2.)-.231*pow(abs(mod(below.x+2.75,5.5)-2.75),2.));
    c=mix(c,c*.48+alb*vec3(.89,.73,.477)*(.073+.54*pools),cover);
    film*=1.-.94*cover;
  }
  c+=emit;
  if(uXray>.01){ float g=max(0.,1.-abs(fract(vW.x/200.)-.5)*200./max(px*1.2,.6))*0.; c=mix(c,c*.32+vec3(.012,.018,.026),uXray); }
  gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);
  // This opaque pass shares the film weight with screen-space puddles
  // through the HDR target's alpha channel. The final grade is opaque.
  if(uStreetReflPass<.5) gl_FragColor.a=film;
}`;

// During a rail journey the line descends below two road bridges. The
// limits follow the rails every 24 m north to south. Leave the separate
// structure layer intact so traffic can cross above the carriages.
export const trainCut = {
  uByTrain: { value: false },
  uRailEdges: { value: Array.from({length: 46}, () => new THREE.Vector2()) },
};
const valley = /* glsl */ `
${CITY.id === 'leuven' ? stationCut + `
bool provinceSquare(vec2 xz){
 if(xz.x<1119.||xz.x>1168.||xz.y<239.||xz.y>290.)return false;
 vec2 p=mat2(${Math.cos(tower.yaw)},${Math.sin(tower.yaw)},${-Math.sin(tower.yaw)},${Math.cos(tower.yaw)})*(xz-vec2(${tower.x},${tower.z}));
 return p.x>=0. && p.x<=40. && p.y>=0. && p.y<=42.;
}
` : ''}
uniform bool uByTrain;
uniform vec2 uRailEdges[46];
bool belowBridge(vec2 point) {
  if(!uByTrain || point.y<552. || point.y>1612. || (point.y>996. && point.y<1296.)) return false;
  float t=(point.y-552.)/24.;
  int i=int(floor(t));
  vec2 sides=mix(uRailEdges[i],uRailEdges[i+1],fract(t));
  return point.x>sides.x && point.x<sides.y;
}
`;

export function groundMaterial(mode: 'base' | 'overlay' | 'structure' | 'grade' | 'far' | 'faroverlay') {
  const far = mode.startsWith('far'), ov = mode === 'overlay' || mode === 'faroverlay';
  const terrain = mode === 'base' || mode === 'overlay';
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, ...(CITY.id === 'leuven' ? { uFinse: { value: trailTexture() } } : {}), ...(terrain ? trainCut : {}), uPal: { value: col }, uMode: { value: far ? 2 : 0 }, uGroundOverlay: { value: ov ? 1 : 0 }, uPedestrianGrade: { value: mode === 'grade' ? 1 : 0 }, uMaskLo: { value: 0 }, uFarO: { value: new THREE.Vector2() } },
    vertexShader: VERT,
    fragmentShader: terrain ? '#define RAIL_CUT\n' + valley + FRAG : FRAG,
    side: ov ? THREE.FrontSide : THREE.DoubleSide,
  });
  Object.assign(m.defaultAttributeValues, { wearingCourse: [0] });
  if (ov) { m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -1.5; m.polygonOffsetUnits = -6; }
  else if (mode === 'structure') { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1600; }
  else { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 4; }
  return m;
}
