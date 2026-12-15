import { MathUtils, type BufferGeometry } from 'three';

const tailored = new WeakMap<BufferGeometry, BufferGeometry>();

// Both pieces of the coat (including its collar, studs and pocket welts)
// and the trousers share Survivor's upright, arms-out bind space. Shape
// them together before skinning so the same clips still fit both builds.
export function broadFit(source: BufferGeometry) {
  const existing = tailored.get(source);
  if (existing) return existing;
  const cut = source.clone();
  const p = cut.getAttribute('position');
  const { smoothstep } = MathUtils;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const radius = Math.abs(x);
    // Keep the entire cuff, ankle and neck unchanged. Ease off before
    // the arms turn down over the sides of the chest.
    const body = smoothstep(y, 0.43, 1.53) * (1 - smoothstep(y, 2.37, 2.8)) * (1 - smoothstep(radius, 0.29, 0.64));
    const waist = 1 - smoothstep(y, 1.95, 2.46);
    const width = 0.18 + 0.12 * waist;
    const depth = z < 0 ? 0.21 : 0.36 + 0.23 * waist;
    p.setXYZ(i, x * (1 + width * body), y, z * (1 + depth * body));
  }
  cut.computeVertexNormals();
  cut.computeBoundingBox();
  cut.computeBoundingSphere();
  cut.name = 'Broad fit';
  tailored.set(source, cut);
  return cut;
}
