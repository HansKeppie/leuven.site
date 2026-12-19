import { expect, it } from 'vitest';
import * as T from 'three';
import { parkingTrial, stationBay as bay } from '../../../web/src/game/stationBay.ts';
import { parkedCar } from '../../../web/src/game/parkedCar.ts';
import { dutchNavigation } from '../../../web/src/game/navigationLanguage.ts';
import { playableGrid } from './playableGrid.ts';

const c = Math.cos(bay.yaw),
  s = Math.sin(bay.yaw);
function tyre(x: number, z: number) {
  return { px: bay.x + x * c + z * s, pz: bay.z - x * s + z * c };
}
const wheels = [tyre(1.3, -0.74), tyre(1.3, 0.74), tyre(-1.3, -0.74), tyre(-1.3, 0.74)];
const success = '✓ Parked in the bay';
it('requires a reverse approach, four contacts, room for the door and a full stop', () => {
  const trial = parkingTrial();
  const check = (ahead: number, speed: number, tyres = wheels, occupied = false, clear = true, yaw = bay.yaw) =>
    trial.judge(bay.x + c * ahead, bay.z - s * ahead, yaw, speed, tyres, occupied, clear);
  expect(check(0, 0)).toMatch(/Pull forward/);
  expect(check(3, 0)).toMatch(/Reverse/);
  expect(check(0, 0)).not.toBe(success);
  expect(check(3, -1, wheels, true)).toMatch(/occupied/);
  expect(check(1, -5)).toMatch(/Brake/);
  expect(check(0, -0.01)).toMatch(/Brake/);
  expect(check(0, 0, wheels, false, false)).toMatch(/door/);
  for (let i = 0; i < 4; i++) {
    const shifted = wheels.slice();
    shifted[i] = tyre(0, 1.3);
    expect(check(0, 0, shifted)).not.toBe(success);
  }
  expect(check(0, 0, wheels, false, true, bay.yaw + 0.21)).toMatch(/Line up/);
  expect(check(0, 0)).toBe(success);
  expect(dutchNavigation(check(0, 0))).toBe('✓ In het vak geparkeerd');
  expect(check(0, 0, wheels, true)).toMatch(/occupied/);
  expect(check(0, 0)).toBe(success);
  expect(check(0.3, 1)).not.toBe(success);
  check(2.5, -1);
  expect(check(0, 0)).toBe(success);
  trial.reset();
  expect(check(0, 0)).not.toBe(success);
});

it('checks the live traffic and service lane again if someone arrives before exit', () => {
  const nav = playableGrid(),
    scene = new T.Scene(),
    car = parkedCar(scene, () => 29);
  const p = { x: 966.463, z: -152.733, yaw: -1.151, pitch: 0, riding: false, velocity: 0 };
  const traffic: { kind: string; root: T.Object3D }[] = [];
  let service = false;
  const road = { traffic: () => traffic, service: { covers: () => service } };
  const hint = () => car.parkingHint(road, car.prompt(p, nav, road), 0);
  const move = (frames: number, forward = 0, brake = false) => {
    for (let i = 0; i < frames; i++) {
      car.step(p, { ...p, forward, strafe: 0, sprint: false, brake }, nav, road, 1 / 60);
      hint();
    }
  };
  expect(hint()).toBe('');
  car.action(p);
  move(300);
  expect(hint()).toMatch(/Pull forward/);
  move(43, 1);
  move(40, 0, true);
  expect(hint()).toMatch(/Reverse/);
  const actor = new T.Group();
  actor.position.set(bay.x, 29, bay.z);
  traffic.push({ kind: 'walking', root: actor });
  expect(hint()).toMatch(/occupied/);
  traffic.pop();
  for (let i = 0; i < 90 && !hint().startsWith('Brake'); i++) move(1, -1);
  move(4, -1);
  move(40, 0, true);
  expect(hint()).toBe(success);
  service = true;
  expect(hint()).toMatch(/door/);
  service = false;
  expect(hint()).toBe(success);
  car.park();
  expect(hint()).toBe('');
  expect(scene.getObjectByName('Station parking bay')?.visible).toBe(false);
  car.dispose();
  expect(scene.getObjectByName('Station parking bay')).toBeUndefined();
});
