import {
  endWay,
  endRoad,
  endKerbs,
  endRefuge,
  endCycle,
  endMarks,
  endZebra,
  endTactile,
  endPaths,
  endLawns,
  endPlanting,
} from '../../../shared/philipsEnd.ts';
import {
  crownKerbs,
  crownRoad,
  crownWay,
  crownDrives,
  crownLawns,
  crownPlanting,
} from '../../../shared/philipsBend.ts';
import {
  esplanadeParts,
  esplanadeKerbs,
  esplanadeDrives,
  esplanadeLawns,
  esplanadeWay,
  esplanadeRoad,
  esplanadeBay,
  esplanadeTable,
  tableStripes,
} from '../../../shared/esplanade.ts';
import {
  southLawns,
  southDrives,
  burchtRoad,
  burchtWay,
  burchtKerbs,
  southPlanting,
} from '../../../shared/philipsGardens.ts';
import {
  hx,
  hz,
  westEndWay,
  westEndKerbs,
  westEndLawns,
  westEndPlanting,
  westEndRoad,
  westEndPaths,
  pavedTable,
  tunnelWay,
} from '../../../shared/hoegaard.ts';
import {
  northDrives,
  northLawns,
  northPlanting,
  northWay,
  northKerbs,
  northRoad,
} from '../../../shared/philipsNorth.ts';
import {
  philipsX,
  philipsPlanting,
  philipsZ,
  philipsKerbs,
  philipsRoad,
  philipsWay,
  philipsTeeth,
  philipsLawns,
  philipsParking,
} from '../../../shared/philipslaan.ts';
import { bendPoint } from '../../../shared/oudebaanParking.ts';
import {
  courtX,
  courtZ,
  accessWay,
  accessStreet,
  accessBed,
  accessKerbs,
  accessCovers,
  parkingPads,
} from '../../../shared/vengerhofCourt.ts';
import { loopX, loopZ, loopRoad, loopWay, loopKerbs, loopCovers } from '../../../shared/rondelaanLoop.ts';
import {
  roseX,
  roseZ,
  roseRoad,
  roseWay,
  roseIsland,
  roseStrips,
  roseCovers,
  rosePath,
  roseWorld,
} from '../../../shared/rozenCourt.ts';
import {
  southWay,
  southRoad,
  southVerge,
  southKerbs,
  brookWay,
  brookRoad,
  brookKerbs,
  brookCovers,
  brookBanks,
} from '../../../shared/loosbeek.ts';
import {
  kx,
  kz,
  courtWorld,
  courtIsland,
  courtBeds,
  courtGravel,
  court,
  courtRoad,
  courtKerbs,
  courtCovers,
  courtMouth,
  courtMarks,
} from '../../../shared/korbeekhof.ts';
import { hofX, hofZ, hofRoad, hofFootway, hofKerbs, hofPaint, hofCovers } from '../../../shared/vengerhof.ts';
import { vx, vz, vengerRoad, vengerFootway, vengerKerbs, vengerPaint } from '../../../shared/vengerstraat.ts';
import { bendX, bendZ, bendFootway, bendRoad, bendKerbs, bendBays } from '../../../shared/oudebaanBend.ts';
import { rondFootway, rondKerbs, rondRoad, rondX, rondZ, covers, drains } from '../../../shared/rondelaan.ts';
import { rozenFootway, rozenKerbs, rozenRoad, rx, rz } from '../../../shared/rozenlaan.ts';
import * as T from 'three';
import { entrancePaths } from '../../../shared/oudebaanFronts.ts';
import { approachLawns, approachParts, approachPaving } from '../../../shared/oudebaanApproach.ts';
import yards from '../../../shared/korbeekYards.json' with { type: 'json' };
import { atKerb, centreWay, centreRoad, centreKerbs, centreDrives, bayLines } from '../../../shared/korbeekCentre.ts';
import plots from '../../../shared/oudebaan.json' with { type: 'json' };
import kit from './gardenParts.json' with { type: 'json' };
import type { Sections } from './codec.ts';
import { COMMON_FRAG, U } from './env.ts';
import { drapeOverlay } from './drapeOverlay.ts';
import { streetBlocks } from './streetBlocks.ts';

