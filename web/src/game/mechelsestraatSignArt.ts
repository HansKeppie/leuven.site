import * as THREE from 'three';

type Painter = (c: CanvasRenderingContext2D) => void;

// All sign painters work in physical metres about the centre. Negative y is up on canvas.
export function paintedSign(width: number, height: number, draw: Painter, maxPixels = 1536) {
  const page = document.createElement('canvas');
  const resolution = Math.min(780, maxPixels / Math.max(width,height));
  page.width = Math.ceil(width * resolution);
  page.height = Math.ceil(height * resolution);
  const c = page.getContext('2d')!;
  c.translate(page.width / 2,page.height / 2);
  c.scale(page.width / width,page.height / height);
  draw(c);
  const map = new THREE.CanvasTexture(page);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(width,height),
    new THREE.MeshStandardMaterial({map, alphaTest: .23, roughness: .8}));
}

export function lettering(c: CanvasRenderingContext2D, text: string, type: string, size: number,
  ink: string, width: number, x = 0, y = 0, tracking = 0) {
  // Use pixel-sized metrics, including in browsers that round fractional font sizes.
  c.save();
  c.translate(x,y);
  c.scale(.001,.001);
  c.font = type.replace('@',String(Math.round(size * 1000)) + 'px');
  c.textBaseline = 'middle';
  c.fillStyle = ink;
  const chars = Array.from(text);
  const measured = chars.map(ch => c.measureText(ch).width);
  const natural = measured.reduce((sum,w) => sum + w,0) + (chars.length-1) * tracking * 1000;
  c.scale(Math.min(1,width * 1000 / natural),1);
  let u = -natural / 2;
  for (let i=0; i<chars.length; i++) {
    c.fillText(chars[i],u,0);
    u += measured[i] + tracking * 1000;
  }
  c.restore();
}

export function spectacles(c: CanvasRenderingContext2D) {
  c.save();
  c.scale(.003,.003);
  c.lineWidth = 2.4;
  c.strokeStyle = '#292a2b';
  for (const [x,y] of [[-16,9],[51,-4]]) {
    c.beginPath();
    c.ellipse(x,y,13,35,-.28,0,Math.PI * 2);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(-92,8); c.lineTo(-29,20);
  c.moveTo(15,9); c.lineTo(27,5);
  c.moveTo(-4,-23); c.lineTo(62,-5);
  c.stroke();
  c.restore();
}

export function whale(c: CanvasRenderingContext2D, ink: string) {
  c.save();
  c.scale(.009,.009);
  c.fillStyle = ink;
  c.fill(new Path2D('M-25 -5 C-18 -14 -2 -13 8 -6 Q16 -1 21 -10 L20 -13 Q26 -12 27 -8 Q32 -9 36 -8 Q31 -1 24 -4 C18 10 -7 16 -22 8 Q-31 6 -29 1 Q-30 -2 -25 -5Z'));
  c.restore();
}

export function naturalHistoryFrieze(c: CanvasRenderingContext2D, width: number, height: number) {
  c.save();
  c.scale(width/900,height/126);
  c.translate(-450,-63);
  const band = c.createLinearGradient(0,0,0,126);
  band.addColorStop(0,'#2d3742'); band.addColorStop(.68,'#3f5960'); band.addColorStop(1,'#253f41');
  c.fillStyle = band;
  c.fillRect(0,0,900,126);
  const leaf = (x: number,y: number,angle: number,w: number,h: number,color: string) => {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(w,h);
    c.fillStyle=color;
    c.fill(new Path2D('M0 0 Q.20 -.65 1 0 Q.55 .50 0 0Z'));
    c.restore();
  };
  const greens=['#7b9758','#7fb7a4','#547e76','#bad194','#72a07d'];
  const flowers=['#ae628b','#e9ae98','#d6ae5d','#9c7aa8','#bd7464'];
  for (let i=0; i<46; i++) {
    const x=(i*127+14)%919-9, y=i%3 ? 129 : -2, sign=y>0?-1:1;
    const dx=Math.cos(i*13.53)*25, dy=sign*(26+(i*19)%72);
    c.strokeStyle=greens[i%5]; c.lineWidth=1.6;
    c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x-dx*.3,y+dy*.72,x+dx,y+dy); c.stroke();
    for(let k=1;k<=5;k++) {
      const t=k/6, u=x+dx*t*t, v=y+t*dy;
      leaf(u,v,(k%2?Math.PI-.54:.54)*sign,10+k*1.6,6+k*.6,greens[(k+i)%5]);
    }
    if(i%3===0) {
      for (let j=0;j<5;j++) leaf(x+dx,y+dy,j*1.256,8,7,flowers[(i+j%2)%5]);
      c.fillStyle='#edc879'; c.beginPath(); c.arc(x+dx,y+dy,2.2,0,Math.PI*2); c.fill();
    }
  }
  // Birds with swept tail feathers punctuate the hand-painted foliage.
  for(const [x,y,scale,flip,hue] of [
    [90,62,.87,1,'#b67c4b'],[305,51,.76,-1,'#a4b7aa'],
    [602,69,.80,1,'#c38771'],[804,48,.75,-1,'#91afb6'],
  ] as const) {
    c.save(); c.translate(x,y); c.scale(scale*flip,scale);
    c.fillStyle=hue; c.fill(new Path2D('M-41 22 L-18 2 Q-15 -12 4 -8 Q11 -8 12 -16 Q19 -26 26 -18 Q30 -13 25 -8 Q17 -2 14 8 Q3 19 -16 11 L-45 30Z'));
    c.fillStyle='#d5bc72'; c.fill(new Path2D('M26 -16 L39 -13 L26 -10Z'));
    c.fillStyle='#465d61'; c.fill(new Path2D('M10 -6 Q-9 -9 -21 8 Q-9 13 10 -6Z'));
    c.fillStyle='#282a28'; c.beginPath(); c.arc(22,-16,1.9,0,Math.PI*2); c.fill();
    c.restore();
  }
  for(const [x,y,t] of [[188,32,.4],[476,47,-.3],[705,37,.8]]) {
    c.save(); c.translate(x,y); c.rotate(t);
    for(const dir of [-1,1]) {
      c.save(); c.scale(dir,1);
      c.fillStyle='#d59c62'; c.fill(new Path2D('M0 2 C-28 -29 -22 7 -5 5 Q-17 20 -4 15Z'));
      c.restore();
    }
    c.restore();
  }
  c.restore();
}
