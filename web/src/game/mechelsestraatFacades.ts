import * as THREE from 'three';
import type { MechelsestraatShop } from '../../../shared/mechelsestraatShops.ts';
import { streetModel } from './streetModel.ts';
import { shopRoomView } from './mechelsestraatShopRooms.ts';
import { merchandise } from './shopMerchandise.ts';
import { addObservedWindowDisplay } from './mechelsestraatShopDisplays.ts';
import { lettering, naturalHistoryFrieze, paintedSign, spectacles, whale } from './mechelsestraatSignArt.ts';

type ShopMaterials = {
  joinery: THREE.MeshStandardMaterial;
  stock: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  light: THREE.MeshBasicMaterial;
};
const iron = '#323032', warmWhite = '#efe9dc', basalt = '#737477';
const serif = '@ Georgia, serif', sans = '@ Arial, sans-serif';
const halfFrame = .73;

// A shallow room fits between the surveyed wall and the pavement. Door leaves sit
// near the back of this space, behind the plane of the display glass.
class ShopWindow {
  readonly root = new THREE.Group();
  readonly frame = streetModel();
  readonly interior = streetModel();
  readonly bulbs = streetModel();
  readonly w: number;
  readonly l: number;
  readonly r: number;

  constructor(readonly shop: MechelsestraatShop, readonly materials: ShopMaterials) {
    this.w = shop.width-.045;
    this.l = -this.w/2;
    this.r = this.w/2;
    this.root.name = 'Mechelsestraat ' + shop.address + ' · ' + shop.name;
    this.root.position.set(shop.x,0,shop.z);
    this.root.rotation.y = (180-shop.bearing)*Math.PI/180;
  }

  room(wall: string, floor: string, roof = '#d7c6a9') {
    // Keep the room lining inside the masonry. At exposed shop ends a lining
    // flush with the outer jamb creates competing polygons across the whole return.
    const inset = .02;
    const insideWidth = this.w - 2 * inset;
    this.interior.box(0,1.67,.045,insideWidth,3.34,.08,wall);
    const roomView=shopRoomView(this.shop.address,this.w-.055,wall);
    roomView.position.set(0,1.675,.091);
    this.root.add(roomView);
    this.frame.box(0,.044,.39,insideWidth,.088,.78,floor);
    this.interior.box(0,3.23,.39,insideWidth,.10,.70,roof);
    // Trim each side to meet the floor, ceiling and rear instead of overlapping them.
    for(const x of [this.l+inset+.025,this.r-inset-.025])
      this.interior.box(x,(.088+3.18)/2,(.085+.705)/2,.05,3.18-.088,.705-.085,wall);
    // Warm flush spotlights remain visible from a grazing angle.
    for(const x of [-.30*this.w,.24*this.w])
      this.bulbs.disk(x,2.77,.35,.042,.044,.016,'#f9dfb1',10);
  }

  block(a: number,b: number,bottom: number,top: number,color: string, face = .79, back = .09) {
    this.frame.box((a+b)/2,(bottom+top)/2,(back+face)/2,b-a,top-bottom,face-back,color);
  }

  pane(a: number,b: number,bottom: number,top: number,z = halfFrame) {
    this.root.add(new THREE.Mesh(new THREE.PlaneGeometry(b-a,top-bottom)
      .translate((a+b)/2,(bottom+top)/2,z),this.materials.glass));
  }

  display(a: number,b: number,sill: number,top: number,frame: string,rail = .05) {
    this.pane(a,b,sill,top);
    this.frame.box(a,(sill+top)/2,.72,rail,top-sill,.11,frame);
    this.frame.box(b,(sill+top)/2,.72,rail,top-sill,.11,frame);
    this.frame.box((a+b)/2,sill,.72,b-a,rail,.12,frame);
    if(!addObservedWindowDisplay(this.interior,this.shop.address,(a+b)/2,b-a-.10,sill+.025))
      merchandise(this.interior,this.shop.display,(a+b)/2,b-a-.10,sill+.025,4,this.shop.accent);
  }

