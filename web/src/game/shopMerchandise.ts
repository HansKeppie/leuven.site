import * as THREE from 'three';
import type { Display } from '../../../shared/mechelsestraatShops.ts';
import { streetModel } from './streetModel.ts';

type Model = ReturnType<typeof streetModel>;
const oak = '#a27b54', linen = '#e0cfac', coal = '#333b37';
const colors = ['#b86855', '#49655f', '#cbac6c', '#9b7f9b', '#607891', '#ebd9b8', '#86614c'];

function globe(m: Model, x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string) {
  m.paint(new THREE.SphereGeometry(1, 10, 7).scale(sx,sy,sz).translate(x,y,z),color);
}
function loop(m: Model, x: number, y: number, z: number, radius: number, tube: number, color: string) {
  m.paint(new THREE.TorusGeometry(radius,tube,5,16).translate(x,y,z),color);
}
function book(m: Model, x: number, y: number, z: number, color: string, upright: boolean) {
  const [w,h,d] = upright ? [.16,.23,.034] : [.036,.23,.14];
  m.box(x,y+h/2,z,w,h,d,color);
  m.box(x,y+h/2,z+.004,w*.78,h-.016,d,linen);
  m.box(x,y+h/2,z+d*.52,w,h,.008,color);
  if (upright) {
    m.box(x,y+.156,z+d*.62,.108,.070,.004,'#e6cc9a');
    m.box(x,y+.056,z+d*.62,.083,.012,.004,'#eee8d8');
  }
}
function bottle(m: Model, x: number, y: number, z: number, color: string, height: number) {
  m.disk(x,y+height*.39,z,.048,.048,height*.78,color,10);
  m.disk(x,y+height*.81,z,.021,.047,height*.09,color,10);
  m.disk(x,y+height*.90,z,.019,.019,height*.16,color,8);
  m.disk(x,y+height,z,.022,.022,.04,'#8e653c',8);
  m.box(x,y+height*.40,z+.049,.055,height*.30,.004,'#eadcbb');
}
function shoe(m: Model, x: number, y: number, z: number, color: string, boot: boolean) {
  globe(m,x,y+.027,z,.092,.03,.152,'#463c32');
  globe(m,x,y+.062,z+.047,.086,.055,.105,color);
  globe(m,x,y+.093,z-.074,.073,.079,.075,color);
  if (boot) m.disk(x,y+.18,z-.065,.058,.068,.14,color,10);
  else for (let k=0;k<4;k++) m.box(x,y+.123-k*.009,z-.018+k*.026,.057,.006,.008,linen);
}
function bouquet(m: Model, x: number, y: number, z: number, hue: string) {
  m.disk(x,y+.095,z,.092,.073,.19,oak);
  for (let n=0;n<6;n++) {
    const a=n*2.39996, dx=Math.sin(a)*.11, dz=Math.cos(a)*.1, top=y+.25+(n%3)*.07;
    m.rod([x,y+.14,z],[x+dx,top,z+dz],.008,'#617450');
    globe(m,x+dx,top,z+dz,.052,.044,.052,hue);
    globe(m,x+dx,top+.035,z+dz,.018,.012,.018,'#d4ab65');
  }
}

function garment(m: Model, x: number, y: number, z: number, color: string, coat: boolean) {
  const h=coat?.58:.37;
  const outline=new THREE.Shape();
  outline.moveTo(-.076,.22);
  for(const [a,b] of [[-.182,.16],[-.23,.03],[-.15,-.015],[-.123,.042],[-.127,.22-h],[.127,.22-h],[.123,.042],[.15,-.015],[.23,.03],[.182,.16],[.076,.22],[.025,.168],[-.025,.168]])
    outline.lineTo(a,b);
  outline.closePath();
  const geometry = new THREE.ExtrudeGeometry(outline,{depth:.027,bevelEnabled:false});
  geometry.clearGroups();
  geometry.setIndex(Array.from({ length: geometry.getAttribute('position').count }, (_, i) => i));
  m.paint(geometry.translate(x,y,z),color);
}

