import { paintedSign } from './mechelsestraatSignArt.ts';

type Point = [number,number];
const fabric=['#d8caba','#b3a293','#7e827a','#c1ac89','#e5ddc9','#66716e'];
const leather=['#73533d','#b69d78','#3c3a3b','#966951','#b8a389'];
const inks=['#c0ab85','#8e7155','#dfc8a9','#685341','#9d8c75'];

function polygon(c: CanvasRenderingContext2D, color: string | CanvasGradient, points: Point[]) {
  c.fillStyle=color;
  c.beginPath();
  points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.closePath();
  c.fill();
}

function line(c: CanvasRenderingContext2D, color: string, thickness: number, a: Point,b: Point) {
  c.strokeStyle=color; c.lineWidth=thickness;
  c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
}

function surface(c: CanvasRenderingContext2D, x: number,y: number,w: number,h: number,
  top: string,bottom: string) {
  const gradient=c.createLinearGradient(0,y,0,y+h);
  gradient.addColorStop(0,top); gradient.addColorStop(1,bottom);
  c.fillStyle=gradient; c.fillRect(x,y,w,h);
}

function jar(c: CanvasRenderingContext2D, x: number,y: number,h: number,ink: string) {
  const w=h*.40;
  c.fillStyle=ink;c.fillRect(x-w*.4,y-h*.78,w*.8,h*.78);
  c.fillRect(x-w*.21,y-h,w*.42,h*.27);
  c.fillStyle='#e2d5be';c.fillRect(x-w*.35,y-h*.48,w*.70,h*.22);
}

function sideCabinet(c: CanvasRenderingContext2D, far: number, right: boolean, type: 'shoes'|'optics'|'care') {
  // Perspective lines share the ends of the room's floor and ceiling.
  const near=right?720:0;
  const project=(u: number,y: number):Point=>[near+(far-near)*u,160+(y-160)*(1-u*.48)];
  const rows=type==='optics'?7:4, columns=type==='optics'?9:5;
  polygon(c,type==='optics'?'#ad8b59':'#a89377',[project(0,68),project(1,68),project(1,266),project(0,266)]);
  for(let row=0;row<rows;row++){
    const y=77+row*(177/rows), h=153/rows;
    polygon(c,type==='optics'?'#f2dfb6':'#bca98c',[project(.02,y),project(.985,y),project(.985,y+h),project(.02,y+h)]);
    line(c,type==='optics'?'#fff3cf':'#ded4bb',2.4,project(0,y+h+1),project(1,y+h+1));
    for(let i=0;i<columns;i++) {
      const t=(i+.52)/columns;
      const [x,base]=project(t,y+h), scale=1-t*.54;
      const dx=Math.abs(far-near)/columns;
      if(type==='optics') {
        line(c,'#ac8c68',2,project(i/columns,y),project(i/columns,y+h+1));
        for(const d of [-.16,.16]) {
          c.strokeStyle=row%2?'#766757':'#504c43'; c.lineWidth=.9;
          c.beginPath(); c.ellipse(x+dx*d,base-3,dx*.14,2.1*scale,0,0,Math.PI*2); c.stroke();
        }
      } else if(type==='care') {
        jar(c,x,base,14*scale,inks[(row+i)%inks.length]);
        jar(c,x+dx*.23,base,12*scale,'#eee4d0');
      } else {
        c.save(); c.translate(x,base-1); c.scale(dx/34,scale);
        polygon(c,leather[(row+i)%leather.length],[[-13,0],[-13,-3],[-2,-6],[2,-10],[5,-7],[10,-9],[12,-1]]);
        c.restore();
      }
    }
  }
}