  door(a: number,b: number,top: number,frame: string,options: { z?: number; handleHeight?: number; handleColor?: string } = {}) {
    const z=options.z??.265, threshold=.10, rail=.047;
    this.frame.box((a+b)/2,.062,.41,b-a,.08,.63,basalt);
    for(const x of [a,b]) this.frame.box(x,(top+threshold)/2,z,rail,top-threshold,.073,frame);
    for(const y of [threshold,top]) this.frame.box((a+b)/2,y,z,b-a,rail,.079,frame);
    this.pane(a,b,threshold,top,z+.01);
    const hx=b-Math.min(.12,(b-a)*.15), h=options.handleHeight??.32;
    const metal=options.handleColor??'#968e7c';
    const cy=Math.max(1.09,h/2+.24);
    this.frame.rod([hx,cy-h/2,z+.091],[hx,cy+h/2,z+.091],.016,metal,8);
    for(const y of [cy-.39*h,cy+.39*h]) this.frame.rod([hx,y,z+.03],[hx,y,z+.093],.012,metal);
  }

  sign(x: number,y: number,z: number,w: number,h: number,draw: (c: CanvasRenderingContext2D)=>void) {
    const face=paintedSign(w,h,draw);
    face.position.set(x,y,z);
    this.root.add(face);
    return face;
  }

  text(text: string,x: number,y: number,z: number,w: number,h: number,font: string,size: number,color: string,tracking = 0) {
    this.sign(x,y,z,w,h,c=>lettering(c,text,font,size,color,w*.97,0,0,tracking));
  }

  number(x: number,y: number,z: number,ink = iron) {
    this.text(this.shop.address,x,y,z,.19,.16,sans,.092,ink);
  }

  finish() {
    this.root.add(new THREE.Mesh(this.frame.finish(),this.materials.joinery),
      new THREE.Mesh(this.interior.finish(),this.materials.stock),
      new THREE.Mesh(this.bulbs.finish(),this.materials.light));
    return this.root;
  }
}

// Stone over the arch must have a cutout. The soffit, front face and mouldings
// follow the same measured profile so an oblique view shows the depth of the reveal.
function archedHead(s: ShopWindow,a: number,b: number,outerTop: number,profile: (u: number)=>number,
  color: string,moulding: string) {
  const shape = new THREE.Shape();
  shape.moveTo(a,outerTop); shape.lineTo(a,profile(0));
  const points: THREE.Vector3[]=[];
  for(let i=0;i<=40;i++) {
    const u=i/40, x=THREE.MathUtils.lerp(a,b,u), y=profile(u);
    shape.lineTo(x,y);
    points.push(new THREE.Vector3(x,y,.798));
  }
  shape.lineTo(b,outerTop); shape.closePath();
  const head = new THREE.ExtrudeGeometry(shape,{depth:.67,bevelEnabled:false});
  // streetModel merges indexed solids.
  head.clearGroups();
  head.setIndex(Array.from({length:head.getAttribute('position').count},(_,i)=>i));
  s.frame.paint(head.translate(0,0,.098),color);
  const curve = new THREE.CatmullRomCurve3(points);
  s.frame.paint(new THREE.TubeGeometry(curve,48,.047,8,false),moulding);
}

