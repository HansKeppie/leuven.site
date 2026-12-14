import * as THREE from 'three';
import { paintedSign, lettering } from './mechelsestraatSignArt.ts';
import { rubens } from './rubens.ts';
import { streetModel } from './streetModel.ts';

type Crown = 'steps' | 'bell' | 'scroll' | 'neck' | 'dormer' | 'flat' | 'triangle' | 'mansard';
type Masonry = 'red' | 'ochre' | 'brown' | 'rose' | 'cream' | 'blue';
type Lights = 'cross' | 'triple' | 'arc' | 'sash' | 'round';
type Detail = 'plain' | 'bands' | 'quoins' | 'pilasters' | 'balcony' | 'oriel' | 'festoon' | 'medallion' | 'balusters';
interface House {
  width: number; height: number; floors: number; bays: number; masonry: Masonry;
  crown: Crown; lights: Lights; detail: Detail; tablet: string;
}
function h(height: number, floors: number, bays: number, masonry: Masonry, crown: Crown, lights: Lights,
  detail: Detail = 'plain', width = 1, tablet = ''): House {
  return { width, height, floors, bays, masonry, crown, lights, detail, tablet };
}

// Fractions divide the trading frontage back into its original houses. The square-facing
// order follows the street numbers on both sides, including the three houses above De Rector.
const elevations: Record<string, House[]> = {
  'oude-1': [h(11.9,2,1,'brown','scroll','triple','bands')],
  'oude-2': [h(12,2,1,'red','steps','triple','quoins')],
  ambiorix: [h(14.55,2,2,'ochre','scroll','arc','pilasters',1,'LA FRÉGATE')],
  rector: [h(13.45,2,2,'brown','scroll','cross','balcony',.32), h(12.7,2,1,'red','steps','triple','bands',.31,'IN DE WITTE DUIF  •  1922'), h(13.2,2,2,'rose','dormer','arc','oriel',.37)],
  barvista: [h(13.1,2,1,'red','steps','triple','balcony',.35), h(14,2,3,'red','scroll','arc','pilasters',.65,'AU BON MARCHÉ')],
  'bar-nine': [h(14.5,2,3,'brown','neck','cross','bands')],
  'oude-11': [h(11.75,2,1,'brown','bell','arc','quoins')],
  'oude-12': [h(11.2,2,1,'rose','neck','triple','balusters')],
  'bar-louvain': [h(13.6,2,3,'red','scroll','cross','bands')],
  bardot: [h(11.6,2,1,'ochre','steps','triple','quoins',.48), h(12,2,1,'red','bell','arc','pilasters',.52)],
  'friet-markt': [h(12.9,2,2,'rose','mansard','cross','bands')],
  'haenen-kam': [h(14.3,3,1,'red','bell','triple','medallion',1,'DEN HAENEN KAM')],
  'het-streepje': [h(10.3,2,1,'rose','bell','cross','quoins')],
  'oude-20': [h(12.2,2,1,'red','steps','triple','bands',1,'1919')],
  'villa-artois': [h(9.55,2,2,'brown','steps','sash','bands')],
  'het-forum': [h(11.8,2,2,'red','scroll','arc','balcony')],
  'oude-23': [h(12.65,2,2,'ochre','dormer','arc','plain')],
  'oude-24': [h(12.1,2,4,'red','mansard','sash','quoins')],
  'full-mazaj': [h(10.7,2,2,'ochre','dormer','sash','bands')],
  'oude-26': [h(10.2,2,2,'red','bell','sash','bands')],
  'loco-pizza': [h(6.39,1,2,'brown','flat','sash')],
  manger: [h(13.25,2,3,'red','mansard','arc','quoins',.52),h(13.9,2,2,'cream','neck','cross','pilasters',.48)],
  katastroofke: [h(12.3,2,2,'rose','neck','sash','bands')],
  alegria: [h(15.85,3,3,'brown','mansard','arc','pilasters')],
  rockcafe: [h(11.85,2,3,'red','flat','sash','plain')],
  'oude-33': [h(10.55,2,2,'rose','flat','sash','plain')],
  'oude-34': [h(16.6,3,3,'red','bell','cross','quoins')],
  'den-belge': [h(16.9,3,3,'red','steps','cross','bands')],
  'de-kroeg': [h(12.45,2,3,'rose','dormer','sash','balcony')],
  baraoke: [h(10.8,2,2,'brown','dormer','sash','plain')],
  giraf: [h(14.35,2,1,'red','neck','triple','quoins',1,'1921')],
  vesper: [h(13.85,2,1,'red','triangle','triple','bands',.445), h(15.4,3,2,'ochre','steps','arc','quoins',.555,'IN DE KLEINE KLOK')],
  'den-allee': [h(15.35,2,3,'cream','neck','sash','pilasters',1,'ANNO  •  1922')],
  farao: [h(14.65,2,3,'red','bell','sash','pilasters',1,'1921')],
  karement: [h(16,2,4,'red','scroll','arc','balusters')],
  weerelt: [h(16.1,2,3,'cream','scroll','cross','pilasters',1,'DE WEERELT')],
  'den-brosser': [h(14.55,2,3,'red','bell','arc','pilasters')],
  metropole: [h(13.85,2,3,'rose','bell','cross','bands')],
  plaza: [h(12.1,2,1,'ochre','triangle','triple','quoins')],
  peylkoker: [h(13.2,2,2,'red','bell','arc','bands',1,'DEN PEYLKOKER')],
  blokhut: [h(13.65,2,3,'red','steps','cross','quoins')],
  rustic: [h(13.1,2,3,'brown','neck','cross','bands')],
  revue: [h(13.15,2,3,'red','bell','arc','bands')],
  apero: [h(12.8,2,2,'rose','neck','cross','bands',.515),h(13.2,2,1,'red','scroll','triple','festoon',.485,'ADAM EN EVA')],
  louvizza: [h(12.8,2,3,'brown','steps','cross','bands')],
  'oude-55': [h(11.4,2,2,'ochre','flat','sash','plain')],
  dominos: [h(15,3,4,'red','mansard','sash','quoins')],
  rubens: [h(rubens.eave+rubens.attic,2,4,'red','mansard','cross','quoins')],
  'rubens-side': [h(rubens.eave+rubens.attic,2,4,'red','mansard','cross','quoins')],
  'bar-louis': [h(13.7,2,2,'cream','dormer','sash','balusters')],
  agora: [h(10.45,2,2,'red','mansard','cross','bands')],
  'klein-tafelrond': [h(10.8,2,2,'ochre','neck','cross','bands')],
  moorinneken: [h(15.55,3,3,'cream','mansard','cross','festoon')],
  'notre-dame': [h(15.85,2,3,'cream','neck','sash','festoon',.515),h(15.95,2,4,'red','steps','cross','bands',.485,'DE MORIAEN')],
  gambrinus: [h(16.1,2,2,'cream','triangle','cross','quoins',.445,'SCHIPPERSHUIS'),h(16.9,2,3,'ochre','scroll','cross','pilasters',.555,'IN ’T OUDE WOUD')],
  'in-het-woud': [h(16.7,3,3,'blue','neck','arc','balusters',1,'IN HET WOUD')],
  'frituur-belgium': [h(14.4,3,3,'blue','mansard','arc','pilasters')],
  'den-engel': [h(16.9,3,2,'cream','flat','sash','balusters',1,'IN DEN ENGEL')],
  'lottery-shop': [h(11.85,2,2,'cream','flat','sash','quoins')],
  'gambrinus-side': [h(15.85,2,3,'ochre','mansard','cross','bands')],
  'moorinneken-side': [h(15.55,3,5,'cream','mansard','cross','festoon')],
  'barvista-side': [h(12.6,2,1,'red','flat','triple','bands',.28),h(13.9,2,1,'red','steps','triple','balusters',.34),h(12.6,2,2,'red','flat','arc','bands',.38)],
  'friet-markt-side': [h(12.90,2,4,'rose','mansard','cross','bands')],
  'den-brosser-side': [h(14.55,2,4,'red','mansard','arc','pilasters')],
  'metropole-side': [h(13.85,2,3,'rose','mansard','cross','bands')],
};

