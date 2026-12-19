import { clone } from 'three/addons/utils/SkeletonUtils.js';
import {
  AnimationMixer,
  SkinnedMesh,
  type Object3D,
  type Skeleton,
  MathUtils,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  DoubleSide,
  type Scene,
} from 'three';
import type { contactShadows } from './contact.ts';
import type { Point3 } from '../../../shared/game.ts';
import { besideGuitar, easel, guitarist } from '../../../shared/groteMarkt.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { guitarCase } from './guitarCase.ts';
import { gameAsset } from './assets.ts';

const soundhole = besideGuitar(-0.125, 0.324);
const contacts = [
  { ...besideGuitar(0, 0.12), w: 1.21, d: 1.45, angle: 0 },
  { ...besideGuitar(-0.27, 0.4), w: 0.26, d: 0.53, angle: -0.39 },
  { ...besideGuitar(0.3, 0.58), w: 0.26, d: 0.53, angle: 0.27 },
  { ...easel, w: 1.24, d: 0.79, angle: 0 },
];
// The two open approaches to Grote Markt have sight lines over 100 m.
// Allow the rig and case to download together before either comes into view.
export function guitarRange(metres: number) {
  return { preload: metres < 165, visible: metres < 125, close: metres < 53 };
}

export function guitarLevel(distance: number, behindWall: boolean) {
  return ((behindWall ? 0.09 : 1) * (1 - MathUtils.smoothstep(distance, 5, 23))) / Math.max(1, distance / 4);
}

function play(buffer: AudioBuffer, output: GainNode, y: number, offset: number) {
  const ctx = output.context;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    pan = ctx.createPanner();
  source.buffer = buffer;
  source.loop = true;
  pan.panningModel = 'equalpower';
  // Attenuate explicitly so the sound ends before the neighbouring streets.
  pan.rolloffFactor = 0;
  pan.setPosition(soundhole.x, y, soundhole.z);
  gain.gain.value = 0;
  source.connect(gain).connect(pan).connect(output);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
    pan.disconnect();
  };
  const start = ctx.currentTime;
  source.start(start, offset);
  let last = 0;
  return {
    time: () => (offset + ctx.currentTime - start) % buffer.duration,
    level(value: number) {
      if (Math.abs(value - last) < 0.002 && value !== 0) return;
      last = value;
      gain.gain.setTargetAtTime(value, ctx.currentTime, 0.085);
    },
    stop() {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      source.stop(ctx.currentTime + 0.24);
    },
  };
}