function animaux(s: ShopWindow) {
  const wood='#47353e', bevel='#634954', left=s.l+.14, hinge=s.r-1.10;
  s.room('#665044','#726058');
  s.block(s.l,left,0,3.28,wood);
  s.block(s.r-.12,s.r,0,3.28,wood);
  s.block(left,hinge,0,.43,wood);
  s.block(s.l,s.r,2.59,3.29,wood,.82);
  s.sign(0,2.95,.832,s.w-.09,.61,c=>naturalHistoryFrieze(c,s.w-.09,.61));
  for (const y of [2.615,3.266]) s.frame.box(0,y,.815,s.w,.045,.112,bevel);
  s.display(left,hinge,.45,2.58,wood,.075);
  const mid=left+(hinge-left)*.50;
  s.frame.box(mid,1.52,.735,.056,2.11,.095,wood);
  s.frame.box((left+hinge)/2,.447,.76,hinge-left+.07,.067,.16,bevel);
  for(const x of [left+(mid-left)*.5,mid+(hinge-mid)*.5]) {
    s.frame.box(x,.217,.796,(hinge-left)*.5-.16,.259,.023,bevel);
    s.frame.box(x,.217,.81,(hinge-left)*.5-.23,.199,.014,wood);
  }
  s.door(hinge+.055,s.r-.14,2.51,wood);
  s.text('Animaux Spéciaux',left+(hinge-left)*.49,2.28,.748,Math.min(2.5,hinge-left-.14),.29,
    'italic @ Georgia, serif',.23,'#f1dfbf');
  // Folded silk parasol beside the entrance: alternating fabric panels and tip.
  const x=hinge+.16;
  s.frame.rod([x-.025,.08,.83],[x,1.68,.78],.013,'#7e5742',8);
  const parasol=new THREE.ConeGeometry(.15,.80,10,1,true);
  s.frame.paint(parasol.translate(x,1.22,.81),'#c46c8c');
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4;
    s.frame.rod([x+.15*Math.sin(a),.83,.81+.15*Math.cos(a)],[x,1.62,.81],.008,'#dea0ab');
  }
  s.number(s.r-.064,1.61,.80,'#f4e3bf');
}

function lesSoeurs(s: ShopWindow) {
  const stone='#bbac98', joint='#a39381', opening=s.l+.26, doorEnd=opening+1.10;
  s.room('#d9c8b3','#ae9a84');
  for (const side of [-1,1]) {
    const x=side*(s.r-.13);
    s.block(x-.13,x+.13,0,3.28,stone);
    for(const y of [.37,.83,1.34,1.85,2.36,2.78]) s.frame.box(x,y,.79,.263,.014,.025,joint);
  }
  s.block(opening,s.r-.26,2.68,3.28,stone);
  s.frame.box(0,3.20,.77,s.w,.051,.16,'#cabcaa');
  s.display(doorEnd,s.r-.26,.105,2.67,'#695f55',.035);
  s.door(opening+.035,doorEnd-.045,2.66,'#655f57',{z:.42,handleHeight:.65});
  const w=Math.min(3.55,s.w*.69);
  s.text('LES SOEURS',.03,2.977,.811,w,.36,sans,.255,'#8a7a68',.046);
  s.text('LES SOEURS',.017,2.995,.828,w,.36,sans,.255,'#252526',.046);
  s.number(s.l+.13,1.45,.81);
}

function rheine(s: ShopWindow) {
  const stone='#6d6c66', trim='#898680', frame='#514e47';
  const a=s.l+.15,b=s.r-.15, split=a+Math.min(.93,(b-a)*.34);
  s.room('#e7dbc8','#bbab90');
  s.block(s.l,a,0,3.32,stone);
  s.block(b,s.r,0,3.32,stone);
  const arch=(u: number)=>2.09+.98*Math.sqrt(Math.max(0,1-(u*2-1)**2));
  archedHead(s,a,b,3.32,arch,stone,trim);
  // One continuous glazed arch spans both the single door and display.
  s.pane(a,b,2.07,3.06,.70);
  s.block(split,b,0,.24,'#8b8477',.73);
  s.display(split,b,.25,2.09,frame,.034);
  const top=arch((split-a)/(b-a));
  s.frame.box(split,(top+.24)/2,.72,.034,top-.24,.074,frame);
  s.door(a+.025,split-.025,2.08,frame,{z:.58,handleHeight:.43});
  const word=Math.min(1.55,(b-split)*.86);
  s.text('rheine',(split+b)/2,.80,.746,word,.42,serif,.36,'#fffae9',-.019);
  s.number(s.l+.074,1.42,.81,warmWhite);
}