// Four 1 km tiles meet partway down the gardens. Drape both sets of plots
// over the actual terrain triangles so grass and drives join at the seam.
export function groundPainter(base: Sections, cx: number, cz: number, ox = 0, oz = 0) {
  const op: number[] = [],
    oa: number[] = [],
    oi: number[] = [];
  function paint(ring: number[], material: number, plot = 0) {
    // Reject plots wholly outside this tile before triangulation.
    if (
      ring.every((v, i) => i % 2 || v + ox <= cx - 500) ||
      ring.every((v, i) => i % 2 || v + ox >= cx + 500) ||
      ring.every((v, i) => !(i % 2) || v + oz <= cz - 500) ||
      ring.every((v, i) => !(i % 2) || v + oz >= cz + 500)
    )
      return;
    const pts: T.Vector2[] = [];
    const start = op.length / 4;
    for (let i = 0; i < ring.length; i += 2) {
      const x = Math.round((ring[i] + ox - cx) * 16),
        z = Math.round((ring[i + 1] + oz - cz) * 16);
      pts.push(new T.Vector2(x, z));
      op.push(x, 0, z, 0);
      oa.push(material, 127, 0, plot);
    }
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(pts, [])) oi.push(start + a, start + c, start + b);
  }
  return { paint, finish: () => drapeOverlay({ bp: base.bp, bi: base.bi, ba: base.ba, op, oa, oi }) };
}

