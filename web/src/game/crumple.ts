import * as T from 'three';

const { clamp, smoothstep } = T.MathUtils;

// Model coordinates are metres, +X through the bonnet and +Z to the
// passenger side. Always calculate the fold from the undamaged mesh.
// Repeated collisions deepen the same dent without crushing the cabin.
export function crumple(body: T.Mesh, shell: T.BufferGeometry, x: number, z: number, power: number) {
  if (body.geometry === shell) body.geometry = shell.clone();
  const g = body.geometry,
    source = shell.getAttribute('position'),
    target = g.getAttribute('position');
  const paint = g.getAttribute('color'),
    original = shell.getAttribute('color');
  const front = Math.abs(x) > 1.65;
  const radius = 0.74 + power * 0.89;
  for (let i = 0; i < source.count; i++) {
    const u = source.getX(i),
      y = source.getY(i),
      w = source.getZ(i);
    const d = Math.hypot((u - x) * (front ? 1.12 : 0.9), (y - 0.57) * 1.48, (w - z) * (front ? 0.87 : 1.55));
    if (d >= radius) continue;
    const weight = (1 - smoothstep(d, 0.04, radius)) * (1 - smoothstep(y, 0.89, 1.27));
    const dent = weight * (0.062 + 0.38 * power);
    const crease = Math.sin(13 * u + 2.7 * w) * 0.19 + Math.cos(8 * w - 4 * y) * 0.085;
    const dx = front ? -Math.sign(x) * dent : 0;
    const dz = front ? -w * dent * 0.14 : -Math.sign(z) * dent * 0.52;
    const dy = dent * (0.12 + crease + 0.21 * smoothstep(y, 0.44, 0.84));
    target.setXYZ(
      i,
      u + clamp(target.getX(i) - u + dx, -0.46, 0.46),
      y + clamp(target.getY(i) - y + dy, -0.09, 0.21),
      w + clamp(target.getZ(i) - w + dz, -0.22, 0.22),
    );
    if (paint && original) {
      const scuff = 1 - weight * (0.39 + 0.32 * power) * (0.81 + 0.19 * Math.cos(21 * w + 41 * y));
      for (let channel = 0; channel < 3; channel++)
        paint.setComponent(
          i,
          channel,
          Math.max(original.getComponent(i, channel) * 0.15, paint.getComponent(i, channel) * scuff),
        );
    }
  }
  target.needsUpdate = true;
  if (paint) paint.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.computeBoundingBox();
}
