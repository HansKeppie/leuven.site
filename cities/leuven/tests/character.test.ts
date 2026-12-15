import { RideMotion } from '../../../web/src/game/rideMotion.ts';
import { driverSeat, turnLimit, wheelAxis, launchSeat, helmAxis } from '../../../web/src/game/driverPose.ts';
import { basketFloor, basketPose, standInBasket } from '../../../web/src/game/basketMotion.ts';
import { cablePoint, zipDuration, zipGrip, zipMotion, zipProgress } from '../../../web/src/game/zipMotion.ts';
import { brakeTarget, wingMotion } from '../../../web/src/game/wingMotion.ts';
import { activityPose } from '../../../web/src/game/activityPose.ts';
import { Football, ballRadius, keeperLine, kickDuration, windup } from '../../../web/src/game/football.ts';
import { penaltySpot } from '../../../shared/denDreef.ts';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { runnerWear } from '../../../web/src/game/runnerWear.ts';
import { grip, maxSteer, pedal, steeringTime } from '../../../web/src/game/cycleFit.ts';
import { standingMotion } from '../../../web/src/game/standing.ts';
import { boardClips, boardMotion } from '../../../web/src/game/boardStance.ts';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  activityClip,
  cycleClips,
  fitWrists,
  jumpPose,
  survivorGait,
  survivorWalkStride,
  survivorRunStride,
} from '../../../web/src/game/survivorRun.ts';

const loader = new GLTFLoader();
// The node test needs the exported bones, weights and clips, without an image decoder.
loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new T.Texture() }));
const { scene, animations } = await loader.parseAsync(
  Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
  '',
);
const idle = animations.find((clip) => clip.name === 'Idle')!;
const walk = survivorGait(scene, idle, 'Walk')!;
const run = survivorGait(scene, idle, 'Run')!;
const joint = (name: string) => scene.getObjectByName(name)!;
const pos = (name: string) => joint(name).getWorldPosition(new T.Vector3());

it('keeps both wrists in their cuffs through walking, sprinting and the transition between them', () => {
  scene.scale.setScalar(0.54 * 1.019);
  const mixer = new T.AnimationMixer(scene);
  const rest = mixer.clipAction(idle).play();
  mixer.update(0);
  const settle = fitWrists(scene);
  const wrists = ['L', 'R'].map((side) => {
    const sleeve = joint('armlo' + side),
      hand = 'ikhand' + side;
    return { sleeve, hand, cuff: sleeve.worldToLocal(pos(hand)) };
  });
  rest.stop();
  const walking = mixer.clipAction(walk).play();
  const running = mixer.clipAction(run).play();
  for (const weight of [0, 0.25, 0.5, 0.75, 1]) {
    walking.setEffectiveWeight(1 - weight);
    running.setEffectiveWeight(weight);
    const start: T.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      walking.time = (i / 96) * walk.duration;
      running.time = (i / 96) * run.duration;
      mixer.update(0);
      if (weight > 0 && weight < 1) settle();
      for (const [j, { sleeve, cuff, hand }] of wrists.entries()) {
        const wrist = pos(hand);
        const error = wrist.distanceTo(sleeve.localToWorld(cuff.clone()));
        expect(error, hand + ' phase ' + i + ', sprint ' + weight).toBeLessThan(0.009);
        if (!i) start.push(wrist);
        if (i === 95) expect(wrist.distanceTo(start[j])).toBeLessThan(0.02);
      }
    }
  }
  mixer.stopAllAction();
});

it.each(boardClips)('plants both shoes across the electric longboard and keeps the wrists attached in %s', (pose) => {
  const board = activityClip(scene, idle, pose);
  scene.scale.setScalar(0.54 * 1.019);
  const mixer = new T.AnimationMixer(scene);
  const standing = mixer.clipAction(idle).play();
  mixer.update(0);
  const wrists = ['L', 'R'].map((side) => {
    const sleeve = joint('armlo' + side),
      hand = 'ikhand' + side;
    return { sleeve, hand, cuff: sleeve.worldToLocal(pos(hand)) };
  });
  standing.stop();
  mixer.clipAction(board).play();
  mixer.update(0);
  scene.updateMatrixWorld(true);
  for (const { sleeve, hand, cuff } of wrists)
    expect(sleeve.localToWorld(cuff).distanceTo(pos(hand))).toBeLessThan(0.003);
  const shoes = joint('CanvasCourtShoes') as T.SkinnedMesh;
  const points = Array.from({ length: shoes.geometry.attributes.position.count }, (_, i) =>
    shoes.localToWorld(shoes.getVertexPosition(i, new T.Vector3())),
  );
  for (const side of [-1, 1]) {
    const foot = points.filter((p) => Math.sign(p.z) === side);
    const bounds = new T.Box3().setFromPoints(foot);
    expect(bounds.min.y).toBeGreaterThan(-0.002);
    expect(bounds.min.y).toBeLessThan(0.005);
    expect(bounds.max.y).toBeLessThan(0.14);
    const tread = foot.filter((p) => p.y < 0.006 && Math.abs(p.x) < 0.12);
    expect(tread.length).toBeGreaterThan(150);
    expect(new T.Box3().setFromPoints(tread).getSize(new T.Vector3()).x).toBeGreaterThan(0.19);
    expect(foot.every((p) => Math.abs(p.z) > 0.105 && Math.abs(p.z) < 0.36)).toBe(true);
  }
  mixer.stopAllAction();
});