export function gardenGround(base: Sections, cx: number, cz: number) {
  const { paint, finish } = groundPainter(base, cx, cz);
  function junction(
    rx: number,
    rz: number,
    footway: number[],
    road: number[],
    kerbs: number[][],
    site: 'street' | 'korbeekhof' | 'rozenlaan' | 'vengerhof' = 'street',
  ) {
    const corner = (ring: number[]) => ring.map((v, i) => v + (i % 2 ? rz : rx));
    paint(corner(footway), 28, 246);
    const blockPaving = site === 'korbeekhof';
    paint(corner(road), blockPaving ? 28 : 30, blockPaving ? 245 : 0);
    if (blockPaving) {
      paint(courtWorld(courtIsland), 28, 246);
      for (const bed of courtBeds) paint(courtWorld(bed), 3, 167);
      paint(courtWorld(courtGravel), 28, 252);
    }
    if (site === 'rozenlaan') {
      paint(roseWorld(roseIsland), 28, 249);
      for (const strip of roseStrips) paint(roseWorld(strip), 3, 163);
      paint(roseWorld(rosePath), 28, 248);
    }
    if (site === 'vengerhof') {
      paint(corner(accessBed), 3, 186);
      for (const row of parkingPads) paint(corner(row), 28, 248);
    }
    for (const kerb of kerbs) {
      for (let j = 2; j < kerb.length; j += 2) {
        const x = kerb[j - 2],
          z = kerb[j - 1],
          dx = kerb[j] - x,
          dz = kerb[j + 1] - z;
        const length = Math.hypot(dx, dz),
          count = Math.ceil(length / 1.05);
        const point = (t: number, d: number) => [x + t * dx - (dz * d) / length, z + t * dz + (dx * d) / length];
        // Flush stone returns, with the gutter on the traffic side.
        paint(corner([...point(0, 0), ...point(1, 0), ...point(1, 0.17), ...point(0, 0.17)]), 30, 243);
        for (let i = 0; i < count; i++) {
          const a = i / count,
            b = (i + 1) / count - 0.04 / length;
          paint(corner([...point(a, 0), ...point(b, 0), ...point(b, -0.16), ...point(a, -0.16)]), 28, 242);
        }
      }
    }
  }
  // Drape against each side's terrain so the triangles join at x=2000.
  if ((cx === 1500 || cx === 2500) && cz === 1500) {
    for (const lawn of esplanadeLawns) paint(lawn, 3, 159);
    for (const path of esplanadeDrives) paint(path, 28, 248);
    junction(0, 0, esplanadeWay, esplanadeRoad, esplanadeKerbs);
    paint(esplanadeBay, 28, 245);
    paint(esplanadeTable, 28, 246);
    for (const stripe of tableStripes) paint(stripe, 30, 240);
  }
  if (cx === 1500 && cz === 1500) {
    const world = (ring: number[]) => ring.map((v, i) => v + (i % 2 ? hz : hx));
    for (const [i, lawn] of southLawns.entries()) paint(lawn, 3, 155 + i);
    for (const [i, lawn] of westEndLawns.entries()) paint(world(lawn), 3, 167 + i);
    for (const [i, path] of southDrives.entries()) paint(path, 28, 247 + (i % 3));
    junction(0, 0, burchtWay, burchtRoad, burchtKerbs);
    for (const path of westEndPaths) paint(world(path), 28, 245);
    paint(world(tunnelWay), 28, 245);
    junction(hx, hz, westEndWay, westEndRoad, westEndKerbs);
    paint(world(pavedTable), 28, 253);
    return finish();
  }
  if (cx === 2500 && cz === 1500) {
    const world = (ring: number[]) => ring.map((v, i) => v + (i % 2 ? philipsZ : philipsX));
    for (const lawn of crownLawns) paint(lawn, 3, 158);
    for (const [i, path] of crownDrives.entries()) paint(path, 28, 247 + (i % 3));
    junction(0, 0, crownWay, crownRoad, crownKerbs);
    for (const [i, lawn] of northLawns.entries()) paint(lawn, 3, 158 + i);
    for (const [i, path] of northDrives.entries()) paint(path, 28, 247 + (i % 3));
    for (const lawn of endLawns) paint(lawn, 3, 157);
    for (const path of endPaths) paint(path, 28, 248);
    junction(0, 0, northWay, northRoad, northKerbs);
    junction(0, 0, endWay, endRoad, endKerbs);
    paint(endCycle, 30, 254);
    for (const mark of endMarks) paint(mark, 30, 240);
    for (const mark of endZebra) paint(mark, 30, 240);
    for (const bed of endRefuge) paint(bed, 28, 242);
    for (const cut of endTactile) paint(cut, 28, 244);
    junction(philipsX, philipsZ, philipsWay, philipsRoad, philipsKerbs);
    for (const lawn of philipsLawns) paint(world(lawn), 3, 153);
    for (const parking of philipsParking) paint(world(parking), 28, 245);
    for (const [x, z, u, v, dir] of philipsTeeth) {
      const dx = (u - x) / 7,
        dz = (v - z) / 7;
      for (let i = 0; i < 7; i++) {
        const a = x + dx * (i + 0.5),
          b = z + dz * (i + 0.5);
        paint(
          world([a - dx * 0.37, b - dz * 0.37, a + dx * 0.37, b + dz * 0.37, a - dir * dz * 0.89, b + dir * dx * 0.89]),
          30,
          240,
        );
      }
    }
    return finish();
  }
  if (cx === 4500) {
    yards.lawns.forEach((p, i) => paint(p, 3, 150 + i));
    for (const [i, p] of centreDrives.entries()) paint(p, 28, 247 + (i % 3));
  }
  plots.lawns.forEach((p, i) => paint(p, 3, 128 + i));
  for (const p of plots.paving) paint(p, 28);
  approachLawns.forEach((p, i) => paint(p, 3, 212 + (i % 28)));
  for (const p of entrancePaths) paint(p, 28);
  for (const [i, p] of approachPaving.entries()) {
    const x = p[0],
      z = p[1];
    // The pair of drives opposite the terrace and both cobbled aprons
    // either side of the central bed at 30 are grey block paving.
    const grey = (x > 4190 && x < 4206) || (x > 4231 && x < 4252 && z > 2020);
    paint(p, 28, grey ? (x > 4239 && x < 4244 ? 248 : 247) : 247 + (i % 3));
  }
  if (cx === 4500 && cz === 1500) {
    junction(roseX, roseZ, roseWay, roseRoad, [roseRoad, [...roseIsland, roseIsland[0], roseIsland[1]]], 'rozenlaan');
  }
  if (cx === 4500 && cz === 2500) {
    junction(0, 0, centreWay, centreRoad, centreKerbs);
    for (const [side, x] of [
      [0, 4119],
      [1, 4141],
      [0, 4160],
      [1, 4192],
      [0, 4202],
      [1, 4221],
      [0, 4246],
      [1, 4271],
      [0, 4288],
      [1, 4301],
    ]) {
      const strip = (a: number, b: number, near: number, far: number) => [
        ...atKerb(side, a, near),
        ...atKerb(side, b, near),
        ...atKerb(side, b, far),
        ...atKerb(side, a, far),
      ];
      paint(strip(x, x + 0.54, 0.01, 0.329), 30, 250);
      for (let j = 0; j < 6; j++) paint(strip(x + 0.039 + 0.079 * j, x + 0.084 + 0.079 * j, 0.045, 0.295), 30, 251);
    }
    for (const ring of bayLines) if (ring[0] < centreKerbs[1][0]) paint(ring, 30, 240);
    junction(0, 0, brookWay, brookRoad, brookKerbs);
    junction(rx, rz, rozenFootway, rozenRoad, rozenKerbs);
    const inner = [];
    for (let i = courtIsland.length - 2; i >= 0; i -= 2) inner.push(courtIsland[i], courtIsland[i + 1]);
    inner.push(inner[0], inner[1]);
    paint(courtWorld(courtMouth), 30);
    for (const mark of courtMarks) paint(mark, 30, 240);
    junction(kx, kz, court, courtRoad, [...courtKerbs, inner], 'korbeekhof');
  }
  junction(0, 0, southWay, southRoad, southKerbs);
  for (const verge of southVerge) paint(verge, 3, 155);
  junction(loopX, loopZ, loopWay, loopRoad, loopKerbs);
  junction(rondX, rondZ, rondFootway, rondRoad, rondKerbs);
  if (cx === 3500) {
    junction(
      courtX,
      courtZ,
      accessWay,
      accessStreet,
      [...accessKerbs, [...accessBed, accessBed[0], accessBed[1]]],
      'vengerhof',
    );
    junction(hofX, hofZ, hofFootway, hofRoad, hofKerbs);
    for (const ring of hofPaint) paint(ring, 30, 240);
    junction(vx, vz, vengerFootway, vengerRoad, vengerKerbs);
    for (const ring of vengerPaint) paint(ring, 30, 240);
    junction(bendX, bendZ, bendFootway, bendRoad, bendKerbs);
    const line = (from: number, to: number, near: number, far: number) => {
      paint(
        [...bendPoint(from, near), ...bendPoint(to, near), ...bendPoint(to, far), ...bendPoint(from, far)],
        30,
        240,
      );
    };
    for (const [a, b] of bendBays) {
      line(a, b, 2.08, 2.2);
      line(a, a + 0.11, 0.18, 2.08);
      line(b - 0.11, b, 0.18, 2.08);
    }
  }
  // Flush covers and slotted channels follow the same triangles as the asphalt.
  for (const [ox, oz, spots] of [
    [rondX, rondZ, covers],
    [loopX, loopZ, loopCovers],
    [courtX, courtZ, accessCovers],
    [hofX, hofZ, hofCovers],
    [kx, kz, courtCovers],
    [roseX, roseZ, roseCovers],
    [0, 0, brookCovers],
  ] as const)
    for (const [x, z] of spots) {
      for (const radius of [0.37, 0.29]) {
        const ring = Array.from({ length: 16 }, (_, i) => [
          ox + x + radius * Math.cos((i * Math.PI) / 8),
          oz + z + radius * Math.sin((i * Math.PI) / 8),
        ]);
        paint(ring.flat(), 30, radius > 0.3 ? 243 : 250);
      }
    }
  for (const [x, z, angle] of drains) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const panel = (a: number, b: number, w: number, d: number, id: number) => {
      const ring = [
        [-w, -d],
        [w, -d],
        [w, d],
        [-w, d],
      ].flatMap(([u, v]) => [rondX + x + c * (a + u) - s * (b + v), rondZ + z + s * (a + u) + c * (b + v)]);
      paint(ring, 30, id);
    };
    panel(0, 0, 0.37, 0.186, 250);
    for (let i = -2; i <= 2; i++) panel(0.122 * i, 0, 0.031, 0.13, 251);
  }
  return finish();
}

