import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { playerKit, prepareCyclists, riderSkin } from '../../../web/src/game/riderSkin.ts';
import { pullCyclist } from '../../../web/src/game/pullCyclist.ts';
import { cyclistWalk } from '../../../web/src/game/cyclistWalk.ts';
import { cycleClips } from '../../../web/src/game/survivorRun.ts';
import { grip, maxSteer, pedal, steeringTime } from '../../../web/src/game/cycleFit.ts';
import { cyclist, cyclistShape, frameShape } from '../../../web/src/game/cyclist.ts';
import { finish } from '../../../web/src/game/livingFinish.ts';

const loader = new GLTFLoader();
const { scene } = await loader.parseAsync(
  Uint8Array.from(readFileSync('cities/leuven/static/game/Cyclists.glb')).buffer,
  '',
);
prepareCyclists(scene);

it('keeps the riding lights on the fork and luggage rack at both distances', () => {
  const bike = cyclistShape(0);
  const empty = frameShape(0, true, false);
  try {
    const { finishKind, skinIndex } = bike.geometry.attributes;
    for (const [light, bone] of [[finish.cycleFront, 'Fork'], [finish.cycleRear, 'Frame']] as const) {
      const first = finishKind.array.indexOf(light);
      expect(first).toBeGreaterThan(-1);
      expect(bike.names[skinIndex.getX(first)]).toBe(bone);
      expect(bike.distant!.index!.array.slice(0, bike.distant!.drawRange.count)).toContain(first);
      expect(empty.geometry.attributes.finishKind.array).not.toContain(light);
    }
  } finally {
    bike.geometry.dispose();
    empty.geometry.dispose();
  }
});

it.each([0, 1, 2, 3])('simplifies distant riders of style %i without dropping parts from a nearby rider', (style) => {
  const shape = cyclistShape(style);
  const mat = new T.MeshStandardMaterial();
  const a = cyclist(shape, mat, 0), b = cyclist(shape, mat, 0.1);
  a.update(0.1, 0.4, 0, false, 40);
  const far = a.root.geometry;
  expect(far).toBe(shape.distant);
  expect(b.root.geometry).toBe(shape.geometry);
  expect(far.index).toBe(shape.geometry.index);
  expect(far.attributes.position).toBe(shape.geometry.attributes.position);
  const count = far.drawRange.count;
  expect(count % 3).toBe(0);
  expect(count).toBeLessThan(far.index!.count);
  // A vertex used on both sides of the cut would leave a hole.
  const indices = far.index!.array;
  const base = new Set(indices.slice(0, count));
  expect(indices.slice(count).some((i) => base.has(i))).toBe(false);
  a.update(0.1, 0.4, 0, false, 24);
  expect(a.root.geometry).toBe(far);
  a.update(0.1, 0.4, 0, false, 15);
  expect(a.root.geometry).toBe(b.root.geometry);
  const empty = frameShape(style, true, false);
  expect(empty.geometry.index!.count).toBeLessThan(count);
  expect(empty.names).toEqual(shape.names);
  expect(new Set(empty.geometry.attributes.finishKind.array).has(finish.skin)).toBe(false);
  empty.geometry.dispose();
  shape.geometry.dispose();
  mat.dispose();
});

it.each([0, 1, 2, 3])('keeps rider %i surface finishes when combining the Blender skin with the bicycle', (style) => {
  const { geometry } = cyclistShape(style);
  const { finishKind, position } = geometry.attributes;
  expect(finishKind.count).toBe(position.count);
  expect(geometry.hasAttribute('_finish')).toBe(false);
  const surfaces = new Set(finishKind.array);
  for (const kind of [finish.skin, finish.hair, finish.helmet, finish.outerwear]) {
    expect(surfaces.has(kind)).toBe(true);
  }
  // Interpolating different material codes across a triangle can turn the
  // edges of clothing into lamps, which glow in dark streets.
  const indices = geometry.getIndex()!;
  for (let i = 0; i < indices.count; i += 3) {
    const kind = finishKind.getX(indices.getX(i));
    if (kind !== finishKind.getX(indices.getX(i + 1)) || kind !== finishKind.getX(indices.getX(i + 2)))
      throw Error('Mixed finishes on triangle ' + i / 3);
  }
});

