import { Frustum, Matrix4, PerspectiveCamera, Plane, Sphere, Vector3, Vector4 } from 'three';

/** Match the two sections of the same tile at their quantized shoreline. */
export function streetBankIndices(
  land: Int16Array, materials: Uint8Array, faces: Uint16Array | Uint32Array, water: Int16Array,
) {
  const key = (x: number, z: number) => (x + 32768) * 65536 + z + 32768;
  const levels = new Map<number, number>();
  for (let i = 0; i < water.length; i += 4) {
    const id = key(water[i], water[i + 2]);
    levels.set(id, Math.max(levels.get(id) ?? 0, water[i + 1]));
  }
  const waterAt = (x: number, z: number) => {
    const exact = levels.get(key(x, z));
    if (exact !== undefined) return exact;
    // Tessellation can insert an edge point in one mesh only. Accept a
    // nearest sample within one metre and keep genuinely dry edges unmarked.
    let bestDistance = 16 ** 2 + 1, level = 0;
    for (let dz = -16; dz <= 16; dz++) for (let dx = -16; dx <= 16; dx++) {
      const distance = dx * dx + dz * dz;
      if (distance >= bestDistance) continue;
      const candidate = levels.get(key(x + dx, z + dz));
      if (candidate === undefined) continue;
      level = candidate;
      bestDistance = distance;
    }
    return level;
  };
  // The fourth land coordinate is spare on seawall triangles. Keep the
  // original world-space position and stash the local water height there.
  for (let i = 0; i < land.length; i += 4) {
    if (materials[i] === 21) land[i + 3] = waterAt(land[i], land[i + 2]);
  }
  const indices: number[] = [];
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2];
    if (materials[a * 4] !== 21 || materials[b * 4] !== 21 || materials[c * 4] !== 21) continue;
    const level = land[a * 4 + 3] || land[b * 4 + 3] || land[c * 4 + 3];
    land[a * 4 + 3] ||= level;
    land[b * 4 + 3] ||= level;
    land[c * 4 + 3] ||= level;
    indices.push(a, b, c);
  }
  return faces instanceof Uint16Array ? Uint16Array.from(indices) : Uint32Array.from(indices);
}

/** Retain small bounds for picking a nearby reflection plane after tile upload. */
export function streetWaterPatches(vertices: Int16Array, x0: number, z0: number) {
  const cells = new Map<number, [number, number, number, number, number, number]>();
  for (let i = 0; i < vertices.length; i += 4) {
    const x = vertices[i] / 16, y = vertices[i + 1] / 16, z = vertices[i + 2] / 16;
    const key = Math.floor(x / 12) * 1024 + Math.floor(z / 12);
    const bounds = cells.get(key);
    if (!bounds) cells.set(key, [x, y, z, x, y, z]);
    else {
      bounds[0] = Math.min(bounds[0], x);
      bounds[1] = Math.min(bounds[1], y);
      bounds[2] = Math.min(bounds[2], z);
      bounds[3] = Math.max(bounds[3], x);
      bounds[4] = Math.max(bounds[4], y);
      bounds[5] = Math.max(bounds[5], z);
    }
  }
  const result: number[] = [];
  for (const [x, y, z, x1, y1, z1] of cells.values()) {
    if (y1 - y > .48) continue;
    result.push(x0 + (x + x1) / 2, (y + y1) / 2, z0 + (z + z1) / 2, Math.hypot(x1 - x, z1 - z) / 2 + 1);
  }
  return Float32Array.from(result);
}

export class StreetWaterView {
  private readonly bounds = new Sphere();
  private readonly mirror = new Matrix4();
  private readonly clip = new Plane(new Vector3(0, 1, 0), 0);
  private readonly equation = new Vector4();
  private readonly corner = new Vector4();

  level(tiles: Iterable<Float32Array>, camera: PerspectiveCamera, frustum: Frustum) {
    let bestDistance = 49 ** 2, level: number | undefined;
    const center = this.bounds.center;
    for (const patches of tiles) {
      for (let i = 0; i < patches.length; i += 4) {
        center.fromArray(patches, i);
        const distance = center.distanceToSquared(camera.position);
        if (distance >= bestDistance || center.y > camera.position.y - .24) continue;
        this.bounds.radius = patches[i + 3];
        if (!frustum.intersectsSphere(this.bounds)) continue;
        level = center.y;
        bestDistance = distance;
      }
    }
    return level;
  }

  reflect(source: PerspectiveCamera, target: PerspectiveCamera, height: number) {
    this.mirror.set(1, 0, 0, 0, 0, -1, 0, height * 2, 0, 0, 1, 0, 0, 0, 0, 1);
    target.matrixAutoUpdate = false;
    target.matrixWorldAutoUpdate = false;
    target.matrixWorld.multiplyMatrices(this.mirror, source.matrixWorld);
    target.matrixWorldInverse.copy(target.matrixWorld).invert();
    target.projectionMatrix.copy(source.projectionMatrix);

    // Clip the mirrored view against the actual local water elevation.
    this.clip.normal.set(0, 1, 0);
    this.clip.constant = -height - .025;
    this.clip.applyMatrix4(target.matrixWorldInverse);
    this.equation.set(this.clip.normal.x, this.clip.normal.y, this.clip.normal.z, this.clip.constant);
    const p = target.projectionMatrix.elements;
    this.corner.set((Math.sign(this.equation.x) + p[8]) / p[0], (Math.sign(this.equation.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    this.equation.multiplyScalar(2 / this.equation.dot(this.corner));
    p[2] = this.equation.x;
    p[6] = this.equation.y;
    p[10] = this.equation.z + 1;
    p[14] = this.equation.w;
    target.projectionMatrixInverse.copy(target.projectionMatrix).invert();
  }
}
