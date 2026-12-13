import * as THREE from 'three';
import type { streetModel } from './streetModel.ts';

type Model = ReturnType<typeof streetModel>;
type Window = (model: Model, x: number, width: number, sill: number) => void;

function rounded(m: Model, x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
  m.paint(new THREE.SphereGeometry(1, 12, 8).scale(w / 2, h / 2, d / 2).translate(x, y, z), color);
}

function profile(m: Model, x: number, y: number, z: number, points: [number, number][], depth: number, color: string) {
  const shape = points.map(([radius, height]) => new THREE.Vector2(radius, height));
  m.paint(new THREE.LatheGeometry(shape, 16).scale(1, 1, depth).translate(x, y, z), color);
}

// Les Soeurs' own Leuven window photograph shows these two outfits on headless forms.
const lesSoeurs: Window = (m, x, w, sill) => {
  const positions = w >= 1.05 ? [-.22, .22] : [0];
  const base = sill + .065;
  const rear = x-w*.36;
  m.box(rear,sill+.98,.135,w*.17,1.66,.036,'#a6886c');
  m.box(rear,sill+.98,.158,w*.15,1.61,.013,'#929995');
  m.box(x,sill+.045,.29,w*.88,.09,.43,'#a48362');
  const rail=w*.44;
  m.rod([x+rail*.1,sill+1.53,.245],[x+rail,sill+1.53,.245],.015,'#9b7955');
  for(let i=0;i<4;i++) {
    const px=x+rail*(.21+i*.20), shade=['#dacdbb','#a29b83','#b7a2ae','#c29e8d'][i];
    m.rod([px,sill+1.53,.245],[px,sill+1.45,.245],.007,'#916f4c');
    m.box(px,sill+1.14,.233,Math.min(.075,rail*.15),.62,.061,shade);
  }
  const dressY = (height: number) => base+height*1.25;
  positions.forEach((offset, i) => {
    const px = x + w * offset;
    const coat = i === 1;
    const tint = coat ? '#bcbba5' : '#f1ebdc';
    m.box(px, sill + .033, .37, Math.min(.38, w * .68), .064, .32, '#7f6247');
    m.rod([px, base, .35], [px, dressY(1.2), .35], .014, '#958463');
    if (coat) {
      profile(m, px, base, .37, [[.17,.20],[.195,.25],[.124,.888]], .68, '#bfadc8');
    } else {
      for (const sign of [-1, 1]) {
        profile(m, px + .068 * sign, base, .38, [[.068,.187],[.066,.338],[.077,.90],[.069,.988]], .91, '#c6d6d7');
      }
    }
    profile(m, px, base, .37, [[.149,coat ? .475 : .85],[.155,.913],[.119,1.125],[.16,1.35],[.152,1.425],[.054,1.488]], .73, tint);
    m.disk(px, dressY(1.225), .37, .048, .052, .078, '#ded5bd');
    for (const sign of [-1,1]) {
      m.rod([px + sign * .143,dressY(1.1),.37],[px + sign * .185,dressY(coat ? .74 : .93),.36], coat ? .043 : .055, tint, 10);
      if (coat) m.rod([px + sign * .067,dressY(1.15),.428],[px + sign * .025,dressY(.972),.462], .017, '#989982');
    }
    if (coat) {
      profile(m, px, base, .37, [[.125,1.106],[.124,1.15]], .80, '#a7a48a');
      m.rod([px+.072,dressY(.9),.45],[px+.108,dressY(.735),.456], .012, '#9a9679');
    }
  });
};

