import { turnTrace } from './turnTrace.ts';
import { westBridgeTile } from '../../../shared/rennes.ts';
import { removeSpiralTile } from '../../../shared/stationSpiral.ts';
import { centreRoofs } from '../../../shared/korbeekHomes.ts';
import { dykeTrees } from '../../../shared/parkabdij.ts';
import { pondGround } from './parkabdij.ts';
import { sluisGround } from './sluispark.ts';
import { sluisTile, sluisTrees } from '../../../shared/sluispark.ts';
import { engelsTile } from '../../../shared/engelsPlein.ts';
import { removeGardenSpans } from '../../../shared/vaartkomSpans.ts';
import { ladeuzeRoof } from '../../../shared/ladeuzeRoof.ts';
import { alaboneurRoof } from '../../../shared/alaboneur.ts';
import { hooverTrees } from '../../../shared/hooverplein.ts';
import { hooverGround } from './hooverplein.ts';
import { schoolTrees, clearKiosk } from '../../../shared/hogeschoolplein.ts';
import { hogeschoolRoofs } from '../../../shared/hogeschoolRoofs.ts';
import { schoolGround } from './hogeschoolplein.ts';
import { jacobGround } from './jacobsplein.ts';
import { jacobShell } from '../../../shared/jacobsplein.ts';
import { streetBlocks } from './streetBlocks.ts';
import { bruulGround } from './bruul.ts';
import { brusselsestraatTile, hertogenTile } from '../../../shared/brusselsestraat.ts';
import { diestRoofs } from '../../../shared/diestRow.ts';
import { crownRoofs } from '../../../shared/philipsBend.ts';
import { esplanadeRoofs } from '../../../shared/esplanade.ts';
import { westEndRoofs } from '../../../shared/hoegaard.ts';
import { philipsRoofs } from '../../../shared/philipsHomes.ts';
import { shopRoofs } from '../../../shared/oudebaanShops.ts';
import { wilseleTile } from '../../../shared/wilsele.ts';
import { approachTile } from '../../../shared/bridgeApproaches.ts';
import { neighbourhoodRoofs } from '../../../shared/neighbourhoodRoofs.ts';
import { oudebaanRoofs } from '../../../shared/oudebaanFronts.ts';
import { junctionGround } from './bierbeekstraat.ts';
import { gardenTrees } from '../../../shared/oudebaan.ts';
import { gardenGround, gardenMaterial, gardenModels } from './oudebaan.ts';
import { chapelShell } from '../../../shared/kapel.ts';
import { trailTrees } from '../../../shared/finse.ts';
import { indoorShell, indoorTrees } from '../../../shared/indoor.ts';
import { hartShell } from '../../../shared/heiligHart.ts';
import { lowerMatShell } from '../../../shared/arenaField.ts';
import { standShell } from '../../../shared/arenaStand.ts';
import * as THREE from 'three';
import { clearParkTrees, parkTree } from '../../../shared/stadspark.ts';
import { shiftDelvauxTree } from '../../../shared/fittedFronts.ts';
import { shiftDiestTrees } from '../../../shared/diestWest.ts';
import { squareTrees } from '../../../shared/beckerRemy.ts';
import { parkTrees } from '../../../shared/arenberg.ts';
import { campusShell, campusBridgeTile } from '../../../shared/sportcampus.ts';
import { sportkotTrees } from '../../../shared/sportkot.ts';
import { vaartstraatTile } from '../../../shared/vaartstraatBridge.ts';
import { cycleBridgeRise } from '../../../shared/railBridges.ts';
import { TrafficTile } from './trafficRoads.ts';
import { U } from './env.ts';
import { groundMaterial } from './ground.ts';
import { buildingMaterial, depthMaterial, farDepthMaterial } from './buildings.ts';
import { waterMaterial, shore } from './water.ts';
import { streetBankIndices, streetWaterPatches } from './streetWater.ts';
import { decodeHeight, type Sections } from './codec.ts';
import { StreetTrees, lampMaterial, treeDepth, treeGeometry, treeMaterial, treeUniforms } from './trees.ts';
import { deckTerrain, type DeckTerrain, type StreetDecks } from './bridgeDecks.ts';
import { sampleStreetTerrain } from '../../../shared/streetGround.ts';

export interface CityMeta {
  city?: string;
  pedestrianGrades?: boolean;
  lat0: number; lon0: number; tile: number; cell: number; gx0: number; gn0: number; gw: number; gh: number; built: string; v?: string;
  tiles: Record<'g' | 'f' | 'b' | 'm' | 'l' | 't', [number, number][]>; hoods: { n: string; x: number; y: number; a: number; r: [number, number][] }[]; styles: string[];
}
type Decoded = { timing?: { origin: number; request: number; decode: number; done: number }; head: any; s: Sections; bytes: number };
interface Tile { queued?: number; traffic?: TrafficTile; trees?: Int16Array; waterPatches?: Float32Array; bank?: THREE.Mesh; key: string; kind: string; tx: number; ty: number; cx: number; cz: number; state: 0 | 1 | 2 | 3; objs: THREE.Object3D[]; used: number; info?: Int16Array; names?: string[]; bytes: number; wantT: number; fails: number }

/** normalized int16 -> metres */
const SC = 32767 / 16;
/** Free the CPU copy once the GPU has it; a lost context reloads the page. */
function once<T extends THREE.BufferAttribute>(a: T): T { a.onUpload(function (this: any) { this.array = null; } as any); return a; }
function geom(p: Int16Array, a: Uint8Array, i: Uint16Array | Uint32Array, r: number, surface?: Uint8Array): THREE.BufferGeometry {
  // normalized formats only: SSCALED/USCALED have no native D3D/Metal equivalent and get converted on the CPU
  const g = new THREE.BufferGeometry();
  if (surface) g.setAttribute('wearingCourse', once(new THREE.BufferAttribute(surface, 1, true)));
  g.setAttribute('pos4', once(new THREE.BufferAttribute(p, 4, true)));
  g.setAttribute('attr', once(new THREE.BufferAttribute(a, 4, true))); g.setIndex(once(new THREE.BufferAttribute(i, 1)));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 40 / SC, 0), r / SC);
  return g;
}