function clothes(c: CanvasRenderingContext2D,left: number,right: number,y: number) {
  const n=Math.floor((right-left)/11);
  line(c,'#827862',2,[left-5,y],[right+5,y]);
  for(let i=0;i<n;i++) {
    const x=left+(i+.5)*(right-left)/n, height=29+(i*19)%28;
    line(c,'#9b8c71',.8,[x,y],[x,y+5]);
    polygon(c,fabric[i%6],[[x,y+4],[x+5,y+7],[x+7,y+15],[x+4,y+19],[x+4,y+height],
      [x-6,y+height-1],[x-5,y+16],[x-8,y+18],[x-7,y+9]]);
    line(c,'rgba(63,49,41,.19)',.9,[x-3,y+11],[x-4,y+height-2]);
  }
}

function curioCabinet(c: CanvasRenderingContext2D,left: number,right: number) {
  surface(c,left,75,right-left,160,'#6c5345','#856b50');
  for(let j=0;j<3;j++){
    const y=84+j*47;
    for(let i=0;i<6;i++) {
      const x=left+(i+.5)*(right-left)/6, width=(right-left)/6-5;
      c.fillStyle='#432e25';c.fillRect(x-width/2,y,width,35);
      c.fillStyle=i%2?'#b8ab88':'#d6c3a7';c.fillRect(x-width/2+2,y+2,width-4,31);
      c.fillStyle=['#a7744c','#987693','#74836b','#688591'][(i+j)%4];
      for(const d of [-1,1]) {
        c.beginPath(); c.ellipse(x+d*width*.13,y+15,width*.14,6,d*.47,0,Math.PI*2);c.fill();
        c.beginPath(); c.ellipse(x+d*width*.09,y+21,width*.09,3,d*-.5,0,Math.PI*2);c.fill();
      }
      line(c,'#5d4a39',1.1,[x,y+12],[x,y+23]);
    }
  }
}

function rearShelves(c: CanvasRenderingContext2D,a: number,b: number,rows: number,grid: boolean) {
  surface(c,a,100,b-a,112,grid?'#c5aa86':'#d3c5a9',grid?'#c9ac85':'#e2d6c2');
  for(let j=0;j<rows;j++){
    const y=112+(j+.53)*89/rows;
    for(let i=0;i<14;i++){
      const x=a+(i+.5)*(b-a)/14;
      if(grid && i%4===0) line(c,'#9e7a54',2.8,[x+3,101],[x+3,210]);
      if((j*3+i)%6===1) continue;
      jar(c,x,y,6+(i*7+j)%12,i%3?'#d9d4b8':'#927c59');
    }
    c.fillStyle=grid?'#9c7951':'#c5b798';c.fillRect(a,y,b-a,2.6);
  }
}

function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  c.fillStyle=color;
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,2*Math.PI); c.fill();
}

function bottle(c: CanvasRenderingContext2D, x: number, y: number, h: number, glass: string, label: string) {
  c.save(); c.translate(x,y); c.scale(h/36,h/36);
  polygon(c,glass,[[-5,0],[-5,-21],[-2,-25],[-2,-35],[2,-35],[2,-25],[5,-21],[5,0]]);
  c.fillStyle=label; c.fillRect(-4,-17,8,9);
  c.fillStyle='#beac8e'; c.fillRect(-2.2,-36,4.4,4);
  line(c,'rgba(250,238,200,.48)',1,[-3,-21],[-3,-8]);
  c.restore();
}