export function merchandise(
  m: Model, type: Display, x: number, width: number, sill: number, slot: number, accent: string,
) {
  const tint = (i: number) => colors[(i+slot*3)%colors.length];
  const shelf = (y:number, depth=.42, color=oak) => m.box(x,y,.38,width-.065,.039,depth,color);
  const items = (n: number) => Array.from({length:n},(_,i)=>x + ((i+.5)/n-.5)*(width-.14));
  const scale = Math.min(1, width / 1.25);
  switch(type) {
    case 'fashion': {
      shelf(sill+.17,.40,'#585a51');
      m.rod([x-width*.42,sill+1.40,.41],[x+width*.42,sill+1.40,.41],.022,'#c6af82');
      items(Math.max(2,Math.floor(width/.34))).forEach((px,i)=>{
        const y=sill+1.11-(i%2)*.08;
        m.rod([px,sill+1.42,.41],[px,sill+1.32,.42],.010,coal);
        garment(m,px,y,.43,i%3===0?accent:tint(i),i%2===0);
        m.box(px,sill+.237,.47,.23,.070,.19,tint(i+1));
      });
      break;
    }
    case 'jewellery': {
      shelf(sill+.28,.42,'#514b43');
      for (const [i,px] of items(3).entries()) {
        const y=sill+.48+i%2*.085;
        m.disk(px,y,.43,.112*scale,.15*scale,.38,i%2?coal:linen,12);
        const chain = new THREE.TorusGeometry(.088*scale,.007,6,24,Math.PI)
          .rotateZ(Math.PI).scale(1,1.43,1).translate(px,y+.077,.555);
        m.paint(chain,'#dfbf79');
        const jewel = new THREE.SphereGeometry(.023,6,5).scale(.7,1.16,.5).translate(px,y-.05,.56);
        m.paint(jewel,i%2?'#63848d':'#d7c693');
        loop(m,px,sill+.341,.56,.035,.008,'#d9b971');
      }
      break;
    }
    case 'shoes':
      for(let row=0;row<3;row++){
        const y=sill+.20+row*.36;
        shelf(y);
        items(3).forEach((px,i)=>shoe(m,px,y+.022,.45,tint(row+i),row===2));
      }
      break;
    case 'optics':
      for (let row=0;row<3;row++){
        const y=sill+.33+row*.35;
        shelf(y,.34,'#c6bc9d');
        for (const [i,px] of items(3).entries()) {
          const metal=i%2?'#a77b54':coal;
          for(const d of [-.059,.059]) loop(m,px+d*scale,y+.066,.55,.049*scale,.008,metal);
          m.box(px,y+.072,.55,.032*scale,.010,.009,metal);
          for(const d of [-.104,.104]) m.rod([px+d*scale,y+.065,.55],[px+d*scale,y+.043,.44],.008,metal);
        }
      }
      break;
    case 'books':
    case 'frames':
    case 'curios':
    case 'toys':
      for(let row=0;row<2;row++){
        const y=sill+.20+row*.52;
        shelf(y);
        for (const [i,px] of items(Math.max(3,Math.floor(width/.26))).entries()) {
          if(type==='curios') {
            m.box(px,y+.043,.43,.19,.05,.18,oak);
            const butterfly=tint(i+row);
            globe(m,px-.047,y+.20,.49,.058,.069,.021,butterfly);
            globe(m,px+.047,y+.20,.49,.058,.069,.021,butterfly);
            m.rod([px,y+.089,.46],[px,y+.25,.46],.014,coal);
          } else if(type==='books') book(m,px,y+.02,.47,tint(i+row),row===0 || i%3===0);
          else if(type==='frames'){
            for(const px2 of [-.078,.078]) m.box(px+px2,y+.151,.46,.017,.26,.045,oak);
            for(const y2 of [y+.031,y+.279]) m.box(px,y2,.46,.17,.020,.045,oak);
            m.box(px,y+.153,.441,.149,.224,.016,linen);
            globe(m,px,y+.151,.46,.052,.075,.005,tint(i+row));
          } else {
            m.box(px,y+.10,.46,.167,.155,.16,tint(i+row));
            globe(m,px,y+.105,.547,.051,.041,.009,linen);
            if(i%2===0) globe(m,px,y+.23,.46,.06,.06,.058,accent);
          }
        }
      }
      break;
    case 'home':
    case 'textiles':
      shelf(sill+.22);
      shelf(sill+.76);
      for(const [i,px] of items(3).entries()){
        if(type==='home'){
          bouquet(m,px,sill+.78,.39,tint(i));
          m.disk(px,sill+.35,.48,.072,.118,.24,tint(i+3),12);
        } else {
          for(let k=0;k<4;k++) m.box(px,sill+.27+k*.043,.48,.25,.041,.20,tint(i+k));
          m.disk(px,sill+.93,.41,.054,.054,.31,tint(i+2),10);
        }
      }
      break;
    default:
      stock(m,type,x,width,sill,slot,accent);
  }
}