function draped({ qp, qa, qi, qsurface, qBounds }: Sections, radius: number) {
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('pos4', once(new THREE.BufferAttribute(qp, 4)));
  mesh.setAttribute('attr', once(new THREE.BufferAttribute(qa, 4, true)));
  if (qsurface) mesh.setAttribute('wearingCourse', once(new THREE.BufferAttribute(qsurface, 1, true)));
  mesh.setIndex(once(new THREE.BufferAttribute(qi, 1)));
  if (qBounds) mesh.boundingBox = new THREE.Box3(new THREE.Vector3().fromArray(qBounds), new THREE.Vector3().fromArray(qBounds, 3));
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 40 / SC, 0), radius / SC);
  return mesh;
}

// The market has rounded crowns on both terrace rows. The Bond's trees
// are trained into narrower columns from the theatre towards the station.
function leuvenStreetTreeProfile(x: number, z: number) {
  if (z > 130 && z < 250 && x + .47 * z > 1 && x + .47 * z < 31) return 1;
  if (x > 253 && x < 992 && Math.abs(z - (112 - .264 * x)) < 14) return 2;
  return parkTree(x, z);
}

function paintedTiles(tx: number, ty: number) {
  if (tx === 1 && ty === -2) return [{ name: 'Norbertijnerweg · vijvers', build: pondGround }];
  if (tx === 0 && ty === -1) return [
    { name: 'Hogeschoolplein · lawn', build: schoolGround },
    { name: 'Herbert Hooverplein · klinkers', build: hooverGround },
  ];
  if (tx === -1 && ty === 0) return [
    { name: 'De Bruul · gravel', build: bruulGround },
    { name: 'Sluispark · paden', build: sluisGround },
  ];
  if (tx === -1 && ty === -1) return [{ name: 'Sint-Jacobsplein · parking', build: jacobGround }];
  if (tx === 4 && (ty === -2 || ty === -3)) return [{ name: 'Bierbeekstraat', build: junctionGround }];
  return [];
}

/** Streams and level-of-details the baked city. */
export class City {
  group = new THREE.Group();
  heightData!: Float32Array; meta!: CityMeta; version = '';
  private have: Record<string, Set<string>> = {};
  private tiles = new Map<string, Tile>();
  private queue: Tile[] = []; private inflight = 0; private ready: (() => void)[] = [];
  private mats = { base: groundMaterial('base'), overlay: groundMaterial('overlay'), structure: groundMaterial('structure'), grade: groundMaterial('grade'), far: groundMaterial('far'), farov: groundMaterial('faroverlay'), bld: buildingMaterial(false), bldFar: buildingMaterial(true), water: waterMaterial('inland'), waterFar: waterMaterial('far'), sea: waterMaterial('sea') };
  private streetTrees?: StreetTrees;
  private treeGeo = [treeGeometry(1), treeGeometry(0)];
  quality = 1; showTrees = true; frame = 0; /** counts tiles built, so dependants know the city changed */ built = 0; sea!: THREE.Mesh; loadedOnce = false; pending = 0;
  casters: THREE.Object3D[] = []; /** street lamps, for the water to reflect */ lights: THREE.Object3D[] = [];
  /** bytes of decoded tiles kept on the GPU */
  budget = 260e6;

