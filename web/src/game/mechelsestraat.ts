import * as THREE from 'three';
import type { MechelsestraatFront, MechelsestraatLayout } from '../../../shared/mechelsestraat.ts';
import { gameAsset } from './assets.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { streetModel } from './streetModel.ts';

const stone = '#b6a78f', sill = '#837e73', iron = '#30302c';
const rad = Math.PI / 180;

const upperProfiles: Readonly<Record<string, { columns: number; trim: string; wood: string; rail?: 'stone' | 'iron'; shades?: boolean }>> = {
  '16': { columns: 2, trim: '#aaa496', wood: '#bab9ad', rail: 'iron' },
  '18': { columns: 3, trim: '#c4b8a2', wood: '#524739', shades: true },
  '20': { columns: 4, trim: '#b8af9d', wood: '#d8d1c0', rail: 'iron' },
  '22': { columns: 2, trim: '#a99b83', wood: '#323333', rail: 'iron' },
  '24A': { columns: 4, trim: '#c3b39a', wood: '#433a35' },
  '25': { columns: 3, trim: '#d1c7b5', wood: '#ded9ce', rail: 'iron' },
  '26': { columns: 3, trim: '#b8a991', wood: '#51443a', rail: 'stone' },
  '27': { columns: 3, trim: '#d8cfc0', wood: '#d5ccbd' },
  '28': { columns: 2, trim: '#b2a288', wood: '#4b433a', rail: 'stone' },
  '29': { columns: 2, trim: '#d4cbbd', wood: '#3e413f' },
  '31': { columns: 2, trim: '#a99e87', wood: '#333d40', rail: 'iron' },
  '33': { columns: 2, trim: '#b3a38c', wood: '#654c3d' },
  '36': { columns: 3, trim: '#cfc8ba', wood: '#e0dbcf' },
};

