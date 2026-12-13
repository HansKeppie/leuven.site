import { CITY } from '../../../shared/city.ts';
import * as THREE from 'three';
import type { Engine } from '../engine/engine.ts';
import type { TrafficTile } from '../engine/trafficRoads.ts';
import { U } from '../engine/env.ts';
import { Batch } from './models.ts';
import { trafficModels } from './trafficModels.ts';

type Kind = 'car' | 'walker' | 'rider';
type Model = keyof typeof trafficModels;
interface Node { x: number; z: number; exits: Lane[] }
interface Lane {
  tile: TrafficTile; start: Node; end: Node; y0: number; y1: number;
  dx: number; dz: number; length: number; width: number; material: number;
  car: boolean; walk: boolean; cycle: boolean; deck: boolean; centered: boolean;
}
interface Actor {
  kind: Kind; model: Model; lane: Lane; s: number; speed: number; phase: number; seed: number;
  priority: number; demand: number; active: boolean; color: THREE.Color; heading: number; entryX: number; entryZ: number; stopped: boolean;
}
const carPaint = ['#e1e4dc', '#adafae', '#506b7e', '#384652', '#b05242', '#577768', '#d2ab67'];
const outerwear = ['#d58b39', '#4e808c', '#a9504a', '#45647e', '#707e50', '#d8bc95', '#825d77'];
const legColor = new THREE.Color(1, 1, 1);
const allows = (l: Lane, k: Kind) => k === 'car' ? l.car : k === 'rider' ? l.cycle : l.walk;
const sideOffset = (l: Lane, k: Kind) => {
  if (k === 'walker') return l.material === 30 || l.material === 31 ? l.width / 2 + .55 : Math.min(.7, l.width * .17);
  if (k === 'rider') return l.material === 28 ? .42 : l.width / 2 - .65;
  return l.centered ? 0 : l.width * .23;
};
function random(state: number) {
  // A repeatable mix, so returning to a neighbourhood restores the same population.
  let n = Math.imul(state ^ (state >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export class AmbientTraffic {
  private nodes = new Map<string, Node>();
  private tiles = new Map<TrafficTile, Lane[]>();
  private actors: Actor[] = [];
  private batches = new Map<Model, Batch>();
  private group = new THREE.Group();
  private pose = new THREE.Object3D();
  private limb = new THREE.Object3D();
  private matrix = new THREE.Matrix4();
  private bounds = new THREE.Sphere(new THREE.Vector3(), 3);
  private refresh = 0;
  constructor(private en: Engine) {
    en.scene.add(this.group);
    for (const [name, geometry] of Object.entries(trafficModels)) {
      const batch = new Batch(geometry, false, this.group, (mesh, old) => en.registerCaster(mesh, old), 256);
      batch.mesh.visible = false;
      this.batches.set(name as Model, batch);
    }
  }

  private node(x: number, z: number) {
    // Mitered pairs are independently rounded to 1/16 m on each side of a tile seam.
    const key = Math.round(x * 2) + ',' + Math.round(z * 2);
    let node = this.nodes.get(key);
    if (!node) { node = {x, z, exits: []}; this.nodes.set(key, node); }
    return node;
  }
  private load(tile: TrafficTile) {
    const lanes: Lane[] = [], p = tile.segments;
    this.tiles.set(tile, lanes);
    for (let i = 0; i < p.length; i += 10) {
      const a = this.node(tile.cx + p[i], tile.cz + p[i + 2]);
      const b = this.node(tile.cx + p[i + 3], tile.cz + p[i + 5]);
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length < .25) continue;
      const material = p[i + 6], width = p[i + 7], info = p[i + 8], one = !!(info & 16);
      const road = material >= 30, local = material === 30 || material === 31;
      const walk = material === 17 || material === 28 || (local && !(info & 32));
      const cycle = (local && !(info & 32)) || (material === 28 && width === 2.5);
      const seed = Math.imul(Math.round(a.x * 32), 73856093) ^ Math.imul(Math.round(a.z * 32), 19349663) ^ i;
      for (const reverse of [false, true]) {
        const start = reverse ? b : a, end = reverse ? a : b;
        const lane: Lane = {tile, start, end, length, dx: (end.x-start.x)/length, dz: (end.z-start.z)/length,
          y0: p[i + (reverse ? 4 : 1)], y1: p[i + (reverse ? 1 : 4)], material, width,
          car: road && !(reverse && one), walk, cycle: cycle && !(reverse && one),
          centered: one && (info & 15) === 1, deck: !!p[i + 9]};
        start.exits.push(lane);
        lanes.push(lane);
        // Probability per metre keeps short, densely sampled bends from collecting extra people.
        const salt = seed ^ (reverse ? 0x579bad : 0);
        const carSpacing = material === 32 ? 76 : material === 31 ? 124 : 205;
        const centre = CITY.id === 'leuven' && a.x*a.x + a.z*a.z < 850*850;
        const walkSpacing = centre ? (material === 17 ? 22 : 66) : 200;
        for (const [kind, spacing, id] of [['car', carSpacing, 3], ['walker', walkSpacing, 5], ['rider', centre ? 120 : 310, 7]] as const) {
          if (allows(lane, kind) && random(salt ^ id) < length / spacing) this.spawn(kind, lane, salt ^ (id * 197));
        }
      }
    }
  }
  private spawn(kind: Kind, lane: Lane, salt: number) {
    const seed = random(salt + 1), demand = random(salt + 5), colors = kind === 'car' ? carPaint : outerwear;
    const model = kind === 'car' ? (seed < .32 ? 'wagon' : 'sedan') : kind;
    const baseSpeed = kind === 'walker' ? 1.32 : kind === 'rider' ? 4.1 : lane.material === 32 ? 20 : 6.7;
    const offset = sideOffset(lane, kind);
    this.actors.push({kind, model, lane, seed, s: lane.length * random(salt + 2),
      speed: baseSpeed * (.85 + .3 * seed), phase: seed * Math.PI * 2,
      priority: random(salt + 4), demand,
      active: kind !== 'car' || demand <= this.density(),
      color: new THREE.Color(colors[Math.floor(random(salt + 3) * colors.length)]),
      heading: Math.atan2(-lane.dx, -lane.dz), entryX: -lane.dz * offset, entryZ: lane.dx * offset, stopped: false});
  }
  private density() { return .25 + .75 * THREE.MathUtils.clamp(U.uTraffic.value, 0, 1); }
  private onScreen(l: Lane, s: number) {
    this.bounds.center.set(l.start.x + l.dx * s, l.y0 + (l.y1 - l.y0) * s / l.length, l.start.z + l.dz * s);
    this.bounds.radius = 12;
    return this.en.frustum.intersectsSphere(this.bounds);
  }
  private sync() {
    const {x, z, dist} = this.en.rig.pose;
    const nearby = new Set(this.en.city.nearbyTraffic(x, z, Math.min(1800, Math.max(550, dist * 1.4))));
    for (const [tile, lanes] of this.tiles) {
      if (nearby.has(tile)) continue;
      tile.releaseIndex();
      this.tiles.delete(tile);
      for (const lane of lanes) {
        const node = lane.start;
        node.exits.splice(node.exits.indexOf(lane), 1);
        if (!node.exits.length) this.nodes.delete(Math.round(node.x * 2) + ',' + Math.round(node.z * 2));
      }
    }
    this.actors = this.actors.filter(a => nearby.has(a.lane.tile));
    for (const tile of nearby) if (!this.tiles.has(tile)) this.load(tile);
    const density = this.density();
    for (const a of this.actors) {
      if (a.kind !== 'car' || this.onScreen(a.lane, a.s)) continue;
      a.active = a.demand <= density;
      // A one-way dead end can park a car. Start its next trip while both
      // ends of the change are off camera, keeping quiet streets populated.
      if (!a.stopped) continue;
      const lanes = this.tiles.get(a.lane.tile)!;
      const next = lanes[Math.floor(Math.random() * lanes.length)];
      if (!next.car || this.onScreen(next, 0)) continue;
      a.lane = next;
      a.s = 0;
      a.stopped = false;
      a.heading = Math.atan2(-next.dx, -next.dz);
      a.entryX = -next.dz * sideOffset(next, 'car');
      a.entryZ = next.dx * sideOffset(next, 'car');
    }
    this.bounds.radius = 3;
  }

  private advance(a: Actor, dt: number) {
    if (a.stopped) return;
    let lane = a.lane;
    a.s += dt * a.speed;
    a.phase += dt * a.speed * (a.kind === 'rider' ? 1.3 : 4.5);
    while (a.s >= lane.length) {
      // At a junction favour the continuation and allow an occasional turn.
      let next: Lane | undefined, best = -Infinity;
      for (const exit of lane.end.exits) {
        if (exit.end === lane.start || !allows(exit, a.kind) || Math.abs(exit.y0 - lane.y1) > 1.1) continue;
        const score = lane.dx * exit.dx + lane.dz * exit.dz + Math.random() * 1.1;
        if (score > best) { best = score; next = exit; }
      }
      if (!next && a.kind !== 'car') next = lane.end.exits.find(l => l.end === lane.start && allows(l, a.kind));
      if (!next) { a.stopped = true; a.s = lane.length; return; }
      const offset = sideOffset(lane, a.kind);
      a.entryX = -lane.dz * offset;
      a.entryZ = lane.dx * offset;
      a.s -= lane.length;
      a.lane = lane = next;
    }
  }

  private height(l: Lane, x: number, z: number, s: number) {
    const pavement = l.y0 + (l.y1 - l.y0) * THREE.MathUtils.clamp(s / l.length, 0, 1);
    const y = l.tile.elevation(x, z, l.deck);
    if (Math.abs(x - l.tile.cx) > 500 || Math.abs(z - l.tile.cz) > 500) {
      // Bridges are owned by one tile and can extend into the next tile.
      const adjacent = this.en.city.trafficAt(x, z)?.elevation(x, z, l.deck);
      return Math.max(y ?? -Infinity, adjacent ?? y ?? pavement);
    }
    return y ?? pavement;
  }
  private draw(a: Actor, dt: number, mpp: number) {
    // At city scale a person is subpixel. Thin the distant population in a
    // stable order so thousands of miniature limbs never reach the renderer.
    const limit = a.kind === 'car' ? 1.4 : .35;
    if (mpp * Math.sqrt(a.priority) > limit) return;
    const l = a.lane, side = sideOffset(l, a.kind), blend = Math.min(1, a.s / Math.min(6, l.length));
    const x = l.start.x + l.dx * a.s + THREE.MathUtils.lerp(a.entryX, -l.dz * side, blend);
    const z = l.start.z + l.dz * a.s + THREE.MathUtils.lerp(a.entryZ, l.dx * side, blend);
    this.bounds.center.set(x, l.y0 + (l.y1 - l.y0) * (a.s / l.length) + 1, z);
    if (!this.en.frustum.intersectsSphere(this.bounds)) return;
    const desired = Math.atan2(-l.dx, -l.dz), delta = desired - a.heading;
    a.heading += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 10));
    const y = this.height(l, x, z, a.s);
    let pitch = 0, roll = 0, lift = y;
    if (a.kind !== 'walker') {
      const half = a.kind === 'car' ? 1.30 : .59;
      const dx = -Math.sin(a.heading) * half, dz = -Math.cos(a.heading) * half;
      const track = a.kind === 'car' ? .82 : 0;
      const rx = Math.cos(a.heading) * track, rz = -Math.sin(a.heading) * track;
      const frontR = this.height(l, x + dx + rx, z + dz + rz, a.s + half);
      const backR = this.height(l, x - dx + rx, z - dz + rz, a.s - half);
      const frontL = track ? this.height(l, x + dx - rx, z + dz - rz, a.s + half) : frontR;
      const backL = track ? this.height(l, x - dx - rx, z - dz - rz, a.s - half) : backR;
      pitch = Math.atan2(frontR + frontL - backR - backL, half * 4);
      if (track) roll = Math.atan2(frontR + backR - frontL - backL, track * 4);
      // Support the higher diagonal on twisted ground; keep the chassis clear of a crest.
      lift = Math.max(y, (frontL + backR) / 2, (frontR + backL) / 2);
    }
    this.pose.position.set(x, lift + .035, z);
    this.pose.rotation.set(pitch, a.heading, roll, 'YXZ');
    this.pose.updateMatrix();
    this.batches.get(a.model)!.add(this.pose.matrix, a.color, a.seed, 0);
    if (a.kind !== 'car') this.legs(a);
  }
  private legs(a: Actor) {
    const bike = a.kind === 'rider', hip = bike ? .96 : .87;
    for (const sign of [-1, 1]) {
      const swing = sign * Math.sin(a.phase), rise = sign * Math.cos(a.phase);
      const z = -(bike ? .16 : .31) * swing;
      const y = bike ? .36 + .16 * rise : .075 + .115 * Math.max(0, rise);
      // Two equal length leg bones meet at the forward-bending knee.
      const angle = Math.atan2(-z, hip - y);
      const bend = Math.acos(Math.min(1, Math.hypot(z, hip - y) / .86));
      const thigh = angle + bend;
      this.limb.position.set(sign * .11, hip, 0);
      this.limb.rotation.x = thigh;
      this.limb.updateMatrix();
      this.matrix.multiplyMatrices(this.pose.matrix, this.limb.matrix);
      this.batches.get('thigh')!.add(this.matrix, legColor, a.seed, 0);
      this.limb.position.set(sign * .11, hip - .43 * Math.cos(thigh), -.43 * Math.sin(thigh));
      this.limb.rotation.x = angle - bend;
      this.limb.updateMatrix();
      this.matrix.multiplyMatrices(this.pose.matrix, this.limb.matrix);
      this.batches.get('shin')!.add(this.matrix, legColor, a.seed, 0);
    }
  }
  update(dt: number) {
    const mpp = this.en.mpp;
    if (U.uTrafficOn.value && mpp < 3.2) {
      if ((this.refresh -= dt) <= 0) { this.sync(); this.refresh = .5; }
      for (const a of this.actors) if (a.active) { this.advance(a, dt); this.draw(a, dt, mpp); }
    }
    for (const batch of this.batches.values()) batch.flush();
  }
}
