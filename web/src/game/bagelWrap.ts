import {
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Float32BufferAttribute,
  MathUtils,
  Mesh,
  type Material,
} from 'three';
import { noshPlan } from '../../../shared/nosh.ts';
import { bagelLayer } from './bagelOrder.ts';

export const wrapSeconds = 1.65;
export const wrapTime = { value: 0 };
const smooth = MathUtils.smoothstep;

// The lid must clear the highest seed before the two rings overlap.
// The paper slips underneath while the stack is off the board.
export function wrapPose(time: number) {
  const centre = smooth(time, 0.095, 0.465);
  const stack = Math.sin(Math.PI * smooth(time, 0.11, 0.56)) * 0.014 + 0.001 * centre;
  const lid = 0.108 * smooth(time, 0, 0.225) - 0.054 * smooth(time, 0.26, 0.535);
  const lift = smooth(time, 1.39, 1.55);
  const press = Math.sin(Math.PI * smooth(time, 1.53, wrapSeconds));
  const view = smooth(time, 0, 0.52);
  // Make headroom for the lid and the high edge of the second flap.
  const clearance = smooth(time, 0, 0.25) * (1 - smooth(time, 1.26, 1.63));
  return {
    shift: centre * 0.098,
    stack,
    lid: lid + stack,
    paper: smooth(time, 0.18, 0.45),
    seal: 0.07 * (1 - lift) - 0.001 * press,
    pitch: 0.86 - 0.52 * Math.sin(Math.PI * smooth(time, 0, 1.04)),
    range: 0.478 + 0.064 * view + 0.131 * clearance,
    aim: 1.133 + 0.024 * view + 0.048 * clearance,
  };
}

const panels = [
  // The short ends tuck in first. Leave room for successive paper layers.
  { side: false, sign: -1, start: 0.45, height: 0.088, length: 0.037 },
  { side: false, sign: 1, start: 0.55, height: 0.088, length: 0.037 },
  { side: true, sign: -1, start: 0.76, height: 0.0905, length: 0.098 },
  { side: true, sign: 1, start: 0.96, height: 0.093, length: 0.104 },
];
const steps = 26;
const across = [-0.094, -0.082, -0.036, -0.032, -0.027, 0.027, 0.032, 0.036, 0.082, 0.094];

// One reusable sheet. Integrating a unit tangent preserves the stock length
// around the rounded shoulders. Duplicate the columns at the printed stripes.
export function bagelPaper(material: Material) {
  const stride = 2 * (across.length - 1);
  const base = panels.length * (steps + 1) * stride;
  const count = base + 4;
  const attribute = () => new Float32BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
  const positions = attribute(),
    colours = attribute(),
    normals = attribute();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', colours);
  geometry.setAttribute('normal', normals);
  const indices = [base, base + 1, base + 2, base, base + 2, base + 3];
  for (let i = 0; i < base; i += 2) {
    if (Math.floor(i / stride) % (steps + 1) === steps) continue;
    indices.push(i, i + 1, i + stride, i + 1, i + stride + 1, i + stride);
  }
  geometry.setIndex(indices);
  const mesh = new Mesh(geometry, material);
  mesh.name = 'Nosh_BagelPaper_Room';
  mesh.layers.set(bagelLayer);
  mesh.frustumCulled = false;
  const depth = noshPlan.counter - 0.229;
  mesh.position.set(0.625 - noshPlan.skew * depth, 1.109 + noshPlan.floor, depth);
  const stock = new Color(0xf5dfb8),
    stripe = new Color(0x23505a),
    trim = new Color(0xd99850);
  // The uncreased square is visible through the hole in the bagel.
  for (let i = 0; i < 4; i++) {
    positions.setXYZ(base + i, i < 2 ? -0.094 : 0.094, 0.001, i === 0 || i === 3 ? -0.094 : 0.094);
    normals.setXYZ(base + i, 0, 1, 0);
    colours.setXYZ(base + i, stock.r * 0.4, stock.g * 0.4, stock.b * 0.4);
  }
  function bend(time: number, slide: number) {
    mesh.position.z = depth + 0.405 * (1 - slide);
    let at = 0;
    for (const { side, sign, start, height, length } of panels) {
      const t = time - start;
      const rise = smooth(t, 0, 0.23);
      let offset = 0.094,
        y = 0.001;
      for (let j = 0; j <= steps; j++) {
        const d = Math.max(0, j - 14) / (steps - 14);
        const fold = smooth(t, 0.14 + 0.056 * d, 0.39 + 0.056 * d);
        const angle = ((rise + fold * smooth(j, 10, 14)) * Math.PI) / 2;
        if (j) {
          const step = j <= 10 ? (height - 0.0138) / 10 : j <= 14 ? 0.005 : length / (steps - 14);
          const tangent = j > 10 && j <= 14 ? ((rise + (fold * (j - 10.5)) / 4) * Math.PI) / 2 : angle;
          offset += step * Math.cos(tangent);
          y += step * Math.sin(tangent);
        }
        // The free edge darkens the first flap as the second comes down.
        const edge = 0.094 - 0.117 * smooth(time, 1.17, 1.41);
        const shadow =
          side && sign < 0 ? 1 - 0.52 * smooth(time, 1.18, 1.38) * Math.exp(-Math.abs(offset + edge) * 117) : 1;
        const shade = shadow * (0.57 + 0.43 * smooth(y, 0, height)) * (1 - 0.24 * fold * Math.exp(-Math.abs(j - 11)));
        const nx = -sign * Math.sin(angle),
          ny = Math.cos(angle);
        for (let k = 0; k < across.length - 1; k++) {
          const ink = side && Math.abs(across[k] + across[k + 1]) < 0.066 ? (k === 4 ? stripe : trim) : stock;
          for (let i = k; i <= k + 1; i++) {
            const u = across[i] * (1 - (side ? 0.062 : 0.29) * d);
            const v = sign * offset;
            positions.setXYZ(at, side ? v : u, y, side ? u : v);
            normals.setXYZ(at, side ? nx : 0, ny, side ? 0 : nx);
            colours.setXYZ(at++, ink.r * shade, ink.g * shade, ink.b * shade);
          }
        }
      }
    }
    positions.needsUpdate = colours.needsUpdate = normals.needsUpdate = true;
  }
  return { mesh, bend };
}