// Front-facing merchandise and still lifes are original illustrations of each business's trade.
function barbaWindow(c: CanvasRenderingContext2D) {
  surface(c,50,53,620,194,'#5b4b42','#47372e');
  for(let i=0;i<20;i++) line(c,'rgba(218,184,139,.28)',1,[54+i*32,57],[54+i*32,241]);
  surface(c,120,67,133,98,'#ad8b60','#8c7557');
  surface(c,125,72,123,88,'#454e45','#6f7055');
  for(const [x,y,t] of [[152,85,.2],[180,80,.8],[203,94,.1],[172,110,.5]]) {
    c.save(); c.translate(x,y); c.rotate(t);
    line(c,'#b29d76',1.5,[0,0],[-2,42]);
    for(let i=0;i<5;i++) {
      const dx=i%2 ? 3 : -3;
      ellipse(c,dx,7+i*5,4,1.5,'#c4b183');
    }
    c.restore();
  }
  for(const x of [342,511]) {
    const glow=c.createRadialGradient(x,120,3,x,120,90);
    glow.addColorStop(0,'rgba(255,215,145,.31)'); glow.addColorStop(1,'rgba(255,214,140,0)');
    c.fillStyle=glow; c.fillRect(x-91,50,182,155);
    line(c,'#3f342d',1.5,[x,35],[x,102]);
    polygon(c,'#8e7250',[[x-13,109],[x-5,101],[x+5,101],[x+13,109]]);
    ellipse(c,x,109,13,2.4,'#ecd3a1');
  }
  surface(c,91,177,524,51,'#aa785a','#815b46');
  for(let i=0;i<25;i++) line(c,'#825840',1,[98+i*21,181],[98+i*21,225]);
  for(const x of [170,376,555]) {
    ellipse(c,x,231,51,5,'#493a2e');
    line(c,'#574434',3,[x,216],[x,245]);
    ellipse(c,x,216,49,6,'#ad8b65');
    ellipse(c,x-13,214,11,2,'#e1d5bc');
    line(c,'#718267',1,[x+12,211],[x+11,190]);
    ellipse(c,x+12,203,3.8,2,'#8d9874');
    ellipse(c,x+11,191,3,3,'#c6a575');
  }
}

function zoffWindow(c: CanvasRenderingContext2D) {
  surface(c,63,59,596,170,'#b98255','#d8b27f');
  for(let row=0;row<8;row++) for(let i=0;i<17;i++) {
    const x=66+i*36-(row%2)*18,y=60+row*16;
    c.fillStyle=['#b88359','#c69369','#b18260','#bd9067'][(row*7+i*3)%4];
    c.fillRect(x,y,34,14);
  }
  surface(c,182,77,151,87,'#765338','#6b4f37');
  surface(c,187,82,141,77,'#ede0ba','#ccbb8f');
  polygon(c,'#7f9272',[[188,139],[218,123],[238,128],[268,109],[304,119],[326,111],[326,158],[188,158]]);
  polygon(c,'#b67e51',[[188,143],[215,132],[257,140],[278,132],[315,143],[326,139],[326,158],[188,158]]);
  surface(c,96,178,518,45,'#84694b','#775438');
  for(let i=0;i<8;i++) bottle(c,364+i*28,175,29+(i%3)*4,i%2 ? '#4e5944' : '#655040','#c8ae7d');
  for(const x of [132,358,570]) {
    ellipse(c,x,234,50,7,'#78553d');
    polygon(c,'#e3ceaa',[[x-38,216],[x+32,216],[x+54,225],[x-52,225]]);
    for(const dx of [-20,17]) {
      ellipse(c,x+dx,220,10,2.2,'#efddba');
      line(c,'#ae9270',.8,[x+dx+13,216],[x+dx+12,223]);
    }
    line(c,'#584838',3,[x,225],[x,248]);
  }
}

function gigiWindow(c: CanvasRenderingContext2D) {
  const boxColors=['#944747','#b49663','#727f68','#997853','#597a76'];
  surface(c,79,67,563,162,'#766347','#a08462');
  for(let row=0;row<3;row++) {
    const y=114+row*49;
    for(let i=0;i<16;i++) {
      const x=94+i*34;
      if(row===0 && i%4!==0) {
        bottle(c,x,y,27+(i%3)*3,i%2?'#505b3c':'#70513b','#d3c09d');
      } else {
        const h=21+(i*7+row*2)%12;
        surface(c,x-10,y-h,21,h,boxColors[(i+row)%5],boxColors[(i+row+2)%5]);
        c.fillStyle='#e7d2a6'; c.fillRect(x-7,y-h*.72,15,h*.32);
        line(c,'#8e6e52',.8,[x-4,y-h*.57],[x+4,y-h*.57]);
      }
    }
    surface(c,78,y,565,5,'#d0ac72','#6d5036');
  }
}

