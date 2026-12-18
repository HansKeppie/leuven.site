import { CylinderGeometry, TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { streetModel } from './streetModel.ts';

// One local mesh from pickup to handoff. The golden interior ends below
// the rolled lip so that all the visible tips start inside the paper.
export function paperConeGeometry() {
  const m = streetModel();
  const paper = '#fff1c8';
  const red = '#c7432b';
  m.paint(new CylinderGeometry(0.098, 0.013, 0.224, 24, 1, true), paper);
  m.paint(new CylinderGeometry(0.0965, 0.083, 0.033, 24, 1, true).scale(-1, 1, 1).translate(0, 0.095, 0), '#efcb88');
  m.paint(new TorusGeometry(0.097, 0.002, 5, 24).rotateX(Math.PI / 2).translate(0, 0.112, 0), paper);
  m.disk(0, 0.071, 0, 0.088, 0.079, 0.022, red, 24);
  m.disk(0, 0.051, 0, 0.077, 0.075, 0.004, red, 24);
  m.disk(0, 0.0826, 0, 0.086, 0.084, 0.004, '#ab541a', 24);
  const gold = ['#ffd267', '#f0992b', '#ffc23d', '#ffd468', '#ecac29', '#ffb433'];
  for (let i = 0; i < 42; i++) {
    const a = 2.4 * i,
      r = 0.011 * Math.sqrt(i);
    const height = 0.067 + 0.023 * Math.sin(i * 2.7) + 0.018 * Math.cos(i * 1.12);
    const w = 0.015 + 0.003 * Math.cos(i * 0.83);
    const chip = new RoundedBoxGeometry(w, height, 0.015, 1, 0.002);
    chip
      .translate(0, height * 0.5, 0)
      .rotateY(1.284 * i)
      .rotateZ((-0.32 * r) / 0.071 + 0.08 * Math.sin(i * 1.76))
      .translate(r, 0.078, 0)
      .rotateY(a);
    m.paint(chip, gold[i % gold.length]);
  }
  const geometry = m.finish();
  const p = geometry.getAttribute('position'),
    c = geometry.getAttribute('color');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < 0.075 || Math.hypot(p.getX(i), p.getZ(i)) > 0.092) continue;
    const gain = 0.52 + 0.62 * Math.min(1, Math.max(0, (y - 0.088) / 0.057));
    c.setXYZ(i, c.getX(i) * gain, c.getY(i) * gain, c.getZ(i) * gain);
  }
  return geometry;
}