function frontage([, , width, , wall, shop, color, sign]: MechelsestraatFront, alternate: boolean, hasShop: boolean, address?: string) {
  const m = streetModel();
  const pane = '#41494a', ivory = '#e0d9c8';
  const base = shop === 'beausi' ? 3.53 : 3.28;
  const half = width / 2;

  // Window openings on the upper façade sit on stone sills and are set off by lintels.
  // Use two wide paired casements above number 19, with a bottom transom.
  const profile = address && upperProfiles[address];
  const columns = profile ? profile.columns : shop === 'beausi' || width < 4.9 ? 2 : 3;
  const trim = profile ? profile.trim : wall === 'brickStone' ? '#c1ad91' : wall === 'lime' ? '#e5ddd0' : sill;
  const wood = profile ? profile.wood : ivory;
  for (const [level, height] of [[base + 1.07, 1.69], [base + 3.56, 1.51]]) {
    for (let i = 0; i < columns; i++) {
      const px = width * ((i + .5) / columns - .5);
      const w = Math.min(shop === 'beausi' ? 1.44 : 1.37, width / columns - .46);
      m.box(px, level, .116, w + .15, height + .17, .11, trim);
      m.box(px, level, .173, w, height, .018, '#5d554b');
      m.box(px, level, .185, w - .14, height - .14, .015, alternate ? '#697476' : '#586970');
      m.box(px, level, .207, .045, height - .12, .031, wood);
      m.box(px, level + height * (profile ? .23 : -.32), .213, w - .08, .062, .037, wood);
      if (profile) {
        for (const x of [px - w / 2 + .042, px + w / 2 - .042])
          m.box(x, level, .204, .060, height - .11, .047, wood);
        if ((i + level) % 3 < 1.3) {
          const shadeWidth = w * .46;
          for (let j = 0; j < 5; j++) m.box(px - w / 2 + (j + .55) * shadeWidth / 5, level + .018, .198,
            shadeWidth / 5, height * .85, .013, j % 2 ? '#9a968b' : '#a9a69a');
        }
      }
      m.box(px, level - height / 2 - .09, .18, w + .25, .085, .26, sill);
      m.box(px, level + height / 2 + .08, .152, w + .24, .12, .14, trim);
      if (profile && profile.rail === 'stone' && level < 5) {
        const bottom = level - height * .53, railWidth = w + .13;
        for (const y of [bottom, bottom + .39]) m.box(px, y, .28, railWidth, .075, .28, trim);
        for (let j = 0; j < 6; j++) {
          const x = px + (j / 5 - .5) * (railWidth - .10);
          m.disk(x, bottom + .195, .35, .038, .046, .34, trim, 8);
          m.disk(x, bottom + .15, .35, .050, .070, .12, trim, 8);
          m.box(x, bottom + .31, .35, .111, .062, .110, trim);
        }
      } else if (profile ? profile.rail === 'iron' : wall === 'brickStone' || (shop === 'glass' && alternate && level < 5)) {
        const railY = level - height * .18;
        for (const y of [railY, railY - .33]) m.rod([px-w/2,y,.29],[px+w/2,y,.29],.015,iron);
        for (let j = 0; j < 7; j++) {
          const u = px + (j / 6 - .5) * w;
          m.rod([u,railY-.33,.29],[u,railY,.29],.011,iron);
          if (address === '25' || address === '31') {
            const loop = new THREE.TorusGeometry(.070, .008, 5, 12);
            m.paint(loop.translate(u, railY - .15, .297), iron);
          }
        }
      }
    }
  }

  m.box(0, base + .08, .15, width - .06, .12, .21, trim);
  if (wall !== 'brick') {
    m.box(0, base + 2.45, .123, width - .05, .095, .14, trim);
    for (const x of [-half+.12, half-.12]) m.box(x, base + 2.36, .12, .15, 4.67, .13, trim);
  }
  if (sign === 'Silver & Stone') {
    m.box(0, base + .22, .37, width - .36, .21, .71, '#d7d1c1');
    for (const y of [base+.35, base+1.08]) m.rod([-half+.25,y,.72],[half-.25,y,.72],.022,iron);
    for (let x = -half + .32; x < half - .25; x += .18)
      m.rod([x,base+.35,.72],[x,base+1.08,.72],.011,iron);
  }
  if (profile && profile.shades) {
    for (let i = 0; i < columns; i++) {
      const x = width * ((i + .5) / columns - .5);
      const fabricW = Math.min(1.34, width / columns - .29);
      m.paint(new THREE.BoxGeometry(fabricW, .031, .56).rotateX(.38).translate(x, base + 1.77, .44), '#343739');
      m.rod([x - fabricW / 2,base + 1.61,.71],[x + fabricW / 2,base + 1.61,.71],.013,'#c2bbac');
    }
  }
  if (address === '16' || address === '27' || address === '36') {
    const x = address === '16' ? half - .32 : -half + .32;
    m.rod([x,3.54,.18],[x,3.54,.62],.021,iron);
    m.rod([x,3.27,.18],[x,3.54,.56],.013,iron);
    m.rod([x,3.54,.60],[x,2.93,.60],.008,iron);
    m.disk(x,2.92,.60,.21,.115,.22,'#4d4a3a',14);
    for (let i = 0; i < 36; i++) {
      const a = i * 2.399963, r = .11 + i % 5 * .039;
      const flower = new THREE.SphereGeometry(.062 + i % 3 * .013, 6, 4).scale(1,.70,1);
      m.paint(flower.translate(x + r * Math.sin(a), 2.96 + (i % 7 - 3) * .049, .60 + r * Math.cos(a)),
        ['#67794f','#a33a74','#d58dba','#e6dec9','#784365'][i % 5]);
    }
  }
  if (shop === 'beausi' || hasShop) return m.finish();

  const timber = shop === 'timber';
  const arch = shop === 'arch';
  const frame = shop === 'canvas' ? '#4c362b' : color;
  m.box(0, 1.57, .025, width-.04, 3.16, .15, frame);
  m.box(0, .13, .17, width-.045, .24, .20, '#514f48');
  const singleArch = sign === 'Rheine';
  const bays = singleArch ? 1 : width < 5.2 ? 2 : 3;
  const bay = (width - .24) / bays;
  for (let i = 0; i < bays; i++) {
    const x = (i - (bays-1)/2) * bay, entrance = i === (alternate ? 0 : bays-1);
    const head = singleArch ? 1.99 : arch ? 2.16 : 2.57;
    const bottom = entrance ? .13 : timber ? .58 : .32;
    const opening = bay - .17;
    m.box(x, (bottom+head)/2, .14, opening, head-bottom, .08, entrance ? '#3d3a30' : pane);
    const glass = new THREE.Color(entrance ? '#665a4d' : '#75817b');
    for (let row = 0; row < 2; row++)
      m.box(x, bottom + (head-bottom)*(.30+row*.43), .19, opening-.105, (head-bottom)*.40, .012,
        glass.clone().multiplyScalar(row ? .79 : .61).getStyle());
    if (arch) {
      const transom = new THREE.CircleGeometry(opening / 2, 28, 0, Math.PI);
      m.paint(transom.scale(1, .53, 1).translate(x, head, .19), '#545b59');
      const surround = new THREE.TorusGeometry(opening / 2, .075, 7, 24, Math.PI);
      m.paint(surround.scale(1, .54, 1).translate(x, head, .23), trim);
    } else {
      m.box(x, head, .215, opening + .10, .10, .10, frame);
    }
    for (const offset of [-.5, .5])
      m.box(x + opening * offset, (head+bottom)/2, .217, .075, head-bottom, .12, frame);
    m.box(x, bottom, .217, opening + .08, .09, .15, sill);
    if (entrance) m.box(x+opening*.30, 1.05, .245, .028, .22, .043, '#b79560');
    if (singleArch) {
      m.box(-opening*.15, 1.08, .226, .048, 1.96, .06, '#443e33');
      for (const y of [.47,.82,1.18]) {
        m.box(opening*.20,y,.224,opening*.48,.038,.06,'#ada28a');
        for (let j = 0; j < 5; j++) {
          const px = opening * (.024+j*.083);
          m.box(px,y+.097,.237,.066,.15,.025,j%2 ? '#94a185' : '#cdc0a4');
        }
      }
    }
  }

  if (shop === 'canvas') {
    m.paint(new THREE.BoxGeometry(width - .26, .075, 1.22).rotateX(.26).translate(0, 2.75, .62), color);
    m.box(0, 2.51, 1.21, width - .26, .23, .046, color);
    m.box(0, 2.405, 1.225, width - .26, .027, .035, '#ebcc83');
  } else if (sign) {
    m.box(0, 2.99, .183, width - .16, .38, .20, sign === 'Mertens' ? '#e1d7c6' : frame);
  }
  if (wall === 'brickStone' && alternate) {
    // Wrought-iron bracket and hanging petunias, above the walking surface.
    const x = half - .30;
    m.rod([x,3.45,.17],[x,3.45,.69],.026,iron);
    m.rod([x,3.15,.17],[x,3.45,.62],.016,iron);
    m.rod([x,3.45,.65],[x,3.06,.65],.010,iron);
    m.disk(x,2.95,.65,.19,.095,.15,'#806446');
    for (let i = 0; i < 13; i++) {
      const a=i*2.39996, r=.14+(i%3)*.039;
      const flower = new THREE.SphereGeometry(.084,7,5).scale(1,.70,1);
      m.paint(flower.translate(x+r*Math.sin(a),3.0+(i%4)*.045,.65+r*Math.cos(a)),
        ['#6b7851','#aa487e','#daa7cb','#ede4d6'][i%4]);
    }
  }
  return m.finish();
}