it.each([0, 1, 2, 3])('keeps the reflective inserts on commuter %i’s moving shins', (style) => {
  const { geometry, distant, names } = cyclistShape(style);
  const { finishKind, skinIndex, skinWeight } = geometry.attributes;
  const bones = new Set<string>();
  const far = new Set(geometry.index!.array.slice(0, distant!.drawRange.count));
  for (let i = 0; i < finishKind.count; i++) {
    if (finishKind.getX(i) !== finish.ankleTape) continue;
    expect(skinWeight.getX(i)).toBe(1);
    expect(far.has(i)).toBe(true);
    bones.add(names[skinIndex.getX(i)]);
  }
  expect([...bones].sort()).toEqual(style % 2 ? ['Shin 1'] : ['Shin -1', 'Shin 1']);
  geometry.dispose();
  const empty = frameShape(style, true, true);
  expect(new Set(empty.geometry.attributes.finishKind.array).has(finish.ankleTape)).toBe(false);
  empty.geometry.dispose();
});

it('ships independent Blender skins with shared weights over the bending joints', () => {
  const skins = ['Commuter0', 'Commuter1', 'Commuter2', 'Commuter3', 'PlayerKit'].map((name) => riderSkin(scene, name));
  expect(new Set(skins.map((s) => s.geometry)).size).toBe(5);
  for (const { names, geometry } of skins) {
    const { skinIndex, skinWeight } = geometry.attributes;
    const blends = new Set<string>();
    for (let i = 0; i < skinIndex.count; i++) {
      if (Math.abs(skinWeight.getX(i) + skinWeight.getY(i) - 1) > 0.0001) throw Error('Invalid skin weights');
      if (skinWeight.getY(i) > 0.05)
        blends.add([names[skinIndex.getX(i)], names[skinIndex.getY(i)]].sort().join('/'));
    }
    for (const sign of [-1, 1]) {
      expect(blends.has('Shin ' + sign + '/Thigh ' + sign)).toBe(true);
      expect(blends.has('Thigh ' + sign + '/Torso')).toBe(true);
      if (geometry !== skins[4].geometry) {
        expect(blends.has('Arm ' + sign + '/Forearm ' + sign)).toBe(true);
        expect(blends.has('Arm ' + sign + '/Torso')).toBe(true);
      }
    }
  }
});

it.each([0, 1, 2, 3])('checks rider %i against the moving fork, tyres, frame and pedal through a full revolution', (style) => {
  const shape = cyclistShape(style);
  const material = new T.MeshStandardMaterial();
  const bike = cyclist(shape, material, 0), { root } = bike;
  const { position, skinIndex } = shape.geometry.attributes;
  const foot: number[] = [], hips: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const name = shape.names[skinIndex.getX(i)];
    if (/^(Shin|Shoe)/.test(name)) foot.push(i);
    if (name === 'Torso') hips.push(i);
  }
  expect(foot.length).toBeGreaterThan(500);
  const p = new T.Vector3(), q = new T.Vector3();
  let handError = 0, ballError = 0, shoeClearance = Infinity, frame = Infinity, seat = Infinity, pitch = 0;
  let previous = 0, pack = Infinity;
  // Measure the deformed skin, including trouser cuffs and shoe heels.
  for (let i = 0; i < 72; i++) {
    const dt = 1 / 36, rate = 0.78 * Math.sin(i * Math.PI / 36);
    bike.update(dt, Math.PI * 2 / (72 * 1.39), rate);
    root.updateMatrixWorld(true);
    for (const { sign, shoe, pedal, palm } of bike.limbs) {
      p.set(-0.11, 1.067, sign * 0.204).applyQuaternion(bike.fork.quaternion).add(bike.fork.position);
      handError = Math.max(handError, p.distanceTo(palm.position), palm.quaternion.angleTo(bike.fork.quaternion));
      p.set(0.046, -0.1, 0).applyQuaternion(shoe.quaternion).add(shoe.position);
      ballError = Math.max(ballError, p.distanceTo(pedal.position));
      if (sign > 0) {
        if (i) pitch += Math.abs(previous - shoe.rotation.z);
        previous = shoe.rotation.z;
      }
    }
    const c = Math.cos(bike.fork.rotation.y), s = Math.sin(bike.fork.rotation.y);
    for (const v of foot) {
      root.getVertexPosition(v, p);
      const rear = Math.hypot(Math.hypot(p.x + 0.55, p.y - 0.343) - 0.321, p.z) - 0.022;
      const front = Math.hypot(Math.hypot(c * (p.x - 0.42) - s * p.z - 0.14, p.y - 0.343) - 0.321,
        s * (p.x - 0.42) + c * p.z) - 0.022;
      shoeClearance = Math.min(shoeClearance, rear, front);
      frame = Math.min(frame, Math.abs(p.z) - 0.027);
    }
    for (const v of hips) {
      root.getVertexPosition(v, q);
      seat = Math.min(seat, q.y - 0.955);
      if (q.x < -0.24 && q.y > 1.1) pack = Math.min(pack, q.y - 0.75);
    }
  }
  expect(pack).toBeGreaterThan(0.35);
  expect(pack).toBeLessThan(0.6);
  expect(handError).toBeLessThan(0.00001);
  expect(ballError).toBeLessThan(0.00001);
  expect(pitch).toBeGreaterThan(0.38);
  expect(shoeClearance).toBeGreaterThan(0.02);
  expect(frame).toBeGreaterThan(0.01);
  expect(Math.abs(seat)).toBeLessThan(0.01);
  root.skeleton.dispose();
  shape.geometry.dispose();
  material.dispose();
});