export function streetGuitar(
  scene: Scene,
  floor: (x: number, z: number) => number,
  wall: (x: number, z: number, a: number, b: number) => boolean,
) {
  const tips = guitarCase(scene, floor);
  const fixtures: Mesh[] = [];
  const skeletons = new Set<Skeleton>();
  let player: Object3D | undefined;
  let mixer: AnimationMixer | undefined;
  let duration = 0,
    phase = 0,
    last = 0;
  const coat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: DoubleSide });
  const depth = new MeshDepthMaterial({ colorWrite: false, side: DoubleSide });
  const controller = new AbortController();
  const { signal } = controller;
  let close = false, nextPose = 0;
  let revision = -1,
    nextModel = 0,
    nextAudio = 0;
  let height = 0;
  let buffer: AudioBuffer | undefined;
  let song: ReturnType<typeof play> | undefined;
  async function loadModel() {
    nextModel = Infinity;
    try {
      const file = await modelFile('Straatmuzikant');
      if (signal.aborted) return;
      // Each walk owns a rig. Only geometry is shared with the model cache.
      const copy = clone(file.scene);
      const musician = copy.getObjectByName('Musician');
      const clip = file.animations[0];
      if (!musician || !clip) throw new Error('Missing guitar performance');
      player = musician;
      mixer = new AnimationMixer(player);
      mixer.clipAction(clip).play();
      duration = clip.duration;
      last = performance.now();
      copy.traverse((part) => {
        if (!(part instanceof Mesh)) return;
        part.material = coat;
        if (part instanceof SkinnedMesh) skeletons.add(part.skeleton);
        else {
          part.userData.depth = depth;
          fixtures.push(part);
        }
      });
      receiveStreetSun(copy, true);
      for (const part of [player, ...fixtures]) {
        const site = part.name === 'Schildersezel' ? easel : guitarist;
        part.position.set(site.x, 0, site.z);
        part.rotation.y = site.yaw;
        part.visible = false;
        scene.add(part);
      }
    } catch (error) {
      if (!signal.aborted) console.warn('Guitarist unavailable', error);
      nextModel = performance.now() + 12000;
    }
  }
  async function loadAudio(ctx: BaseAudioContext) {
    nextAudio = Infinity;
    try {
      const response = await fetch(gameAsset('GroteMarkt.mp3'), { signal });
      if (!response.ok) throw new Error(String(response.status));
      const decoded = await ctx.decodeAudioData(await response.arrayBuffer());
      if (!signal.aborted) buffer = decoded;
    } catch (error) {
      if (!signal.aborted) console.warn('Guitar music unavailable', error);
      nextAudio = performance.now() + 30000;
    }
  }
  return {
    casePosition: tips.casePosition,
    updateCoin: tips.updateCoin,
    get caseReady() {
      return tips.ready;
    },
    get casters() {
      return close && player?.visible ? [...fixtures, ...tips.casters] : [];
    },
    get performer() {
      return close && player?.visible ? player : undefined;
    },
    shade(shadows: ReturnType<typeof contactShadows>) {
      if (!close || !player?.visible) return;
      tips.shade(shadows);
      for (const { x, z, yaw, w, d, angle } of contacts)
        shadows.add(x, floor(x, z), z, yaw + angle, false, 1.55, w, d, 0.012);
    },
    update(ear: Point3, grade: number, output?: GainNode) {
      const range = guitarRange(Math.hypot(ear.x - guitarist.x, ear.z - guitarist.z));
      close = range.close;
      if (range.preload && !player && performance.now() >= nextModel) void loadModel();
      tips.update(range.visible, grade, range.preload);
      if (!player || !mixer) return;
      if (range.visible && grade !== revision) {
        revision = grade;
        height = floor(guitarist.x, guitarist.z);
        player.position.y = height;
        for (const mesh of fixtures) {
          mesh.position.y = mesh.name === 'Schildersezel' ? floor(easel.x, easel.z) : height;
          mesh.updateMatrixWorld();
        }
      }
      player.visible = range.visible;
      for (const mesh of fixtures) mesh.visible = range.visible;
      // Follow the audio device directly, including after a dropped frame.
      // Continue the performance silently until the browser allows audio.
      const now = performance.now();
      phase = song ? song.time() : (phase + (now - last) / 1000) % duration;
      last = now;
      // Sample the same clock at 10 Hz across the square. Up close, keep
      // the fingers in sync on every frame and retain the original shadows.
      if (range.visible && (close || now >= nextPose)) {
        nextPose = now + 100;
        mixer.setTime(phase);
        player.updateMatrixWorld(true);
      }
      const y = height + 0.774;
      const distance = Math.hypot(ear.x - soundhole.x, ear.y - y, ear.z - soundhole.z);
      if (!output || distance >= 23 || !close) {
        song?.stop();
        song = undefined;
        // A decoded full-length song takes several megabytes. Keep it only
        // for quick returns on the square, release it further afield.
        if (!close && buffer) {
          buffer = undefined;
          nextAudio = 0;
        }
        return;
      }
      if (!buffer) {
        if (performance.now() >= nextAudio) void loadAudio(output.context);
        return;
      }
      song ??= play(buffer, output, y, phase);
      song.level(guitarLevel(distance, wall(ear.x, ear.z, soundhole.x, soundhole.z)));
    },
    dispose() {
      controller.abort();
      tips.dispose();
      song?.stop();
      buffer = undefined;
      mixer?.stopAllAction();
      player?.removeFromParent();
      for (const skeleton of skeletons) skeleton.dispose();
      for (const mesh of fixtures) mesh.removeFromParent();
      coat.dispose();
      depth.dispose();
    },
  };
}