it.each([
  { gait: 'walk', clip: walk, stride: survivorWalkStride, support: 0.54, swing: 0.42 },
  { gait: 'sprint', clip: run, stride: survivorRunStride, support: 0.23, swing: 0.5 },
])(
  'rolls both soles through $gait stance without sliding and swings the opposite arm',
  ({ clip, stride, support, swing }) => {
    const size = 1.019;
    scene.scale.setScalar(0.54 * size);
    const mixer = new T.AnimationMixer(scene);
    const action = mixer.clipAction(clip).play();
    const shoes = joint('CanvasCourtShoes') as T.SkinnedMesh;
    const point = (i: number) => shoes.localToWorld(shoes.getVertexPosition(i, new T.Vector3()));
    for (const [j, side] of ['L', 'R'].entries()) {
      const hands: number[] = [],
        lifts: number[] = [];
      let contact = -1,
        z = 0;
      for (let i = 0; i < 96; i++) {
        const phase = i / 96;
        action.time = (phase + j * 0.5) % 1;
        mixer.update(0);
        scene.updateMatrixWorld(true);
        const hand = pos('ikhand' + side);
        hands.push(hand.z);
        expect(Math.abs(hand.x)).toBeGreaterThan(0.205);
        if (!i) expect(hand.z).toBeLessThan(pos('ikhand' + (j ? 'L' : 'R')).z - 0.33);
        expect(pos('leglo' + side).distanceTo(pos('ikfoot' + side))).toBeCloseTo(0.422, 2);
        let lowest = Infinity,
          index = 0;
        for (let v = 0; v < shoes.geometry.attributes.position.count; v++) {
          const p = point(v);
          if (p.x > 0 === (side === 'L') && p.y < lowest) {
            lowest = p.y;
            index = v;
          }
        }
        lifts.push(lowest);
        if (phase <= support) {
          expect(Math.abs(lowest)).toBeLessThan(0.005);
          if (contact !== -1) expect(Math.abs(point(contact).z - z + (stride * size) / 96)).toBeLessThan(0.002);
        }
        contact = index;
        z = point(index).z;
      }
      expect(Math.max(...hands) - Math.min(...hands)).toBeGreaterThan(swing);
      expect(Math.max(...lifts)).toBeGreaterThan(clip === run ? 0.29 : 0.05);
    }
    mixer.stopAllAction();
  },
);

it('responds to speed changes, the ramp and turns across north, then releases the load', () => {
  const balance = boardMotion();
  const dt = 1 / 60;
  function step(speed: number, angle = 0, pitch = 0) {
    const bank = balance.update(dt, speed, angle, pitch);
    expect(Math.abs(bank)).toBeLessThanOrEqual(0.14);
    const sum = boardClips.reduce((v, k) => v + balance.weights[k], 0);
    expect(sum).toBeCloseTo(1, 6);
    return bank;
  }
  for (let i = 0; i < 60; i++) step(i * dt * 8);
  expect(balance.weights.accelerate).toBeGreaterThan(0.9);
  for (let i = 0; i < 60; i++) step(8);
  expect(balance.weights.coast).toBeGreaterThan(0.95);
  for (let i = 0; i < 30; i++) step(8, i * 0.019);
  expect(balance.weights.carveLeft).toBeGreaterThan(0.95);
  for (let i = 0; i < 60; i++) step(8, (29 - i) * 0.019 + 2 * Math.PI);
  expect(balance.weights.carveRight).toBeGreaterThan(0.95);
  for (let i = 0; i < 32; i++) step(8, -0.57);
  expect(Math.abs(step(8, -0.569 - 2 * Math.PI))).toBeLessThan(0.005);
  for (let i = 0; i < 30; i++) step(8 - 16 * (i + 1) * dt, -0.57);
  expect(balance.weights.brake).toBeGreaterThan(0.95);
  for (let i = 0; i < 15; i++) step(0, -0.57, 0.013 * i);
  expect(balance.weights.compress).toBeGreaterThan(0.35);
  balance.reset();
  step(0, 1.9);
  expect(balance.weights.board).toBe(1);
});