// Perfotube's published project shows a steel stem carrying seven round glasses trays.
const bladt: Window = (m, x, w, sill) => {
  // The optician's facade photo also shows the luminous frame shelves behind
  // the plate glass. Compress them into a single layer at the back of the display.
  const rackWidth=w*.53, rx=x-w*.17;
  m.box(rx,sill+1.04,.135,rackWidth,1.42,.046,'#c8945d');
  for(let row=0; row<6; row++) {
    const h=sill+.48+row*.207;
    m.box(rx,h,.196,rackWidth*.96,.030,.08,'#f1d29e');
    const count=Math.max(2,Math.min(5,Math.floor(rackWidth/.16)));
    for(let i=0; i<count; i++){
      const lx=rx+((i+.5)/count-.5)*rackWidth*.91;
      m.box(lx,h+.043,.209,Math.min(.08,rackWidth/count*.47),.019,.008,'#685c4b');
    }
  }
  const pole=x+Math.min(w*.20,w*.5-.20);
  const spacing = Math.min(.075, w * .12);
  m.rod([pole,sill,.34],[pole,2.52,.34],.012,'#b1aa9b',10);
  const height = Math.min(1.63, 2.45 - sill);
  for (let i=0; i<7; i++) {
    const y = sill + .14 + height * i / 7;
    const px = pole + (i % 2 === 0 ? spacing : -spacing);
    const tint = ['#39383c','#765c54','#c3273c','#4f4747'][i % 4];
    m.disk(px,y,.43,.116,.116,.014,'#e4ded1',16);
    for (const sign of [-1,1]) {
      if(i%3 !== 0) rounded(m,px+.047*sign,y+.04,.482,.075,.052,.009,'#4e4c4e');
      const ring = new THREE.TorusGeometry(.04,.005,5,16).scale(1,.70 + .06 * (i % 3),1);
      m.paint(ring.translate(px + .047 * sign,y+.04,.485),tint);
      m.rod([px+.082*sign,y+.045,.485],[px+.077*sign,y+.026,.397],.0045,tint);
    }
    m.box(px,y+.048,.485,.023,.008,.009,tint);
  }
};

const curios: Window = (m, x, w, sill) => {
  const middle = sill + .88;
  const cases = w > 1 ? 3 : 1;
  for (let i=0; i<cases; i++) {
    const px = x + ((i + .5)/cases - .5) * w;
    const frame = Math.min(.39, w / cases * .81);
    const y = middle + (i % 2) * .19;
    m.box(px,y,.19,frame,frame*1.25,.04,'#5b4034');
    m.box(px,y,.216,frame*.92,frame*1.16,.012,'#d7c6a9');
    const ink = ['#438f98','#d0a063','#8d755a'][i];
    for (const side of [-1,1]) {
      const wing = new THREE.SphereGeometry(1,12,8)
        .scale(frame*.145,frame*.245,.012).rotateZ(-side*.65);
      m.paint(wing.translate(px + side*frame*.12,y+.025,.239),ink);
      rounded(m,px+side*frame*.08,y-.032,.241,frame*.16,frame*.24,.021,'#563f38');
    }
    m.box(px,y,.245,.014,frame*.35,.013,'#352f29');
    // A clothbound volume and paper label appear through the glass below each specimen.
    m.box(px,sill+.105,.43,frame*.86,.11,.21,'#754940');
    m.box(px,sill+.109,.531,frame*.81,.076,.013,'#dbc5a3');
    m.box(px,sill+.174,.426,frame*.78,.030,.205,'#606555');
  }
};

function skincare(colors: readonly string[], tierColor: string): Window {
  return (m, x, w, sill) => {
    for (let row=0; row<2; row++) {
      const span = w * (row === 0 ? .85 : .65);
      const y = sill + (row === 0 ? .17 : .71);
      m.box(x,y-.04,.39,span,.08,.28,tierColor);
      const count = Math.max(1, Math.min(7, Math.floor(span/.16)));
      for (let i=0; i<count; i++) {
        const px = x + ((i+.5)/count-.5) * span;
        const tint = colors[(i+row) % colors.length];
        const radius = Math.min(.057,span*.28);
        const h = .16 + .045 * ((i+row) % 3);
        if ((i+row)%3 === 0) {
          m.disk(px,y+.052,.41,radius,radius,.104,tint);
          m.disk(px,y+.112,.41,radius*1.04,radius*1.04,.022,'#e1d9cb');
        } else {
          m.disk(px,y+h/2,.41,radius*.76,radius,h,tint);
          m.disk(px,y+h+.021,.41,radius*.65,radius*.65,.042,'#d7c7b1',10);
          m.box(px,y+h*.52,.41+radius*.93,radius*1.05,h*.35,.007,'#e9e3d8');
        }
      }
    }
  };
}

