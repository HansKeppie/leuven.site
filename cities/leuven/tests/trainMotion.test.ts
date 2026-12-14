import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Group, Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { trainMotion } from '../../../web/src/game/trainMotion.ts';
import { coachSpacing, journeyLength, railProfile, stops, localRail } from '../../../shared/spoorlijn.ts';

const profile = railProfile(() => 24);
async function rig(offset = 0) {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Perrons.glb')).buffer,
    '',
  );
  const cars = [new Group(), new Group(), new Group()];
  const source = (id: string) => (scene.getObjectByName(id) as Mesh).clone();
  const train = trainMotion(cars, profile, offset, source);
  return { cars, train, source };
}
it.each([0, 3.825])('tracks the rails and seals both gangways on the line offset by %i m', async (offset) => {
  const { cars, train, source } = await rig(offset);
  const raw = source('Balg').geometry.attributes.position;
  const rims = Array.from({ length: raw.count }, (_, i) => i).filter((i) => Math.abs(raw.getX(i)) > 0.257);
  expect(rims.length).toBeGreaterThan(7);
  const joins = cars.slice(0, 2).map((car, i) => ({
    car,
    next: cars[i + 1],
    mesh: car.getObjectByName('Balg') as Mesh,
  }));
  const bogies = cars.flatMap((car, k) =>
    car.getObjectsByProperty('name', 'Draaistel').map((frame, j) => ({
      frame,
      dx: (k - 1) * coachSpacing + (j ? 8.112 : -8.112),
    })),
  );
  expect(bogies.length).toBe(6);
  const contact = new Vector3(),
    end = new Vector3();
  let lateral = 0,
    height = 0,
    seal = 0,
    turn = 0;
  const from = offset ? 1780 : 0,
    to = offset ? 2420 : journeyLength;
  for (let m = from; m <= to; m += 0.75) {
    train.move(m);
    for (const g of cars) g.updateMatrixWorld(true);
    for (const { frame, dx } of bogies) {
      turn = Math.max(turn, Math.abs(frame.rotation.y));
      if (frame.children.length !== 2) throw Error('Missing axle');
      for (const [i, w] of frame.children.entries()) {
        const d = m + dx + (i ? 1.104 : -1.104);
        // The rendered rails are three-metre chords, with two steel
        // strips centred 718 mm to either side of the alignment.
        const u = Math.floor(d / 3) * 3;
        const a = profile.at(u),
          b = profile.at(u + 3),
          p = profile.at(d);
        const yaw = Math.atan2(a.z - b.z, b.x - a.x);
        for (const side of [-1, 1]) {
          contact.set(w.position.x, 0, side * 0.718).applyMatrix4(frame.matrixWorld);
          const across = (contact.x - p.x) * Math.sin(yaw) + (contact.z - p.z) * Math.cos(yaw);
          lateral = Math.max(lateral, Math.abs(across - offset - side * 0.718));
          height = Math.max(height, Math.abs(contact.y - p.y));
        }
      }
    }
    for (const { mesh, car, next } of joins) {
      const attr = mesh.geometry.attributes.position;
      for (const i of rims) {
        const start = raw.getX(i) < 0;
        end.set(start ? 11.99 : -11.99, raw.getY(i), raw.getZ(i)).applyMatrix4((start ? car : next).matrixWorld);
        contact.fromBufferAttribute(attr, i).applyMatrix4(mesh.matrixWorld);
        seal = Math.max(seal, contact.distanceTo(end));
      }
    }
  }
  expect(turn).toBeGreaterThan(0.014);
  expect(lateral).toBeLessThan(0.003);
  expect(height).toBeLessThan(0.002);
  expect(seal).toBeLessThan(0.0001);
  train.dispose();
});
it('rolls both ways, stays still at the platform and only extends the six steps on the platform side', async () => {
  const { train, cars } = await rig();
  for (const [i, station] of stops.entries()) {
    const arrival = journeyLength * i,
      dir = station.side;
    train.move(arrival);
    train.steps(i, 1);
    const wheels = cars.flatMap((car) => car.getObjectsByProperty('name', 'Wielas'));
    expect(wheels.length).toBe(12);
    const spin = wheels.map((w) => w.rotation.z);
    train.move(arrival);
    expect(wheels.map((w) => w.rotation.z)).toEqual(spin);
    const steps = cars.flatMap((car) => car.getObjectsByProperty('name', 'Trede'));
    const deployed = steps.filter((s) => dir * s.position.z > 1.5);
    expect(steps.length).toBe(12);
    expect(deployed.length).toBe(6);
    for (const step of deployed)
      for (const edge of [-0.893, 0.893]) {
        const p = step.localToWorld(new Vector3(edge, 0.826, 0));
        const { d } = localRail(i, p);
        const gap = (i ? 1.914 : 1.905) - d * dir;
        expect(gap).toBeGreaterThan(0.025);
        expect(gap).toBeLessThan(0.06);
        expect(p.y - station.y).toBeCloseTo(0.826, 2);
      }
    train.steps(i, 0);
    expect(steps.every((s) => Math.abs(s.position.z) < 1.43)).toBe(true);
    train.move(arrival + dir * 0.6);
    for (const [k, w] of wheels.entries()) expect(0.415 * (spin[k] - w.rotation.z)).toBeCloseTo(dir * 0.6, 3);
  }
  train.dispose();
});
