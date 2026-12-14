import * as THREE from 'three';
import { Shopfront, shelves, board, chalk, serif, sans, bold, iron } from './leuvenShopfrontJoinery.ts';
import { lotteryBay } from './marketArcade.ts';
import { paintMarketPub } from './leuvenMarketPubRooms.ts';
import { lettering } from './mechelsestraatSignArt.ts';

type Room = 'pub' | 'stage' | 'sandwich' | 'frituur' | 'pizzeria' | 'salon' | 'vacant' | 'shop' | 'cocktail' | 'dining' | 'hall';
type Feature = 'none' | 'vinyl' | 'microphone' | 'guitar' | 'darts' | 'shirts' | 'beer' | 'copper' |
  'botanical' | 'mirror' | 'sanitary' | 'tiles' | 'pendants' | 'oven' | 'kitchen' | 'wood' | 'tickets' | 'cassettes';
type Face = 'arched' | 'timber' | 'stone' | 'screen' | 'steel';
type Bay = 'd' | 's' | 'p' | 'w'; // door, serving hatch, panelled window, full-height window
interface Front {
  name: string;
  room: Room;
  feature: Feature;
  face: Face;
  bays: string;
  timber: string;
  wall: string;
  sign: string;
  canvas?: string;
  lettering?: string;
}
const cafe = '#3e3933', oak = '#6d4937', sand = '#c9baa1', blueStone = '#7e8382';
function front(name: string, room: Room, feature: Feature, face: Face, bays: string,
  timber: string, wall: string, sign: string, canvas?: string, lettering?: string): Front {
  return { name, room, feature, face, bays, timber, wall, sign, canvas, lettering };
}