it.each(runnerWear)('scales the weight transfer and stance distance for the $size walker', ({ size }) => {
  scene.scale.setScalar(0.54 * size);
  const mixer = new T.AnimationMixer(scene);
  const stride = mixer.clipAction(walk).play();
  const hips: number[] = [],
    hands: number[] = [];
  for (const [index, side] of ['L', 'R'].entries()) {
    let prev = 0;
    for (let i = 0; i < 48; i++) {
      stride.time = (i / 48 + index * 0.5) % 1;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      hips.push(pos('pelvis').x / size);
      hands.push(pos('ikhand' + side).z / size);
      const foot = pos('ikfoot' + side);
      if (i >= 8 && i < 16) {
        expect(Math.abs(foot.z - prev + (survivorWalkStride * size) / 48)).toBeLessThan(0.001);
        expect(foot.y / size).toBeLessThan(0.04);
      }
      prev = foot.z;
    }
  }
  expect(Math.max(...hips) - Math.min(...hips)).toBeCloseTo(0.056, 3);
  expect(Math.max(...hands) - Math.min(...hands)).toBeGreaterThan(0.43);
  mixer.stopAllAction();
});

it.each(runnerWear)('keeps the standing $size model planted with both wrists in their sleeves', ({ size, sleeve }) => {
  scene.scale.setScalar(0.54 * size);
  const mixer = new T.AnimationMixer(scene);
  mixer.clipAction(idle).play();
  mixer.update(0);
  scene.updateMatrixWorld(true);
  const motion = standingMotion(scene, sleeve);
  const fit = fitWrists(scene);
  const sides = ['L', 'R'].map((side) => {
    const arm = joint('armlo' + side),
      shin = joint('leglo' + side),
      foot = pos('ikfoot' + side);
    return {
      side,
      arm,
      shin,
      foot,
      wrist: arm.worldToLocal(pos('ikhand' + side)),
      ankle: shin.worldToLocal(foot.clone()),
    };
  });
  const base = pos('pelvis');
  let shift = 0,
    drift = 0,
    cuff = 0,
    ankle = 0;
  for (let i = 0; i < 600; i++) {
    motion.restore();
    mixer.update(0.1);
    motion.apply(0.1, 1);
    fit();
    shift = Math.max(shift, Math.abs(pos('pelvis').x - base.x));
    for (const s of sides) {
      drift = Math.max(drift, s.foot.distanceTo(pos('ikfoot' + s.side)));
      cuff = Math.max(cuff, s.arm.localToWorld(s.wrist.clone()).distanceTo(pos('ikhand' + s.side)));
      ankle = Math.max(ankle, s.shin.localToWorld(s.ankle.clone()).distanceTo(s.foot));
    }
  }
  expect(shift).toBeGreaterThan(0.015);
  expect(shift).toBeLessThan(0.032);
  expect(drift).toBeLessThan(0.001);
  expect(cuff).toBeLessThan(0.001);
  expect(ankle).toBeLessThan(0.003);
  motion.restore();
  expect(pos('pelvis').distanceTo(base)).toBeLessThan(0.0001);
  mixer.stopAllAction();
});

it.each(runnerWear)('fits the $size visitor to the café chair, shelter bench and library desk', ({ size }) => {
  scene.scale.setScalar(0.54 * size);
  const mixer = new T.AnimationMixer(scene);
  const rest = mixer.clipAction(idle).play();
  mixer.update(0);
  const arms = ['L', 'R'].map((side) => {
    const sleeve = joint('armlo' + side),
      hand = 'ikhand' + side;
    return { hand, sleeve, cuff: sleeve.worldToLocal(pos(hand)) };
  });
  rest.stop();
  function bounds(name: string, include: (v: T.Vector3) => boolean = () => true) {
    const mesh = joint(name) as T.SkinnedMesh;
    const box = new T.Box3(),
      v = new T.Vector3();
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld);
      if (include(v)) box.expandByPoint(v);
    }
    return box;
  }
  for (const [role, seat, clear] of [
    ['diner', 0.466, 0.774],
    ['bench', 0.485, 0.64],
    ['reader', 0.495, 0.837],
  ] as const) {
    const action = mixer.clipAction(activityClip(scene, idle, role, size)).play();
    const heights: number[] = [];
    for (let frame = 0; frame < 24; frame++) {
      action.time = frame / 4;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      if (!frame) {
        const hip = bounds('manpants', (v) => v.z >= 0 && v.z < 0.17);
        expect(Math.abs(hip.min.y - seat)).toBeLessThan(0.012);
        for (const side of [-1, 1]) {
          const foot = bounds('CanvasCourtShoes', (v) => side * v.x > 0);
          expect(Math.abs(foot.min.y)).toBeLessThan(0.003);
          expect(foot.min.z).toBeGreaterThan(0.245);
        }
      }
      const hands = bounds('Hands');
      expect(hands.min.y).toBeGreaterThan(clear);
      if (role === 'reader') expect(hands.max.z).toBeLessThan(0.417);
      for (const { hand, sleeve, cuff } of arms)
        expect(sleeve.localToWorld(cuff.clone()).distanceTo(pos(hand))).toBeLessThan(0.005);
      heights.push(pos('ikhandL').y);
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.03);
    action.stop();
  }
});