// The WONDR Lab’s own opening photographs show pastel plinths, sample dishes and
// laboratory glassware. The low window vignette keeps those colors side by side.
const wondr: Window = (m, x, w, sill) => {
  const count = w > 1 ? 3 : 1;
  for (let i=0; i<count; i++) {
    const span = w*.84/count, px = x+(i-(count-1)/2)*span;
    const h = .23+.065*(i%2), y = sill+h;
    m.box(px,sill+h/2,.40,span*.94,h,.31,['#b1b8e3','#e5b3cd','#a7d6d2'][i]);
    profile(m,px-span*.19,y,.38,[[.067,0],[.074,.015],[.021,.151],[.021,.213],[.027,.215]],
      1,['#677f95','#92788a','#609e94'][i]);
    m.disk(px+span*.16,y+.016,.44,.066,.059,.031,'#edc4a4');
    m.disk(px+span*.16,y+.051,.44,.049,.048,.045,['#baa0c9','#adbea8','#d6ae77'][i]);
  }
};

const ray: Window = (m, x, w, sill) => {
  skincare(['#dfd8c6','#b39674','#eae6d9'], '#b6956d')(m,x,w*.78,sill);
  const px=x-w*.33, y=sill+.23;
  m.disk(px,sill+.105,.48,.06,.045,.21,'#c4b8a5');
  for(let i=0;i<5;i++){
    const dx=Math.cos(i*2.39)*Math.min(.11,w*.1), top=y+.31+i*.041;
    m.rod([px,y-.035,.48],[px+dx,top,.45],.006,'#8e795e');
    rounded(m,px+dx,top,.45,.045,.076,.026,'#85906b');
  }
};

const pastry: Window = (m, x, w, sill) => {
  m.box(x,sill+.34,.41,w*.92,.095,.34,'#c7a781');
  const count = w > .98 ? 3 : 1;
  for (let i=0; i<count; i++) {
    const px = x + ((i+.5)/count-.5)*w*.88;
    const rad = Math.min(.16,w*.21);
    const y = sill+.44 + (i % 2) * .12;
    m.disk(px,(sill+.387+y)/2,.405,.034,.049,y-sill-.387,'#d8cdbb',12);
    m.disk(px,y,.405,rad*1.05,rad*1.1,.02,'#e6ddd1',20);
    m.disk(px,y+.045,.405,rad,rad*.92,.069,'#b68348',20);
    m.disk(px,y+.083,.405,rad*.91,rad*.91,.013,i%2 ? '#f0ce84' : '#944443',20);
    for (let j=0; j<8; j++) {
      const a = j*Math.PI/4;
      rounded(m,px+Math.cos(a)*rad*.65,y+.101,.405+Math.sin(a)*rad*.65,.031,.027,.026,i%2 ? '#ece3c8' : '#b9554b');
    }
  }
};

// De Walvis sells whole sea bream, sole and prepared fillets. A shallow fishmonger’s
// ice tray keeps their silhouettes visible under the shop’s half curtains.
const walvis: Window = (m, x, w, sill) => {
  const y = sill + .36;
  m.box(x,y-.07,.42,w*.91,.15,.37,'#a8b7b2');
  m.box(x,y+.015,.42,w*.87,.035,.34,'#e1e4dc');
  const count = Math.max(1,Math.min(5,Math.floor(w/.43)));
  for (let i=0; i<count; i++) {
    const px=x+((i+.5)/count-.5)*w*.86;
    const length=Math.min(.29,w*.50);
    const fish=new THREE.SphereGeometry(1,12,8)
      .scale(length*.43,.061,.041).rotateX(-.44).translate(px,y+.064,.425);
    m.paint(fish,i%2 ? '#a8a397' : '#87999a');
    const tail=new THREE.ConeGeometry(.062,.085,3).rotateZ(-Math.PI/2)
      .scale(1,1,.39).translate(px-length*.46,y+.066,.425);
    m.paint(tail,'#758583');
    rounded(m,px+length*.29,y+.084,.46,.017,.017,.008,'#343c39');
    m.box(px,y+.026,.557,.088,.045,.009,'#ede7cc');
  }
};

