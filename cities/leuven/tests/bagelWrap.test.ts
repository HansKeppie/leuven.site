import { expect, it } from 'vitest';
import { MeshStandardMaterial, Vector3 } from 'three';
import { bagelPaper, wrapPose, wrapSeconds } from '../../../web/src/game/bagelWrap.ts';
import { BagelOrder } from '../../../web/src/game/bagelOrder.ts';

it('clears the toppings on the way across and lands on the stack at any refresh rate', () => {
  for (const hz of [15, 30, 60, 144]) {
    for (let frame = 0; frame <= Math.ceil(wrapSeconds * hz); frame++) {
      const pose = wrapPose(frame / hz);
      if (pose.shift > 0.009) expect(pose.lid - pose.stack).toBeGreaterThanOrEqual(0.05399);
      expect(pose.stack).toBeGreaterThanOrEqual(0);
    }
  }
  const final = wrapPose(wrapSeconds);
  expect(final.shift).toBeCloseTo(0.098, 6);
  expect(final.lid - final.stack).toBeCloseTo(0.054, 6);
  expect(final.pitch).toBeCloseTo(0.86, 6);
  expect(final.seal).toBeCloseTo(0, 6);
  expect(wrapPose(10)).toEqual(final);
});

it('folds without stretching the sheet or letting the seal float above it', () => {
  const paper = bagelPaper(new MeshStandardMaterial());
  const attr = paper.mesh.geometry.getAttribute('position');
  const p = new Vector3(),
    q = new Vector3();
  function lengths(time: number) {
    paper.bend(time, 1);
    const lengths = [];
    // Along each flap from the board to the free edge.
    for (let i = 0; i < 4; i++) {
      const start = (i * (attr.count - 4)) / 4;
      let distance = 0;
      for (let j = start + 18; j < start + (attr.count - 4) / 4; j += 18) {
        p.fromBufferAttribute(attr, j - 18);
        q.fromBufferAttribute(attr, j);
        expect(q.y).toBeGreaterThan(0);
        distance += p.distanceTo(q);
      }
      lengths.push(distance);
    }
    return lengths;
  }
  const flat = lengths(0);
  for (const t of [0.5, 0.8, 1, 1.22, 1.34, wrapSeconds]) {
    lengths(t).forEach((value, i) => expect(value).toBeCloseTo(flat[i], 6));
  }
  expect(q.y).toBeCloseTo(0.093, 3);
  expect(q.x).toBeLessThan(0);
  expect(q.y).toBeGreaterThan(0.09);
  paper.mesh.geometry.dispose();
});

it('wraps a cucumber on the third ticket and keeps the selected ingredients for the moving lid', () => {
  const order = new BagelOrder();
  order.take();
  for (let n = 0; n < 3; n++) {
    for (const choice of order.request) order.pick(choice);
    order.pick(order.request[order.row]);
    const stack = order.pieces;
    order.wrap();
    expect(order.layers).toEqual(stack);
    expect(stack.at(-1)).toBe(n === 2 ? 'Cucumber' : 'Tomato');
    order.next();
  }
});