it('holds the grips while both soles follow their pedals through a revolution', () => {
  scene.scale.setScalar(0.54 * 1.019);
  const mixer = new T.AnimationMixer(scene);
  const [legs, arms] = cycleClips(scene, idle);
  const crank = mixer.clipAction(legs).play();
  const bars = mixer.clipAction(arms).setLoop(T.LoopOnce, 1).play();
  const hands = joint('Hands') as T.SkinnedMesh,
    shoes = joint('CanvasCourtShoes') as T.SkinnedMesh;
  const point = new T.Vector3();
  for (let i = 0; i < 96; i++) {
    const angle = ((2 * i) / 95 - 1) * maxSteer;
    bars.time = steeringTime(angle);
    crank.time = i / 96;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    for (const side of [-1, 1]) {
      const palm = grip(side, angle);
      const pad = pedal(side, crank.time * 2 * Math.PI);
      const fingers = new T.Vector3();
      let count = 0,
        tread = Infinity;
      for (let j = 0; j < hands.geometry.attributes.position.count; j++) {
        hands.getVertexPosition(j, point).applyMatrix4(hands.matrixWorld);
        if (point.x * side <= 0) continue;
        fingers.add(point);
        count++;
      }
      expect(fingers.divideScalar(count).distanceTo(palm)).toBeLessThan(0.014);
      for (let j = 0; j < shoes.geometry.attributes.position.count; j++) {
        shoes.getVertexPosition(j, point).applyMatrix4(shoes.matrixWorld).sub(pad);
        if (Math.abs(point.x) < 0.053 && Math.abs(point.z) < 0.043) tread = Math.min(tread, point.y);
      }
      expect(Math.abs(tread - 0.011)).toBeLessThan(0.004);
      const hip = pos(side > 0 ? 'legupL' : 'legupR');
      expect(hip.y - 0.887).toBeCloseTo(0.064, 3);
      expect(hip.z).toBeCloseTo(-0.16, 3);
    }
  }
  mixer.stopAllAction();
});

it.each(runnerWear)('keeps the $size jumper connected from takeoff through both foot contacts', ({ size }) => {
  const owner = new T.Group();
  scene.scale.setScalar(0.54 * size);
  owner.add(scene);
  owner.position.set(13, 0, 45);
  owner.rotation.y = 1.723;
  const mixer = new T.AnimationMixer(scene);
  const rest = mixer.clipAction(idle).play();
  mixer.update(0);
  owner.updateMatrixWorld(true);
  const spring = jumpPose(scene, owner),
    fit = fitWrists(scene);
  const sides = ['L', 'R'].map((side) => {
    const arm = joint('armlo' + side),
      shin = joint('leglo' + side);
    return {
      side,
      arm,
      shin,
      wrist: arm.worldToLocal(pos('ikhand' + side)),
      ankle: shin.worldToLocal(pos('ikfoot' + side)),
    };
  });
  const shoes = joint('CanvasCourtShoes') as T.SkinnedMesh;
  rest.stop();
  let wrist = 0,
    ankle = 0,
    contact = 0,
    drift = 0,
    edge = 0;
  for (const [clip, pace] of [
    [idle, 0],
    [walk, 2.45 / survivorWalkStride],
    [run, 6.8 / survivorRunStride],
  ] as const) {
    const action = mixer.clipAction(clip).play();
    for (const incline of [0, 0.15, -0.15]) {
      const ground = (x: number, z: number) =>
        incline *
        ((x - owner.position.x) * Math.sin(owner.rotation.y) + (z - owner.position.z) * Math.cos(owner.rotation.y));
      for (let f = 0; f <= 66; f++) {
        const phase = f / 45;
        action.time = T.MathUtils.euclideanModulo(0.02 + ((phase - 1) * 0.75 * pace) / size, clip.duration);
        mixer.update(0);
        const start = pos('pelvis');
        spring.apply(phase, ground);
        fit();
        owner.updateMatrixWorld(true);
        for (const s of sides) {
          wrist = Math.max(wrist, s.arm.localToWorld(s.wrist.clone()).distanceTo(pos('ikhand' + s.side)));
          ankle = Math.max(ankle, s.shin.localToWorld(s.ankle.clone()).distanceTo(pos('ikfoot' + s.side)));
        }
        if (f === 45 || f === 48 || f === 50) {
          let lowest = Infinity;
          for (let i = 0; i < shoes.geometry.attributes.position.count; i++) {
            const v = shoes.localToWorld(shoes.getVertexPosition(i, new T.Vector3()));
            lowest = Math.min(lowest, v.y - ground(v.x, v.z));
          }
          if (incline) edge = Math.max(edge, Math.abs(lowest));
          else contact = Math.max(contact, Math.abs(lowest));
        }
        spring.restore();
        drift = Math.max(drift, pos('pelvis').distanceTo(start));
      }
    }
    action.stop();
  }
  mixer.stopAllAction();
  owner.remove(scene);
  expect(drift).toBeLessThan(0.0001);
  expect(wrist).toBeLessThan(0.002);
  expect(ankle).toBeLessThan(0.006);
  expect(contact).toBeLessThan(0.006);
  expect(edge).toBeLessThan(0.012);
});

