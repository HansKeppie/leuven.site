import { MathUtils, Mesh, MeshDepthMaterial, MeshStandardMaterial, DoubleSide, type Scene } from 'three';
import type { contactShadows } from './contact.ts';
import type { Point3 } from '../../../shared/game.ts';
import { besideGuitar, easel, guitarist } from '../../../shared/groteMarkt.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { gameAsset } from './assets.ts';

const soundhole = besideGuitar(-0.125, 0.324);
const contacts = [
  { ...besideGuitar(0, 0.12), w: 1.21, d: 1.45, angle: 0 },
  { ...besideGuitar(-0.27, 0.4), w: 0.26, d: 0.53, angle: -0.39 },
  { ...besideGuitar(0.3, 0.58), w: 0.26, d: 0.53, angle: 0.27 },
  { ...easel, w: 1.24, d: 0.79, angle: 0 },
];
export function guitarLevel(distance: number, behindWall: boolean) {
  return ((behindWall ? 0.09 : 1) * (1 - MathUtils.smoothstep(distance, 5, 23))) / Math.max(1, distance / 4);
}

function play(buffer: AudioBuffer, output: GainNode, y: number) {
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
  source.start();
  let last = 0;
  return {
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
  const meshes: Mesh[] = [];
  const coat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: DoubleSide });
  const depth = new MeshDepthMaterial({ colorWrite: false, side: DoubleSide });
  const controller = new AbortController();
  const { signal } = controller;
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
      for (const part of file.scene.children) {
        if (!(part instanceof Mesh)) continue;
        const mesh = new Mesh(part.geometry, coat);
        mesh.userData.depth = depth;
        const site = part.name === 'Schildersezel' ? easel : guitarist;
        mesh.name = part.name;
        mesh.position.set(site.x, 0, site.z);
        mesh.rotation.y = site.yaw;
        mesh.visible = false;
        receiveStreetSun(mesh, true);
        meshes.push(mesh);
        scene.add(mesh);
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
    get casters() {
      return meshes[0]?.visible ? meshes : [];
    },
    shade(shadows: ReturnType<typeof contactShadows>) {
      if (!meshes[0]?.visible) return;
      for (const { x, z, yaw, w, d, angle } of contacts)
        shadows.add(x, floor(x, z), z, yaw + angle, false, 1.55, w, d, 0.012);
    },
    update(ear: Point3, grade: number, output?: GainNode) {
      const near = Math.hypot(ear.x - guitarist.x, ear.z - guitarist.z) < 53;
      if (near && !meshes.length && performance.now() >= nextModel) void loadModel();
      if (near && meshes.length && grade !== revision) {
        revision = grade;
        height = floor(guitarist.x, guitarist.z);
        for (const mesh of meshes) {
          mesh.position.y = mesh.name === 'Schildersezel' ? floor(easel.x, easel.z) : height;
          mesh.updateMatrixWorld();
        }
      }
      for (const mesh of meshes) mesh.visible = near;
      const y = height + 0.774;
      const distance = Math.hypot(ear.x - soundhole.x, ear.y - y, ear.z - soundhole.z);
      if (!output || distance >= 23 || !near || !meshes.length) {
        song?.stop();
        song = undefined;
        // A decoded full-length song takes several megabytes. Keep it only
        // for quick returns on the square, release it further afield.
        if (!near && buffer) {
          buffer = undefined;
          nextAudio = 0;
        }
        return;
      }
      if (!buffer) {
        if (performance.now() >= nextAudio) void loadAudio(output.context);
        return;
      }
      song ??= play(buffer, output, y);
      song.level(guitarLevel(distance, wall(ear.x, ear.z, soundhole.x, soundhole.z)));
    },
    dispose() {
      controller.abort();
      song?.stop();
      buffer = undefined;
      for (const mesh of meshes) mesh.removeFromParent();
      coat.dispose();
      depth.dispose();
    },
  };
}