// A loft through the toe, vamp, instep and heel gives each shoe a continuous
// leather upper. The outline at each station is a flattened semicircle.
function shoeUpper(m: Model, x: number, y: number, color: string, boot: boolean) {
  const shape = [
    [-.153,.014,.025],[-.139,.043,.039],[-.091,.055,.049],[-.046,.058,.063],
    [.004,.052,.095],[.048,.045,boot ? .18 : .102],[.096,.041,boot ? .196 : .089],[.118,.029,boot ? .181 : .082],
  ];
  const points: number[] = [], indices: number[] = [];
  for (const [k,[dx,half,h]] of shape.entries()) {
    for(let i=0;i<=10;i++) {
      const t=i*Math.PI/10;
      points.push(x+dx,y+.022+h*Math.sin(t),.4+half*Math.cos(t));
      const id=k*11+i;
      if(k && i) indices.push(id-12,id,id-11,id-12,id-1,id);
    }
  }
  for (let i=1;i<10;i++) {
    const last=(shape.length-1)*11;
    indices.push(0,i,i+1,last,last+i+1,last+i);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setIndex(indices); geo.computeVertexNormals(); m.paint(geo,color);
  rounded(m,x-.016,y+.022,.40,.282,.038,.113,'#493f37');
  m.box(x+.080,y+.015,.40,.066,.030,.08,'#4e433a');
  if (boot) {
    m.rod([x+.065,y+.184,.427],[x+.067,y+.195,.368],.005,'#574939');
  } else {
    rounded(m,x+.065,y+.109,.4,.066,.017,.041,'#4d4438');
    for(let j=0;j<4;j++) m.rod([x+.022-j*.013,y+.122-j*.009,.386],
      [x+.015-j*.013,y+.12-j*.009,.431],.0035,'#c7af8d');
  }
}

function shoes(tints: readonly string[], boot: boolean): Window {
  return (m,x,w,sill) => {
    const niche = w*.82;
    m.box(x,sill+.88,.125,niche,1.24,.045,boot ? '#96765b' : '#aaa08a');
    for(let row=0; row<2; row++) {
      const y=sill+.66+row*.48;
      m.box(x,y,.19,niche*.92,.038,.105,'#d7c6a9');
      const pairs=Math.max(1,Math.min(4,Math.floor(niche/.36)));
      for(let j=0;j<pairs;j++) {
        const px=x+((j+.5)/pairs-.5)*niche*.84;
        rounded(m,px,y+.055,.186,.18,.069,.061,tints[(j+row)%tints.length]);
        rounded(m,px+.046,y+.080,.182,.074,.09,.051,tints[(j+row)%tints.length]);
      }
    }
    const count=Math.max(1,Math.min(4,Math.floor(w/.43)));
    for (let i=0; i<count; i++) {
      const px=x+((i+.5)/count-.5)*w*.92;
      const y=sill+.23+.16*(i%3);
      m.box(px,y-.015,.40,Math.min(.33,w*.82),.03,.22,'#bea78d');
      for(const side of [-1,1]) {
        const leg=px+side*Math.min(.142,w*.33);
        m.rod([leg,sill,.38],[leg,y-.029,.38],.010,'#9b7954');
      }
      shoeUpper(m,px,y,tints[i%tints.length],boot&&i%2===0);
    }
  };
}

const displays: Readonly<Record<string, Window>> = {
  '5': wondr,
  '17': curios,
  '18': lesSoeurs,
  '20': shoes(['#a6937d','#6d5448','#c1ab96'], false),
  '21': skincare(['#8b6653','#d0bfa5','#433c35'], '#d8ccb4'),
  '23': walvis,
  '26': shoes(['#785a40','#8a7568','#ab917b'], true),
  '28': shoes(['#77543c','#7d3e2e','#5c5559'], false),
  '29': bladt,
  '30': pastry,
  '31': ray,
};

/** Shop-specific display art in a single shallow show window. */
export function addObservedWindowDisplay(m: Model, address: string, x: number, width: number, sill: number) {
  const display = displays[address];
  if (!display || width < .50) return false;
  display(m,x,width,sill);
  return true;
}