function activityRig(seed: number) {
  const root = new T.Group();
  scene.scale.setScalar(0.54 * runnerWear[seed].size);
  root.add(scene);
  const mixer = new T.AnimationMixer(scene);
  mixer.clipAction(idle).play();
  mixer.update(0);
  root.updateMatrixWorld(true);
  const rig = activityPose(scene, root),
    wrists = fitWrists(scene);
  const sockets = ['L', 'R'].flatMap((side) =>
    [
      ['armlo', 'ikhand'],
      ['leglo', 'ikfoot'],
    ].map(([limb, end]) => {
      const bone = joint(limb + side),
        tip = end + side;
      return { bone, tip, local: bone.worldToLocal(pos(tip)) };
    }),
  );
  function pose(state: Parameters<typeof rig.apply>[0]) {
    rig.restore();
    rig.apply(state);
    if (state.kind !== 'balloon' && state.kind !== 'driver' && state.kind !== 'passenger') wrists();
    root.updateMatrixWorld(true);
    for (const { bone, tip, local } of sockets)
      expect(bone.localToWorld(local.clone()).distanceTo(pos(tip)), tip).toBeLessThan(0.003);
  }
  function finish() {
    rig.restore();
    mixer.stopAllAction();
    root.remove(scene);
  }
  return { root, pose, finish };
}
function vertexDistance(mesh: T.SkinnedMesh, measure: (p: T.Vector3) => number) {
  const v = new T.Vector3();
  let shortest = Infinity;
  for (let i = 0; i < mesh.geometry.attributes.position.count; i++)
    shortest = Math.min(shortest, measure(mesh.localToWorld(mesh.getVertexPosition(i, v))));
  return shortest;
}

it('plants one boot and brings the other to the ball at release then back to the grass', () => {
  const rig = activityRig(3);
  const shoes = joint('CanvasCourtShoes') as T.SkinnedMesh;
  const ball = new T.Vector3(-0.144, ballRadius, 0.677);
  rig.pose({ kind: 'strike', time: 0 });
  const plant = pos('ikfootL'),
    rest = pos('ikfootR');
  let error = 0;
  try {
    for (let i = 0; i <= 165; i++) {
      const time = (i * 4) / 1000;
      rig.pose({ kind: 'strike', time });
      expect(plant.distanceTo(pos('ikfootL'))).toBeLessThan(0.0001);
      const tread = vertexDistance(shoes, (p) => (p.x > 0 ? p.y : Infinity));
      error = Math.max(error, Math.abs(tread));
      expect(vertexDistance(shoes, (p) => p.y)).toBeGreaterThan(-0.003);
      if (time <= windup) {
        const gap = vertexDistance(shoes, (p) => p.distanceTo(ball)) - ballRadius;
        if (Math.abs(time - windup) < 1e-6) expect(Math.abs(gap)).toBeLessThan(0.001);
        else expect(gap).toBeGreaterThan(0.03);
      }
    }
    expect(error).toBeLessThan(0.002);
    expect(rest.distanceTo(pos('ikfootR'))).toBeLessThan(0.001);
    expect(kickDuration).toBeCloseTo(0.66);
  } finally {
    rig.finish();
  }
});

