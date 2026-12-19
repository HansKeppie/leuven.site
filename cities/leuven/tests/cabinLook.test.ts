import { expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { cabinLook } from '../../../web/src/game/cabinLook.ts';

it('turns the head without moving the seated eye and returns at the same rate on slow frames', () => {
  function measure(hz: number) {
    const look = cabinLook(),
      camera = new PerspectiveCamera();
    const seat = new Vector3(0.066, 1.42, -0.432);
    camera.position.copy(seat);
    function frame(held: boolean) {
      camera.rotation.set(-0.16, 0, 0, 'YXZ');
      look.apply(camera, 1 / hz, held, false, 0, false);
      expect(camera.position).toEqual(seat);
      return camera.getWorldDirection(new Vector3());
    }
    look.turn(-3, 1.5, false);
    const left = frame(true);
    expect(left.x).toBeLessThan(-0.5);
    expect(left.y).toBeLessThan(-0.84);
    expect(frame(true)).toEqual(left);
    let direction = left;
    for (let i = 0; i < hz / 5; i++) direction = frame(false);
    expect(direction.z).toBeLessThan(-0.9);
    return direction;
  }
  expect(measure(15).distanceTo(measure(60))).toBeLessThan(1e-6);
});

it('limits the mouse-lock pause and releases a keyboard glance immediately in reduced motion', () => {
  const look = cabinLook(),
    camera = new PerspectiveCamera();
  function frame(side = 0, dash = false) {
    camera.rotation.set(0, 0, 0);
    look.apply(camera, 0.1, false, true, side, dash);
    return camera.getWorldDirection(new Vector3());
  }
  look.turn(1.4, 0, true);
  for (let i = 0; i < 6; i++) expect(frame().x).toBeGreaterThan(0.9);
  expect(frame().z).toBeCloseTo(-1);
  expect(frame(1).x).toBeLessThan(-0.9);
  expect(frame(0, true).y).toBeLessThan(-0.6);
  expect(frame().z).toBeCloseTo(-1);
  look.turn(0.8, 0.3, true);
  look.reset();
  expect(frame().z).toBeCloseTo(-1);
});