const panels = [kit.privet, kit.yew, kit.panel, kit.privet];
export function gardenModels(cx: number, cz: number, height: (x: number, z: number) => number) {
  const xyz: number[] = [],
    rgba: number[] = [],
    ids: number[] = [];
  function put(
    model: typeof kit.shed,
    x: number,
    z: number,
    c: number,
    s: number,
    w: number,
    h: number,
    d: number,
    level: boolean,
  ) {
    if (x < cx - 500 || x >= cx + 500 || z < cz - 500 || z >= cz + 500) return;
    const start = xyz.length / 4;
    const ground = height(x, z);
    const shade = level ? 1 : 0.91 + 0.09 * Math.sin(x * 3 + z);
    for (const [u, y, v, r, g, b] of model.vertices) {
      const a = x + c * u * w - s * v * d,
        t = z + s * u * w + c * v * d;
      const foot = level ? ground : height(a, t);
      xyz.push(Math.round((a - cx) * 16), Math.round((foot + y * h) * 16), Math.round((t - cz) * 16), 0);
      const brick = (model === kit.wall || model === kit.pier) && r > g * 1.4;
      const foliage = model === kit.privet || model === kit.yew || model === kit.shrub;
      rgba.push(r * shade, g * shade, b * shade, brick ? 96 : foliage ? 255 : 0);
    }
    for (const j of model.indices) ids.push(start + j);
  }
  for (const [i, [x, z, w, d, a]] of plots.sheds.entries()) {
    put(
      i % 2 || w > 5 ? kit.garage : kit.shed,
      x,
      z,
      Math.cos(a),
      Math.sin(a),
      w / 3.5,
      w > 5 ? 1.27 : 1,
      d / 4.6,
      true,
    );
  }
  for (const [kind, x, z, a, b] of [...plots.edges, ...yards.edges]) {
    const length = Math.hypot(a - x, b - z);
    const count = Math.ceil(length / 2.75);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      put(
        panels[kind],
        x + (a - x) * t,
        z + (b - z) * t,
        (a - x) / length,
        (b - z) / length,
        length / (count * 2.5),
        [0.86, 1.1, 1, 0.71][kind],
        kind === 3 ? 0.85 : 1,
        false,
      );
    }
  }
  for (const { kind, x, z, w, h, d, angle } of cx === 1500
    ? [...westEndPlanting, ...southPlanting]
    : cx === 2500
      ? [...philipsPlanting, ...northPlanting, ...esplanadeParts, ...crownPlanting, ...endPlanting]
      : approachParts) {
    const hedge = kind === 'privet' || kind === 'yew';
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const bays = hedge ? Math.ceil(w / 2.45) : kind === 'rail' || kind === 'picket' ? Math.ceil(w / 1.49) : 1;
    for (let i = 0; i < bays; i++) {
      const u = w * ((i + 0.5) / bays - 0.5);
      put(
        kit[kind],
        x + c * u,
        z + s * u,
        c,
        s,
        w / (bays * (hedge ? 2.5 : 1)),
        h / (hedge ? 1.7 : 1),
        d / (hedge ? 0.8 : 1),
        false,
      );
    }
  }
  // Low clumps overhang the banks without filling in the stream. Give
  // each leaf a bend, a darker base and a pale, tapered tip.
  if (cx === 4500 && cz === 2500)
    for (const [line, bank] of brookBanks.entries()) {
      const side = line === 0 || line === 3 ? 1 : -1;
      let seed = 873 + line;
      const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (let j = 2; j < bank.length; j += 2) {
        const x = bank[j - 2],
          z = bank[j - 1],
          dx = bank[j] - x,
          dz = bank[j + 1] - z;
        const length = Math.hypot(dx, dz),
          nx = (-dz * side) / length,
          nz = (dx * side) / length;
        for (let d = 0.33; d < length; d += 0.12 + random() * 0.21) {
          const scale = 0.27 + 0.33 * random() + 0.21 * Math.sin(d * 1.4 + j);
          if (scale < 0.29) continue;
          const u = x + (d * dx) / length + nx * 0.115,
            v = z + (d * dz) / length + nz * 0.115,
            y = height(u, v);
          for (let leaf = 0; leaf < 9; leaf++) {
            const a = random() * Math.PI * 2,
              c = Math.cos(a),
              s = Math.sin(a);
            const h = scale * (0.48 + 0.65 * random()),
              width = 0.035 + random() * 0.046;
            const start = xyz.length / 4,
              tint = 0.71 + random() * 0.4;
            const vertex = (t: number, w: number) => {
              const bend = 0.075 + scale * t * (0.14 + 0.6 * t);
              xyz.push(
                Math.round((u + c * bend - s * w - cx) * 16),
                Math.round((y - 0.09 + h * t) * 16),
                Math.round((v + s * bend + c * w - cz) * 16),
                0,
              );
              rgba.push((61 + 115 * t) * tint, (77 + 94 * t) * tint, (27 + 60 * t) * tint, 255);
            };
            vertex(0, -width);
            vertex(0, width);
            vertex(0.64, -width * 0.59);
            vertex(0.64, width * 0.59);
            vertex(1, 0);
            for (const i of [0, 1, 2, 2, 1, 3, 2, 3, 4]) ids.push(start + i);
          }
        }
      }
    }
  const p = new Int16Array(xyz);
  const i = xyz.length / 4 > 65535 ? new Uint32Array(ids) : new Uint16Array(ids);
  return { p, a: new Uint8Array(rgba), i, blocks: streetBlocks(p, i, 1000) };
}