it.each([0, 1.84, -1.84, 3.29, -3.29])(
  'reaches a shot aimed %s m across and recovers without sinking through the pitch',
  (d) => {
    const player = { ...penaltySpot, pitch: -0.075, velocity: 0, riding: false };
    const match = new Football();
    match.start(player, true);
    player.yaw -= d * 0.1;
    const high = Math.abs(d) > 3;
    if (high) player.pitch += (1.92 - 1.04) / 6.82;
    match.kick(player);
    const rig = activityRig(5);
    const stand = new T.Group();
    stand.add(rig.root);
    rig.root.position.y = -0.94;
    const hands = joint('Hands') as T.SkinnedMesh;
    const shoes = joint('CanvasCourtShoes') as T.SkinnedMesh;
    let gap = Infinity,
      grass = Infinity;
    try {
      for (let i = 0; i <= 270; i++) {
        const k = match.keeper;
        stand.rotation.z = -k.lean;
        stand.position.set(k.d, 0.94 + k.lift, 0);
        rig.pose({ kind: 'keeper', ...k });
        if (i % 3 === 0)
          grass = Math.min(
            grass,
            vertexDistance(shoes, (p) => p.y),
          );
        const ball = new T.Vector3(match.ball.d, match.ball.y, keeperLine + 0.46 - match.ball.u);
        if (Math.abs(ball.z - 0.46) < 0.28)
          gap = Math.min(gap, vertexDistance(hands, (p) => p.distanceTo(ball)) - ballRadius);
        match.step(player, { yaw: player.yaw, pitch: player.pitch, forward: 0, strafe: 0, sprint: false }, 1 / 120);
      }
      expect(grass).toBeGreaterThan(-0.004);
      expect(match.result).toBe(high ? 'Goal' : 'Saved');
      if (high) expect(gap).toBeGreaterThan(0.18);
      else expect(Math.abs(gap)).toBeLessThan(0.03);
      expect(match.keeper.d).toBeCloseTo(0);
      expect(match.keeper.lean).toBeCloseTo(0);
    } finally {
      rig.finish();
    }
  },
);

it('holds both brake toggles through lift, opposite banks, descent and flare', () => {
  const rig = activityRig(3);
  const canopy = wingMotion();
  canopy.launch();
  let grip = 0,
    offset = 0;
  try {
    for (let i = 0; i < 480; i++) {
      const landing = i >= 360;
      const wing = canopy.step(
        1 / 60,
        i < 110 ? 0.49 : i < 220 ? -0.49 : 0,
        i < 170 ? 10 : -12,
        i < 240 ? 6.5 : 15.5,
        landing ? (480 - i) * 0.024 : 20,
        landing,
      );
      const [, , sway, pitch] = wing;
      rig.root.rotation.set(pitch, 0, sway, 'ZXY');
      rig.root.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), i * 0.044));
      rig.root.rotateY(Math.PI);
      rig.pose({ kind: 'glide', wing });
      for (const [j, side] of ['L', 'R'].entries()) {
        const hand = rig.root.worldToLocal(pos('ikhand' + side));
        grip = Math.max(grip, hand.distanceTo(brakeTarget(wing, j ? -1 : 1)));
        const hip = rig.root.worldToLocal(pos('legup' + side));
        offset = Math.max(offset, Math.abs(hip.y - 0.765));
      }
    }
    expect(grip).toBeLessThan(0.001);
    expect(offset).toBeLessThan(0.055);
    expect(rig.root.worldToLocal(pos('ikfootL')).y).toBeLessThan(0.1);
  } finally {
    rig.finish();
  }
});

it('keeps both hands on the trolley while the seat swings and both feet land', () => {
  const rig = activityRig(3);
  const endY = 26;
  let previous = 0,
    early = 0,
    late = 0,
    grip = 0;
  try {
    for (let i = 0; i <= 480; i++) {
      const progress = zipProgress((i * zipDuration) / 480);
      const [x, y, z] = cablePoint(progress, endY);
      const motion = zipMotion(x, z, endY);
      expect(motion.progress).toBeCloseTo(progress, 7);
      expect(motion.travel).toBeGreaterThanOrEqual(previous);
      previous = motion.travel;
      if (i < 120) early = Math.max(early, motion.swing);
      if (i > 360) late = Math.min(late, motion.swing);
      rig.root.position.set(x, y, z);
      rig.root.rotation.set(motion.swing, 0.68, 0, 'YXZ');
      rig.pose({ kind: 'zip', motion });
      for (const [j, side] of ['L', 'R'].entries()) {
        const hand = rig.root.worldToLocal(pos('ikhand' + side));
        grip = Math.max(grip, hand.distanceTo(zipGrip(j ? -1 : 1)));
        const foot = rig.root.worldToLocal(pos('ikfoot' + side));
        if (i === 0 || i === 480) expect(foot.y).toBeLessThan(0.11);
        if (i === 240) expect(foot.y).toBeGreaterThan(0.38);
      }
    }
    expect(grip).toBeLessThan(0.001);
    expect(early).toBeGreaterThan(0.16);
    expect(late).toBeLessThan(-0.2);
    expect(zipProgress(0.01)).toBeLessThan(0.00001);
    expect(zipProgress(zipDuration - 0.01)).toBeGreaterThan(0.99999);
  } finally {
    rig.finish();
  }
});

