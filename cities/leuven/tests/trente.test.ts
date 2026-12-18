import { latticeRoom, trenteArrival, trentePlan, trenteSteps } from '../../../shared/trente.ts';
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, trente } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(trente, u, d);

it('indexes both walls of number 48 but loads a single Trente display', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const site = shops.filter(([, , , x, z]) => x === trente.x && z === trente.z);
    expect(site).toHaveLength(1);
    expect(site[0].slice(0, 3)).toEqual(['Trente', 'Kapucijnenvoer', 'restaurant']);
    expect(shops.some(([name]) => name === 'Botaniq')).toBe(false);
    expect(hasDisplay(-701.54, 345.72)).toBe(true);
    expect(hasDisplay(-695.25, 342.29)).toBe(true);
    expect(hasDisplay(-701.54, 348.1)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('matches the 8.10 m end wall, leaves it doorless and puts the entrance around the corner', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + trente.file + '.glb')).buffer, '',
  );
  checkBlender(scene, {
    metres: [9.85, 7.75, 20.97],
    tolerance: 0.02,
    parts: {
      Trente_Lime: 1, Trente_Base: 1, Trente_Door: 1, Trente_Glass: 1,
      Trente_Frame: 1, Trente_Letters: 1, Trente_Metal: 1, Trente_Room: 1, Trente_Led: 1, Trente_ShopGlass: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse(o => { if (o instanceof Mesh) o.material = material; });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Trente_' + name)!);
  const front = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0]?.object.name;
  const lane = (d: number, y: number) =>
    new Raycaster(new Vector3(-8, y, d), new Vector3(1, 0, 0)).intersectObject(scene)[0]?.object.name;
  expect(at(trente.left, 0.0295).x).toBeCloseTo(-695.75, 2);
  expect(at(trente.right, 0.0072).z).toBeCloseTo(338.25, 2);
  expect(bounds('Lime').max.y + 22.653).toBeCloseTo(29.4375, 2);
  expect(bounds('Metal').min.x).toBeLessThan(trente.left - 0.5);
  expect(bounds('Letters').max.z).toBeLessThan(0);
  for (const y of [1.71, 5.18]) {
    expect(front(-1.25, y)).toBe('Trente_Lime');
    for (const x of [1, 2, 3]) expect(front(x, y)).toBe('Trente_Glass');
    expect(lane(-7.45, y)).toBe('Trente_Frame');
  }
  expect(lane(-trente.door, 1.68)).toBe('Trente_Room');
  expect(lane(-trente.door, 5.18)).toBe('Trente_Glass');
  expect(lane(-trente.door - 0.975, 1.86)).toBe('Trente_Letters');
});

it('keeps both pavements and the path to the four steps open', () => {
  const nav = playableGrid();
  for (let d = 1.55; d <= 3; d += 0.1) {
    expect(clearPath(nav, at(-7, d), at(6, d))).toBe(true);
    expect(clearPath(nav, at(trente.left - d, 2.4), at(trente.left - d, -11))).toBe(true);
  }
  for (let d = -4.54; d <= -3.64; d += 0.1) {
    expect(clearPath(nav, at(-10, d), at(-5.65, d))).toBe(true);
  }
});

it('climbs four steps and turns left at the counter to reach the garden window', () => {
  const nav = playableGrid();
  const { entry, approach, point, walk } = latticeRoom;
  const path = [entry, point(0,-2.565), point(-3.04,-2.565), point(-3.04,-4.43), point(-12.72,-4.43)];
  const p={...approach};
  for (const q of [...path,...path.slice(0,-1).reverse(),approach]) {
    walk(nav,p,q.x-p.x,q.z-p.z);
    expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeLessThan(.001);
    if(q!==approach)expect(trenteArrival(q)).toBe(q);
  }
  expect(trenteSteps.count*trenteSteps.rise).toBeCloseTo(latticeRoom.y);
  for(const [x,z] of [[0,trentePlan.counter],[trentePlan.glass,-4.1],[trentePlan.screen,-2.42],...trentePlan.tables]){
    expect(latticeRoom.access(x,z)).toBe(false);
    expect(trenteArrival(point(x,z))).toBeUndefined();
  }
});

it('leaves real gaps in the ash lattice and clear sightlines up the aisle',async()=>{
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir+'Trente.glb')).buffer,'');
  const material=new MeshBasicMaterial({side:DoubleSide});
  scene.traverse(m=>{if(m instanceof Mesh)m.material=material;});
  const axis=trente.sideYaw-trente.yaw;
  const origin=new Vector3(trente.left,trentePlan.floor,.0295);
  const rotate=(v:Vector3)=>v.applyAxisAngle(new Vector3(0,1,0),axis);
  const ray=(x:number,y:number,z:number,dx:number,dz:number)=>{
    const start=rotate(new Vector3(x-trente.door,y,z)).add(origin);
    return new Raycaster(start,rotate(new Vector3(dx,0,dz))).intersectObject(scene)[0].distance;
  };
  for(const y of [.26,.61,1.64]){
    for (const side of [-.26,0,.26]) {
      expect(ray(side,y,1.66,0,-1)).toBeGreaterThan(4.65);
      expect(ray(-3.04,y,-4.43+side,-1,0)).toBeGreaterThan(10);
    }
  }
  const hits=Array.from({length:60},(_,i)=>ray(-9.056,1.268,-2.811+.01*i,1,0));
  expect(hits.some(n=>n<.55)).toBe(true);
  expect(hits.some(n=>n>1.8)).toBe(true);
});
