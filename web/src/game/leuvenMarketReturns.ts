import { Shopfront } from './leuvenShopfrontJoinery.ts';
import { addMarketUpper } from './leuvenMarketUpper.ts';
import { marketRoom } from './leuvenMarketRooms.ts';

// Documented side entrances on Naamsestraat, Zeelstraat, Krakenstraat and
// Drie-Engelenberg. Capitals mark public glazing, d is a separate private entrance.
const sides:Record<string,{openings:string;stone:string;wood:string;rise:number;room?:string}>= {
  moorinneken:{openings:'WWdWW',stone:'#cec2ac',wood:'#575650',rise:.04,room:'moorinneken'},
  barvista:{openings:'GWdWG',stone:'#baac95',wood:'#705a48',rise:.44},
  'friet-markt':{openings:'WdwW',stone:'#c8bca0',wood:'#655c4d',rise:.53},
  'den-brosser':{openings:'W_bdW',stone:'#a9a290',wood:'#665247',rise:.29,room:'den-brosser'},
  metropole:{openings:'WdW',stone:'#a29e8e',wood:'#685649',rise:.69,room:'metropole'},
};

export function buildMarketSide(id:string,width:number) {
  if(!Object.hasOwn(sides,id)||!Number.isFinite(width)||width<2) return;
  const p=sides[id], w=width-.048, s=new Shopfront(w), m=s.model;
  const bays=[...p.openings], bay=w/bays.length;
  s.root.name=`${id} · side elevation`;
  s.block(-w/2+.02,w/2-.02,.01,3.35,p.stone,.068,.015);
  if(p.room){
    const inside=marketRoom(p.room,w-.11,2.52);
    inside.position.set(0,1.52,.083);s.root.add(inside);
  }else{
    s.room('#a49981','#80705a',c=>{
      c.fillStyle='#705e49';c.fillRect(152,101,132,165);c.fillRect(512,101,114,165);
      for(const x of [154,514]){
        c.fillStyle='#8c7658';c.fillRect(x+6,108,95,148);
        c.fillStyle='#aa9776';c.fillRect(x+10,115,77,64);
        c.fillStyle='#c8ad83';c.fillRect(x+74,183,12,2);
      }
      c.fillStyle='#a39677';c.fillRect(345,124,80,74);c.fillStyle='#d3c4a4';c.fillRect(350,129,70,64);
    });
  }
  for(const [i,t] of bays.entries()){
    const a=-w/2+i*bay+.20,b=-w/2+(i+1)*bay-.20,x=(a+b)/2;
    if(t==='_' || t==='b'){
      s.block(a,b,0,3.10,p.stone,.44);
      s.block(a+.21,b-.21,.47,2.37,'#a89c87',.47);
      s.block(a+.25,b-.25,.52,2.32,'#b3a995',.49);
    }else if(t==='d'){
      const dw=Math.min(b-a,1.43);
      s.block(a,x-dw/2,0,3.23,p.stone);s.block(x+dw/2,b,0,3.23,p.stone);
      s.door(x-dw/2,x+dw/2,2.47,p.wood,.39);
      s.block(x-dw/2+.066,x+dw/2-.066,.16,1.02,p.wood,.449,.425);
      s.block(x-dw/2+.14,x-.045,.24,.89,'#584b3d',.470,.442);
      s.block(x+.046,x+dw/2-.14,.24,.89,'#584b3d',.47,.442);
      if(p.rise>.15)s.arch(x-dw/2-.045,x+dw/2+.045,2.39,.31,3.16,p.stone,'#bdb39b');
      m.box(x,.082,.44,dw+.20,.13,.62,'#92938a');
    }else{
      const sill=t==='w'?.94:id==='moorinneken'?.39:id==='metropole'?.99:.72;
      s.block(a,b,0,sill,p.stone,.49);
      s.sash(a,b,sill+.035,2.76,p.wood,.43);
      m.box(x,2.08,.48,b-a,.071,.104,p.wood);
      const n=t==='G'?3:(b-a)>2.35?3:2;
      for(let j=1;j<n;j++)m.box(a+j*(b-a)/n,(sill+2.75)/2,.465,.064,2.75-sill,.09,p.wood);
      m.box(x,sill-.04,.48,b-a+.14,.105,.35,'#9b9b8e');
      if(p.rise>.13)s.arch(a-.04,b+.04,2.50-p.rise*.35,p.rise,3.17,p.stone,'#acaa99');
    }
    const pier=-w/2+i*bay+.042;
    m.box(pier,1.62,.35,.34,3.24,.44,p.stone);
    for(let j=0;j<7;j++)m.box(pier,.43+j*.37,.573,.30,.015,.013,'#9c9788');
    m.box(pier,2.48,.387,.419,.142,.53,'#b8b19d');
  }
  m.box(w/2-.081,1.63,.35,.17,3.26,.44,p.stone);
  s.block(-w/2,w/2,2.86,3.26,p.stone,.52);
  s.moulding(-w/2,w/2,3.24,p.stone);
  const root=s.finish();addMarketUpper(root,id+'-side',width);return root;
}
