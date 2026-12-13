import * as THREE from 'three';
import type { MechelsestraatShop } from '../../../shared/mechelsestraatShops.ts';
import type { MechelsestraatLayout } from '../../../shared/mechelsestraat.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { streetModel } from './streetModel.ts';
import { buildMechelsestraatFacade } from './mechelsestraatFacades.ts';
import { addObservedWindowDisplay } from './mechelsestraatShopDisplays.ts';
import { buildMechelsestraatNeighbour } from './mechelsestraatNeighbours.ts';
import { merchandise } from './shopMerchandise.ts';

type ShopMaterials = ReturnType<typeof shopMaterials>;
const rad = Math.PI/180;
const backWalls: Partial<Record<MechelsestraatShop['display'], string>> = {
  jewellery: '#3e5951', fashion: '#b3a493', shoes: '#898580', optics: '#aeaba1',
  curios: '#544d41', books: '#967d5f', toys: '#949873', frames: '#b4a08c',
  textiles: '#9b8e7c', home: '#a48870', care: '#b7bda6', hardware: '#949b99',
  bakery: '#99734b', patisserie: '#8b6555', cheese: '#937b5c', deli: '#9b775d',
  fish: '#798b8c', wine: '#65544c', beer: '#766146', bistro: '#7d6a64', salon: '#aca194',
};

function shopMaterials() {
  return {
    joinery: new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.74 }),
    stock: new THREE.MeshStandardMaterial({
      vertexColors:true, roughness:.63, emissive:'#423623', emissiveIntensity:.42,
    }),
    glass: new THREE.MeshStandardMaterial({
      color:'#accad0', opacity:.105, transparent:true, depthWrite:false, roughness:.14, metalness:.43,
    }),
    light: new THREE.MeshBasicMaterial({ color:'#f8d59b' }),
  };
}

function shopSign(shop: MechelsestraatShop, width: number, height: number, onGlass: boolean, text = shop.name) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 140;
  const c = canvas.getContext('2d')!;
  if(!onGlass) {
    c.fillStyle = shop.fascia ?? shop.frame;
    c.fillRect(0,0,768,140);
    c.strokeStyle = shop.accent;
    c.lineWidth=2;
    c.strokeRect(13,13,742,114);
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = shop.style==='stone' || shop.style==='arch'
    ? '600 69px Georgia, serif' : '600 65px Arial, sans-serif';
  c.fillStyle = shop.accent;
  c.fillText(text,384,74,696);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  const material = new THREE.MeshStandardMaterial({
    map:texture, alphaTest:.40, roughness:.69, emissive:'#3a2c22', emissiveIntensity:.32,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width,height),material);
}