let material: T.ShaderMaterial | undefined;
export function gardenMaterial() {
  return (material ??= new T.ShaderMaterial({
    uniforms: { ...U },
    side: T.DoubleSide,
    vertexShader: `
      attribute vec4 pos4;
      attribute vec4 attr;
      varying vec3 vW;
      varying vec4 vTint;
      void main(){
        vTint=attr;
        vec4 world=modelMatrix*vec4(pos4.xyz,1.);
        vW=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:
      COMMON_FRAG +
      `
      varying vec3 vW;
      varying vec4 vTint;
      void main(){
        vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));
        vec3 tint=pow(vTint.rgb,vec3(2.2));
        if(vTint.a>.5){
          vec2 leaves=vW.xz+vW.y*vec2(.6,-.83);
          float uneven=noise(leaves*.013);
          float grain=noise(leaves*.087);
          tint*=vec3(.86,.95,1.)*(.46+.47*uneven+.56*grain);
          n=normalize(n+vec3(grain-.5,uneven-.5,grain-.5)*.49);
          tint=mix(tint,tint*vec3(1.48,.78,.62),uAutumn*uLeaf*.65);
        }else if(vTint.a>.25){
          vec2 row=vec2(abs(n.z)>.5?vW.x:vW.z,vW.y)/vec2(.222,.076);
          vec2 px=fwidth(row);
          row.x+=.5*mod(floor(row.y),2.);
          vec2 joints=smoothstep(vec2(.478,.441)-px*.5,vec2(.478,.441)+px*.5+.002,abs(fract(row)-.5));
          float nearWall=1.-smoothstep(.42,1.8,px.y);
          float clay=noise((floor(row)+.5)*.216);
          tint=mix(tint*(1.+(clay-.5)*.42*nearWall),vec3(.46,.395,.34),
            .094+nearWall*(max(joints.x,joints.y)-.15)*.59);
        }
        tint=mix(tint,vec3(.86,.88,.92),uSnow*smoothstep(.4,.96,n.y));
        tint=mix(tint,vec3(.73,.7,.64),uPlain);
        gl_FragColor=vec4(fog(lit(tint,n,vW,.96),vW,cameraPosition),1.);
      }`,
  }));
}