it('keeps the balloon rider braced on both feet with wrists at the padded rail and limbs clear of the ropes', () => {
  const rig = activityRig(3);
  const shoes = joint('CanvasCourtShoes') as T.SkinnedMesh;
  const hands = joint('Hands') as T.SkinnedMesh;
  const basket = new T.Group();
  let grip = 0,
    heel = 0,
    gap = 0,
    penetration = 0,
    clearance = Infinity;
  try {
    for (let i = 0; i < 144; i++) {
      const phase = (i * Math.PI) / 12;
      const motion = {
        pitch: 0.07 * Math.sin(phase),
        roll: 0.07 * Math.cos(phase * 0.61),
        compression: i < 48 ? -0.018 : i < 96 ? 0.066 : 0.018,
        look: Math.sin(phase * 0.74),
      };
      basket.rotation.set(motion.pitch, 2.1 + phase, motion.roll, 'YXZ');
      basket.position.set(439, 246, -821);
      standInBasket(rig.root, basket);
      rig.pose({ kind: 'balloon', motion });
      for (const [side, sign] of [
        ['L', 1],
        ['R', -1],
      ] as const) {
        const wrist = rig.root.worldToLocal(pos('ikhand' + side));
        grip = Math.max(grip, wrist.distanceTo(basketPose(motion).goal(sign).hand));
        const low = vertexDistance(shoes, (p) => {
          basket.worldToLocal(p);
          return p.x * sign > 0 ? p.y - basketFloor : Infinity;
        });
        heel = Math.max(heel, Math.abs(low));
        const rail = vertexDistance(hands, (p) => {
          basket.worldToLocal(p);
          return p.x * sign > 0 ? Math.hypot(p.y - 1.051, p.z + 0.994) - 0.109 : Infinity;
        });
        gap = Math.max(gap, rail);
        penetration = Math.max(penetration, -rail);
      }
      for (const name of ['armloL', 'armloR', 'neck', 'ikhandL', 'ikhandR']) {
        // Corner posts taper from 1.226 m to 0.864 m over 2.461 m of height.
        const p = basket.worldToLocal(pos(name));
        clearance = Math.min(
          clearance,
          Math.hypot(1.226 - 0.147 * (p.y - 0.114) - Math.abs(p.x), 0.927 - 0.076 * (p.y - 0.114) - Math.abs(p.z)) -
            0.095,
        );
      }
    }

    expect(grip).toBeLessThan(0.001);
    expect(heel).toBeLessThan(0.003);
    expect(clearance).toBeGreaterThan(0.25);
    expect(gap).toBeLessThan(0.002);
    expect(penetration).toBeLessThan(0.002);
  } finally {
    rig.finish();
  }
});

it.each(['Stadsbus', 'Haven'])(
  'holds the wheel of %s under both palms with the driver seated and shoes planted',
  async (file) => {
    const helm = file === 'Haven',
      half = helm ? 12 : 16,
      radius = helm ? 0.172 : 0.222;
    const { scene: model } = await loader.parseAsync(
      Uint8Array.from(readFileSync('cities/leuven/static/game/' + file + '.glb')).buffer,
      '',
    );
    const wheel = model.getObjectByName(helm ? 'Roer' : 'Stuur') as T.Mesh;
    const rig = activityRig(helm ? 3 : 0);
    rig.root.position.copy(helm ? launchSeat : driverSeat);
    rig.root.rotation.y = Math.PI;
    model.add(rig.root);
    const hands = joint('Hands') as T.SkinnedMesh,
      shoes = joint('CanvasCourtShoes') as T.SkinnedMesh,
      trousers = joint('manpants') as T.SkinnedMesh;
    const onRim = (i: number) => {
      const a = (i * Math.PI) / half;
      return wheel.localToWorld(
        new T.Vector3(
          radius * Math.cos(a),
          radius * (helm ? 0.86 : 0.6) * Math.sin(a),
          -radius * (helm ? 0.51 : 0.8) * Math.sin(a),
        ),
      );
    };
    const nearest = new T.Vector3();
    try {
      for (let i = -12; i <= 12; i++) {
        const steer = ((helm ? 0.61 : turnLimit) * i) / 12;
        wheel.quaternion.setFromAxisAngle(helm ? helmAxis : wheelAxis, steer);
        model.rotation.set(i * (helm ? 0.004 : 0.006), i * 0.69, helm ? i * 0.009 : 0, 'YXZ');
        model.position.set(937 - i, 26 + i, -142);
        model.updateMatrixWorld(true);
        rig.pose({ kind: 'driver', helm, steer, lean: i % 2 === 0 ? -0.108 : 0.108 });
        // Measure grip against the individual straight sections near each spoke.
        for (const side of [-1, 1]) {
          const mid = side === 1 ? half : 0;
          const sections = Array.from({ length: 6 }, (_, j) => new T.Line3(onRim(mid + j - 3), onRim(mid + j - 2)));
          const grip = vertexDistance(hands, (p) => {
            let d = Infinity;
            for (const line of sections) d = Math.min(d, line.closestPointToPoint(p, true, nearest).distanceTo(p));
            return d - (helm ? 0.172 * 0.092 : 0.018);
          });
          expect(Math.abs(grip)).toBeLessThan(0.002);
          const heel = vertexDistance(shoes, (p) => {
            rig.root.worldToLocal(p);
            return p.x * side > 0 ? p.y + 0.001 : Infinity;
          });
          expect(Math.abs(heel)).toBeLessThan(0.002);
          const seat = vertexDistance(trousers, (p) => {
            rig.root.worldToLocal(p);
            if (p.x * side <= 0) return Infinity;
            if (helm) return p.z > -0.4 && p.z < 0.181 ? p.y - 0.499 : Infinity;
            return p.z > 0 && p.z < 0.17 ? p.y - 0.4515 : Infinity;
          });
          expect(Math.abs(seat)).toBeLessThan(0.005);
        }
      }
    } finally {
      rig.finish();
    }
  },
);