function buildMechelsestraatShop(shop: MechelsestraatShop, materials: ShopMaterials) {
  const frontage = buildMechelsestraatFacade(shop, materials) ?? buildMechelsestraatNeighbour(shop, materials);
  if (frontage) return frontage;
  const root = new THREE.Group();
  root.name = `Mechelsestraat ${shop.address} · ${shop.name}`;
  root.position.set(shop.x,0,shop.z);
  root.rotation.y=(180-shop.bearing)*rad;

  const frame=streetModel(), interior=streetModel(), bulbs=streetModel();
  const depth=shop.style==='modern' ? .69 : .77;
  const width=shop.width-.05, outerJamb=shop.style==='stone' ? .21 : .12;
  const sill=shop.style==='modern' ? .36 : shop.style==='arch' ? .48 : .56;
  const top=shop.style==='arch' ? 2.48 : 2.54;
  const slab=shop.style==='stone' ? '#a0988b' : '#6a6860';
  const cab=shop.caseWall??backWalls[shop.display]??'#a48c73';
  const jamb=shop.jamb??shop.frame;
  const doorWidth=Math.min(.99,width*.25);
  const insideWidth = width - 2 * outerJamb;
  const glazed = insideWidth - doorWidth;
  const glass: THREE.PlaneGeometry[] = [];
  let firstWindow: [number, number] | undefined;
  // Stack the plinth, jambs and fascia edge to edge. At an exposed shop end
  // each height has one visible side face, including at a grazing angle.
  const plinthTop = .215, fasciaBottom = 2.545, back = -.033;
  const jambHeight = fasciaBottom - plinthTop, jambY = (plinthTop + fasciaBottom) / 2;
  frame.box(0, jambY, .042, insideWidth, jambHeight, .15, shop.frame);
  frame.box(0, .110, (back + depth + .0225) / 2, width, .21, depth + .0225 - back, slab);
  frame.box(0, fasciaBottom + .225, (back + depth + .025) / 2, width, .45, depth + .025 - back, shop.fascia ?? shop.frame);
  for(const x of [-width/2+outerJamb/2,width/2-outerJamb/2]){
    frame.box(x, jambY, (back + depth) / 2, outerJamb, jambHeight, depth - back, jamb);
    if(shop.style==='stone') for(let i=0;i<6;i++) frame.box(x,.47+i*.37,depth+.005,outerJamb+.016,.021,.022,slab);
  }

  const doorSide=shop.door??'right';
  const doorX=doorSide==='center' ? 0 : (width/2-outerJamb-doorWidth/2)*(doorSide==='left'?-1:1);
  const left=-width/2+outerJamb, right=width/2-outerJamb;
  const leaf=doorX-doorWidth/2;
  for(const [a,b] of [[left,leaf],[leaf+doorWidth,right]]){
    const span=b-a;
    if(span<.22) continue;
    const count=Math.ceil(span/(shop.bayWidth??(shop.style==='modern'?2.50:2.05)));
    for(let i=0;i<count;i++){
      const w=span/count, x=a+(i+.5)*w;
      firstWindow ??= [x,w];
      interior.box(x,(sill+top)/2,.145,w,top-sill,.03,cab);
      interior.box(x,sill+.015,depth/2,w,.05,depth-.08,'#b39971');
      interior.box(x,top-.10,depth/2,w,.08,depth-.08,'#d7c09c');
      for(const side of [-.5,.5]){
        interior.box(x+side*(w-.03),(sill+top)/2,.34,.031,top-sill,.36,cab);
      }
      frame.box(x,sill-.153,depth/2,w,.29,depth,shop.frame);
      frame.box(x,sill+.012,depth+.015,w+.02,.074,.135,shop.display==='patisserie' ? shop.accent : slab);
      frame.box(x,top-.025,depth+.015,w+.02,.075,.105,shop.frame);
      if(shop.style==='timber') {
        frame.box(x,sill-.153,depth+.011,w-.24,.19,.026,jamb);
        frame.box(x,top-.10,depth+.041,w-.12,.018,.026,shop.accent);
      }
      if (!addObservedWindowDisplay(interior,shop.address,x,w-.10,sill+.034))
        merchandise(interior,shop.display,x,w-.10,sill+.034,i+Math.round(a*13)+100,shop.accent);
      for(const dx of [-.25,.25]) bulbs.disk(x+dx*w,top-.166,.46,.024,.038,.019,'#ebcca1',8);
      glass.push(new THREE.PlaneGeometry(w-.07,top-sill-.10).translate(x,(sill+top)/2,depth+.015));
      if(shop.style==='arch') {
        const arch=new THREE.TorusGeometry(w/2-.022,.061,7,24,Math.PI);
        frame.paint(arch.scale(1,.27,1).translate(x,top-.13,depth+.02),slab);
      }
    }
    // Adjacent panes share one mullion. Keep the two end posts inside the opening.
    const postWidth = .068;
    for (let i = 0; i <= count; i++) {
      const x = THREE.MathUtils.clamp(a + i * span / count, a + postWidth / 2, b - postWidth / 2);
      frame.box(x, (sill+top)/2, depth*.53, postWidth, top-sill, depth*.94, shop.frame);
    }
  }
  const doorZ=depth*.38;
  frame.box(doorX,.066,depth*.52,doorWidth,.045,depth*.85,slab);
  frame.box(doorX,1.29,doorZ,doorWidth-.12,2.39,.062,shop.frame);
  interior.box(doorX,1.64,doorZ+.038,doorWidth-.25,1.43,.017,'#706c59');
  for(const x of [doorX-doorWidth/2+.035,doorX+doorWidth/2-.035])
    frame.box(x,1.325,depth*.60,.085,2.43,depth*.72,shop.frame);
  frame.box(doorX+.27*doorWidth,1.06,doorZ+.09,.035,.219,.055,'#b9a17c');
  frame.box(doorX,1.30,doorZ+.050,doorWidth-.13,.051,.041,shop.frame);
  const canopy = shop.style==='awning';
  if(canopy){
    frame.paint(new THREE.BoxGeometry(width-.10,.068,.92).rotateX(.27).translate(0,2.87,depth+.39),shop.frame);
    frame.box(0,2.704,depth+.85,width-.10,.222,.04,shop.frame);
    frame.box(0,2.573,depth+.858,width-.10,.034,.052,shop.accent);
  } else {
    frame.box(0,3.006,depth*.57,width+.035,.112,depth*.93,slab);
    frame.box(0,2.527,depth*.56,width,.046,depth*.92,shop.accent);
  }
  const onGlass=shop.sign==='glass';
  const blade=shop.sign==='blade';
  const [windowX,windowWidth]=firstWindow??[0,glazed];
  const signWidth = onGlass ? windowWidth*.90 : blade ? .67 : Math.min(width-.19,shop.name.length*.132+1.15);
  const face=shopSign(shop,signWidth,blade?.27:.235,onGlass);
  if(blade) {
    frame.rod([-width*.37,2.94,depth*.78],[-width*.37,2.94,depth+.79],.024,shop.frame);
    frame.box(-width*.37,2.72,depth+.48,.09,.39,.69,shop.frame);
    face.rotation.y=Math.PI/2;
    face.position.set(-width*.37+.05,2.72,depth+.48);
    const back=face.clone();
    back.rotation.y=-Math.PI/2;
    back.position.x-=.10;
    root.add(back);
  } else {
    face.position.set(onGlass?windowX:0,onGlass?1.69:canopy?2.707:2.79,depth+(canopy&&!onGlass?.88:.035));
  }
  if(shop.address) {
    const number = shopSign({ ...shop, frame:'#dfd9c7', fascia:'#dfd9c7', accent:'#292b29' },
      shop.address.length>3?.218:.140, .084, false, shop.address);
    number.position.set(doorX+.52*doorWidth,1.42,depth+.026);
    root.add(number);
  }
  root.add(face,new THREE.Mesh(frame.finish(),materials.joinery),new THREE.Mesh(interior.finish(),materials.stock),
    new THREE.Mesh(bulbs.finish(),materials.light));
  for(const pane of glass) root.add(new THREE.Mesh(pane,materials.glass));
  return root;
}