function stock(m: Model, type: Display, x: number, width: number, sill: number, slot: number, accent: string) {
  if (type === 'bistro') {
    const height=sill+.38;
    m.box(x,height-.045,.39,width*.69,.09,.43,'#a7815c');
    for (const px of [x-width*.27,x+width*.27]) {
      m.rod([px,sill+.04,.29],[px,height-.09,.29],.030,'#53463a');
      m.disk(px,height+.013,.48,.081,.078,.016,'#ebd9b8');
      m.disk(px,height+.058,.48,.046,.039,.073,linen);
      loop(m,px+.05,height+.060,.48,.025,.006,linen);
      m.box(px,sill+.25,.20,.195,.041,.19,'#9b7955');
      m.box(px,sill+.47,.17,.22,.33,.041,'#714d40');
    }
    const lamp=sill+1.30;
    m.rod([x,lamp,.34],[x,lamp+.31,.34],.012,coal);
    m.disk(x,lamp,.34,.058,.137,.13,accent,12);
    return;
  }
  if (type === 'salon') {
    for(const k of [-.23,.23]){
      const px=x+k*width, y=sill+.83;
      m.box(px,y,.17,width*.35,.78,.045,'#ba9b69');
      m.box(px,y,.20,width*.30,.70,.019,'#a8b9b8');
      m.box(px,sill+.35,.33,width*.35,.052,.23,'#626565');
      m.disk(px,sill+.12,.50,.078,.13,.09,'#73716b');
      m.box(px,sill+.25,.50,width*.24,.078,.23,coal);
      m.box(px,sill+.39,.40,width*.23,.24,.065,coal);
    }
    return;
  }
  const counter = ['bakery','patisserie','cheese','fish','deli'].includes(type);
  const twoLevels = counter;
  const rows = twoLevels ? 2 : 3;
  const n = Math.max(3, Math.floor(width / .22));
  for (let row=0; row<rows; row++) {
    const y = sill + .20 + row * (twoLevels ? .53 : .37);
    m.box(x,y,.42,width-.075,.037,.39,oak);
    for(let i=0;i<n;i++){
      const px=x+((i+.5)/n-.5)*(width-.17);
      const hue=colors[(i+2*row+slot)%colors.length];
      if(type==='bakery'){
        globe(m,px,y+.074,.45,.084,.063,.133,row===0?'#b47737':'#dd9c50');
        for (const z of [.398,.45,.50]) m.box(px,y+.131,z,.061,.009,.014,'#ecc181');
      } else if(type==='patisserie') {
        m.disk(px,y+.032,.48,.087,.085,.029,linen);
        m.disk(px,y+.070,.48,.081,.086,.055,'#c38b4e',14);
        m.disk(px,y+.105,.48,.073,.073,.019,row ? '#ebbf7e' : '#a3573d',14);
        for (let k=0;k<6;k++) {
          const a=k*Math.PI/3;
          globe(m,px+.048*Math.cos(a),y+.123,.48+.048*Math.sin(a),.018,.014,.017,row || k%2 ? '#c97650' : '#693649');
        }
      } else if(type==='cheese') {
        m.disk(px,y+.073,.45,.084,.084,.102,i%2?'#e7c384':'#cfa357',16);
        m.box(px,y+.132,.46,.081,.013,.067,'#ebd7a2');
      } else if (type==='fish') {
        m.box(px,y+.035,.43,.16,.025,.21,'#c7dce0');
        globe(m,px,y+.063,.44,.053,.041,.117,'#7f9fa3');
        m.paint(new THREE.ConeGeometry(.041,.085,3).rotateX(-Math.PI/2).translate(px,y+.063,.295),'#688c92');
        globe(m,px-.023,y+.083,.52,.008,.008,.008,'#333630');
      } else if(type==='hardware') {
        m.box(px,y+.15,.47,.147,.26,.067, i%2 ? '#c1c2bb' : '#887760');
        for(let l=0;l<5;l++) m.box(px,y+.073+l*.035,.508,.139,.012,.007,'#e1d7bc');
      } else if(type==='wine' || type==='beer' || type==='deli' ) {
        bottle(m,px,y+.02,.46,type==='wine'?'#4b5340':hue, type==='wine'?.32:.16 + (i%3)*.035);
      } else {
        const h=.12+(i%3)*.039;
        m.box(px,y+h/2+.025,.465,.101,h,.10,hue);
        m.box(px,y+h*.63+.025,.518,.076,.044,.007,'#ede7d6');
      }
    }
  }
}
