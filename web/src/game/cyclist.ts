import * as T from 'three';
import { bicycle } from './livingCycles.ts';
import { propModel } from './livingFinish.ts';
import { receiveStreetSun } from './streetLighting.ts';

// +X along the bicycle, +Z to the rider's right. Articulate both knees
// around the pedals so the soles follow the crank throughout a revolution.
export function cyclist(style: number, material: T.Material) {
  const bike = propModel();
  bicycle(bike, 0, style % 3, false, true, true);
  const coat = ['#e05732', '#3c6380', '#e8af38', '#498774'][style % 4];
  const skin = ['#bd7f5e', '#f2be96', '#75422f', '#e3b697'][style % 4];
  const denim = '#233449';
  const oval = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, angle = 0) =>
    bike.paint(new T.SphereGeometry(1, 16, 12).scale(w, h, d).rotateZ(angle).translate(x, y, z), c);
  oval(-0.14, 1.012, 0, 0.151, 0.117, 0.166, denim);
  oval(-0.046, 1.259, 0, 0.144, 0.33, 0.198, coat, -0.35);
  oval(-0.189, 1.308, 0, 0.085, 0.234, 0.163, '#432d27', -0.31);
  oval(-0.244, 1.299, 0, 0.059, 0.179, 0.137, '#ad7557', -0.31);
  bike.rod([0.04, 1.456, 0], [0.098, 1.607, 0], 0.068, skin);
  oval(0.132, 1.644, 0, 0.124, 0.139, 0.108, skin);
  oval(0.104, 1.717, 0, 0.141, 0.092, 0.121, '#422a21');
  oval(0.111, 1.766, 0, 0.168, 0.088, 0.135, style % 2 ? '#e7e5df' : '#374951', -0.12);
  for (const z of [-0.055, 0, 0.055]) oval(0.123, 1.838, z, 0.086, 0.011, 0.014, '#253034', -0.09);
  oval(0.247, 1.625, 0, 0.019, 0.027, 0.02, skin);
  for (const sign of [-1, 1]) {
    const z = sign * 0.185;
    oval(0.114, 1.645, 0.105 * sign, 0.023, 0.033, 0.016, skin);
    oval(0.237, 1.664, 0.045 * sign, 0.009, 0.009, 0.011, '#3b2b26');
    oval(0.079, 1.35, z, 0.065, 0.18, 0.07, coat, 0.28);
    bike.rod([0.12, 1.217, z], [0.294, 1.085, z], 0.044, skin, 14);
    oval(0.3, 1.079, z, 0.06, 0.044, 0.043, skin);
  }
  const root = new T.Group();
  root.add(new T.Mesh(bike.finish(), material));
  const legs = [-1, 1].map((sign) => {
    const shin = propModel(),
      thigh = propModel(),
      shoe = propModel();
    thigh.paint(new T.SphereGeometry(1, 12, 10).scale(0.093, 0.261, 0.079).translate(0, -0.196, 0), denim);
    shin.rod([0, 0, 0], [0, -0.423, 0], 0.055, denim, 14);
    shin.paint(new T.SphereGeometry(0.067, 10, 8), denim);
    shoe.paint(new T.SphereGeometry(1, 12, 8).scale(0.134, 0.054, 0.054).translate(0.046, -0.036, 0), '#ede4d3');
    shoe.box(0.056, -0.105, 0, 0.096, 0.019, 0.102, '#1b2020');
    const parts = [thigh, shin, shoe].map((part) => new T.Mesh(part.finish(), material));
    root.add(...parts);
    return { sign, parts };
  });
  receiveStreetSun(root, true);
  return {
    root,
    update(phase: number) {
      for (const {
        sign,
        parts: [upper, lower, shoe],
      } of legs) {
        const x = -0.076 + sign * 0.161 * Math.cos(phase),
          y = 0.426 + sign * 0.161 * Math.sin(phase),
          z = sign * 0.113;
        const theta = Math.atan2(x + 0.139, 1.019 - y);
        const bend = Math.acos(Math.min(1, Math.hypot(x + 0.139, 1.019 - y) / 0.846));
        upper.position.set(-0.139, 1.019, z);
        upper.rotation.z = theta + bend;
        lower.position.set(-0.139 + 0.423 * Math.sin(theta + bend), 1.019 - 0.423 * Math.cos(theta + bend), z);
        lower.rotation.z = theta - bend;
        shoe.position.set(x, y, z);
      }
    },
  };
}