function walvis(s: ShopWindow) {
  const plaster='#e6e2d9', relief='#fff9ea', frame='#494a46';
  const a=s.l+.17,b=s.r-.16,split=b-.90;
  s.room('#9c988b','#85857f');
  s.block(s.l,a,0,3.30,plaster);
  s.block(b,s.r,0,3.30,plaster);
  const arch=(u: number)=>2.39+.34*Math.sin(Math.PI*u)**.67 + .13*Math.exp(-(((u-.5)/.14)**2));
  archedHead(s,a,b,3.30,arch,plaster,relief);
  const scroll = (x: number,d: number) => {
    const p = [[0,2.52],[.08,2.59],[.19,2.62],[.25,2.78],[.33,2.87],[.41,2.88],[.46,2.84],[.46,2.79],[.42,2.78]];
    const path=new THREE.CatmullRomCurve3(p.map(([u,y])=>new THREE.Vector3(x+d*u,y,.826)));
    s.frame.paint(new THREE.TubeGeometry(path,24,.027,7,false),relief);
  };
  scroll(a,1); scroll(b,-1);
  s.display(a,split,.43,2.60,frame,.052);
  s.block(a,split,0,.42,'#92938e',.765);
  s.door(split+.035,b-.025,2.51,frame,{z:.44});
  const glazing=split-a;
  for (const side of [-1,1]) {
    // Pleated curtains fall wider at their shoulders and narrow near the tieback.
    const edge=side<0?a+.04:split-.04, count=10;
    for(let i=0;i<count;i++) {
      const t=(i+.5)/count;
      const shape=new THREE.Shape();
      const direction=-side;
      const u=(f: number,extent: number)=>edge+direction*f*glazing*extent;
      shape.moveTo(u(t-.052,.38),2.57); shape.lineTo(u(t+.052,.38),2.57);
      shape.bezierCurveTo(u(t+.052,.37),2.12,u(t+.052,.16),1.48,u(t+.052,.115),1.28);
      shape.lineTo(u(t+.052,.15),.77); shape.lineTo(u(t-.052,.15),.77);
      shape.lineTo(u(t-.052,.115),1.28);
      shape.bezierCurveTo(u(t-.052,.16),1.48,u(t-.052,.37),2.12,u(t-.052,.38),2.57);
      s.interior.paint(new THREE.ShapeGeometry(shape,6).translate(0,0,.641+.012*Math.sin(i*1.6)),i%2?'#e7ded0':'#c8beae');
    }
  }
  const pl=Math.min(2.20,s.w*.62);
  s.frame.box(0,3.055,.79,pl,.282,.088,'#353733');
  s.sign(0,3.055,.84,pl-.025,.26,c=>{
    c.save(); c.translate(-pl*.33,0); c.scale(.55,.55); whale(c,'#f1ede0'); c.restore();
    lettering(c,'DE WALVIS',serif,.145,'#f1ede0',pl*.65,pl*.10,0,.014);
  });
  const x=s.r-.10, z=1.145;
  s.frame.rod([x,3.03,.72],[x,3.03,1.54],.017,iron);
  s.frame.box(x,2.76,z,.054,.46,.66,'#f5f0e2');
  const blade=s.sign(x+.029,2.76,z,.63,.40,c=>{
    c.save(); c.translate(0,-.045); c.scale(.70,.70); whale(c,iron); c.restore();
    lettering(c,'DE WALVIS',serif,.058,iron,.53,0,.095,.006);
  });
  blade.rotation.y=Math.PI/2;
  const reverse=blade.clone();
  reverse.rotation.y=-Math.PI/2; reverse.position.x=x-.029; s.root.add(reverse);
}

function brickPier(s: ShopWindow,a: number,b: number,top: number) {
  s.block(a,b,0,top,'#9b806f',.765);
  const clay=['#935d4d','#a56d56','#976753','#a36b54'];
  const course=.079, brick=.213;
  for(let row=0;row*course<top;row++) {
    for(let edge=a-(row%2)*brick*.5;edge<b;edge+=brick) {
      const start=Math.max(a,edge+.004),end=Math.min(b,edge+brick-.004);
      const bottom=row*course+.004,cap=Math.min(bottom+course-.009,top);
      if(end>start && cap>bottom)
        s.block(start,end,bottom,cap,clay[(row+Math.floor((edge-a)/brick)+4)%4],.784,.764);
    }
  }
}

