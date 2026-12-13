import { shelves } from './leuvenShopfrontJoinery.ts';

// Drawn from the Oude Markt association's photographs of the individual rooms.
// Coordinates are in the same 800 × 400 shop window used by Shopfront.room.
export function paintMarketPub(c:CanvasRenderingContext2D,id:string) {
  const rect=(color:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const shape=(d:string,color:string)=>{c.fillStyle=color;c.fill(new Path2D(d));};
  const oval=(color:string,x:number,y:number,rx:number,ry:number)=>{
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  };
  const line=(color:string,x:number,y:number,x1:number,y1:number,w:number)=>{
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();
  };
  const frame=(x:number,y:number,w:number,h:number,inside:string,edge:string)=>{
    rect('#463931',x-2,y-2,w+4,h+4);rect(edge,x,y,w,h);rect(inside,x+3,y+3,w-6,h-6);
  };
  const label=(words:string,x:number,y:number,size:number,color:string,style='Georgia')=>{
    c.font=size+'px '+style;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(words,x,y);
  };
  const spot=(x:number,y:number,rx:number,ry:number,hot:string)=>{
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,hot);g.addColorStop(1,'#e4b57100');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  };
  const bottles=(x:number,y:number,w:number,h:number)=>{
    c.save();c.translate(x,y);c.scale(w/300,h/159);c.translate(0,-110);
    shelves(c,0,300,['#65704b','#b47a3f','#815538','#d6ae77','#5b674d','#8a693b'],'bottles',3);
    c.restore();
  };
  const brick=(color:string,x:number,y:number,w:number,h:number)=>{
    rect(color,x,y,w,h);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
    for(let i=0;i<h/9;i++){
      rect('#d9b7955f',x,y+i*9,w,.9);
      for(let j=0;j<w/22+.5;j++)rect('#d9b79560',x+22*j+(i%2)*11,y+i*9,.9,9);
    }c.restore();
  };
  const stool=(x:number,y:number,scale:number,color:string)=>{
    c.save();c.translate(x,y);c.scale(scale,scale);
    for(const s of [-1,1])line('#443d31',s*9,2,s*14,42,3.2);
    line('#665443',-12,31,12,31,2.4);oval(color,0,0,16,5.6);rect('#9b76594a',-11,-2.5,23,1.4);c.restore();
  };
  const pendant=(x:number,y:number,r:number,color:string)=>{
    line('#514835',x,6,x,y,1.6);oval(color,x,y,r,r*.44);oval('#e6c992',x,y+r*.25,r*.92,r*.23);
  };
  const art=(x:number,y:number,w:number,h:number,accent:string,n:number)=>{
    frame(x,y,w,h,'#b8a583','#776347');rect(accent,x+w*.12,y+h*.14,w*.76,h*.42);
    for(let i=0;i<5;i++)rect(i%2?'#73604c':'#8c7c60',x+w*.15,y+h*(.63+i*.055),w*(.63-(i*n%4)*.06),1.2);
  };
  switch(id){
    case 'den-allee': {
      rect('#b4a577',0,39,800,230);shape('M0 0H800L658 79H129Z','#63533b');
      for(let i=0;i<7;i++){
        const x=i*157-95;line('#372e29',x,0,390+(x-390)*.66,78,8);line('#936f4a',x+1,0,391+(x-390)*.66,78,2.6);
      }
      for(const y of [16,49,73])line('#4b4234',0,y,800,y,5);
      frame(141,105,125,109,'#827453','#655a40');art(168,114,65,84,'#bd5941',2);
      shape('M292 234L540 196L640 208L637 298L320 318Z','#92744d');
      for(let i=0;i<29;i++)line('#725b40',320+i*11,253-i*.92,320+i*11,314-i*.64,2);
      shape('M281 233L551 193L653 204L325 254Z','#c6a579');
      rect('#897c58',491,88,111,101);frame(498,95,98,82,'#645a43','#bba982');bottles(503,101,87,72);
      rect('#5b6552',611,96,59,132);rect('#777e61',616,103,49,119);
      for(const x of [271,574]){rect('#4e6151',x,66,8,186);rect('#9b9f75',x+1,70,2,178);}
      line('#424033',557,75,605,75,4);line('#424033',591,74,591,101,3);
      oval('#3d4035',592,120,23,23);oval('#cfbd88',592,120,19.5,19.5);
      for(let k=0;k<12;k++){const a=k*Math.PI/6;line('#554c37',592+15*Math.cos(a),120+15*Math.sin(a),592+17*Math.cos(a),120+17*Math.sin(a),1.4);}
      line('#433d31',592,120,581,114,2.2);line('#433d31',592,120,596,105,1.6);
      for(const [x,y,z] of [[225,284,.84],[355,290,.77],[504,270,.62]])stool(x,y,z,'#aa8b59');
      break;
    }
    case 'revue': {
      rect('#9c937b',99,39,586,250);shape('M0 0H800L658 76H145Z','#c8ae7e');
      for(const [x,y] of [[174,43],[270,61],[450,51],[588,40],[713,30]]){spot(x,y+15,41,48,'#eed2987d');oval('#fff0c1',x,y,3,2);}
      // Olive-grey recessed walls, vintage lamps and the long pale timber bar on the right.
      rect('#737866',146,92,155,172);frame(151,102,108,124,'#8e9079','#adad91');
      for(let i=0;i<4;i++){rect('#dbd1ac',161+i*22,107,14,106);rect('#f3e7c152',162+i*22,111,3,99);}
      rect('#626858',321,70,31,192);rect('#858875',327,73,4,185);
      frame(397,103,130,86,'#aaa28a','#8e8d77');label('Revue',461,145,26,'#d7c8a9','Georgia');
      rect('#625642',566,78,99,137);bottles(571,82,92,118);
      shape('M407 242L659 183L790 212L521 302Z','#c4a16a');
      shape('M521 302L790 212V255L527 351Z','#92734e');
      line('#d8b980',409,242,521,302,5);line('#7e6443',525,304,792,214,3);
      for(const [x,y,z] of [[554,293,.91],[605,277,.74],[651,258,.62],[258,287,.68],[198,300,.82]])stool(x,y,z,'#b09361');
      for(const [x,y] of [[248,73],[501,70]])pendant(x,y,15,'#737261');
      break;
    }
    case 'vesper': {
      rect('#4c4334',0,10,800,291);rect('#3e3a32',0,0,800,62);
      const g=c.createLinearGradient(0,89,0,212);g.addColorStop(0,'#84623f');g.addColorStop(.46,'#bd8a4d');g.addColorStop(1,'#946d41');c.fillStyle=g;c.fillRect(83,82,452,140);
      for(const x of [83,180,302,426,535]){rect('#433a2e',x,71,7,163);rect('#a28454',x+1,88,2,126);}
      bottles(89,96,440,103);for(const y of [115,157,196])rect('#e3b46b',83,y,452,2);
      shape('M0 270L444 205L570 221L111 324Z','#a48052');
      shape('M0 281L112 324L567 225L566 286L112 394L0 331Z','#71563e');
      line('#c5a36d',0,270,113,320,4);line('#be9960',113,320,570,221,4);
      for(const [x,y,z] of [[232,306,1.07],[340,279,.87],[434,266,.71],[513,246,.55]])stool(x,y,z,'#766044');
      rect('#363a34',604,67,13,213);rect('#595144',634,127,99,82);rect('#6f614a',641,135,86,66);
      for(const x of [160,304,450]){line('#433d31',x,17,x+1,80,1.4);oval('#d1a569',x,81,4,3);spot(x,110,43,59,'#fec47740');}
      break;
    }
    case 'apero': {
      brick('#97765b',0,34,800,221);rect('#443e31',0,0,800,36);
      for(const x of [74,238,431,625])line('#5b5240',x,0,395+(x-395)*.57,60,8);
      shape('M507 265V139C507 82 614 69 623 138V267Z','#605640');
      shape('M520 265V143C520 89 602 91 609 141V266Z','#3c3e32');
      rect('#655d48',560,133,4,122);line('#8a7f61',522,150,606,150,2);
      frame(178,93,222,107,'#514330','#856b49');bottles(184,103,209,94);
      shape('M107 239L382 212L475 225L206 268Z','#bd9d71');shape('M206 268L475 225V280L206 329Z','#705d42');
      for(let i=0;i<14;i++)line('#977c55',211+i*18,268-i*2.83,211+i*18,324-i*3.1,2);
      for(const [x,y,r] of [[205,70,27],[360,90,18],[565,62,24]])pendant(x,y,r,'#c1a06e');
      frame(40,109,91,67,'#534f3e','#76654b');label('AperO',85,139,17,'#d2ba8a');
      for(const [x,y,z] of [[252,290,.9],[331,274,.73],[418,259,.61]])stool(x,y,z,'#917549');
      break;
    }
    case 'bardot': {
      rect('#5e5840',0,53,800,219);shape('M0 0H800L666 76H129Z','#ac9367');
      for(let i=0;i<6;i++)line('#735d41',i*144,0,400+(i*144-400)*.60,72,5);
      for(const x of [157,373,574]){rect('#4c6553',x,58,14,196);for(let y=74;y<247;y+=10)rect('#86a48655',x+1,y,12,1);}
      for(const x of [433,571]){oval('#61432f',x,119,51,27);rect('#865d3c',x-41,103,82,28);for(const dx of [-28,26])rect('#4c3b2d',x+dx,101,4,35);}
      bottles(219,125,412,85);shape('M72 241L483 201L726 224L297 282Z','#c9baa0');
      shape('M72 248L297 284L725 227V284L295 351L72 307Z','#54756a');
      for(let i=0;i<22;i++)line('#405d53',299+i*19,284-i*2.5,299+i*19,349-i*2.8,2);
      for(const [x,y] of [[234,79],[483,72],[645,84]])pendant(x,y,10,'#968c68');
      break;
    }
    case 'giraf': {
      brick('#ac7451',0,63,800,160);rect('#3d3d37',0,0,800,55);
      shape('M0 125L417 153L800 90V146L420 197L0 174Z','#554d42');
      for(let i=0;i<18;i++) {const x=16+i*46;oval(i%3?'#8f7657':'#6d5647',x,153-Math.abs(420-x)*.060,8,12);}
      shape('M31 257L376 211L740 248L404 302Z','#976c45');
      for(const [x,y,z] of [[167,280,.9],[300,261,.75],[504,279,.84],[639,258,.72]])stool(x,y,z,'#725742');
      line('#625b49',437,0,437,68,1.6);oval('#b8b2a1',437,88,21,21);
      for(let row=0;row<5;row++)for(let col=0;col<5;col++)if((row+col)%3)rect('#ded7bb',424+col*5,76+row*5,3.6,3);
      break;
    }
    case 'bar-louvain': {
      rect('#514b41',0,0,800,291);
      for(let i=0;i<118;i++){
        const x=(i*89)%796,y=70+(i*67)%145;const a=i*.83;c.save();c.translate(x,y);c.rotate(a);
        oval('#666b4e',0,0,3.8,10);oval(i%3?'#ac866d':'#c3a388',5,-3,3.8,5.9);c.restore();
      }
      rect('#75513e',0,209,800,54);for(let i=0;i<30;i++)rect('#8d6248',i*29,212,1.8,52);
      for(const [x,y,z] of [[172,273,.85],[255,266,.73],[424,280,.93],[622,268,.72]])stool(x,y,z,'#ac8a65');
      line('#4f4235',519,0,519,68,2);for(let i=0;i<10;i++){const a=i*Math.PI/5;line('#a99468',519,72,519+Math.cos(a)*32,77+Math.sin(a)*9,1.6);oval('#e7c38c',519+Math.cos(a)*32,77+Math.sin(a)*9,2.5,5.1);}
      break;
    }
    case 'karement': {
      rect('#795448',83,51,627,226);rect('#453c39',0,0,800,63);
      for(let i=0;i<10;i++)rect('#86668c',385+i*37,65,2.1,184);
      for(const [x,y,r,col] of [[124,80,21,'#be7658'],[239,99,14,'#bd9990'],[421,78,18,'#b08ea1'],[558,106,13,'#c7a17f'],[678,62,22,'#ac869b']] as const){
        line('#57483b',x,0,x,y,1.5);oval(col,x,y,r,r);for(const f of [-.5,0,.5])line('#8e67646b',x-r*.82,y+r*f,x+r*.82,y+r*f,1.7);
      }
      shape('M348 250L800 166V222L356 312Z','#905449');line('#c8785b',351,246,800,164,5);
      for(const [x,y,z] of [[420,289,.83],[522,266,.72],[622,249,.63]])stool(x,y,z,'#b8885a');
      break;
    }
    case 'baraoke': {
      rect('#493f49',0,21,800,258);rect('#443844',348,68,331,157);bottles(362,75,304,137);
      for(const y of [116,158,198])rect('#aa6a91',356,y,319,2.6);
      oval('#b2779b',250,114,47,47);oval('#76638d',250,114,42,42);oval('#4a414c',250,114,38,38);
      c.save();c.translate(252,113);c.rotate(.56);oval('#cba9b2',0,-12,8,12);rect('#bd8fa5',-3,-4,6,32);c.restore();
      label('BARAOKE',249,137,9,'#c4b8c5','Arial');
      shape('M62 243L554 213L706 234L250 279Z','#675363');shape('M62 249L251 282L706 239V301L250 355L62 318Z','#604756');
      for(let i=0;i<24;i++)rect('#b976a466',86+i*24,264-(i%3)*7,2,40);
      break;
    }
    default: return false;
  }
  return true;
}