function streetFurniture(kind: MechelsestraatLayout['furniture'][number][3]) {
  const m = streetModel();
  const oak = '#986d46';
  if (kind === 'display') {
    for (const x of [-.29,.29]) {
      m.rod([x,.02,.22],[x,1.34,-.06],.025,oak);
      m.rod([x,.02,-.25],[x,1.34,-.06],.025,oak);
    }
    for (let row = 0; row < 5; row++) {
      const y = .37 + .19 * row, z = .17 - .038*row;
      m.box(0,y-.06,z-.02,.62,.045,.065,oak);
      for (let col = 0; col < 4; col++) {
        const x = (col - 1.5)*.138;
        const card = ['#e7d0cf','#e9dfc5','#bed2b1','#dbbc94','#a1b7bb'][(row+col)%5];
        m.box(x,y+.027,z,.11,.15,.018,card);
        m.disk(x,y+.05,z+.010,.023,.023,.003,'#806a54',8);
      }
    }
  } else {
    m.disk(0,.71,0,.30,.30,.056,oak);
    m.disk(0,.36,0,.034,.052,.65,iron,10);
    m.disk(0,.038,0,.18,.20,.045,iron);
    m.disk(.12,.75,-.10,.043,.039,.045,'#ded4c0');
    m.disk(-.10,.75,.12,.033,.026,.057,'#cfbca3');
    for (const side of [-1,1]) {
      const x = side*.49;
      m.box(x,.43,0,.27,.055,.34,'#c1aa84');
      for (const z of [-.14,.14]) {
        m.rod([x+.124*side,.03,z],[x+.124*side,.84,z],.018,oak);
        m.rod([x-.12*side,.03,z],[x-.12*side,.44,z],.016,oak);
      }
      for (const y of [.67,.75,.82]) m.rod([x+.125*side,y,-.15],[x+.125*side,y,.15],.018,oak);
    }
  }
  return m.finish();
}