function liv(s: ShopWindow) {
  const a=s.l+.25,b=s.r-.27, leftDoor=-.54, rightDoor=.54;
  s.room('#b7a89b','#a89d8e');
  brickPier(s,s.l,a,3.28); brickPier(s,b,s.r,3.28);
  s.block(a,b,2.77,3.29,'#aaa59a',.787);
  s.frame.box(0,2.79,.786,b-a,.04,.08,'#878278');
  s.display(a,leftDoor,.13,2.75,iron,.043);
  s.display(rightDoor,b,.13,2.75,iron,.043);
  s.door(leftDoor+.026,rightDoor-.026,2.74,iron,{z:.64,handleHeight:.69,handleColor:iron});
  const x=s.l+.19, z=1.09;
  s.frame.rod([x,2.91,.73],[x,2.91,1.29],.018,iron);
  s.frame.box(x,2.67,z,.066,.46,.49,'#27282a');
  const face=s.sign(x+.035,2.67,z,.45,.43,c=>lettering(c,'LIV',sans,.13,'#fffaf4',.39,0,0,.022));
  face.rotation.y=Math.PI/2;
  const back=face.clone(); back.rotation.y=-Math.PI/2; back.position.x=x-.035; s.root.add(back);
  s.number(s.r-.14,1.41,.795);
}

function angledGlass(s: ShopWindow, x1: number,z1: number,x2: number,z2: number,top: number) {
  const dx=x2-x1, dz=z2-z1, length=Math.hypot(dx,dz), center=(.11+top)/2;
  const geo=new THREE.PlaneGeometry(length,top-.11).rotateY(-Math.atan2(dz,dx))
    .translate((x1+x2)/2,center,(z1+z2)/2);
  s.root.add(new THREE.Mesh(geo,s.materials.glass));
  for (const y of [.11,top]) s.frame.rod([x1,y,z1],[x2,y,z2],.023,iron);
}

const script = 'italic @ "Apple Chancery", "URW Chancery L", cursive';
function mertens(s: ShopWindow) {
  const classix=s.shop.address==='20', bommel=s.shop.address==='28';
  const fascia='#f2eee7', edge=classix?.27:bommel?.21:.16;
  const a=s.l+edge, b=s.r-edge;
  s.room(classix?'#a4937a':bommel?'#a69b8a':'#948d7f','#79736b');
  if(classix) {
    brickPier(s,s.l,a,3.31); brickPier(s,b,s.r,3.31);
  } else {
    s.block(s.l,a,0,3.31,'#c7b6a2');
    s.block(b,s.r,0,3.31,'#cbbbab');
  }
  s.block(a,b,2.66,3.31,fascia,.83);
  s.frame.box(0,2.668,.815,b-a,.034,.102,'#b3aca1');
  const cx=bommel?a+1.00:0, recess=classix?.87:.65, leaf=classix?.60:.49;
  if(cx-recess>a+.55) s.display(a,cx-recess,.12,2.64,iron,.049);
  else s.pane(a,cx-recess,.12,2.64);
  s.display(cx+recess,b,.12,2.64,iron,.049);
  angledGlass(s,cx-recess,.73,cx-leaf,.25,2.64);
  angledGlass(s,cx+leaf,.25,cx+recess,.73,2.64);
  s.door(cx-leaf,cx+leaf,2.64,iron,{z:.238,handleHeight:.61,handleColor:iron});
  if(!classix) {
    const start=cx+recess;
    const divisions=bommel?3:2;
    for(let i=1;i<divisions;i++)
      s.frame.box(start+(b-start)*i/divisions,1.38,.73,.041,2.55,.085,iron);
    if(!bommel) s.frame.box((a+cx-recess)/2,1.38,.73,.038,2.55,.085,iron);
  }
  if(bommel) {
    const w=Math.min(3.92,s.w*.80);
    s.sign(0,2.987,.84,w,.53,c=>{
      lettering(c,'AUTHORIZED SHOP',sans,.101,iron,w,0,-.139,.021);
      lettering(c,'Van Bommel','italic @ Georgia, serif',.280,'#242327',w,0,.079);
    });
  } else {
    const main=classix?'Classix':'Mertens', sub=classix?'MERTENS SCHOENEN':'SCHOENEN';
    const w=Math.min(3.48,s.w*.73);
    s.sign(0,2.985,.854,w,.58,c=>{
      lettering(c,main,script,.40,'#b9b3a9',w,.013,-.070);
      lettering(c,main,script,.40,'#29282c',w,0,-.081);
      lettering(c,sub,sans,.104,'#28292b',w,0,.172,.037);
    });
  }
  s.number(s.r-edge*.5,1.48,.806);
}