const materials = {
  red: ['#9a6957','#9e6654','#90604e','#aa705a','#895744','#ac7761'],
  rose: ['#ad806e','#b58270','#a67566','#af7c67','#a27565','#be8d78'],
  brown: ['#806353','#88634f','#886754','#795844','#8e6e5c','#765c4c'],
  ochre: ['#a88a6d','#a88062','#a38970','#997b63','#b08f72','#9f7b60'],
  cream: ['#c5bca4','#c9bea6','#c4b8a0','#beb39c','#cec3ac','#c1b6a1'],
  blue: ['#8f9393','#939695','#939998','#858c8c','#9ba0a0','#969c9a'],
};

interface Light { x: number; y: number; width: number; height: number; style: Lights; }
const ashlar = '#c9bea5', highlight = '#d9cfb8', weathered = '#a69980';
const glass = ['#545753','#59605e','#606765','#565c5c','#515858','#636860'];
const timber = ['#67635a','#6a6051','#8a8477','#796e60'];
const tau = Math.PI * 2;

// Profile points run clockwise from the left eave. Keeping the same outline in the
// masonry, raking cornice and gable sides gives the edge a shadow in oblique views.
function roofProfile(crown: Crown, width: number, eave: number, top: number): [number,number][] {
  const half = width / 2, rise = top - eave;
  if(crown === 'flat' || crown === 'mansard' || crown === 'dormer') return [[-half,eave],[half,eave]];
  let left: [number,number][];
  if(crown === 'steps') {
    left = [[-1,0]];
    for(let i=0;i<5;i++) {
      const x=-1+.175*i,y=.16*(i+1);
      left.push([x,y],[x+.175,y]);
    }
    left.push([-.125,.92],[0,1]);
  } else if(crown === 'triangle') {
    left = [[-1,0],[-.98,.09],[-.86,.09],[-.79,.21],[-.68,.22],[-.16,.83],[-.13,.91],[0,1]];
  } else if(crown === 'neck') {
    left = [[-1,0],[-.94,.07],[-.77,.07],[-.70,.13],[-.60,.14],[-.48,.21],[-.39,.31],[-.35,.43],[-.35,.75],[-.40,.75],[-.39,.80],[-.28,.82],[0,1]];
  } else {
    left = crown === 'bell'
      ? [[-1,0],[-.99,.09],[-.86,.09],[-.85,.13],[-.72,.14],[-.60,.20],[-.50,.31],[-.45,.44],[-.43,.57],[-.43,.72],[-.48,.73],[-.47,.78],[-.34,.81],[-.23,.90],[-.10,.96],[0,1]]
      : [[-1,0],[-.98,.11],[-.83,.11],[-.85,.18],[-.73,.23],[-.65,.21],[-.58,.26],[-.50,.39],[-.47,.47],[-.52,.47],[-.53,.54],[-.39,.57],[-.35,.76],[-.39,.77],[-.39,.81],[-.25,.84],[-.15,.95],[0,1]];
  }
  const right=left.slice(0,-1).reverse().map(([x,y]):[number,number]=>[-x,y]);
  return left.concat(right).map(([x,y])=>[x*half,eave+y*rise]);
}