  private workers: Worker[] = []; private jobs = new Map<number, { ok: (d: Decoded) => void; no: (e: unknown) => void }>(); private jid = 0;
  private decode(url: string, options: { streetOverlay?: boolean; roofs?: 'render' | 'collision'; blockTileSize?: number; decks?: DeckTerrain } = {}): Promise<Decoded> {
    if (!this.workers.length) for (let i = 0; i < Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)); i++) { const w = new Worker(new URL('./tile.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = (e) => { const j = this.jobs.get(e.data.id); this.jobs.delete(e.data.id); if (e.data.error) j?.no(e.data.error); else j?.ok(e.data); }; this.workers.push(w); }
    return new Promise((ok, no) => {
      const id = ++this.jid;
      this.jobs.set(id, { ok, no });
      const transfer = options.decks ? [options.decks.heights.buffer] : [];
      this.workers[id % this.workers.length].postMessage({ id, trace: !!turnTrace, url: new URL(url, location.href).href, ...options }, transfer);
    });
  }
  // Fitting is per map release, not per walk. A cancelled walk can leave
  // its request running for the next arrival without changing that walk.
  private fittedDecks?: Promise<StreetDecks | undefined>;
  streetDecks() {
    if (!this.fittedDecks) {
      const decks = deckTerrain(this.meta, this.heightData);
      this.fittedDecks = this.decode('/city/bridge-decks.bin?v=' + encodeURIComponent(this.version), { decks })
        .then(({ s }) => ({ road: s.road, ring: s.ring }))
        .catch(() => {
          this.fittedDecks = undefined;
          return undefined;
        });
    }
    return this.fittedDecks;
  }
  // Packed ground geometry uses pos4 and attr. None of the four
  // programs needs position, normals or a tile to start linking.
  streetGround() {
    const { base, overlay, structure, water } = this.mats;
    return [base, overlay, structure, water];
  }
  // These shaders can arrive several frames after the local pavement.
  // Read once after update, when the street trees have been created.
  streetMaterials() {
    const materials: [THREE.Material, THREE.BufferGeometry?][] = [];
    const images: THREE.IUniform<THREE.Texture | null>[] = [];
    if (this.have.f?.size) materials.push([this.mats.farov]);
    if (this.have.b?.size || this.have.m?.size) materials.push([this.mats.bld]);
    const trees = this.streetTrees?.mesh;
    if (trees && this.showTrees && this.have.t?.size) {
      // Packed roads have no position or normal attribute. Their
      // programs differ from both kinds of tree, even without drawing.
      const distant = this.treeGeo[1];
      materials.push([treeMaterial, distant], [treeDepth, distant],
        [trees.material, trees.geometry], [trees.userData.depth, trees.geometry]);
      const { leafAtlas, barkScan, barkNormals } = trees.material.uniforms;
      images.push(leafAtlas, barkScan, barkNormals);
    }
    return { materials, images };
  }
  groundLoaded(x: number, z: number) {
    return this.tiles.get(`g${Math.floor(x / 1000)}_${Math.floor(-z / 1000)}`)?.state === 2;
  }
  /** Decode the landing tile while the street and navigation grid load. */
  prepareGround(x: number, z: number) {
    this.want(this.get('g', Math.floor(x / 1000), Math.floor(-z / 1000)), 0);
    this.pump();
    void this.streetDecks();
  }
  /** Read the rendered surface triangles on demand after the render buffers have uploaded. */
  async loadSurfaceTile(kind: 'b' | 'm' | 'g', tx: number, ty: number): Promise<Sections | undefined> {
    const key = `${tx}_${ty}`;
    if (!this.have[kind]?.has(key)) return;
    const { s } = await this.decode(`/city/${kind}/${key}.bin?v=${this.version}`, { roofs: kind === 'b' && this.meta.city === 'leuven' ? 'collision' : undefined });
    // At street scale the overlay and base share the same surface.
    if (kind === 'g' && this.meta.city === 'leuven') delete s.op;
    return s;
  }
  async init(onProgress: (s: string) => void) {
    this.meta = await (await fetch('/city/meta.json', { cache: 'no-cache' })).json(); this.version = this.meta.v ?? this.meta.built;
    for (const [k, v] of Object.entries(this.meta.tiles)) this.have[k] = new Set(v.map(([x, y]) => `${x}_${y}`));
    onProgress('terrain');
    const m = this.meta, h = decodeHeight(await (await fetch('/city/height.bin?v=' + this.version)).arrayBuffer(), m.gw, m.gh);
    this.heightData = new Float32Array(h.length); const tex = new Uint16Array(m.gw * m.gh);
    for (let r = 0; r < m.gh; r++) for (let c = 0; c < m.gw; c++) { const v = h[r * m.gw + c] / 16; this.heightData[r * m.gw + c] = v; tex[(m.gh - 1 - r) * m.gw + c] = THREE.DataUtils.toHalfFloat(v); }
    const t = new THREE.DataTexture(tex, m.gw, m.gh, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    U.uHeight.value = t; const z0 = -(m.gn0 + (m.gh - 1) * m.cell); U.uHeightBox.value.set(m.gx0 - m.cell / 2, z0 - m.cell / 2, m.gw * m.cell, m.gh * m.cell);
    try {
      const b = await (await fetch('/city/shore.bin?v=' + this.version)).arrayBuffer(), dv = new Float32Array(b, 0, 6), [x, z, w, hh, nw, nh] = dv; this.shoreData = new Uint8Array(b, 24); this.shoreBox = [x, z, w, hh, nw, nh];
      const st = new THREE.DataTexture(new Uint8Array(b, 24), nw, nh, THREE.RedFormat); st.minFilter = st.magFilter = THREE.LinearFilter; st.wrapS = st.wrapT = THREE.ClampToEdgeWrapping; st.needsUpdate = true;
      shore.uShore.value = st; shore.uShoreBox.value.set(x, z, w, hh);
    } catch { /* sea still renders, without depth tint */ }
    const sg = new THREE.PlaneGeometry(260000, 260000, 1, 1); sg.rotateX(-Math.PI / 2); { const a = sg.getAttribute('position'), q = new Float32Array(a.count * 4); for (let i = 0; i < a.count; i++) q.set([a.getX(i), a.getY(i), a.getZ(i), 0], i * 4); sg.setAttribute('pos4', new THREE.BufferAttribute(q, 4)); }
    this.sea = new THREE.Mesh(sg, this.mats.sea); this.sea.frustumCulled = false; this.sea.renderOrder = 9; /* after the land, so hidden water costs nothing */ this.group.add(this.sea);
  }
  height(x: number, z: number): number {
    return sampleStreetTerrain(this.meta, this.heightData, x, z);
  }
  private *nearbyStreetTiles(x: number, z: number, radius: number) {
    const x0 = Math.floor((x - radius) / 1000), x1 = Math.floor((x + radius) / 1000);
    const z0 = Math.floor((-z - radius) / 1000), z1 = Math.floor((-z + radius) / 1000);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const tile = this.tiles.get(`g${i}_${j}`);
      if (tile?.state === 2) yield tile;
    }
  }
  trafficAt(x: number, z: number) {
    return this.tiles.get(`g${Math.floor(x / 1000)}_${Math.floor(-z / 1000)}`)?.traffic;
  }
  *nearbyTraffic(x: number, z: number, radius: number) {
    for (const t of this.nearbyStreetTiles(x, z, radius)) if (t.traffic) yield t.traffic;
  }
  *nearbyStreetWater(x: number, z: number) {
    for (const tile of this.nearbyStreetTiles(x, z, 55)) if (tile.waterPatches) yield tile.waterPatches;
  }
  *nearbyStreetBanks(x: number, z: number) {
    for (const tile of this.nearbyStreetTiles(x, z, 130)) if (tile.bank) yield tile.bank;
  }
  waterInView = true; private shoreData: Uint8Array | null = null; private shoreBox = [0, 0, 1, 1, 1, 1]; private ray = new THREE.Raycaster();
  /** Is open sea on screen? Tested at a few points against the shore raster. */
  private seaInView(cam: THREE.PerspectiveCamera) {
    const d = this.shoreData; if (!d) return true; const [x0, z0, w, h, nw, nh] = this.shoreBox, v = new THREE.Vector2(), p = new THREE.Vector3();
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { this.ray.setFromCamera(v.set((i + 0.5) / 3 - 1, (j + 0.5) / 2 - 1), cam); const r = this.ray.ray; if (r.direction.y > -0.02) continue; p.copy(r.origin).addScaledVector(r.direction, -r.origin.y / r.direction.y); const u = Math.floor(((p.x - x0) / w) * nw), q = Math.floor(((p.z - z0) / h) * nh); if (u < 0 || q < 0 || u >= nw || q >= nh || d[q * nw + u] > 0) return true; }
    return false;
  }
  /** Scene objects for a loaded tile, hidden until chosen. */
  private build(t: Tile, d: Decoded) {
    const { head, s } = d; t.bytes = d.bytes;
    const add = (o: THREE.Mesh, order: number, cast = false) => {
      o.position.set(t.cx, 0, t.cz); o.scale.setScalar(SC); o.renderOrder = order; o.matrixAutoUpdate = false; o.updateMatrix(); o.visible = false; if (cast) { o.userData.cast = true; o.userData.depth = depthMaterial; }
      this.group.add(o); t.objs.push(o); o.updateMatrixWorld(true);
    };
    // The map draws the whole tile in one call. The street camera can cull most
    // of the tile using smaller bounds; both views share all GPU buffers.
    const split = (mesh: THREE.Mesh, bounds?: Int32Array) => {
      if (!bounds) return;
      const group = new THREE.Group();
      group.visible = false;
      for (let i = 0; i < bounds.length; i += 8) {
        if (!bounds[i + 1]) continue;
        const g = new THREE.BufferGeometry();
        g.attributes = mesh.geometry.attributes;
        g.setIndex(mesh.geometry.index);
        g.setDrawRange(bounds[i], bounds[i + 1]);
        const min = new THREE.Vector3(bounds[i+2], bounds[i+3], bounds[i+4]).divideScalar(32767);
        const max = new THREE.Vector3(bounds[i+5], bounds[i+6], bounds[i+7]).divideScalar(32767);
        g.boundingSphere = new THREE.Box3(min, max).getBoundingSphere(new THREE.Sphere());
        const part = new THREE.Mesh(g, mesh.material);
        part.onBeforeRender = mesh.onBeforeRender;
        part.renderOrder = mesh.renderOrder;
        part.userData.depth = mesh.userData.depth;
        part.matrixAutoUpdate = false;
        group.add(part);
      }
      mesh.add(group);
      mesh.userData.blocks = group;
      group.updateWorldMatrix(true, true);
    };
    const masked = (o: THREE.Mesh, which: 'gmask' | 'bmask') => { o.onBeforeRender = (_r, _s, _c, _g, mat: any) => { if (!mat.uniforms?.uMaskLo) return; mat.uniforms.uMaskLo.value = (t as any)[which] ?? 0; mat.uniformsNeedUpdate = true; }; };
    const R = t.kind === 'f' || t.kind === 'l' ? 2900 : 740;
    if (this.meta.city === 'leuven' && t.ty === 0 && ((t.kind === 'l' && t.tx === 0) || (t.kind === 'm' && t.tx === 2))) {
      standShell(s, t.cx, t.cz);
      if (t.kind === 'm') lowerMatShell(s);
    }
    if (this.meta.city === 'leuven' && t.tx === 0 && ((t.kind === 'l' && t.ty === -1) || (t.kind === 'm' && t.ty === -3))) {
      hartShell(s, t.cx, t.cz);
    }
    if (this.meta.city === 'leuven' && t.tx === -1 && ((t.kind === 'l' && t.ty === -1) || (t.kind === 'm' && t.ty === -2))) {
      if (t.kind === 'm') chapelShell(s, t.cx, t.cz);
      indoorShell(s, t.cx, t.cz);
      campusShell(s, t.cx, t.cz);
    }
    if (this.meta.city === 'leuven' && t.kind === 'm' && t.tx === 0 && t.ty === -1) {
      clearKiosk(s);
      ladeuzeRoof(s);
      alaboneurRoof(s);
      hogeschoolRoofs(s);
      if (s.Blocks) s.Blocks = streetBlocks(s.p, s.i, 1000);
    }
    if (this.meta.city === 'leuven' && t.ty === 0 && (t.kind === 'm' || t.kind === 'l')) {
      // Replacing faces after the worker sorted them invalidates its block ranges.
      const original = s.i;
      if (t.tx === -1) jacobShell(s, t.cx, t.cz);
      if (t.tx === 0 && t.kind === 'm') diestRoofs(s);
      if (original !== s.i && s.Blocks) s.Blocks = streetBlocks(s.p, s.i, t.kind === 'l' ? 4000 : 1000);
    }
    if (this.meta.city === 'leuven' && t.kind === 'm' && t.tx === 1 && t.ty === -2) { westEndRoofs(s); esplanadeRoofs(s,1500); }
    if (this.meta.city === 'leuven' && t.kind === 'm' && t.tx === 2 && t.ty === -2) { shopRoofs(s, t.cx, t.cz); philipsRoofs(s); esplanadeRoofs(s,2500); crownRoofs(s); }
    if (this.meta.city === 'leuven' && t.kind === 'm' && (t.tx === 3 || t.tx === 4)) {
      if (t.tx === 4 && (t.ty === -2 || t.ty === -3)) centreRoofs(s, t.cz);
      if (t.ty === -3) oudebaanRoofs(s, t.cx);
      if (t.tx === 3 && t.ty === -3) shopRoofs(s, t.cx, t.cz);
      if (t.ty === -2 || t.ty === -3) neighbourhoodRoofs(s, t.cx, t.cz);
    }
    if (t.kind === 'g') {
      if (this.meta.city === 'leuven' && t.cx === -500 && t.cz === 1500) campusBridgeTile(s);
      if (this.meta.city === 'leuven' && t.tx === 0 && t.ty === 0) {
        vaartstraatTile(s);
        removeGardenSpans(s);
      }
      if (this.meta.city === 'leuven' && t.tx === -1 && t.ty === -1) brusselsestraatTile(s);
      if (this.meta.city === 'leuven' && s.sp && t.cx === 1500 && Math.abs(t.cz) === 500) {
        if (t.cz === -500 && s.si) s.si = removeSpiralTile(s);
        for (let i = 0; i < s.sp.length; i += 4) {
          const x = t.cx + s.sp[i] / 16, z = t.cz + s.sp[i + 2] / 16;
          s.sp[i + 1] += 16 * cycleBridgeRise(x, z);
        }
      }
      if (this.meta.city === 'leuven' && s.sp) {
        const original = t.tx === 0 && t.ty === 0 ? engelsTile(s) : undefined;
        approachTile(s, t.cx, t.cz, (x, z) => this.height(x, z), original);
        if (t.tx === -2 && t.ty === 0) westBridgeTile(s, (x, z) => this.height(x, z));
        if (t.tx === -1 && t.ty === 0) { sluisTile(s); hertogenTile(s); }
        if (t.tx === 1 && t.ty === 3) wilseleTile(s);
      }
      if (s.op || s.sp) t.traffic = new TrafficTile(t.cx, t.cz, s);
      if (s.bp) {
        const bank = this.meta.city === 'leuven' && s.wp ? streetBankIndices(s.bp, s.ba, s.bi, s.wp) : null;
        const geometry = geom(s.bp, s.ba, s.bi, R);
        const ground = new THREE.Mesh(geometry, this.mats.base);
        add(ground, 0); split(ground, s.bBlocks);
        if (bank?.length) {
          const mirror = new THREE.BufferGeometry();
          mirror.setAttribute('pos4', geometry.getAttribute('pos4'));
          mirror.setAttribute('attr', geometry.getAttribute('attr'));
          mirror.setIndex(once(new THREE.BufferAttribute(bank, 1)));
          mirror.boundingSphere = geometry.boundingSphere;
          t.bank = new THREE.Mesh(mirror, this.mats.base);
          t.bank.matrixAutoUpdate = t.bank.matrixWorldAutoUpdate = false;
          t.bank.matrixWorld.copy(ground.matrixWorld);
          t.bank.visible = false;
        }
      }
      if (s.wp) {
        add(new THREE.Mesh(geom(s.wp, s.wa, s.wi, R), this.mats.water), 4);
        (t as any).wet = Math.abs(this.height(t.cx, t.cz) - 2) < 6;
        if (this.meta.city === 'leuven') t.waterPatches = streetWaterPatches(s.wp, t.cx, t.cz);
      }
      if (s.op) {
        if (s.qp) {
          const overlay = new THREE.Mesh(draped(s, R), this.mats.overlay);
          add(overlay, 1);
        } else {
          const overlay = new THREE.Mesh(geom(s.op, s.oa, s.oi, R, s.osurface), this.mats.overlay);
          add(overlay, 1);
        }
      }
      if (this.meta.city === 'leuven') for (const area of paintedTiles(t.tx, t.ty)) {
        const surface = area.build(s, t.cx, t.cz);
        if (surface) {
          const road = new THREE.Mesh(draped(surface, R), this.mats.overlay);
          road.name = area.name;
          add(road, 3);
          t.bytes += surface.qp.byteLength + surface.qa.byteLength + surface.qi.byteLength;
        }
      }
      const eastGardens = (t.ty === -3 || t.ty === -2) && (t.tx === 3 || t.tx === 4);
      const philipslaan = (t.tx === 1 || t.tx === 2) && t.ty === -2;
      if (this.meta.city === 'leuven' && (eastGardens || philipslaan)) {
        const surface = gardenGround(s, t.cx, t.cz);
        if (surface) {
          const lawns = new THREE.Mesh(draped(surface, R), this.mats.overlay);
          lawns.name = t.tx === 1 ? 'Hoegaardsestraat junction' : philipslaan ? 'Philipslaan junction' : 'Oudebaan gardens';
          add(lawns, 2);
          t.bytes += surface.qp.byteLength + surface.qa.byteLength + surface.qi.byteLength;
        }
        const { p, a, i, blocks } = gardenModels(t.cx, t.cz, (x, z) => this.height(x, z));
        const hedges = new THREE.Mesh(geom(p, a, i, R), gardenMaterial());
        hedges.name = philipslaan ? 'Philipslaan planting' : 'Oudebaan boundaries';
        add(hedges, 7, true);
        split(hedges, blocks);
        t.bytes += p.byteLength + a.byteLength + i.byteLength;
      }
      if (s.sp) add(new THREE.Mesh(geom(s.sp, s.sa, s.si, R + 500, s.ssurface), this.mats.structure), 6, true);
      if (s.pp) add(new THREE.Mesh(geom(s.pp, s.pa, s.pi, R), this.mats.grade), 6, true);
    } else if (t.kind === 'f') {
      if (s.bp) { const o = new THREE.Mesh(geom(s.bp, s.ba, s.bi, R), this.mats.far); masked(o, 'gmask'); add(o, 0); split(o, s.bBlocks); }
      if (s.wp) { const o = new THREE.Mesh(geom(s.wp, s.wa, s.wi, R), this.mats.waterFar); masked(o, 'gmask'); add(o, 4); }
      if (s.op) { const o = new THREE.Mesh(geom(s.op, s.oa, s.oi, R, s.osurface), this.mats.farov); masked(o, 'gmask'); add(o, 1); }
    } else if (t.kind === 'b' || t.kind === 'm') {
      const geometry = geom(s.p, s.a, s.i, R + 200);
      if (s.roofNormals) geometry.setAttribute('roofNormal', once(new THREE.BufferAttribute(s.roofNormals, 4, true)));
      const o = new THREE.Mesh(geometry, this.mats.bld); add(o, 7, true); split(o, s.Blocks); if (t.kind === 'b') { t.info = s.info.slice(); t.names = head.names; }
    } else if (t.kind === 'l') { const o = new THREE.Mesh(geom(s.p, s.a, s.i, R), this.mats.bldFar); masked(o, 'bmask'); add(o, 7, true); o.userData.depth = farDepthMaterial; split(o, s.Blocks); }
    else if (t.kind === 't') {
      if (s.t) {
        if (this.meta.city === 'leuven') {
          const ground = (x: number, z: number) => this.height(x, z);
          if (t.tx === 1 && t.ty === -2) s.t = dykeTrees(s.t, ground);
          if (t.tx === -1 && t.ty === 0) sluisTrees(s.t, ground);
          // The sapling in the planting bed at Middelweg 52 reaches
          // the upper sill. The generated crown covered the whole roof.
          if (t.tx === -1 && t.ty === -3) {
            for (let j = 0; j < s.t.length; j += 4) {
              if (s.t[j] === -1518 && s.t[j + 2] === -2414) s.t[j + 3] = 33;
            }
          }
          // Victor Broosplein is clear in front of the three office windows.
          // Keep the existing tree at the south edge of the lawn.
          if (t.tx === -1 && t.ty === 0) {
            for (let j = 0; j < s.t.length; j += 4) {
              if (s.t[j] !== 7841 || s.t[j + 2] !== -5762) continue;
              s.t[j] = (-6.25 - t.cx) * 16;
              s.t[j + 1] = Math.round(ground(-6.25, -851.25) * 16);
              s.t[j + 2] = (-851.25 - t.cz) * 16;
            }
          }
          shiftDelvauxTree(s.t, t.cx, t.cz, ground);
          shiftDiestTrees(s.t, t.cx, t.cz, ground);
          const groveTrees = t.tx === 0 && t.ty === -1 ? hooverTrees(schoolTrees(s.t, ground), ground) : s.t;
          const campus = indoorTrees(sportkotTrees(groveTrees, t.cx, t.cz), t.cx, t.cz, ground);
          const grove = trailTrees(campus, t.cx, t.cz, ground);
          const trees = clearParkTrees(parkTrees(grove, t.cx, t.cz), t.cx, t.cz, ground);
          t.trees = s.t = gardenTrees(squareTrees(trees, t.cx, t.cz, ground), t.cx, t.cz, ground);
        }
        const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', this.treeGeo[0].getAttribute('position')); g.setAttribute('inst', once(new THREE.InstancedBufferAttribute(s.t, 4, true))); g.instanceCount = s.t.length / 4; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 20, 0), R);
        const o = new THREE.Mesh(g, treeMaterial); o.position.set(t.cx, 0, t.cz); o.renderOrder = 8; o.visible = false; o.matrixAutoUpdate = false; o.updateMatrix(); o.userData.cast = true; o.userData.depth = treeDepth; o.userData.n = s.t.length / 4; this.group.add(o); t.objs.push(o); o.updateMatrixWorld(true);
      }
      if (s.l) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', once(new THREE.BufferAttribute(s.l, 4, true))); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 20 / SC, 0), R / SC);
        const o = new THREE.Points(g, lampMaterial); o.position.set(t.cx, 0, t.cz); o.scale.setScalar(SC); o.renderOrder = 30; o.visible = false; o.matrixAutoUpdate = false; o.updateMatrix(); o.userData.lamp = true; this.group.add(o); t.objs.push(o); o.updateMatrixWorld(true);
      }
    }
  }
  private get(kind: string, tx: number, ty: number): Tile | null {
    const k = `${tx}_${ty}`; if (!this.have[kind]?.has(k)) return null;
    const key = kind + k; let t = this.tiles.get(key);
    if (!t) { const S = kind === 'f' || kind === 'l' ? 4000 : 1000; t = { key, kind, tx, ty, cx: tx * S + S / 2, cz: -(ty * S + S / 2), state: 0, objs: [], used: 0, bytes: 0, wantT: 0, fails: 0 }; this.tiles.set(key, t); }
    return t;
  }
  private want(t: Tile | null, pri: number) { if (!t) return; t.used = this.frame; t.wantT = pri; if (t.state === 0) { t.state = 1; if (turnTrace) t.queued = performance.now(); this.queue.push(t); } }
  private pump() {
    if (this.queue.length > 1) this.queue.sort((a, b) => a.wantT - b.wantT);
    while (this.inflight < 10 && this.queue.length) {
      const t = this.queue.shift()!;
      if (this.frame - t.used > 90) { t.state = 0; continue; }
      this.inflight++;
      const sent = turnTrace ? performance.now() : 0;
      // All of Leuven is walkable. Independently interpolated roads can sink
      // below a slope anywhere, including beyond the detailed centre mask.
      const streetOverlay = t.kind === 'g' && this.meta.city === 'leuven';
      this.decode(`/city/${t.kind}/${t.tx}_${t.ty}.bin?v=${this.version}`, {
        streetOverlay,
        roofs: t.kind === 'b' && this.meta.city === 'leuven' ? 'render' : undefined,
        blockTileSize: this.meta.city === 'leuven' ? (t.kind === 'f' || t.kind === 'l' ? 4000 : 1000) : undefined,
      })
        .then(d => {
          const ready = turnTrace ? performance.now() : 0;
          if (turnTrace && d.timing) {
            const w = d.timing, offset = w.origin - performance.timeOrigin;
            turnTrace.record('queue', t.queued ?? sent, t.key, sent);
            turnTrace.record('dispatch', sent, t.key, offset + w.request);
            turnTrace.record('fetch', offset + w.request, t.key, offset + w.decode);
            turnTrace.record('decode', offset + w.decode, t.key, offset + w.done);
            turnTrace.record('delivery', offset + w.done, t.key, ready);
          }
          this.ready.push(() => {
            const start = turnTrace ? performance.now() : 0;
            this.build(t, d);
            t.state = 2;
            this.built++;
            if (turnTrace) {
              turnTrace.record('ready', ready, t.key, start);
              turnTrace.record('build', start, t.key);
              for (const o of t.objs) turnTrace.firstDraw(o, t.key);
            }
          });
        })
        .catch(() => { t.fails++; setTimeout(() => { t.state = 0; }, Math.min(30000, 1000 * 2 ** t.fails)); })
        .finally(() => { this.inflight--; });
    }
  }
  private show(t: Tile | null, on: boolean) {
    if (t?.state !== 2) return;
    for (const o of t.objs) o.visible = on;
  }

  /** Choose levels for this frame. `dist` is camera distance to each tile in metres. */
  update(cam: THREE.PerspectiveCamera, frustum: THREE.Frustum, focus: THREE.Vector3, budgetMs = 5) {
    this.frame++;
    const end = performance.now() + budgetMs; while (this.ready.length && performance.now() < end) this.ready.shift()!();
    const pxScale = Math.tan((cam.fov * Math.PI) / 360) * 2, q = this.quality, sph = new THREE.Sphere();
    const NEAR_G = (3300 * q) / pxScale, FULL = (2100 * q) / pxScale, MID = (6400 * q) / pxScale, TREE = (2700 * q) / pxScale, TREE1 = (1000 * q) / pxScale; let water = false;
    for (const t of this.tiles.values()) if (t.state === 2) for (const o of t.objs) {
      o.visible = false;
      const blocks: THREE.Group | undefined = o.userData.blocks;
      if (blocks) {
        blocks.visible = !!U.uStreet.value;
        o.layers.mask = blocks.visible ? 0 : 1;
      }
    }
    const gmask = new Map<string, number>(), bmask = new Map<string, number>(); this.casters.length = 0; this.lights.length = 0;
    const cp = cam.position; let miss = 0;
    const X0 = this.meta.gx0 / 1000, X1 = X0 + (this.meta.gw - 1) / 32, Y0 = this.meta.gn0 / 1000, Y1 = Y0 + (this.meta.gh - 1) / 32;
    // near tiles in a window around the focus
    const reach = Math.ceil(Math.min(MID, cp.distanceTo(focus) * 2.2) / 1000) + 1, fx = Math.floor(focus.x / 1000), fy = Math.floor(-focus.z / 1000), rr = Math.min(reach, 20);
    for (let ty = Math.max(Y0, fy - rr); ty <= Math.min(Y1 - 1, fy + rr); ty++) for (let tx = Math.max(X0, fx - rr); tx <= Math.min(X1 - 1, fx + rr); tx++) {
      const cx = tx * 1000 + 500, cz = -(ty * 1000 + 500), d = Math.max(1, Math.hypot(cp.x - cx, cp.y, cp.z - cz) - 500);
      if (d > MID) continue;
      sph.center.set(cx, 60, cz); sph.radius = 800; const vis = frustum.intersectsSphere(sph); sph.radius = 1500; const nearVis = vis || frustum.intersectsSphere(sph);
      if (!nearVis) continue;
      const pk = `${Math.floor(tx / 4)}_${Math.floor(ty / 4)}`, bit = 2 ** ((((ty % 4) + 4) % 4) * 4 + (((tx % 4) + 4) % 4)), pri = d + (vis ? 0 : 1e5);
      if (d < NEAR_G) { const g = this.get('g', tx, ty); if (g) { this.want(g, pri); if (g.state === 2) { if (vis) { this.show(g, true); if ((g as any).wet) water = true; } gmask.set(pk, (gmask.get(pk) ?? 0) + bit); } else if (vis) miss++; } }
      const full = d < FULL, b = full ? this.get('b', tx, ty) : null, m = this.get('m', tx, ty); this.want(b, pri + 50); let shown: Tile | null = null;
      if (b && b.state === 2) shown = b; else { this.want(m, pri + 20); if (m && m.state === 2) shown = m; else if (full === false) { const b2 = this.tiles.get(`b${tx}_${ty}`); if (b2?.state === 2) shown = b2; } if (vis && (full ? b : m && !shown)) miss++; }
      if (shown) { shown.used = this.frame; bmask.set(pk, (bmask.get(pk) ?? 0) + bit); for (const o of shown.objs) { o.visible = vis; this.casters.push(o); } }
      const gt = this.tiles.get(`g${tx}_${ty}`); if (gt?.state === 2 && d < NEAR_G) for (const o of gt.objs) if (o.userData.cast) this.casters.push(o);
      if (d < TREE && this.showTrees) { const t = this.get('t', tx, ty); this.want(t, pri + 400); if (t?.state === 2) for (const o of t.objs) { if (o.userData.lamp) { const lit = !U.uStreet.value && U.uLamps.value > 0.02; o.visible = vis && lit; if (lit) this.lights.push(o); } else { o.visible = vis; const g = (o as THREE.Mesh).geometry as THREE.InstancedBufferGeometry, src = this.treeGeo[!U.uStreet.value && d < TREE1 ? 0 : 1].getAttribute('position'); if (g.getAttribute('position') !== src) g.setAttribute('position', src); const k = Math.min(1, Math.max(0.22, 1.25 - d / TREE)); g.instanceCount = Math.round(o.userData.n * k * (0.4 + 0.6 * Math.min(1, q))); if (d < TREE * 0.6) this.casters.push(o); } } }
    }
    for (const kind of ['f', 'l'] as const) for (const k of this.have[kind] ?? []) {
      const [tx, ty] = k.split('_').map(Number), cx = tx * 4000 + 2000, cz = -(ty * 4000 + 2000); sph.center.set(cx, 60, cz); sph.radius = 3000;
      const full = (kind === 'f' ? gmask : bmask).get(k) ?? 0; if (!frustum.intersectsSphere(sph)) continue;
      const d = Math.hypot(cp.x - cx, cp.y, cp.z - cz), t = this.get(kind, tx, ty)!; this.want(t, d * 0.5 + (kind === 'l' ? 3000 : 0)); (t as any).gmask = (t as any).bmask = full;
      if (t.state === 2 && full < 65535) { for (const o of t.objs) { o.visible = true; if (kind === 'l' && d < MID * 1.6) this.casters.push(o); } } else if (t.state !== 2) miss++;
    }
    // Distant terrain and skyline are small. Once the first view is in, fetch all of it so no flight ever outruns the ground.
    if (!U.uStreet.value && this.loadedOnce && q >= 0.7 && this.queue.length === 0 && this.inflight < 3) for (const kind of ['f', 'l'] as const) { let n = 0; for (const k of this.have[kind]) { const [tx, ty] = k.split('_').map(Number), t = this.get(kind, tx, ty)!; if (t.state === 0 && n++ < 2) this.want(t, 9e5); else if (t.state !== 0) t.used = this.frame; } }
    // The global ocean plane loses depth precision with the close street
    // camera and can cover whole districts from the air. Leuven's rivers,
    // ponds and canal all come from the separate inland water meshes.
    this.sea.visible = this.meta.city !== 'leuven' || !U.uStreet.value;
    this.waterInView = water || (this.sea.visible && this.seaInView(cam));
    this.pending = miss + this.ready.length; if (!this.loadedOnce && miss === 0 && this.frame > 5) this.loadedOnce = true;
    this.pump(); if (this.frame % 120 === 0) this.evict();
    this.sea.position.set(0, U.uTide.value, 0);
    if (U.uStreet.value && this.showTrees) {
      if (!this.streetTrees) {
        this.streetTrees = new StreetTrees(this.meta.city === 'leuven' ? leuvenStreetTreeProfile : undefined);
        this.group.add(this.streetTrees.mesh, this.streetTrees.grove);
      }
      this.streetTrees.update(cp.x,cp.z,this.built,this.tiles.values());
      if (this.streetTrees.mesh.visible) this.casters.push(this.streetTrees.mesh);
      if (this.streetTrees.grove.visible) this.casters.push(this.streetTrees.grove);
    } else this.streetTrees?.hide();
    treeUniforms.uKeep.value = 1;
  }
  private evict() {
    const list = [...this.tiles.values()].filter((t) => t.state === 2 && t.kind !== 'f' && t.kind !== 'l').sort((a, b) => a.used - b.used); let bytes = list.reduce((s, t) => s + t.bytes, 0); const cap = this.budget * Math.min(1, this.quality);
    for (const t of list) { if (bytes < cap || this.frame - t.used < 240) break; bytes -= t.bytes; for (const o of t.objs) { this.group.remove(o); o.traverse(child => { if (child instanceof THREE.Mesh) child.geometry.dispose(); }); if (o instanceof THREE.Points) o.geometry.dispose(); } t.bank?.geometry.dispose(); t.bank = undefined; t.objs = []; t.state = 0; t.info = undefined; t.trees = undefined; t.waterPatches = undefined; t.traffic = undefined; }
  }
  /** March a ray through building boxes of loaded tiles. Returns the first building hit; its id is the tile and the record's place in it. */
  pick(ray: THREE.Ray): { id: string; name: string; x: number; z: number; base: number; top: number; box: [number, number, number, number]; point: THREE.Vector3 } | null {
    // A few models are whole complexes or bridges, with boxes hundreds of metres wide that a ray enters long before it
    // reaches anything. One of those is only the answer when no ordinary building is hit.
    let best: any = null, bt = Infinity, wide: any = null, wt = Infinity; const o = ray.origin, d = ray.direction;
    for (const t of this.tiles.values()) {
      if (!t.info || t.state !== 2 || this.frame - t.used > 5) continue;
      const hit = new THREE.Sphere(new THREE.Vector3(t.cx, 60, t.cz), 820); if (!ray.intersectsSphere(hit)) continue;
      const I = t.info; for (let k = 0; k < I.length; k += 7) {
        const x0 = t.cx + I[k] / 4, z1 = t.cz - I[k + 1] / 4, x1 = t.cx + I[k + 2] / 4, z0 = t.cz - I[k + 3] / 4, y0 = I[k + 4] / 4, y1 = I[k + 5] / 4; const big = x1 - x0 > 250 || z0 - z1 > 250 || z1 - z0 > 250; let lo = 0, hi = big ? wt : bt;
        let a = (x0 - o.x) / d.x, b = (x1 - o.x) / d.x; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); a = (z0 - o.z) / d.z; b = (z1 - o.z) / d.z; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); a = (y0 - o.y) / d.y; b = (y1 - o.y) / d.y; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
        if (big) { if (lo <= hi && lo < wt) { wt = lo; wide = { id: `${t.key}:${k / 7}`, name: t.names?.[I[k + 6]] ?? '', x: (x0 + x1) / 2, z: (z0 + z1) / 2, base: y0, top: y1, box: [x0, z0, x1, z1], point: o.clone().addScaledVector(d, lo) }; } continue; }
        if (lo <= hi && lo < bt) { bt = lo; best = { id: `${t.key}:${k / 7}`, name: t.names?.[I[k + 6]] ?? '', x: (x0 + x1) / 2, z: (z0 + z1) / 2, base: y0, top: y1, box: [x0, z0, x1, z1], point: o.clone().addScaledVector(d, lo) }; }
      }
    }
    return best ?? wide;
  }
  /** Where a ray meets the ground (or water). */
  ground(ray: THREE.Ray, out = new THREE.Vector3()): THREE.Vector3 | null {
    if (ray.direction.y > -0.01) return null; let y = 10;
    for (let i = 0; i < 5; i++) { const t = (y - ray.origin.y) / ray.direction.y; out.copy(ray.origin).addScaledVector(ray.direction, t); y = Math.max(0, this.height(out.x, out.z)); }
    return out;
  }
  stats() { let n = 0, b = 0; for (const t of this.tiles.values()) if (t.state === 2) { n++; b += t.bytes; } return { tiles: n, mb: Math.round(b / 1e6), queue: this.queue.length, pending: this.pending }; }
}