function elsenWindow(c: CanvasRenderingContext2D) {
  const rinds=['#b49156','#b66f47','#b7ab80','#a48b60','#bc9c60'];
  surface(c,58,66,596,164,'#8e765d','#6d604d');
  for(let row=0;row<3;row++) {
    const y=107+row*48;
    for(let i=0;i<10;i++) {
      const x=89+i*56, rind=rinds[(i+row*2)%5];
      if((i+row)%4===0) {
        polygon(c,'#e2cb91',[[x-17,y],[x-15,y-13],[x+17,y-18],[x+18,y]]);
        polygon(c,rind,[[x-15,y-13],[x+12,y-22],[x+17,y-18]]);
        for(let j=0;j<3;j++) ellipse(c,x-8+j*7,y-6-(j%2)*2,1.4,1,'#c1aa73');
      } else {
        const rx=14+(i*7+row)%9, h=10+(i*3)%9;
        ellipse(c,x,y-.5,rx,3,rind);
        c.fillStyle=rind;c.fillRect(x-rx,y-h,rx*2,h);
        ellipse(c,x,y-h,rx,3.7,'#d5bb86');
        line(c,'rgba(83,63,40,.38)',.9,[x-rx+1,y-4],[x+rx-1,y-3]);
      }
      if(i%3===0) {
        c.fillStyle='#383d34';c.fillRect(x+8,y-7,11,6);
        line(c,'#ddd8c9',.7,[x+10,y-4],[x+17,y-4]);
      }
    }
    surface(c,62,y+2,587,5,'#c0a57b','#796246');
  }
}

const foodShops: Readonly<Record<string, {paint: (c: CanvasRenderingContext2D)=>void; ceiling: string; side: string; floor: string}>> = {
  '22': {paint: barbaWindow, ceiling: '#847160', side: '#685445', floor: '#866e58'},
  '25': {paint: zoffWindow, ceiling: '#d2ba92', side: '#bc9871', floor: '#ac8663'},
  '34': {paint: gigiWindow, ceiling: '#c4aa7f', side: '#a18c6a', floor: '#a18865'},
  '36': {paint: elsenWindow, ceiling: '#cbbfac', side: '#9c9280', floor: '#ac9e84'},
};

