import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { emergencyRoom as room, spoedPlan } from '../../../shared/spoed.ts';
import { chairTrip, waitingRoom } from '../../../web/src/game/spoedVisitors.ts';
import { slidingDoors } from '../../../web/src/game/spoedLobby.ts';

async function reception() {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Spoed.glb')).buffer,
    '',
  );
  const visitors = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/SpoedVisitors.glb')).buffer,
    '',
  );
  scene.add(visitors.scene);
  const get = (name: string) => scene.getObjectByName('Spoed_' + name + '_Visitor')!;
  const tick = slidingDoors(scene, waitingRoom(scene));
  const panel = scene.getObjectByName('Spoed_West_Lobby')!;
  return { get, tick, panel };
}

it.each([15, 30, 60])('rolls both ways, yields at the entrance and holds the desk for a greeting at %i Hz', (fps) => {
  const trip = chairTrip();
  let time = 0,
    stopped = 0,
    desk = 0,
    exited = false,
    rotation = 0;
  let minGap = Infinity;
  for (let i = 0; i < 50 * fps; i++) {
    const pose = trip(1 / fps, (u, d) => time < 11 && Math.abs(d - spoedPlan.door) < 0.77);
    time += 1 / fps;
    if (time < 11) minGap = Math.min(minGap, pose.d - spoedPlan.door);
    if (time > 9 && time < 11 && pose.advance === 0) stopped++;
    if (pose.atDesk) desk++;
    if (desk && pose.d > -5 && pose.phase === 'wait') exited = true;
    rotation += Math.abs(pose.angle);
  }
  expect(minGap).toBeGreaterThan(1.13);
  expect(stopped).toBeGreaterThan(fps);
  expect(desk / fps).toBeCloseTo(6.4, 0);
  expect(exited).toBe(true);
  expect(rotation).toBeGreaterThanOrEqual(Math.PI - 0.001);
});

it('stays clear of a player in the doorway and rolls on the floor through the moving panes', async () => {
  const { get, tick, panel } = await reception();
  const eye = room.at(-0.91, spoedPlan.door);
  const rider = get('Rider'),
    wheel = get('LeftWheel'),
    caster = get('LeftCaster'),
    elbow = get('LeftLower');
  const palm = new Vector3(),
    centre = new Vector3();
  let crossed = 0,
    closest = Infinity,
    largestError = 0,
    handOnRim = 0;
  for (let i = 0; i < 875; i++) {
    const previous = rider.position.z;
    tick({ eye, visitor: i < 170 ? eye : room.at(0.6, -14), motionStep: 1 / 20 });
    if (Math.abs(rider.position.z - previous) > 1e-5) {
      const forward = new Vector3(0, 0, 1).applyQuaternion(rider.quaternion);
      expect(forward.z * Math.sign(rider.position.z - previous)).toBeGreaterThan(.999);
    }
    if (i < 170) closest = Math.min(closest, rider.position.z - spoedPlan.door);
    if (Math.abs(rider.position.z - spoedPlan.door) < 0.7) {
      crossed++;
      expect(panel.position.x).toBeLessThan(-1.5);
    }
    const error = Math.abs(wheel.position.y + rider.position.y - 0.313 - spoedPlan.floor);
    const small = Math.abs(caster.position.y + rider.position.y - 0.078 - spoedPlan.floor);
    largestError = Math.max(largestError, error, small);
    palm.set(0, 1, 0).multiply(elbow.scale).applyQuaternion(elbow.quaternion).add(elbow.position);
    centre.copy(wheel.position);
    centre.x -= 0.04;
    if (Math.abs(palm.x - centre.x) < 0.00001) {
      handOnRim++;
      largestError = Math.max(largestError, Math.abs(palm.distanceTo(centre) - 0.263));
    }
  }
  expect(crossed).toBeGreaterThan(48);
  expect(closest).toBeGreaterThan(1.13);
  expect(handOnRim).toBeGreaterThan(200);
  expect(largestError).toBeLessThan(0.0001);
  expect(wheel.rotation.x - get('RightWheel').rotation.x).toBeCloseTo((-2 * 0.278 * Math.PI) / 0.313, 3);
});

it('looks up at check-in, then holds all motion while the player uses reduced motion', async () => {
  const { get, tick } = await reception();
  const gaze = get('StaffHead'),
    rider = get('Rider'),
    reader = get('ReaderHead');
  for (let i = 0; i < 45; i++) tick({ eye: room.at(0, -14), motionStep: 1 / 30 });
  expect(gaze.rotation.y).toBeLessThan(-0.44);
  for (let i = 0; i < 65; i++) tick({ eye: room.at(0.3, -18), motionStep: 1 / 30 });
  expect(gaze.rotation.y).toBeGreaterThan(0.38);
  expect(gaze.rotation.x).toBeLessThan(-0.08);
  const before = [gaze.rotation.x, rider.position.z, reader.rotation.x];
  for (let i = 0; i < 120; i++) tick({ eye: room.at(0, -10), motionStep: 0 });
  expect([gaze.rotation.x, rider.position.z, reader.rotation.x]).toEqual(before);
});