function bladt(s: ShopWindow) {
  const plaster='#eeeae5', a=s.l+.21, b=s.r-.20;
  const pierWidth=Math.min(.57,s.w*.129), pier=s.l+s.w*.554;
  const left=pier-pierWidth/2, right=pier+pierWidth/2;
  s.room('#ecdbc3','#d3c3a9');
  for(const [u,v] of [[s.l,a],[left,right],[b,s.r]]) {
    s.block(u,v,.205,3.31,plaster);
    s.block(u,v,0,.205,'#787d81',.81);
    s.frame.box((u+v)/2,.196,.80,v-u,.017,.05,'#929799');
  }
  s.block(a,b,2.54,3.31,plaster);
  s.display(a,left,.105,2.53,'#353432',.036);
  s.door(right+.025,b-.025,2.52,'#3b3a37',{z:.61,handleHeight:1.75,handleColor:'#292724'});
  s.frame.box((a+left)/2,2.52,.715,left-a,.034,.09,iron);
  const signWidth=Math.min(2.42,s.w*.51);
  s.sign(s.r-signWidth*.55,2.943,.80,signWidth,.74,c=>{
    c.save(); c.translate(0,-.107); c.scale(1.09,1.09); spectacles(c); c.restore();
    lettering(c,'NATHALIE BLADT',sans,.124,'#303034',signWidth,0,.154,.017);
  });
  s.number(pier,1.38,.80);
  const bladeX=s.l+.10, bladeZ=1.09;
  s.frame.rod([bladeX,2.71,.78],[bladeX,2.71,1.19],.021,iron);
  s.frame.paint(new THREE.CylinderGeometry(.209,.209,.042,32)
    .rotateZ(Math.PI/2).translate(bladeX,2.56,bladeZ),'#f3efe6');
  const blade=s.sign(bladeX+.023,2.56,bladeZ,.35,.34,c=>{
    c.scale(.54,.54); spectacles(c);
  });
  blade.rotation.y=Math.PI/2;
  const reverse=blade.clone(); reverse.rotation.y=-Math.PI/2; reverse.position.x=bladeX-.023;
  s.root.add(reverse);
  for(const x of [s.l+.11,s.r-.10]) {
    s.frame.box(x,2.01,.837,.094,.19,.09,'#353837');
    s.bulbs.box(x,1.92,.845,.060,.014,.056,'#f8e0bb');
  }
}

function tartes(s: ShopWindow) {
  const black='#302c2e', highlight='#483e40', yellow='#e5b930';
  const a=s.l+.32, b=s.r-.30, split=b-Math.min(1.28,s.w*.23);
  s.room('#a89570','#a59471');
  for(const [u,v] of [[s.l,a],[split,split+.23],[b,s.r]]) {
    s.block(u,v,0,3.29,black,.815);
    s.block(u-.015,v+.015,0,.25,highlight,.86);
    s.block(u-.02,v+.02,2.58,2.68,highlight,.86);
  }
  s.block(s.l,s.r,2.68,3.28,black,.82);
  s.block(a,split,0,.40,black);
  s.block(a,split,2.47,2.67,yellow,.753);
  s.display(a+.07,split-.07,.42,2.46,yellow,.11);
  s.frame.box((a+split)/2,.429,.73,split-a,.093,.13,yellow);
  const slatCount=Math.round((split-a)/.153);
  for(let i=0;i<slatCount;i++) {
    const x=a+(i+.5)*(split-a)/slatCount;
    s.frame.box(x,2.35,.603,.085,.29,.052,'#c4982c');
    s.frame.paint(new THREE.CylinderGeometry(.043,.043,.052,10)
      .rotateX(Math.PI/2).translate(x,2.204,.603),'#c4982c');
  }
  s.door(split+.29,b-.05,2.53,black,{z:.24,handleHeight:.64,handleColor:'#655e56'});
  s.frame.box((split+b)/2,2.585,.48,b-split,.15,.57,black);
  const title='Les Tartes de Françoise', sw=Math.min(s.w*.85,4.18);
  s.text(title,0,2.976,.838,sw,.52,script,.348,'#fffae9');
  s.number(s.r-.15,1.55,.822,'#ded9ce');
}