// A painted view of the back room extends the shallow physical display cabinet.
// Its shelves remain behind the actual glass, mullions and three-dimensional stock.
export function shopRoomView(address: string, width: number, wall: string) {
  const h=3.19;
  return paintedSign(width,h,c=>{
    c.scale(width/720,h/340); c.translate(-360,-170);
    const home=address==='17', fish=address==='23', pastry=address==='30';
    const food=foodShops[address];
    const rearLeft=food?64:home?91:pastry?185:135, rearRight=food?656:address==='29'?555:address==='31'?609:570;
    surface(c,0,0,720,340,wall,'#baaa94');
    surface(c,rearLeft,60,rearRight-rearLeft,172,wall,home?'#8a725c':fish?'#bebeb1':'#d1bda0');
    polygon(c,food?.ceiling ?? (home?'#a38a73':fish?'#b8b8ad':'#d7c9b5'),[[0,0],[720,0],[rearRight,62],[rearLeft,62]]);
    polygon(c,food?.side ?? (home?'#776456':fish?'#a8aaa4':'#c1ad94'),[[0,0],[rearLeft,62],[rearLeft,232],[0,340]]);
    polygon(c,food?.side ?? (home?'#746457':fish?'#b8bab1':'#ccbaa2'),[[720,0],[rearRight,62],[rearRight,232],[720,340]]);
    polygon(c,food?.floor ?? (home?'#836955':fish?'#a1a39c':'#bfa98d'),[[0,340],[rearLeft,232],[rearRight,232],[720,340]]);
    for(let i=-1;i<=7;i++) {
      const x=rearLeft+i*(rearRight-rearLeft)/6;
      line(c,'rgba(80,63,45,.22)',1,[x,232],[(x-360)*1.78+360,340]);
    }
    for (const y of [239,253,278,315])
      line(c,'rgba(83,71,55,.15)',1,[rearLeft*(340-y)/108,y],[720-(720-rearRight)*(340-y)/108,y]);
    for(const x of [rearLeft+47,rearRight-49]){
      line(c,'#9b8a73',1.3,[x,32],[(x-360)*.72+360,60]);
      for(let j=0;j<3;j++) {
        const u=(x-360)*(1-.14*j)+360,y=33+j*13;
        c.fillStyle='#fff0d3';c.beginPath();c.ellipse(u,y,3.8-j*.7,2.1-j*.3,0,0,Math.PI*2);c.fill();
      }
    }
    if (food) {
      c.save(); c.beginPath(); c.rect(rearLeft,60,rearRight-rearLeft,172); c.clip();
      food.paint(c);
      c.restore();
    }
    switch(address) {
      case '16':
      case '18':
        clothes(c,rearLeft+13,rearLeft+145,117); clothes(c,rearRight-160,rearRight-15,122);
        surface(c,398,80,54,123,'#c0b9a2','#9d9f90');
        c.fillStyle='#d2b798';c.fillRect(rearLeft+48,192,132,34);
        break;
      case '17':
        curioCabinet(c,rearLeft+7,rearLeft+245);
        rearShelves(c,rearRight-119,rearRight-6,3,true);
        break;
      case '20': case '26': case '28':
        sideCabinet(c,rearLeft,false,'shoes'); sideCabinet(c,rearRight,true,'shoes');
        c.fillStyle='#736856';c.fillRect(rearRight-136,122,75,60);
        surface(c,rearRight-134,124,71,56,'#9dabad','#beab91');
        c.fillStyle='#b29573';c.fillRect(rearLeft+88,194,134,37);
        break;
      case '21': case '31':
        rearShelves(c,address==='31'?rearLeft+175:rearLeft+8,rearRight-9,4,address==='31');
        sideCabinet(c,rearRight,true,'care');
        surface(c,rearLeft+23,190,103,34,'#e1d0b4','#c4af8e');
        break;
      case '23':
        for(let x=rearLeft;x<rearRight;x+=25) line(c,'#c8c8bc',1,[x,75],[x,210]);
        for(let y=77;y<210;y+=19) line(c,'#cdcec3',1,[rearLeft,y],[rearRight,y]);
        surface(c,rearLeft+36,176,rearRight-rearLeft-64,45,'#a8b7b2','#8a9c97');
        line(c,'#e9eee2',3,[rearLeft+32,177],[rearRight-22,177]);
        break;
      case '29':
        sideCabinet(c,rearLeft+(rearRight-rearLeft)*.43,false,'optics');
        surface(c,rearRight-140,171,149,50,'#d7b693','#bd9873');
        c.fillStyle='#f6ead1';c.beginPath();c.ellipse(459,123,24,12,0,Math.PI,0);c.fill();
        line(c,'#8e7862',1.1,[459,62],[459,110]);
        break;
      case '30':
        surface(c,rearLeft+50,92,155,67,'#867b6c','#9e927c');
        for(let i=0;i<3;i++) {
          const x=rearLeft+62+i*43;c.fillStyle='#57564d';c.fillRect(x,108,31,34);
          surface(c,x+3,112,25,24,'#716c5b','#9c8565');
        }
        surface(c,rearLeft+31,183,240,40,'#b4a694','#9c8a70');
        line(c,'#d3c6b4',4,[rearLeft+25,182],[rearLeft+280,182]);
        break;
    }
  },768);
}
