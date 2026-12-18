/** World-space metres, x east and z south. Yaw uses the Three.js camera convention. */
export interface Point {
  x: number;
  z: number;
}
export interface RoamDrop extends Point {
  yaw: number;
}
export interface Point3 extends Point {
  y: number;
}
export type GroundFinish = 'asphalt' | 'pavers' | 'soil';
export interface GameInput {
  forward: number;
  strafe: number;
  yaw: number;
  pitch: number;
  sprint: boolean;
}
export interface Explorer extends RoamDrop {
  pitch: number;
  riding: boolean;
  velocity: number;
}
export const STREET_LIGHT_MODES = ['live', 'day', 'night', 'dusk', 'morning'] as const;
export type StreetLightMode = typeof STREET_LIGHT_MODES[number];
export const STREET_EYE_HEIGHT = 1.72;
export const JUMP_DURATION_MS = 750;
/** Vertical displacement in metres for a short jump from the walking surface. */
export function jumpLift(start: number | undefined, now: number) {
  const phase = Math.max(0, Math.min(1, (now - (start ?? -Infinity)) / JUMP_DURATION_MS));
  return 3.4 * phase * (1 - phase);
}

export interface GridFile {
  x0: number;
  z0: number;
  width: number;
  height: number;
  step: number;
  boundary?: readonly (readonly [number, number])[];
  bits: string;
}
export interface Fixture extends Point {
  vacant?: boolean;
  radius: number;
  parts: readonly { radius: number; bottom: number; top: number }[];
}
const fixtureClearance = .26;
export const WALK_CLEARANCE_SUBDIVISIONS = 6;
export const WALK_CLEARANCE_FILE = 'walk-clearance.bin';
export class WalkGrid {
  private readonly fixturesByCell = new Map<number, Fixture[]>();
  private readonly obstacles = new Set<number>();
  private readonly removable = new Map<number, Fixture[]>();
  private readonly clearance?: Uint8Array;
  constructor(
    readonly grid: Omit<GridFile, 'bits'>,
    readonly bits: Uint8Array,
    readonly fixtures: readonly Fixture[] = [],
    clearance?: Uint8Array,
    private readonly clearanceGrid: Omit<GridFile, 'bits'> = grid,
    private readonly extraGround?: (p: Point) => boolean,
  ) {
    const { step } = grid;
    const subcells = clearanceGrid.width * clearanceGrid.height * WALK_CLEARANCE_SUBDIVISIONS ** 2;
    if (clearance?.byteLength === Math.ceil(subcells / 8)) this.clearance = clearance;
    for (const fixture of fixtures) {
      const clearance = fixture.radius + fixtureClearance;
      const minX = Math.max(0, Math.floor((fixture.x - clearance - grid.x0) / step));
      const maxX = Math.min(grid.width - 1, Math.floor((fixture.x + clearance - grid.x0) / step));
      const minZ = Math.max(0, Math.floor((fixture.z - clearance - grid.z0) / step));
      const maxZ = Math.min(grid.height - 1, Math.floor((fixture.z + clearance - grid.z0) / step));
      for (let z = minZ; z <= maxZ; z++)
        for (let x = minX; x <= maxX; x++) {
          const cell = z * grid.width + x,
            list = this.fixturesByCell.get(cell);
          if (list) list.push(fixture);
          else this.fixturesByCell.set(cell, [fixture]);
        }
      const cells = Math.ceil(clearance / step);
      const center = this.index(fixture);
      if (center < 0) continue;
      const snapped = this.point(center);
      const mark = (i: number) => {
        if (fixture.vacant === undefined) this.obstacles.add(i);
        else {
          const list = this.removable.get(i);
          if (list) list.push(fixture);
          else this.removable.set(i, [fixture]);
        }
      };
      mark(center);
      for (let z = -cells; z <= cells; z++)
        for (let x = -cells; x <= cells; x++) {
          const point = { x: snapped.x + x * step, z: snapped.z + z * step };
          if (Math.hypot(point.x - fixture.x, point.z - fixture.z) > clearance) continue;
          const index = this.index(point);
          if (index >= 0 && index !== center) mark(index);
        }
    }
  }
  /** Temporary street events share both survey grids with the ordinary city. */
  withFixtures(additions: readonly Fixture[]) {
    return new WalkGrid(
      this.grid,
      this.bits,
      [...this.fixtures, ...additions],
      this.clearance,
      this.clearanceGrid,
      this.extraGround,
    );
  }
  index({ x, z }: Point) {
    const { x0, z0, width, height, step } = this.grid;
    const i = Math.floor((x - x0) / step),
      j = Math.floor((z - z0) / step);
    return i >= 0 && i < width && j >= 0 && j < height ? j * width + i : -1;
  }
  open(i: number) {
    return (
      this.groundOpen(i) &&
      !this.obstacles.has(i) &&
      !this.removable.get(i)?.some((f) => !f.vacant) &&
      (!this.clearance || this.wallClear(this.point(i)))
    );
  }
  groundOpen(i: number) {
    return i >= 0 && i < this.grid.width * this.grid.height && !!(this.bits[i >> 3] & (1 << (i & 7)));
  }
  positionOpen(p: Point, ignore?: readonly Fixture[]) {
    const cell = this.index(p);
    // A whole outer grid cell can be blocked by a sliver of façade.
    // Surveyed footways can recover that space, never a wall or a fixture.
    const ground = this.groundOpen(cell) || (cell >= 0 && this.extraGround?.(p) === true);
    return (
      ground &&
      this.wallClear(p) &&
      !this.fixturesByCell
        .get(cell)
        ?.some(
          (f) =>
            !f.vacant &&
            !ignore?.includes(f) &&
            (p.x - f.x) ** 2 + (p.z - f.z) ** 2 < (f.radius + fixtureClearance) ** 2,
        )
    );
  }
  wallClear(p: Point) {
    if (!this.clearance) return true;
    const { x0, z0, width, height, step } = this.clearanceGrid;
    const fineStep = step / WALK_CLEARANCE_SUBDIVISIONS;
    const x = Math.floor((p.x - x0) / fineStep);
    const z = Math.floor((p.z - z0) / fineStep);
    if (x < 0 || z < 0 || x >= width * WALK_CLEARANCE_SUBDIVISIONS || z >= height * WALK_CLEARANCE_SUBDIVISIONS)
      return true;
    const i = z * width * WALK_CLEARANCE_SUBDIVISIONS + x;
    return !(this.clearance[i >> 3] & (1 << (i & 7)));
  }
  point(i: number): Point {
    const { x0, z0, step, width } = this.grid;
    return { x: x0 + ((i % width) + 0.5) * step, z: z0 + (Math.floor(i / width) + 0.5) * step };
  }
  nearest(p: Point) {
    const { width, height, step, x0, z0 } = this.grid;
    // Search successive perimeters around the drop. Pre-indexing tens of
    // millions of open cells would swamp a phone just to place one visitor.
    const px = Math.max(-1, Math.min(width, (p.x - x0) / step - 0.5));
    const pz = Math.max(-1, Math.min(height, (p.z - z0) / step - 0.5));
    const cx = Math.round(px),
      cz = Math.round(pz);
    let distance = Infinity,
      best = -1;
    const visit = (x: number, z: number) => {
      if (x < 0 || z < 0 || x >= width || z >= height) return;
      const d = (x - px) ** 2 + (z - pz) ** 2;
      if (d < distance && this.open(z * width + x)) {
        best = z * width + x;
        distance = d;
      }
    };
    visit(cx, cz);
    for (let r = 1; r <= Math.max(width, height) && (r - 0.5) ** 2 <= distance; r++) {
      for (let i = -r; i <= r; i++) {
        visit(cx + i, cz - r);
        visit(cx + i, cz + r);
        if (Math.abs(i) < r) {
          visit(cx - r, cz + i);
          visit(cx + r, cz + i);
        }
      }
    }
    if (best < 0) throw new Error('Empty walking surface');
    return this.point(best);
  }
  neighbors(i: number) {
    const w = this.grid.width;
    return [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter((n) => this.open(n));
  }
  move(p: Point, dx: number, dz: number) {
    const step = this.grid.step * (this.clearance ? 0.9 / WALK_CLEARANCE_SUBDIVISIONS : 0.45);
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / step));
    for (let i = 0; i < steps; i++) {
      const x = p.x + dx / steps,
        z = p.z + dz / steps;
      if (this.positionOpen({ x, z: p.z })) p.x = x;
      if (this.positionOpen({ x: p.x, z })) p.z = z;
    }
  }
}
export function moveRunner(nav: Pick<WalkGrid, 'move'>, player: Explorer, input: GameInput, dt: number) {
  player.yaw = input.yaw;
  player.pitch = input.pitch;
  if (player.riding) {
    const target = input.forward * (input.forward < 0 ? 4 : input.sprint ? 15 : 10);
    const v = player.velocity ?? 0;
    const limit = dt * (Math.abs(target) < Math.abs(v) || target * v < 0 ? 16 : 8);
    player.velocity = v + Math.max(-limit, Math.min(limit, target - v));
    const dx = Math.cos(input.yaw), dz = Math.sin(input.yaw);
    const startX = player.x, startZ = player.z;
    nav.move(player, dt * (input.strafe * 3 * dx - player.velocity * dz),
      dt * (-player.velocity * dx - input.strafe * 3 * dz));
    if (Math.hypot(player.x - startX, player.z - startZ) < Math.abs(player.velocity * dt) * .2)
      player.velocity = 0;
    return;
  }
  const speed = ((input.sprint ? 6.8 : 2.45) * dt) / Math.max(1, Math.hypot(input.forward, input.strafe));
  const sin = Math.sin(input.yaw),
    cos = Math.cos(input.yaw);
  nav.move(
    player,
    (input.strafe * cos - input.forward * sin) * speed,
    (-input.forward * cos - input.strafe * sin) * speed,
  );
}

/** Test the same floor and fixture clearances as movement, including diagonal shortcuts. */
export function clearPath(nav: Pick<WalkGrid, 'positionOpen'>, from: Point, to: Point, spacing = .24) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const steps = Math.ceil(Math.hypot(dx, dz) / spacing);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!nav.positionOpen({ x: from.x + dx * t, z: from.z + dz * t })) return false;
  }
  return true;
}

export function cityGrid(data: ArrayBuffer) {
  const view = new DataView(data);
  const x0 = view.getFloat64(0,true), z0 = view.getFloat64(8,true);
  const width = view.getUint32(16,true), height = view.getUint32(20,true), step = view.getFloat64(24,true);
  if (!width || !height || !(step > 0) || Math.ceil(width * height / 8) !== data.byteLength - 32)
    throw Error('Invalid Leuven walking surface');
  const east = x0+width*step, south = z0+height*step;
  const boundary: [number,number][] = [[x0,z0],[east,z0],[east,south],[x0,south],[x0,z0]];
  return { grid: {x0,z0,width,height,step,boundary}, bits: new Uint8Array(data,32) };
}