function signTexture(name: string) {
  const page = document.createElement('canvas');
  page.width = 512;
  page.height = 96;
  const c = page.getContext('2d')!;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = name === 'Mertens' ? '#292225' : '#ede4cf';
  c.font = name === 'Animaux Spéciaux' ? 'italic bold 51px Georgia' : '52px Georgia';
  c.fillText(name, 256, 50, 482);
  const texture = new THREE.CanvasTexture(page);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// A hand-painted botanical frieze evokes the eclectic shopfront beside number 19.
function paintedFascia() {
  const page = document.createElement('canvas');
  page.width = 768;
  page.height = 112;
  const c = page.getContext('2d')!;
  c.fillStyle = '#283831';
  c.fillRect(0, 0, page.width, page.height);
  c.fillStyle = '#54828b';
  c.beginPath();
  c.moveTo(0, 60);
  c.bezierCurveTo(165, 111, 287, 36, 453, 69);
  c.bezierCurveTo(621, 106, 690, 45, 768, 54);
  c.lineTo(768, 112);
  c.lineTo(0, 112);
  c.fill();
  for (let i = 0; i < 17; i++) {
    const x = 26 + i*45, y = 93 - (i%4)*7, rise = 22 + (i*13)%31;
    const turn = (i%2 ? -1 : 1) * (8+i%6);
    c.strokeStyle = '#8fae73';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x,y-rise*.7,x+turn,y-rise);
    c.stroke();
    for (const side of [-1,1]) {
      c.fillStyle = side < 0 ? '#839c65' : '#a9bd7a';
      c.beginPath();
      c.ellipse(x+side*7,y-rise*.48,9,4,side*-.49,0,Math.PI*2);
      c.fill();
    }
    c.fillStyle = ['#d59679','#e0c481','#b68da7','#c7c7a6'][i%4];
    c.beginPath();
    c.ellipse(x+turn,y-rise,11,6,(i%3-1)*.42,0,Math.PI*2);
    c.fill();
  }
  const texture = new THREE.CanvasTexture(page);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function applyBrickUV(geometry: THREE.PlaneGeometry, width: number, height: number) {
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / 1.7, uv.getY(i) * height / 1.7);
}