function brickwork(c: CanvasRenderingContext2D, width: number, bottom: number, top: number, p:House, seed:number) {
  const colors = materials[p.masonry], stone = p.masonry === 'cream' || p.masonry === 'blue';
  const bw=stone?.71:.255, bh=stone?.345:.093;
  c.fillStyle=stone?'#9c978a':'#aa9581'; c.fillRect(-width/2,-top,width,top-bottom);
  for(let row=0; row*bh<top-bottom+.03; row++) {
    const y=bottom+row*bh;
    for(let col=-1; col*bw<width+bw; col++) {
      const x=-width/2+(col+(row%2)*.5)*bw;
      const n=(seed+Math.imul(row+18,1087)+Math.imul(col+3,631))>>>0;
      const k=(n^(n>>>9)^Math.imul(row*col,701))>>>0;
      c.fillStyle=colors[k%colors.length]; c.fillRect(x+.007,-y-bh+.005,bw-.012,bh-.009);
      if(stone && k%5===0) {c.fillStyle='#ffedcd13'; c.fillRect(x+.026,-y-bh+.014,bw*.78,.016);}
    }
  }
}

function paintLight(c:CanvasRenderingContext2D, light:Light, index:number, p:House) {
  const {x,y,width:w,height:t,style} = light, left=x-w/2, bottom=-y, top=bottom-t;
  const curve=style==='round'?Math.min(w*.44,t*.31):style==='arc'?Math.min(w*.145,.29):0;
  const path = (pad:number) => {
    const q=new Path2D(), l=left-pad,r=left+w+pad,b=bottom+pad,a=top-pad;
    q.moveTo(l,b); q.lineTo(l,a+curve);
    if(curve) q.bezierCurveTo(l,a-curve*.32,r,a-curve*.32,r,a+curve);
    else q.lineTo(r,a);
    q.lineTo(r,b); q.closePath();return q;
  };
  const trim=p.masonry==='blue'?'#aab0ad':ashlar;
  c.fillStyle='#736d5f'; c.fill(path(.130));
  c.fillStyle=trim; c.fill(path(.103)); c.fillStyle='#5e594f'; c.fill(path(.014));
  c.fillStyle=glass[index%glass.length];c.fill(path(-.005));
  c.save();c.clip(path(-.032));
  const reflected=c.createLinearGradient(left,top,left+w*.6,bottom);
  reflected.addColorStop(0,'#a4b1b092');reflected.addColorStop(.45,'#9babab51');
  reflected.addColorStop(.49,'#898d864c');reflected.addColorStop(1,'#615a5050');
  c.fillStyle=reflected;c.fillRect(left,top,w,t);
  // Reflections of the opposite roofline are interrupted by fine sash bars and net curtains.
  const skyline=new Path2D(); skyline.moveTo(left,top+t*.68);
  for(let i=0;i<7;i++) skyline.lineTo(left+i*w/6,top+t*(.49+.055*((index+i*5)%4)));
  skyline.lineTo(left+w,bottom);skyline.lineTo(left,bottom);skyline.closePath();
  c.fillStyle='#6b655c66';c.fill(skyline);
  if(index%5!==1){
    for(const dir of [-1,1]){
      const edge=x+dir*w*.5;
      const curtain=new Path2D();curtain.moveTo(edge,top+.035);
      curtain.lineTo(edge-dir*w*(.105+(index%3)*.035),top+.025);
      curtain.quadraticCurveTo(edge-dir*w*.11,top+t*.5,edge-dir*w*.035,top+t*.68);
      curtain.lineTo(edge-dir*w*.075,bottom);curtain.lineTo(edge,bottom);curtain.closePath();
      c.fillStyle=index%3?'#d8d2bbad':'#c5c0bba8';c.fill(curtain);
    }
  }
  const f=timber[index%timber.length];
  const cols=style==='triple'?3:2, levels=style==='sash'?3:2;
  for(let i=1;i<cols;i++){
    const stoneCross=style==='cross'||style==='triple', thick=stoneCross?Math.min(.093,w*.065):.035;
    c.fillStyle=stoneCross?trim:f;c.fillRect(left+w*i/cols-thick/2,top,thick,t);
    c.fillStyle='#504c4566';c.fillRect(left+w*i/cols+thick/2,top,.017,t);
  }
  for(let i=1;i<levels;i++){
    const split=levels===2?.35:i/3;
    const thick=style==='cross'||style==='triple'?.082:.035;
    c.fillStyle=style==='cross'||style==='triple'?trim:f;c.fillRect(left,top+t*split,w,thick);
  }
  c.restore();
  if(curve){
    c.strokeStyle='#988c76';c.lineWidth=.014;
    for(let i=1;i<8;i++){
      const a=i*Math.PI/8,ex=x+Math.cos(a)*(w/2+.055),ey=top+curve-Math.sin(a)*(curve+.05);
      c.beginPath();c.moveTo(ex,ey);c.lineTo(ex+Math.cos(a)*.09,ey-Math.sin(a)*.098);c.stroke();
    }
    c.fillStyle=highlight;c.beginPath();c.moveTo(x-.080,top-.119);c.lineTo(x+.080,top-.119);c.lineTo(x+.052,top+.012);c.lineTo(x-.052,top+.012);c.fill();
  }
}