export function addMechelsestraatShops(
  scene: THREE.Scene, floor: (x: number,z: number) => number, layout?: MechelsestraatLayout,
) {
  const layouts = layout?.shops ?? [];
  const group = new THREE.Group();
  group.name = 'Mechelsestraat shop windows';
  if(layouts.length) scene.add(group);
  const materials = shopMaterials();
  const models = new Map<MechelsestraatShop, THREE.Group>();
  const windowRadius = 74;
  let lastX = Infinity, lastZ = Infinity, revision = -1;
  function disposeShop(model: THREE.Group) {
    const geometry = new Set<THREE.BufferGeometry>();
    const signs = new Set<THREE.MeshStandardMaterial>();
    model.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      geometry.add(o.geometry);
      if (o.material.map) signs.add(o.material);
    });
    model.removeFromParent();
    for (const g of geometry) g.dispose();
    for (const m of signs) { m.map?.dispose(); m.dispose(); }
  }
  function update(x: number,z: number,heightRevision: number) {
    if (revision===heightRevision && Math.hypot(x-lastX,z-lastZ)<6) return;
    revision=heightRevision;
    lastX=x;
    lastZ=z;
    for (const [shop, model] of models) {
      if (Math.hypot(shop.x-x,shop.z-z)<windowRadius+20) continue;
      disposeShop(model);
      models.delete(shop);
    }
    for (const shop of layouts) {
      if (Math.hypot(shop.x-x,shop.z-z)>windowRadius) continue;
      let model=models.get(shop);
      if (!model) {
        model=buildMechelsestraatShop(shop,materials);
        group.add(model);
        receiveStreetSun(model);
        models.set(shop,model);
      }
      model.position.y=floor(shop.x,shop.z);
    }
  }
  function dispose() {
    for(const model of models.values()) disposeShop(model);
    for(const material of Object.values(materials)) material.dispose();
    group.removeFromParent();
  }
  return { group, update, dispose };
}