it('fits the player gloves and soles to both moving controls and restores walking shoes on dismount', async () => {
  const avatar = new GLTFLoader();
  avatar.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new T.Texture() }));
  const { scene: person, animations } = await avatar.parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer, '',
  );
  const owner = new T.Group();
  owner.add(person);
  person.scale.setScalar(0.54 * 1.019);
  const mixer = new T.AnimationMixer(person);
  const [legs, arms] = cycleClips(person, animations.find((clip) => clip.name === 'Idle')!);
  const crank = mixer.clipAction(legs).play();
  const bars = mixer.clipAction(arms).setLoop(T.LoopOnce, 1).play();
  const riding = playerKit(owner, person)!;
  const mesh = owner.getObjectByName('City cycling kit') as T.SkinnedMesh;
  const skin = riderSkin(scene, 'PlayerKit');
  const pose = new T.Vector3();
  let error = 0;
  for (let i = 0; i < 96; i++) {
    const steering = ((2 * i) / 95 - 1) * maxSteer;
    const phase = i * Math.PI * 2 / 96;
    bars.time = steeringTime(steering);
    crank.time = i / 96;
    mixer.update(0);
    riding.show(true, phase, steering);
    owner.updateMatrixWorld(true);
    for (const sign of [-1, 1]) {
      const centre = grip(sign, steering), pad = pedal(sign, phase);
      const hand = mesh.skeleton.bones[skin.names.indexOf('Palm ' + -sign)];
      expect(hand.getWorldPosition(pose).distanceTo(centre)).toBeLessThan(0.00001);
      const shoe = mesh.skeleton.bones[skin.names.indexOf('Shoe ' + -sign)];
      // The leading edge of the rubber block changes with shoe pitch.
      let tread = Infinity;
      for (const edge of [-0.043, 0.043]) {
        pose.set(0.108 + edge, -0.037, 0).applyMatrix4(shoe.matrixWorld).sub(pad);
        tread = Math.min(tread, pose.y);
      }
      error = Math.max(error, Math.abs(tread - 0.011));
    }
  }
  expect(error).toBeLessThan(0.001);
  expect(person.getObjectByName('CanvasCourtShoes')!.visible).toBe(false);
  riding.show(false, 0, 0);
  expect(mesh.visible).toBe(false);
  expect(person.getObjectByName('CanvasCourtShoes')!.visible).toBe(true);
  mixer.stopAllAction();
  riding.dispose();
});

it.each([0, 1, 2, 3])('keeps rider %i and both palms on their original skeleton through either dismount', (style) => {
  const shape = cyclistShape(style);
  const material = new T.MeshStandardMaterial();
  for (const side of [-1, 1]) {
    const bike = cyclist(shape, material, 0.41);
    const skeleton = bike.root.skeleton;
    for (let i = 0; i < 80; i++) bike.update(1 / 60, 0, 0);
    bike.root.updateMatrixWorld(true);
    let toe = Infinity;
    const { position, skinIndex } = shape.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      if (shape.names[skinIndex.getX(i)] === 'Shoe 1')
        toe = Math.min(toe, bike.root.getVertexPosition(i, new T.Vector3()).y);
    }
    expect(Math.abs(toe)).toBeLessThan(0.01);
    const release = pullCyclist(bike, side, (x, z, y) => new T.Vector3(x, y, z));
    let separation = 0;
    const held = () => {
      for (const { forearm, palm } of bike.limbs) {
        const tip = new T.Vector3(0, -0.255, 0).applyQuaternion(forearm.quaternion).add(forearm.position);
        separation = Math.max(separation, tip.distanceTo(palm.position));
      }
    };
    for (let i = 0; i < 130; i++) {
      release(i / 60);
      held();
    }
    const walker = cyclistWalk(bike, side, () => 0);
    for (let i = 0; i < 160; i++) {
      walker.update(1 / 60, 1.18);
      held();
    }
    expect(separation).toBeLessThan(0.012);
    expect(bike.root.geometry).toBe(shape.geometry);
    expect(bike.root.skeleton).toBe(skeleton);
    skeleton.dispose();
  }
  shape.geometry.dispose();
  material.dispose();
});