export function addMechelsestraat(scene: THREE.Scene, floor: (x: number, z: number) => number, layout?: MechelsestraatLayout) {
  const lights: { x: number; y: number; z: number }[] = [];
  if (!layout) return { group: undefined, lights, replacesLamp: () => false, update() {}, dispose() {} };
  const group = new THREE.Group();
  group.name = 'Mechelsestraat';
  scene.add(group);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
  const brick = new THREE.TextureLoader().load(gameAsset('materials/brick.webp'));
  brick.colorSpace = THREE.SRGBColorSpace;
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
  brick.anisotropy = 4;
  const brickRed = new THREE.MeshStandardMaterial({ map: brick, color: '#ba9b89', roughness: .91 });
  const brickStone = new THREE.MeshStandardMaterial({ map: brick, color: '#c29c7b', roughness: .91 });
  const plaster = new THREE.MeshStandardMaterial({ color: '#d3c8b3', roughness: .91 });
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#e5d6a5', emissive: '#e1af55', roughness: .45 });
  const graphics: THREE.MeshStandardMaterial[] = [];
  function graphic(texture: THREE.Texture, width: number, height: number, x: number, y: number, z: number) {
    const ink = new THREE.MeshStandardMaterial({ map: texture, alphaTest: .4, roughness: .8 });
    graphics.push(ink);
    return new THREE.Mesh(new THREE.PlaneGeometry(width, height).translate(x, y, z), ink);
  }
  const fronts = layout.fronts.map((front, i) => {
    const [x, z, width, bearing, wall, shop, , sign] = front;
    const obj = new THREE.Group();
    obj.position.set(x,0,z);
    obj.rotation.y = (180-bearing)*rad;
    obj.name = sign ?? (shop === 'beausi' ? 'BEAUSI upper façade' : 'Shop façade');
    const start = shop === 'beausi' ? 3.53 : 3.28;
    const panel = new THREE.PlaneGeometry(width - .035, 4.66);
    applyBrickUV(panel, width, 4.66);
    panel.translate(0,start+2.33,.092);
    obj.add(new THREE.Mesh(panel, wall === 'lime' ? plaster : wall === 'brick' ? brickRed : brickStone));
    const match = layout.shops?.find(s => Math.hypot(s.x-x,s.z-z)<1.9 &&
      Math.cos((s.bearing-bearing)*rad)>.96);
    const hasShop = match !== undefined;
    obj.add(new THREE.Mesh(frontage(front, i%2 === 0, hasShop, match?.address), material));
    if (sign) {
      if (sign === 'Animaux Spéciaux' && !hasShop)
        obj.add(graphic(paintedFascia(), width - .05, .68, 0, 3.13, .30));
      if (hasShop) {
        group.add(obj);
        return obj;
      }
      const y = sign === 'Animaux Spéciaux' ? 2.62 : sign === 'Rheine' ? 1.55 : 2.99;
      obj.add(graphic(signTexture(sign), Math.min(width-.48,sign.length*.17), .32, 0, y, .32));
    }
    group.add(obj);
    return obj;
  });
  const { channel, lanterns, replacedLampPoles } = layout;
  const furniture = layout.furniture.map(([x, z, bearing, kind]) => {
    const mesh = new THREE.Mesh(streetFurniture(kind), material);
    mesh.name = kind === 'display' ? 'Postcard display' : 'Pavement café table';
    mesh.position.set(x, 0, z);
    mesh.rotation.y = (180-bearing)*rad;
    group.add(mesh);
    return mesh;
  });
  const fixed = new THREE.Group();
  group.add(fixed);
  receiveStreetSun(group);
  let revision = -1;
  function update(x: number, z: number, heightRevision: number, night: number) {
    group.visible = Math.hypot(x + 42, z + 91) < 125;
    if (!group.visible) return;
    lampGlass.emissiveIntensity = .12 + night * .92;
    if (heightRevision === revision) return;
    revision = heightRevision;
    for (const o of [...fronts, ...furniture]) o.position.y = floor(o.position.x,o.position.z);
    for (const o of [...fixed.children] as THREE.Mesh[]) o.geometry.dispose();
    fixed.clear();
    lights.length = 0;
    const paving = streetModel();
    // The existing fan-laid setts surround the narrow line of dressed channel slabs.
    for (let i = 1; i < channel.length; i++) {
      const [x,z] = channel[i-1], [ex,ez] = channel[i];
      const length = Math.hypot(ex-x,ez-z), steps = Math.ceil(length/.64);
      const angle = Math.atan2(ex-x,ez-z);
      for (let j=0; j<steps; j++) {
        const f=(j+.5)/steps, px=THREE.MathUtils.lerp(x,ex,f), pz=THREE.MathUtils.lerp(z,ez,f);
        const first = floor(px-Math.sin(angle)*.25,pz-Math.cos(angle)*.25);
        const end = floor(px+Math.sin(angle)*.25,pz+Math.cos(angle)*.25);
        const slab = new THREE.BoxGeometry(.23,.08,length/steps-.012)
          .rotateX(Math.atan2(first-end,.50)).rotateY(angle).translate(px,(first+end)*.5-.017,pz);
        paving.paint(slab, ['#857d6e','#989081','#8b8172','#a09683'][j%4]);
      }
    }
    fixed.add(new THREE.Mesh(paving.finish(),material));
    const lamps = streetModel();
    for (const [[ax,az],[bx,bz]] of lanterns) {
      const x = (ax+bx)/2, z = (az+bz)/2, y = floor(x,z) + 4.89;
      lamps.rod([ax,y+1.04,az],[x,y+.56,z],.013,iron);
      lamps.rod([x,y+.56,z],[bx,y+1.04,bz],.013,iron);
      lamps.rod([x,y+.62,z],[x,y+.18,z],.039,iron,10);
      lamps.disk(x,y+.13,z,.094,.28,.145,iron,14);
      lamps.disk(x,y+.049,z,.28,.264,.039,iron,14);
      const glass = new THREE.SphereGeometry(.222,16,10,0,Math.PI*2,Math.PI/2,Math.PI/2).scale(1,.70,1).translate(x,y+.026,z);
      fixed.add(new THREE.Mesh(glass,lampGlass));
      lights.push({x,y:y-.09,z});
    }
    fixed.add(new THREE.Mesh(lamps.finish(),material));
  }
  function dispose() {
    group.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    group.removeFromParent();
    for (const m of graphics) { m.map?.dispose(); m.dispose(); }
    for (const m of [material,brickRed,brickStone,plaster,lampGlass]) m.dispose();
    brick.dispose();
  }
  function replacesLamp(x: number, z: number) {
    return replacedLampPoles.some(([px, pz]) => Math.hypot(x-px,z-pz) < .04);
  }
  return { group, lights, replacesLamp, update, dispose };
}