// Each string describes the actual run of shop openings left to right. Width
// weights keep doors and service hatches human-scaled when parcels are narrow.
const houses: Record<string, Front> = {
  'oude-1': front('', 'hall', 'wood', 'arched', 'dw', '#555044', sand, sand),
  'oude-2': front('', 'shop', 'tiles', 'arched', 'sd', '#494c46', blueStone, blueStone),
  barvista: front('Barvista', 'stage', 'cassettes', 'arched', 'dwpwd', '#423834', '#aa9578', '#393938', '#3b3e40'),
  'oude-11': front('', 'vacant', 'wood', 'stone', 'pd', '#503d33', '#908c81', '#6a5a46'),
  'oude-12': front('', 'vacant', 'mirror', 'steel', 'dw', '#51504a', '#b6aaa0', '#766f65'),
  'bar-louvain': front('Bar Louvain', 'cocktail', 'botanical', 'arched', 'wwd', '#56493e', blueStone, '#625044', '#514a45'),
  bardot: front('BARDOT', 'cocktail', 'copper', 'arched', 'dwwd', '#4b6459', sand, '#3e524a', '#c4b8a2'),
  'friet-markt': front('FRIET MARKT', 'frituur', 'kitchen', 'arched', 'sd', '#5a5750', sand, '#82644c'),
  'haenen-kam': front('', 'hall', 'wood', 'stone', 'dp', '#674b39', blueStone, '#aa9880'),
  'het-streepje': front('', 'hall', 'tiles', 'timber', 'dw', '#64665c', '#9d9284', '#67665b'),
  'oude-20': front('', 'vacant', 'sanitary', 'stone', 'dws', '#54514b', sand, '#aea28a'),
  'villa-artois': front('VILLA ARTOIS', 'stage', 'beer', 'arched', 'wd', '#54493f', '#b5a286', '#414441', '#b9b6aa'),
  'het-forum': front('Het Forum', 'pub', 'darts', 'arched', 'dwp', '#46413b', '#a59880', '#51473d', '#d2c9b9'),
  'oude-23': front('', 'pub', 'wood', 'arched', 'wdw', '#624c3d', '#bbad94', '#a29884'),
  'oude-24': front('', 'dining', 'pendants', 'stone', 'wpdwp', '#5d5549', blueStone, '#84705a'),
  'full-mazaj': front('Full Mazaj', 'salon', 'pendants', 'timber', 'pwd', '#514343', '#c5b194', '#563f40', '#514349'),
  'oude-26': front('', 'shop', 'tiles', 'stone', 'dws', '#53514c', '#b9aa96', '#aaa392'),
  'loco-pizza': front('LOCO PIZZA', 'pizzeria', 'oven', 'steel', 'sdw', '#473f36', '#b3a28b', '#7b4034'),
  manger: front('Café Manger', 'dining', 'botanical', 'arched', 'pwdwwd', '#504b3f', '#bda88b', '#594938', '#d7cfbf'),
  katastroofke: front("’t Katastroofke", 'sandwich', 'kitchen', 'timber', 'sd', '#5a5042', '#bda98b', '#534c3e'),
  alegria: front('ALEGRIA', 'stage', 'microphone', 'timber', 'wdpw', '#51453c', blueStone, '#343636', '#c8c0af'),
  rockcafe: front('Rockcafé', 'stage', 'guitar', 'timber', 'pdw', '#41423e', '#998b76', '#353836', '#3d4243'),
  'oude-33': front('', 'hall', 'wood', 'stone', 'dp', '#4e4b45', '#b9b2a1', '#999181'),
  'oude-34': front('', 'shop', 'tiles', 'steel', 'wdw', '#62665e', '#b5ada0', '#aca392'),
  baraoke: front('Baraoke', 'stage', 'microphone', 'stone', 'dw', '#363532', '#b8a891', '#353535', '#343537'),
  giraf: front('Giraf', 'pub', 'copper', 'timber', 'dp', '#594334', '#ae9a80', '#595044', '#45403b'),
  vesper: front('VESPER', 'cocktail', 'copper', 'arched', 'pddw', '#4a3e34', blueStone, '#373831', '#353b37'),
  'den-allee': front('Den Allee', 'pub', 'beer', 'stone', 'pdp', '#6e513c', '#bfaf91', '#57473b', '#494842'),
  farao: front('Farao', 'pub', 'mirror', 'arched', 'dwp', oak, sand, '#5d4939', '#404449'),
  karement: front('Karément', 'cocktail', 'pendants', 'arched', 'wwd', '#57463c', '#ada084', '#47413b', '#373b40'),
  plaza: front('Plaza', 'pub', 'shirts', 'stone', 'pdp', '#453e37', '#c4b491', '#443d36', '#373e41'),
  peylkoker: front('', 'hall', 'tiles', 'stone', 'wd', '#606056', blueStone, '#9a9383'),
  blokhut: front('Blokhut', 'pub', 'darts', 'timber', 'pdp', '#604d3b', '#ac9479', '#433e34', '#e1d7c6'),
  rustic: front('Bar Rustic', 'pub', 'wood', 'stone', 'pwpd', '#694e37', blueStone, '#65523d', '#494740'),
  revue: front('Revue', 'pub', 'beer', 'arched', 'pdp', '#675240', sand, '#5a4737', '#423e39'),
  apero: front('APER O', 'pub', 'vinyl', 'timber', 'dwpwd', '#554c3e', '#a79780', '#303531', '#353b39', 'AperO'),
  louvizza: front('LOUVIZZA', 'pizzeria', 'oven', 'steel', 'dsw', '#575953', blueStone, '#983f35'),
  'oude-55': front('', 'dining', 'copper', 'arched', 'wdw', '#56564a', '#c4b797', '#7b705e'),
  dominos: front('', 'pizzeria', 'tiles', 'steel', 'wdsw', '#4c5352', '#aaa596', '#344f59'),
  agora: front('RESTO CAFÉ  AGORA', 'dining', 'copper', 'arched', 'dwp', cafe, sand, '#887c64', '#ddd6c9'),
  'klein-tafelrond': front('KLEIN TAFEL ROND', 'dining', 'wood', 'arched', 'dw', '#5a503f', sand, '#b8ab92'),
  'in-het-woud': front('', 'frituur', 'kitchen', 'stone', 'wsdw', '#414341', '#bcb6a9', '#773f3b'),
  'frituur-belgium': front('Frituur Belgium', 'frituur', 'kitchen', 'steel', 'dsww', '#4e5652', '#aea698', '#58574a'),
  'lottery-shop': front('LOTTERY SHOP', 'shop', 'tickets', 'steel', 'dww', '#53625b', '#b5b3a3', '#5d7464'),
};