function ray(s: ShopWindow) {
  const stone='#9a978e', carving='#b6b3a8', frame='#383937';
  const a=s.l+.25,b=s.r-.25, span=b-a, first=a+span*.18, right=b-Math.min(1.10,span*.26);
  s.room('#e6cfc0','#d3bead');
  s.block(s.l,a,0,3.33,stone); s.block(b,s.r,0,3.33,stone);
  const arch=(u: number)=>2.41+.61*Math.sqrt(Math.max(0,1-(u*2-1)**2));
  archedHead(s,a,b,3.33,arch,stone,carving);
  for(let i=1;i<12;i++){
    const t=i*Math.PI/12, x=(a+b)/2+span*.5*Math.cos(t), y=2.41+.61*Math.sin(t);
    const dx=Math.cos(t)*.12, dy=Math.sin(t)*.24;
    s.frame.rod([x+dx*.17,y+dy*.17,.775],[x+dx,y+dy,.775],.008,'#736f68');
  }
  for(const d of [-1,1]) {
    const x=d*(s.r-.16);
    const path=new THREE.CatmullRomCurve3([[0,2.77],[-.045,2.98],[-.16,3.12],[-.27,3.13],[-.30,3.07],[-.24,3.05]]
      .map(([u,y])=>new THREE.Vector3(x+d*u,y,.826)));
    s.frame.paint(new THREE.TubeGeometry(path,20,.022,6,false),carving);
  }
  s.pane(a,b,2.26,3.02,.70);
  s.frame.box((a+b)/2,2.26,.732,span,.067,.095,frame);
  s.pane(a,first,.18,2.26);
  s.frame.box(a,1.23,.733,.055,2.09,.09,frame);
  s.block(a,right,0,.18,'#8e8d86',.75);
  s.display(first,right,.20,2.26,frame,.046);
  for(const x of [first,right]) {
    const h=arch((x-a)/span)-2.26;
    s.frame.box(x,2.26+h/2,.72,.041,h,.085,frame);
  }
  s.door(right+.035,b-.03,2.25,frame,{z:.53,handleHeight:.55});
  s.sign((first+right)/2,1.73,.748,Math.min(1.28,right-first-.1),.49,c=>{
    lettering(c,'ray.',sans,.39,'#fffbf2',.85,0,0,-.021);
    lettering(c,'®',sans,.088,'#fffbf2',.12,.28,-.152);
  });
  s.number(s.r-.12,1.42,.807);
  // The pink A-frame and sample card are visible beside the centre window.
  const boardX = first + .58, boardZ = 1.08;
  for (const x of [boardX - .236, boardX + .236]) {
    s.frame.rod([x,.07,boardZ+.22],[x,.83,boardZ],.021,frame);
    s.frame.rod([x,.07,boardZ-.22],[x,.83,boardZ],.021,frame);
  }
  for (const z of [boardZ-.22, boardZ+.22])
    s.frame.rod([boardX-.236,.075,z],[boardX+.236,.075,z],.021,frame);
  const board = s.sign(boardX,.453,boardZ+.123,.426,.713,c=>{
    c.fillStyle='#d5aea9'; c.fillRect(-.213,-.3565,.426,.713);
    lettering(c,'ray.',sans,.162,frame,.34,0,-.116);
    lettering(c,'Skincare',sans,.048,frame,.33,0,.088);
  });
  board.rotation.x = -.282;
}

const fronts: Partial<Record<string,(shop: ShopWindow)=>void>> = {
  '16':liv,'17':animaux,'18':lesSoeurs,'20':mertens,'21':rheine,'23':walvis,
  '26':mertens,'28':mertens,'29':bladt,'30':tartes,'31':ray,
};

export function buildMechelsestraatFacade(shop: MechelsestraatShop, materials: ShopMaterials) {
  const build=fronts[shop.address];
  if (!build) return;
  const window=new ShopWindow(shop,materials);
  build(window);
  return window.finish();
}