it.each([30, 60, 120])(
  'responds to speed changes in both directions and settles in a stopped vehicle at %i Hz',
  (fps) => {
    const motion = new RideMotion();
    for (const direction of [1, -1]) {
      motion.reset();
      for (let i = 1; i <= fps; i++) motion.update((2 * i * direction) / fps, 1 / fps);
      expect(motion.lean * direction).toBeCloseTo(-0.07, 3);
      for (let i = 1; i <= fps; i++) motion.update(2 * direction, 1 / fps);
      expect(Math.abs(motion.lean)).toBeLessThan(0.001);
      for (let i = 1; i <= fps; i++) motion.update(2 * direction * (1 - i / fps), 1 / fps);
      expect(motion.lean * direction).toBeCloseTo(0.07, 3);
      for (let i = 1; i <= fps; i++) motion.update(0, 1 / fps);
      expect(Math.abs(motion.lean)).toBeLessThan(0.001);
      motion.reset(direction * 15);
      motion.update(direction * 15, 1 / fps);
      expect(motion.lean).toBe(0);
    }
  },
);

it.each(runnerWear)(
  'holds both feet and palms in place as the $size passenger leans on a bus, train and Ferris wheel',
  ({ size }) => {
    const index = runnerWear.findIndex((w) => w.size === size);
    const rig = activityRig(index),
      shoes = joint('CanvasCourtShoes') as T.SkinnedMesh,
      pants = joint('manpants') as T.SkinnedMesh,
      hands = joint('Hands') as T.SkinnedMesh;
    try {
      for (const seat of ['bus', 'rail', 'cab', 'wheel'] as const) {
        if (seat === 'cab' && size !== 1) continue;
        const station = seat === 'rail' ? 0.5075 : seat === 'wheel' ? 0.467 : 0.4515;
        let points: T.Vector3[] | undefined;
        const reach = [];
        for (const lean of [-0.09, 0, 0.09]) {
          rig.pose({ kind: 'passenger', seat, size, lean });
          reach.push(pos('neck').z);
          const contacts = ['ikfootL', 'ikfootR', 'ikhandL', 'ikhandR', 'pelvis'].map(pos);
          points ??= contacts;
          for (const [j, p] of points.entries()) expect(p.distanceTo(contacts[j])).toBeLessThan(0.0001);
          for (const side of [-1, 1]) {
            const sole = vertexDistance(shoes, (p) => (p.x * side > 0 ? p.y : Infinity));
            expect(Math.abs(sole)).toBeLessThan(0.003);
            const low = vertexDistance(pants, (p) =>
              p.x * side > 0 && p.z >= 0 && p.z < (seat === 'rail' ? 0.18 : 0.245) ? p.y - station : Infinity,
            );
            expect(Math.abs(low)).toBeLessThan(0.01);
            if (seat === 'cab') {
              const handle = vertexDistance(
                hands,
                (p) => Math.hypot(p.x - 0.21 * side, p.y - 0.703, p.z - 0.398) - 0.032,
              );
              expect(Math.abs(handle)).toBeLessThan(0.003);
            }
          }
        }
        expect(reach[2] - reach[0]).toBeGreaterThan(0.078);
      }
    } finally {
      rig.finish();
    }
  },
);