function roomPainter(s: Shopfront, id:string, profile: Front) {
  const { feature, room } = profile;
  const wall = { pub:'#937655', stage:'#56474b', sandwich:'#bcaa85', frituur:'#c4bba6',
    pizzeria:'#b29777', salon:'#92766d', vacant:'#a8a397', shop:'#aeb09f', cocktail:'#80705d',
    dining:'#a28d72', hall:'#b1a99a' }[room];
  s.room(wall, '#786957', c => {
    if(paintMarketPub(c,id)) return;
    const rect = (color: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = color; c.fillRect(x, y, w, h);
    };
    const oval = (color: string, x: number, y: number, rx: number, ry: number) => {
      c.fillStyle = color; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fill();
    };
    const lamp = (x: number,y: number,r: number,color: string) => {
      rect('#514838', x, 0, 1, y); oval(color,x,y+r*.48,r,r*.60);
      oval('#ebcb89',x,y+r*.72,r*.91,r*.18);
    };
    const framed = (x: number,y: number,w: number,h: number,bg: string) => {
      rect('#70573f',x,y,w,h);rect('#d5c6a9',x+2,y+2,w-4,h-4);rect(bg,x+4,y+4,w-8,h-8);
    };
    if (room === 'vacant' || room === 'hall') {
      rect('#645a4c',350,92,103,198); rect('#928774',356,97,91,188);
      for(const y of [114,205]) { rect('#7e735f',364,y,75,60);rect('#a29784',368,y+4,67,52); }
      rect('#b5a073',431,181,9,3);
      if (room === 'vacant') {
        rect('#d3cab8',581,185,51,62);rect('#a59c86',590,201,30,3);rect('#a59c86',590,210,21,2);
      } else {
        for(let i=0;i<5;i++) rect(i%2?'#8f8271':'#a79a87',130+i*12,269-i*11,143-i*8,12);
        lamp(290,67,13,'#c0aa86');
      }
      return;
    }
    const bar = room === 'pub' || room === 'stage' || room === 'cocktail';
    const dark = room === 'stage' ? '#3d3638' : room === 'salon' ? '#674a46' : '#654936';
    if (bar || room==='dining' || room==='salon') {
      shelves(c,155,416,['#654a32','#67714a','#987346','#c4b490','#524d3b'],'bottles',2);
      rect(dark,129,258,345,57);rect('#b09a72',124,253,353,7);
      for(let x=139;x<460;x+=42) { c.strokeStyle='#9a806160';c.lineWidth=2;c.strokeRect(x,266,31,37); }
      for(let i=0;i<4;i++){const x=342+i*13;rect('#ad9874',x,226+i%2*4,3,27);oval(['#a14932','#b39b64','#648076','#897755'][i],x+1,224+i%2*4,5,6);}
      for(const x of [180,286,395]) {rect('#4e493d',x,290,5,33);oval('#85654b',x+3,286,14,4);}
      if(room==='salon'||room==='cocktail'||room==='dining') {
        rect(room==='salon'?'#835b55':'#69705b',502,245,181,30);rect(dark,502,275,181,11);
        for(const x of [533,624]){rect('#4e4740',x,286,4,36);oval('#a29073',x,284,32,7);}
      }
    } else {
      rect('#6e7267',152,238,478,68);rect('#d5c8ae',147,234,488,7);
      for(const x of [160,318,476]) {framed(x,255,140,41,'#8e9282');rect('#cac8b4',x+54,261,27,3);}
    }
    switch (feature) {
      case 'vinyl':
        for(const [x,y,col] of [[504,121,'#7f5248'],[563,115,'#7e8773'],[625,122,'#ac8853']] as const){
          framed(x,y,51,53,col); oval('#323232',x+25,y+27,15,15); oval('#d2b778',x+25,y+27,4,4);
        }
        rect('#6e6051',490,208,166,19); for(const x of [528,613]) {oval('#2f3131',x,209,23,5);oval('#b59b68',x,209,5,2);}
        break;
      case 'microphone':
      case 'cassettes':
        rect('#433e45',462,99,214,129);
        for(let i=0;i<7;i++){const x=472+28*i;
          rect(i%2?'#9c5366':'#80657f',x,107,2,94);oval('#bb7387',x,124+i%3*13,5,5);}
        rect('#8d8a82',552,154,3,100);oval('#d0c0a3',553,152,5,10);
        framed(632,149,43,86,'#393c40');oval('#535256',653,193,12,17);
        break;
      case 'guitar': {
        for(const [x,y,col] of [[505,153,'#a8793a'],[567,165,'#9b5039'],[637,147,'#bc8f5a']] as const){
          rect('#795e41',x-2,y-46,4,53);oval(col,x,y+12,12,15);oval(col,x,y,8,11);oval('#4a4234',x,y+5,4,4);
          rect('#a29179',x-4,y-50,8,10);
        }
        break;
      }
      case 'darts':
        for(const [r,col] of [[30,'#6d5744'],[26,'#d8c99e'],[23,'#4e4c40'],[18,'#8d5847'],[15,'#c8b994'],[5,'#54624f']] as const) oval(col,570,162,r,r);
        for(let j=0;j<20;j++){const a=j*Math.PI/10;c.strokeStyle='#ded1a6';c.lineWidth=.7;c.beginPath();c.moveTo(570,162);c.lineTo(570+25*Math.cos(a),162+25*Math.sin(a));c.stroke();}
        break;
      case 'shirts':
        for(const [i,col] of ['#4e939d','#db9d3e','#497e69'].entries()){
          const x=462+i*68;framed(x,102,64,69,'#51443b');
          c.save();c.translate(x+32,135);c.fillStyle=col;c.fill(new Path2D('M-8 -22 L-22 -13 L-17 -4 L-11 -7 L-10 21 L11 21 L10 -7 L16 -3 L22 -13 L8 -22 Q0 -13 -8 -22Z'));
          c.fillStyle='#eee0b9';c.font='bold 14px serif';c.textAlign='center';c.fillText(['21','14','7'][i],0,6);c.restore();
        }break;
      case 'copper':
        for(const x of [493,555,617]){rect('#96764d',x-11,110,22,82);oval('#c39258',x,113,11,8);oval('#997748',x,190,11,8);rect('#d5ae78',x-6,117,3,69);}
        break;
      case 'botanical':
        for(let i=0;i<45;i++){const x=483+(i*47)%177,y=85+(i*53)%103;c.save();c.translate(x,y);c.rotate(i*.82);oval(i%3?'#798064':'#5d7358',0,0,4,11);c.restore();}
        break;
      case 'mirror':
        for(let i=0;i<3;i++){const x=492+i*67;framed(x,102,53,88,'#9a9e85');
          c.fillStyle='#b9b8a4';c.fill(new Path2D('M'+(x+5)+' 130 l40 -25 v12 l-40 26z'));}
        break;
      case 'tiles':
      case 'kitchen':
        rect('#d1caba',166,93,461,130);
        for(let i=0;i<20;i++)rect('#a1a494',166+i*24,93,1.7,130);
        for(let i=0;i<6;i++)rect('#a1a494',166,95+i*24,461,1.5);
        if(room==='sandwich'){
          shelves(c,175,447,['#bb9357','#d7a964','#ab7944','#cfad6f'],'bread',2);
        } else {
          for(const [i,col] of ['#abb1a4','#bc9c78','#a7aa8e','#94785c'].entries()){const x=231+i*84;rect('#686c61',x,197,72,29);oval(col,x+36,196,35,6);}
          rect('#a0a59b',207,82,332,13);rect('#6f746a',216,93,312,5);
        }
        break;
      case 'oven':
        rect('#94755f',355,103,285,122);oval('#987252',498,145,92,58);oval('#504439',498,152,68,42);
        rect('#4a3c31',430,155,136,35);oval('#cc9e5e',499,182,54,6);
        for(let i=0;i<9;i++)oval('#a25739',462+(i*11)%72,180+i%2*3,3,2);
        rect('#bfab87',402,191,191,5);break;
      case 'tickets':
        for(let i=0;i<12;i++){
          const x=191+(i%6)*58,y=107+Math.floor(i/6)*55;
          framed(x,y,48,46,['#b86a55','#a5b88a','#dda85e','#73958e'][i%4]);
          oval('#ece2b9',x+25,y+21,10,10);rect('#d6d4b8',x+8,y+37,32,2);
        }break;
      case 'beer':
        for(let j=0;j<7;j++){const x=480+j*27;framed(x,117+j%3*14,22,35,['#bc9d67','#a26a51','#8b9b83'][j%3]);}
        break;
      case 'wood':
        for(let i=0;i<10;i++){rect(i%2?'#83664b':'#785a41',467+21*i,96,19,144);}
        framed(509,119,91,64,'#ac9979');break;
      case 'pendants':
        [485,555,631].forEach((x,i)=>lamp(x,59+i%2*12,14+i*3,'#af916f'));break;
    }
    if(room==='dining'||room==='pub'||room==='cocktail') lamp(261,64,17,'#918260');
  }, 3.24);
}