function paintTablet(c:CanvasRenderingContext2D,x:number,y:number,w:number,label:string) {
  const h=.37;
  c.fillStyle=weathered;c.fillRect(x-w/2,-y-h/2,w,h);
  c.fillStyle=highlight;c.fillRect(x-w/2+.033,-y-h/2+.023,w-.066,h-.046);
  c.strokeStyle='#a4977f';c.lineWidth=.016;c.strokeRect(x-w/2+.062,-y-h/2+.047,w-.124,h-.094);
  lettering(c,label,'bold @ Georgia,serif',.164,'#7c715e',w-.18,x,-y,.012);
}

function upperHouse(p:House,id:string,width:number,offset:number,seed:number,model:ReturnType<typeof streetModel>) {
  const atRubens=id==='rubens'||id==='rubens-side';
  const low=atRubens?4.26:id==='moorinneken'?4.21:3.26, top=p.height;
  const attic=p.crown==='flat'?0:p.crown==='mansard'?Math.min(1.6,width*.254):Math.min((top-low)*.33,Math.max(1.24,width*.58),4.15);
  const eave=top-attic, pitched=p.crown!=='flat' && p.crown!=='mansard' && p.crown!=='dormer';
  const profile=roofProfile(p.crown,width,eave,top), spacing=(eave-low)/p.floors;
  const pitch=width/p.bays, lights:Light[]=[];
  for(let i=0;i<p.floors;i++) {
    const sill=atRubens?rubens.upper[i].sill:low+(i+.215)*spacing;
    for(let j=0;j<p.bays;j++) lights.push({x:(j+.5)*pitch-width/2,y:sill,
      width:atRubens?1.19:Math.max(.39,Math.min(pitch*(p.bays===1?.71:.66),p.lights==='triple'?3.25:1.75)),
      height:atRubens?rubens.upper[i].height:Math.min(spacing*(i===0?.68:.62),3.14),style:p.lights});
  }
  const gableLights:Light[]=[];
  if(pitched){
    const count=id==='weerelt'?3:id==='karement'?2:1, span=width*(count===3?.46:count===2?.41:.31);
    for(let j=0;j<count;j++) gableLights.push({x:(j-(count-1)/2)*span/count,y:eave+attic*.105,
      width:Math.max(.28,Math.min(span/count*.77,1.10)),height:attic*((count===3&&j!==1)?.225:.42),style:'round'});
  }
  const wallZ=.419, lightStone=p.masonry==='blue'?'#aab0ad':ashlar;
  const darkStone=p.masonry==='blue'?'#727c7e':weathered;
  const body=paintedSign(width,top-low,c=>{
    c.translate(0,(top+low)/2);
    const outline=new Path2D();outline.moveTo(-width/2,-low);
    profile.forEach(([x,y])=>outline.lineTo(x,-y));outline.lineTo(width/2,-low);outline.closePath();
    c.save();c.clip(outline);
    brickwork(c,width,low,top,p,seed);
    for(let i=0;i<p.floors;i++){
      const level=low+i*spacing, sill=lights[i*p.bays].y;
      if(p.detail==='bands'||p.detail==='festoon'||p.detail==='pilasters'||p.detail==='medallion'){
        c.fillStyle=lightStone;c.fillRect(-width/2,-sill+.03,width,.137);
        c.fillRect(-width/2,-sill-lights[i*p.bays].height*.69,width,p.detail==='bands'?.13:.064);
        c.fillStyle='#958876';c.fillRect(-width/2,-sill+.16,width,.029);
        for(let x=-width/2+.31*(i%2);x<width/2;x+=.71){c.fillStyle='#9e9078';c.fillRect(x,-sill+.04,.017,.127);}
      }
      if(p.detail==='quoins'||p.detail==='bands'){
        const stones=Math.ceil(spacing/.375);
        for(let j=0;j<stones;j++)for(const d of [-1,1]){
          const length=(j%2?.13:.26);c.fillStyle=j%3?lightStone:'#b8ad96';
          c.fillRect(d<0?-width/2:width/2-length,-level-(j+1)*spacing/stones,length,spacing/stones-.013);
        }
      }
      if(p.detail==='balusters'||p.detail==='pilasters'||p.detail==='festoon'){
        for(let j=0;j<p.bays;j++){
          const x=lights[i*p.bays+j].x, w=lights[i*p.bays+j].width*.82, y=sill-.49;
          c.fillStyle=darkStone;c.fillRect(x-w/2,-y-.22,w,.41);
          c.fillStyle='#b9ac92';c.fillRect(x-w/2+.045,-y-.17,w-.09,.30);
          if(p.detail==='balusters'){
            const n=Math.max(3,Math.floor(w/.16));
            for(let k=0;k<n;k++){
              const u=x-w/2+(k+.5)*w/n;
              c.fillStyle=highlight;c.fillRect(u-.020,-y-.15,.04,.28);
              c.beginPath();c.ellipse(u,-y+.01,.048,.077,0,0,tau);c.fill();
            }
          } else if(p.detail==='festoon'){
            c.strokeStyle='#ece0bb';c.lineWidth=.036;c.beginPath();c.moveTo(x-w*.44,-y-.10);
            c.quadraticCurveTo(x,-y+.27,x+w*.44,-y-.10);c.stroke();
            for(let k=-3;k<=3;k++){c.fillStyle=k%2?'#a19379':'#d6cab2';c.beginPath();c.ellipse(x+k*w*.113,-y+.068-.018*k*k,.042,.065,k*.29,0,tau);c.fill();}
          }else{
            c.strokeStyle='#dbcfb6';c.lineWidth=.024;c.strokeRect(x-w/2+.085,-y-.13,w-.17,.225);
          }
        }
      }
    }
    lights.concat(gableLights).forEach((light,i)=>paintLight(c,light,i+seed,p));
    if(p.tablet){
      const tabletY=id==='rector'?low+.32:id==='haenen-kam'?eave-.40:low+spacing+.28;
      paintTablet(c,0,tabletY,Math.min(width*.85,3.55),p.tablet);
    }
    if(pitched && (p.crown==='scroll'||p.crown==='bell'||p.crown==='neck')){
      for(const side of [-1,1]){
        c.strokeStyle=darkStone;c.lineWidth=.062;
        c.beginPath();
        for(let k=0;k<=40;k++){
          const f=k/40,r=(1-f)*Math.min(width*.089,attic*.17)+.02, a=f*Math.PI*2.08;
          const x=side*(width*.347+Math.cos(a)*r),y=eave+attic*.161+Math.sin(a)*r;
          if(k)c.lineTo(x,-y);else c.moveTo(x,-y);
        } c.stroke();
      }
      if(attic>1.8){
        const r=Math.min(width*.047,attic*.076),y=eave+.72*attic;
        c.fillStyle=darkStone;c.beginPath();c.ellipse(0,-y,r+.059,r+.084,0,0,tau);c.fill();
        c.fillStyle=highlight;c.beginPath();c.ellipse(0,-y,r+.025,r+.050,0,0,tau);c.fill();
        c.fillStyle='#6b6d64';c.beginPath();c.ellipse(0,-y,r,r+.023,0,0,tau);c.fill();
        c.fillStyle='#b5aa90';c.fillRect(-.023,-y-r,.046,r*2);c.fillRect(-r,-y-.021,r*2,.042);
      }
    }
    c.restore();
  },Math.min(960,Math.ceil((top-low)*77)));
  body.position.set(offset,(top+low)/2,wallZ);
  const box=(x:number,y:number,z:number,w:number,t:number,d:number,color:string)=>model.box(offset+x,y,z,w,t,d,color);
  const rod=(a:[number,number,number],b:[number,number,number],r:number,color:string,sides=6)=>
    model.rod([offset+a[0],a[1],a[2]],[offset+b[0],b[1],b[2]],r,color,sides);
  const ball=(x:number,y:number,z:number,xr:number,yr:number,zr:number,color:string)=>
    model.paint(new THREE.SphereGeometry(1,10,7).scale(xr,yr,zr).translate(offset+x,y,z),color);
  function beam(x0:number,y0:number,x1:number,y1:number,z:number,t:number,d:number,color:string){
    const length=Math.hypot(x1-x0,y1-y0);
    model.paint(new THREE.BoxGeometry(length+.016,t,d).rotateZ(Math.atan2(y1-y0,x1-x0)).translate(offset+(x0+x1)/2,(y0+y1)/2,z),color);
  }
  const drips=(x:number,y:number,w:number)=>{
    box(x,y-.077,.464,w,.113,.181,darkStone);box(x,y-.021,.512,w+.053,.052,.23,lightStone);
  };
  for(const light of lights.concat(gableLights)){
    drips(light.x,light.y,light.width+.21);
    if(atRubens){
      box(light.x,light.y+light.height+.06,.475,light.width+.37,.12,.17,'#e1ddcc');
      box(light.x,light.y+light.height/2,.447,.072,light.height,.078,'#f3efe3');
      box(light.x,light.y+light.height*.65-.041,.447,light.width,.082,.08,'#f3efe3');
      for(const d of [-1,1])box(light.x+d*(light.width/2+.033),light.y+light.height/2,.443,.071,light.height,.071,'#e4dece');
    }
    if(p.detail==='quoins'||p.detail==='medallion'||p.detail==='bands'){
      for(const d of [-1,1]){
        for(let k=0;k<3;k++) box(light.x+d*(light.width/2+.045),light.y+light.height*(.16+.30*k),.452,.151,.116,.099,lightStone);
      }
    }
    if(p.detail==='balusters'||p.detail==='pilasters'){
      box(light.x,light.y+light.height+.09,.47,light.width+.25,.078,.152,lightStone);
      box(light.x,light.y+light.height+.095,.512,.125,.20,.153,highlight);
    }
  }
  if(p.detail==='pilasters'||p.detail==='medallion'||p.detail==='festoon'){
    for(let j=0;j<=p.bays;j++){
      const x=Math.max(-width*.5+.09,Math.min(width*.5-.09,-width*.5+j*pitch));
      const pier=Math.min(.33,pitch*.114), length=eave-low-.40;
      const color=p.masonry==='blue'?'#959d9c':lightStone;
      if(id==='weerelt'){
        for(let i=0;i<p.floors;i++){
          const y=low+i*spacing;
          model.disk(offset+x,y+spacing*.48,.504,pier*.40,pier*.55,spacing*.81,color,10);
          for(const d of [-1,1])ball(x+d*pier*.44,y+spacing*.90,.533,.10,.079,.095,lightStone);
        }
      }else box(x,low+length/2+.11,.449,pier,length,.14,color);
      for(let i=0;i<p.floors;i++){
        const y=low+(i+1)*spacing-.19;
        box(x,y-.135,.502,pier+.10,.12,.19,darkStone);
        box(x,y-.054,.520,pier+.15,.085,.225,lightStone);
        box(x,y+.012,.534,pier+.19,.061,.255,highlight);
        if(p.detail==='medallion'){
          ball(x,y-spacing*.30,.502,pier*.4,.116,.053,highlight);
          model.paint(new THREE.BoxGeometry(pier*.52,pier*.52,.085).rotateZ(Math.PI/4).translate(offset+x,y-spacing*.69,.516),lightStone);
        }
      }
    }
  }
  for(let i=0;i<=p.floors;i++){
    if(i>0&&i<p.floors&&(p.detail==='plain'||atRubens))continue;
    const y=low+i*spacing;
    box(0,y-.045,.449,width,.084,.173,darkStone);box(0,y+.021,.493,width,.077,.224,lightStone);
    if(i===p.floors){
      box(0,y+.079,.522,width,.05,.27,highlight);
      if(p.detail==='pilasters'||p.detail==='balusters'){
        const count=Math.floor(width/.27);
        for(let j=0;j<count;j++)box((j+.5)*width/count-width/2,y-.155,.473,.084,.13,.139,lightStone);
      }
    }
  }
  // Projecting French balcony, oriel and carved consoles are legible from the square ends.
  if(p.detail==='balcony'||p.detail==='oriel'||id==='weerelt'||id==='haenen-kam'||id==='den-engel'){
    const level=id==='haenen-kam'||id==='de-kroeg'?1:0;
    const y=lights[Math.min(p.floors-1,level)*p.bays].y+.045;
    const w=width*(id==='den-engel'?.89:p.detail==='oriel'?.71:.54), d=p.detail==='oriel'?.72:.48;
    for(const side of [-1,1]){
      const x=w*side*.343;
      beam(x,y-.47,x,y-.11,.47,.12,.20,darkStone);
      ball(x,y-.20,.50,.119,.133,.182,lightStone);
    }
    box(0,y,.49+d/2,w,.145,d+.14,lightStone);
    if(p.detail==='oriel'){
      const bh=lights[0].height*.92;
      for(const j of [-1,0,1]){
        const x=j*w*.314,z=j?.69:.79;
        box(x,y+bh*.52,z,w*.315,bh,.19,'#777e78');
        for(const m of [-1,1])box(x+m*w*.147,y+bh*.52,z+.11,.055,bh,.081,lightStone);
        for(const f of [.31,.72])box(x,y+bh*f,z+.11,w*.302,.048,.072,lightStone);
      }
      box(0,y+bh+.07,.66,w+.12,.14,.62,lightStone);
    }else{
      const yRail=y+.57,z=.48+d;
      box(0,yRail,z,w,.071,.082,lightStone);
      for(const dir of [-1,1])box(dir*w*.49,yRail,.49+d/2,.067,.071,d,lightStone);
      const n=Math.max(7,Math.round(w/.23));
      for(let i=0;i<n;i++){
        const x=(i+.5)*w/n-w/2;
        if(id==='de-kroeg'||id==='rector')rod([x,y+.055,z],[x,yRail,z],.018,'#5c6159');
        else{
          model.disk(offset+x,y+.189,z,.043,.074,.245,lightStone,7);
          model.disk(offset+x,y+.402,z,.068,.036,.198,lightStone,7);
        }
      }
    }
  }
  if(pitched){
    for(let i=1;i<profile.length;i++)beam(...profile[i-1],...profile[i],.426,.095,.266,lightStone);
    if(p.crown==='scroll'||p.crown==='bell'){
      for(const side of [-1,1]){
        const x=side*(width/2-.080),y=eave+attic*.10;
        model.disk(offset+x,y+.092,.436,.075,.093,.194,lightStone,8);
        ball(x,y+.237,.436,.090,.120,.084,highlight);
      }
    }
  }else if(p.crown!=='flat'){
    const slate=p.masonry==='brown'?'#686968':'#6d7476';
    // The existing hipped roof at Rubens already joins both walls.
    if(!atRubens){
      const g=new THREE.PlaneGeometry(width,Math.hypot(attic,.91));g.rotateX(-Math.atan2(.91,attic));
      model.paint(g.translate(offset,eave+attic/2,wallZ-.50),slate);
    }
    const n=p.crown==='dormer'||atRubens?1:Math.max(1,Math.min(3,Math.round(width/3.15)));
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*width/(n+.55),w=Math.min(.96,width*.29),dh=attic*.60;
      box(x,eave+dh*.53,.342,w,dh,.48,darkStone);
      box(x,eave+dh*.53,.59,w*.69,dh*.74,.051,'#69716e');
      box(x,eave+dh*.53,.629,.039,dh*.74,.042,lightStone);
      box(x,eave+dh*.58,.629,w*.69,.04,.042,lightStone);
      beam(x-w*.58,eave+dh,x,eave+dh+attic*.22,.44,.085,.56,lightStone);
      beam(x,eave+dh+attic*.22,x+w*.58,eave+dh,.44,.085,.56,lightStone);
    }
  }
  if(id==='friet-markt'){
    // Krakenstraat corner turret: carved shell corbel, bowed lights and a slate spire.
    const x=-width/2+.08, z=.282, r=.57;
    model.disk(offset+x,3.61,z,.58,.14,.59,lightStone,14);
    for(let i=0;i<14;i++){
      const a=i*tau/14;
      rod([x+Math.cos(a)*.15,3.36,z+Math.sin(a)*.15],[x+Math.cos(a)*.55,3.83,z+Math.sin(a)*.55],.024,highlight);
    }
    for(let i=0;i<2;i++){
      const bottom=3.92+i*3.23;
      model.disk(offset+x,bottom+1.50,z,r,r,3.02,lightStone,12);
      for(let j=0;j<12;j++){
        const a=tau*j/12;
        const pane=new THREE.BoxGeometry(.202,2.05,.036).rotateY(a).translate(offset+x+Math.sin(a)*r,bottom+1.63,z+Math.cos(a)*r);
        model.paint(pane,'#707a77');
        model.paint(new THREE.BoxGeometry(.214,.061,.041).rotateY(a).translate(offset+x+Math.sin(a)*(r+.011),bottom+1.94,z+Math.cos(a)*(r+.011)),highlight);
      }
      model.disk(offset+x,bottom+.16,z,r+.11,r+.06,.18,lightStone,12);
      model.disk(offset+x,bottom+3.035,z,r+.095,r+.04,.17,lightStone,12);
    }
    model.disk(offset+x,10.50,z,.50,.66,.49,'#677073',14);
    model.disk(offset+x,11.50,z,.063,.51,1.59,'#727a7c',14);
    rod([x,12.25,z],[x,12.81,z],.024,'#64665b');ball(x,12.50,z,.073,.073,.073,'#8e866e');
  }
  if(id==='weerelt'){
    // Atlas kneels at the crown, shoulders and raised hands supporting the globe.
    const y=top-.04;
    box(0,y,.425,.63,.11,.44,lightStone);
    ball(-.075,y+.20,.43,.105,.15,.10,lightStone);ball(.050,y+.34,.44,.13,.18,.11,highlight);
    ball(.091,y+.55,.46,.086,.096,.073,lightStone);
    rod([-.02,y+.37,.43],[-.18,y+.56,.45],.043,lightStone);rod([-.18,y+.56,.45],[-.10,y+.68,.45],.037,lightStone);
    rod([.105,y+.39,.43],[.225,y+.55,.42],.046,lightStone);rod([.225,y+.55,.42],[.175,y+.68,.42],.036,lightStone);
    ball(.017,y+.84,.42,.252,.252,.252,'#a69b82');
  }
  if(id==='den-engel'){
    const y=lights[0].y+.66;
    box(0,y,.93,.35,.08,.28,lightStone);ball(0,y+.24,.94,.096,.215,.07,highlight);
    ball(0,y+.49,.94,.076,.085,.065,highlight);
    for(const s of [-1,1])model.paint(new THREE.SphereGeometry(1,10,6).scale(.070,.165,.044).rotateZ(-s*.48).translate(offset+s*.098,y+.39,.907),lightStone);
  }
  return body;
}

export function addMarketUpper(root:THREE.Group,id:string,width:number) {
  const sections=elevations[id];
  if(!sections)return;
  const model=streetModel(), w=width-.048;
  const seed=Array.from(id).reduce((n,ch)=>n+ch.charCodeAt(0),0);
  let left=-w/2;
  for(const [i,p] of sections.entries()){
    const span=w*p.width;
    root.add(upperHouse(p,id,span,left+span/2,seed+i*17,model));
    left+=span;
  }
  const relief=new THREE.Mesh(model.finish(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.89}));
  relief.name='Stone dressings and roofline';root.add(relief);
}