export function buildMarketSurveyVenue(id: string, width: number, bevel = false) {
  const p = houses[id];
  if (!Object.hasOwn(houses,id) || !Number.isFinite(width) || width < 1.8) return;
  const s = new Shopfront(width - .06), w = s.width, half = w / 2;
  s.root.name = p.name || id;
  roomPainter(s,id,p);
  if (id === 'lottery-shop') return lotteryBay(s, bevel);
  const bays = [...p.bays] as Bay[], weights = bays.map(k => k === 'd' ? .85 : k === 's' ? 1.40 : 1.52);
  const total = weights.reduce((sum,n) => sum+n,0), edge = p.face === 'stone' || p.face === 'arched' ? .19 : .115;
  const span = w - edge*2;
  let left = -half + edge;
  for (const [i,k] of bays.entries()) {
    const right = left + span * weights[i]/total, center = (left+right)/2;
    if(k === 'd') {
      s.door(left+.05,right-.05,2.50,p.timber,.34);
      s.model.box(center,.066,.38,right-left-.05,.055,.55,blueStone);
    } else {
      const sill = k === 'p' ? .57 : k === 's' ? .87 : .235;
      s.sash(left+.045,right-.045,sill,2.56,p.timber,.49);
      s.block(left,right,0,sill-.022,p.timber,.50);
      s.model.box(center,sill,.415,right-left,.06,.36,p.face==='steel'?'#8e958b':'#a69986');
      if(k==='p') {
        s.block(left+.12,right-.12,.13,sill-.11,'#443c35',.53,.496);
        s.block(left+.15,right-.15,.156,sill-.135,p.timber,.545,.525);
      }
      if(k==='s') {
        s.model.box(center,sill+.2,.30,right-left-.14,.30,.15,'#c3bcab');
        s.model.box(center,sill+.36,.30,right-left-.13,.035,.23,'#8d9187');
        const colors=p.room==='sandwich'?['#c79854','#d4aa66','#bc8c4c']:['#ba9b69','#b88258','#81a06b'];
        for(let j=0;j<6;j++){
          const px=left+.15+(j+.5)*(right-left-.3)/6;
          s.model.disk(px,sill+.39,.32,.052,.072,.062,colors[j%3],10);
        }
      }
      s.model.box(center,2.09,.493,right-left-.08,.061,.084,p.timber);
      if(right-left>2.25)s.model.box(center,(2.57+sill)/2,.50,.042,2.57-sill,.088,p.timber);
    }
    if(p.face==='arched') s.arch(left+.043,right-.043,2.14,.46,2.77,p.wall,'#a3957e');
    if(i>0) s.block(left-.056,left+.056,0,2.79,p.face==='timber'?p.timber:p.wall);
    left=right;
  }
  for(const x of [-half+edge/2, half-edge/2]){
    s.model.box(x,1.64,.325,edge,3.28,.51,p.wall);
    s.model.box(x,.22,.35,edge+.035,.44,.55,blueStone);
    if(p.face==='arched'||p.face==='stone'){
      for(const y of [.57,1.00,1.46,1.93,2.38])s.model.box(x,y,.582,edge-.02,.012,.014,'#8d8779');
      s.model.box(x,2.58,.385,edge+.085,.10,.53,p.wall);
    }
  }
  const faceH = p.name ? .42 : .28;
  s.block(-half,half,2.69,3.21,p.sign,.54);
  s.moulding(-half,half,3.22,p.face==='steel'?'#85877f':p.wall);
  if(p.name){
    const type=p.room==='stage'?bold:p.room==='pub'?'bold @ Georgia,serif':p.face==='steel'?sans:serif;
    const letteringColor=id==='klein-tafelrond'?'#554732':id==='agora'?'#e4d3a6':chalk;
    s.text(p.lettering??p.name,0,2.969,.566,w-.35,faceH,letteringColor,type,id==='vesper'?.047:.011);
    if(p.canvas){
      const reach=id==='manger'?1.31:id==='agora'?1.17:id==='blokhut'?.99:.78;
      const frontZ=s.awning(-half+.08,half-.08,2.81,reach,p.canvas);
      s.text(p.lettering??p.name,0,2.475,frontZ+.003,w*.76,.142,parseInt(p.canvas.slice(1,3),16)>165?'#4c4a42':'#e5e0d1',type,.009);
    }
  } else {
    s.block(-half+.10,half-.10,2.79,3.11,p.wall,.566,.535);
  }
  if(id==='den-allee'){
    // Rolled-steel uprights and brackets continue the industrial interior into the opening.
    const steel='#536250';
    for(const direction of [-1,1]){
      const x=direction*(half-.24);
      s.model.box(x,1.56,.60,.093,2.52,.105,steel);
      for(const y of [.42,1.21,2.48]){
        s.model.box(x,y,.663,.138,.152,.036,steel);
        for(const d of [-1,1])s.model.disk(x+d*.040,y+.036,.683,.016,.016,.020,'#a4a496',6);
      }
      s.model.rod([x,2.31,.605],[x-direction*.41,2.68,.605],.025,steel);
    }
    s.model.box(-w*.26,.99,.31,w*.29,.09,.26,'#ab865c');
  } else if(id==='revue'){
    // Tapers, small hanging bell shades and a slim golden timber drink ledge.
    s.model.box(w*.295,.99,.30,w*.31,.076,.25,'#b4976a');
    for(const x of [-w*.30,w*.30]){
      s.model.rod([x,2.58,.33],[x,2.11,.33],.008,'#685c45');
      s.model.disk(x,2.105,.33,.041,.092,.114,'#a48c63',12);
      s.model.disk(x,2.050,.33,.086,.084,.013,'#e5c992',12);
    }
  } else if(id==='apero'){
    s.art(-w*.326,1.73,.54,Math.min(w*.18,1.05),.47,c=>{
      lettering(c,'AperO','bold @ Arial,sans-serif',.288,'#252923',Math.min(w*.166,.94),0,-.034,-.014);
      lettering(c,'CAFÉ  •  OUDE MARKT','@ Arial,sans-serif',.047,'#282b24',.86,0,.159,.008);
    });
    for(const x of [-w*.21,w*.17]){
      s.model.rod([x,2.64,.35],[x,2.20,.35],.009,'#494c40');
      s.model.disk(x,2.19,.35,.064,.175,.11,'#aa8d60',16);
      s.model.disk(x,2.125,.35,.155,.16,.022,'#e0c397',16);
    }
  } else if(id==='vesper'){
    const brass='#ae8c57';
    s.model.box(-w*.28,.95,.278,w*.29,.103,.25,'#73573d');
    s.model.box(-w*.28,1.009,.28,w*.29,.022,.267,brass);
    for(let i=0;i<5;i++){
      const x=(-.378+i*.045)*w;
      s.model.disk(x,1.055,.33,.038,.023,.075,i%2?'#b8aea0':'#b09a83',8);
      s.model.rod([x,1.009,.33],[x,1.031,.33],.006,brass);
    }
  } else if(id==='haenen-kam'){
    for(const side of [-1,1]){
      const x=side*(half-.175);
      for(let j=0;j<7;j++) {const y=.70+j*.285;
        s.model.box(x,y,.60,.31,.12,.195,j%2?'#96988e':'#acaa99');
      }
      s.model.paint(new THREE.BoxGeometry(.152,.152,.083).rotateZ(Math.PI/4).translate(x,2.57,.685),'#c4bca1');
    }
  } else if(id==='peylkoker'){
    for(const side of [-1,1]){
      const x=side*(half-.17);
      for(let j=0;j<5;j++)s.model.box(x,.83+j*.369,.595,.29,.26,.113,j%2?'#92999a':'#c6bda8');
    }
    s.art(0,2.927,.58,w*.66,.258,c=>{
      c.fillStyle='#b9ac92';c.fillRect(-w*.29,-.084,w*.58,.173);
      lettering(c,'DEN PEYLKOKER','@ Georgia,serif',.109,'#6e6555',w*.55);
    });
  }
  if(id==='het-forum'){
    board(s,-w*.31,.89,['Bierkelder','Danscafé','Oude Markt']);
  } else if(id==='baraoke'){
    for(const f of [-.32,0,.32]) {
      const x=w*f;
      s.model.rod([x,2.72,.84],[x,2.30,.84],.009,iron);
      s.model.paint(new THREE.SphereGeometry(.124,10,8).scale(.78,1.17,.77).translate(x,2.24,.84), '#e2c5ad');
      s.model.disk(x,2.25,.84,.098,.098,.037,'#a14440',12);
    }
  } else if(id==='villa-artois'){
    s.model.rod([-w*.23,3.94,.37],[-w*.23,3.94,1.03],.027,iron);
    s.projectingSign(-w*.23,3.66,.86,.54,.42,c=>{
      c.fillStyle='#435951';c.fillRect(-.27,-.21,.54,.42);
      lettering(c,'VILLA',bold,.111,'#e1ddc6',.46,0,-.059);lettering(c,'ARTOIS',serif,.079,'#e4d6ad',.43,0,.066);
    });
  } else if(id==='katastroofke'||id==='louvizza'){
    board(s,w*.29,.83,id==='katastroofke'?['Broodjes','Belegd','Dagvers']:['Pizza','Pasta','Take away']);
  } else if(id==='rockcafe'){
    s.model.rod([w*.36,2.39,.53],[w*.36,2.39,1.12],.021,iron);
    s.projectingSign(w*.36,2.19,.88,.48,.35,c=>{
      c.fillStyle='#393a36';c.fillRect(-.24,-.175,.48,.35);lettering(c,'ROCK',bold,.106,'#ded3ae',.42,0,-.036);
      lettering(c,'CAFÉ',serif,.058,'#ded3ae',.38,0,.065);
    });
  }
  return s.finish();
}
