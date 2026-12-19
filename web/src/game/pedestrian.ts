import { faceDecode, portraitMaps } from './portraitMaps.ts';
import type { PoseQueue } from './poseQueue.ts';
import { streetBitmap } from '../engine/streetImage.ts';
import type { Greeting } from './greeting.ts';
import { activityPose, type Activity } from './activityPose.ts';
import type { ChairStep } from './chairMotion.ts';
import type { StairFrame } from './churchStairs.ts';
import { JUMP_DURATION_MS } from '../../../shared/game.ts';
import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { outfit as accessorise } from './outfits.ts';
import { playerKit } from './riderSkin.ts';
import { steeringTime } from './cycleFit.ts';
import { firstRaincoat, raincoatFor } from './crowd.ts';
import { rainHood } from './rainwear.ts';
import { broadFit } from './pedestrianFit.ts';
import { standingMotion } from './standing.ts';
import { gameAsset } from './assets.ts';
import { runnerCoat, runnerHands, runnerWear } from './runnerWear.ts';
import {
  survivorGait,
  survivorRunStride,
  survivorWalkStride,
  activityClip,
  cycleClips,
  jumpPose,
  fitWrists,
} from './survivorRun.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { boardClips, type BoardWeights } from './boardStance.ts';

const cache = new Map<string, Promise<GLTF>>();
export function modelFile(name: string) {
  const existing = cache.get(name);
  if (existing) return existing;
  const loader = new GLTFLoader();
  loader.register((parser) => {
    const textures = new T.TextureLoader(parser.options.manager);
    parser.textureLoader = textures;
    return {
      name: 'LeuvenEmbeddedImages',
      loadTexture(index) {
        if (name !== 'Survivor' || typeof createImageBitmap !== 'function') return null;
        const source = parser.json.textures[index].source;
        const image = parser.json.images[source];
        if (image?.bufferView === undefined) return null;
        // Decode the embedded bytes directly. Keep the GLTF loader's sampling,
        // colour and object URL lifetime, including its original image fallback.
        const embedded = new T.Loader<T.Texture>(parser.options.manager);
        embedded.load = (url, done, progress, fail) => {
          void parser.getDependency('bufferView', image.bufferView)
            .then((view: ArrayBuffer) => {
              const blob = new Blob([view], { type: image.mimeType });
              return /^Runner [0-3] skin /.test(image.name ?? '') ? faceDecode(blob) : streetBitmap(blob, false);
            })
            .then(done, () => textures.load(url, done, progress, fail));
        };
        return parser.loadTextureImage(index, source, embedded);
      },
    };
  });
  const file = loader.loadAsync(gameAsset(name + '.glb')).then((gltf) => {
    if (name === 'Survivor') {
      portraitMaps(gltf.scene);
      const idle = gltf.animations.find((c) => c.name === 'Idle');
      if (idle) {
        for (const gait of ['Walk', 'Run'] as const) {
          const clip = survivorGait(gltf.scene, idle, gait);
          if (clip) {
            gltf.animations = gltf.animations.filter((c) => c.name !== gait);
            gltf.animations.push(clip);
          }
        }
        gltf.animations.push(...cycleClips(gltf.scene, idle));
        for (const activity of ['seated', ...boardClips])
          gltf.animations.push(activityClip(gltf.scene, idle, activity));
      }
    }
    return gltf;
  });
  cache.set(name, file);
  file.catch(() => cache.delete(name));
  return file;
}

type Seat = 'diner' | 'bench' | 'reader';
const chairs = new Map<string, T.AnimationClip>();
const playerClips = new Set(['cycle', 'steer', ...boardClips]);

// All Survivor meshes share the same upright bind space. Allow a full
// stride, a seated turn and a reach through the car door. A first-pose
// vertex scan is expensive and locks each hand to its starting pose.
const crowdBounds = new T.Sphere(new T.Vector3(0, 1.55, 0), 2.45);

export function pedestrian(
  seed: number,
  role?: 'bystander' | 'greeter' | 'keeper' | 'driver' | 'passenger' | 'boarding' | 'motorist' | Seat,
  player = false,
  firstStep = (seed * 0.217) % 1,
  poses?: PoseQueue,
) {
  const broad = role === 'bystander' && seed % 3 === 1;
  const seated = role === 'driver' || role === 'passenger' || role === 'boarding';
  const root = new T.Group(),
    slot = seed % 4;
  let outfit = role === 'driver' ? 0 : seed % runnerWear.length;
  const coats: { mesh: T.Mesh; source: T.MeshStandardMaterial }[] = [];
  // Drivers and the player use the same seat and pedal travel.
  const motorist = role === 'motorist';
  const size = runnerWear[motorist ? 3 : outfit].size;
  let disposed = false,
    mixer: T.AnimationMixer | undefined,
    skeleton: T.Skeleton | undefined;
  let bag: T.Mesh | undefined;
  let riding: ReturnType<typeof playerKit>, rider: T.Object3D | undefined;
  let hood: T.Mesh | undefined, headwear: T.Object3D | undefined;
  const rainColour = raincoatFor(seed);
  const rainThreshold = firstRaincoat + (seed % 7) * 0.045;
  let standing: ReturnType<typeof standingMotion> | undefined;
  let spring: ReturnType<typeof jumpPose> | undefined;
  let activityRig: ReturnType<typeof activityPose> | undefined;
  let current: T.AnimationAction | undefined;
  let settleWrists: (() => void) | undefined,
    fade = 0;
  const actions = new Map<string, T.AnimationAction>();
  function assemble({ scene, animations }: GLTF) {
    try {
      const figure = clone(scene);
      figure.scale.setScalar(0.54 * size);
      figure.traverse((o) => {
        const portrait = /^RunnerPortrait([0-3])(?:$|_)/.exec(o.name);
        if (portrait) o.visible = Number(portrait[1]) === slot;
        if (o instanceof T.SkinnedMesh) {
          skeleton ??= o.skeleton;
          o.skeleton = skeleton;
          if (!player && role) o.boundingSphere = crowdBounds.clone();
        }
        if (!(o instanceof T.Mesh)) return;
        if (broad && (o.material.name === 'Cotton work coat' || o.name === 'manpants'))
          o.geometry = broadFit(o.geometry);
        if (o.material.name === 'Cotton work coat') {
          coats.push({ mesh: o, source: o.material });
          o.material = runnerCoat(o.material, outfit);
        }
        if (o.material.name === 'Working hands') {
          o.material = runnerHands(o.material, slot);
        }
        // The bounds of the standing sleeves and hands can fall behind
        // the first-person camera on a long reach to the van door.
        if (player && (o.name === 'shirt' || o.name === 'Hands')) o.frustumCulled = false;
      });
      receiveStreetSun(figure, true);

      mixer = new T.AnimationMixer(figure);
      for (const clip of animations) {
        if (!player && role && playerClips.has(clip.name)) continue;
        if (!seated || clip.name === 'Idle' || (role === 'boarding' && clip.name === 'Walk')) actions.set(clip.name, mixer.clipAction(clip));
      }
      const idle = actions.get('Idle');
      if (idle && role && role !== 'bystander' && role !== 'greeter' && role !== 'keeper' && role !== 'motorist' && !seated) {
        const key = role + ':' + size;
        let clip = chairs.get(key);
        if (!clip) {
          clip = activityClip(scene, idle.getClip(), role, size);
          chairs.set(key, clip);
        }
        actions.set('seated', mixer.clipAction(clip));
      }
      idle?.play();
      mixer.update(0);
      figure.updateMatrixWorld(true);
      settleWrists = fitWrists(figure);
      if (player || role === 'keeper' || role === 'bystander' || role === 'greeter' || seated || motorist) activityRig = activityPose(figure, root);
      if (player || role === 'greeter') spring = jumpPose(figure, root);
      if (role === 'bystander') standing = standingMotion(figure, seed);
      bag = accessorise(figure, seed, size, broad);
      if ((role === 'bystander' || role === 'greeter') && rainColour !== undefined) {
        hood = rainHood(figure, size, rainColour);
        headwear = figure.getObjectByName('cap') ?? figure.getObjectByName('hair');
      }
      idle?.stop();
      root.add(figure);
      if (player) rider = figure;
    } catch (e) {
      console.warn('Could not prepare pedestrian', e);
    }
  }
  void modelFile('Survivor')
    .then((source) => {
      if (disposed) return;
      if (poses) poses.add(root, () => assemble(source));
      else assemble(source);
    })
    .catch((e) => console.warn('Could not load pedestrian', e));
  return {
    root,
    size,
    get walker() {
      const phase = current && current === actions.get('Walk') ? current.time / current.getClip().duration : firstStep;
      return { seed, phase };
    },
    get footfall() {
      if (current && current === actions.get('Walk'))
        return current.time < current.getClip().duration * 0.5 ? 'left' : 'right';
    },
    get jacket() {
      return outfit;
    },
    rainwear(part: 'hood' | 'coat') {
      if (!hood || rainColour === undefined || !coats.length) return;
      if (part === 'hood') return hood;
      // The collar and shirt use the same material and skinning inputs.
      // Borrow the geometry without dressing or reposing the actor.
      const { mesh, source } = coats[0];
      const sample = new T.SkinnedMesh(mesh.geometry, runnerCoat(source, rainColour, true));
      receiveStreetSun(sample, true);
      return sample;
    },
    setRain(strength: number) {
      if (!hood || rainColour === undefined) return;
      const wet = strength > rainThreshold * (hood.visible ? 0.6 : 1);
      if (hood.visible === wet) return;
      hood.visible = wet;
      if (headwear) headwear.visible = !wet;
      for (const { mesh, source } of coats) mesh.material = runnerCoat(source, wet ? rainColour : outfit, wet);
      receiveStreetSun(root, true);
    },
    setJacket(index: number) {
      if (index === outfit || !Number.isInteger(index) || !runnerWear[index]) return;
      outfit = index;
      for (const { mesh, source } of coats) mesh.material = runnerCoat(source, outfit);
      receiveStreetSun(root, true);
    },
    update(
      dt: number,
      speed: number,
      backwards = false,
      activity?: string | Activity | { phase: number; floor: (x: number, z: number) => number; parcel?: Greeting } | { stairs: StairFrame } | { chair: ChairStep } | { glance: number; nod?: number },
      pedalAngle = 0,
      stance?: BoardWeights,
      steering = 0,
    ) {
      if (!mixer) return;
      activityRig?.restore();
      spring?.restore();
      standing?.restore();
      const chair = typeof activity === 'object' && 'chair' in activity ? activity.chair : undefined;
      const meal = typeof activity === 'object' && 'kind' in activity && activity.kind === 'meal';
      if (meal) activityRig ??= activityPose(root, root);
      const pose = typeof activity === 'string' ? activity : meal || (chair && chair.sink > 0.19) ? 'seated' : undefined;
      const jump = typeof activity === 'object' && 'floor' in activity ? activity : undefined;
      const playing = typeof activity === 'object' && 'kind' in activity ? activity : undefined;
      // The pack rides on the torso through both board transitions. Keep it
      // clear of seats and harnesses in the other activity poses.
      if (bag)
        bag.visible =
          role !== 'boarding' &&
          (!playing ||
            playing.kind === 'balloon' ||
            (playing.kind === 'driver' && !!playing.helm) ||
            playing.kind === 'fall' ||
            playing.kind === 'takeBike' ||
            playing.kind === 'car' ||
            (playing.kind === 'greeting' && !!playing.carry) ||
            playing.kind === 'coin' ||
            playing.kind === 'protest') &&
          (!pose || pose === 'board' || pose === 'cycle');
      const run = speed > 4.7;
      const next = (pose && actions.get(pose)) || actions.get(run ? 'Run' : speed > 0.18 ? 'Walk' : 'Idle')!;
      if (current !== next) {
        const old = current;
        next.reset().play();
        next.time =
          old && (old.getClip().name === 'Walk' || old.getClip().name === 'Run') && speed > 0.18
            ? (old.time / old.getClip().duration) * next.getClip().duration
            : next === actions.get('Walk') ? firstStep * next.getClip().duration : (seed * 0.217) % next.getClip().duration;
        fade = old ? (chair ? 0.33 : 0.16) : 0;
        old?.crossFadeTo(next, fade, false);
        if (pose === 'cycle') {
          const steer = actions.get('steer')!.reset().setLoop(T.LoopOnce, 1).play();
          steer.clampWhenFinished = true;
          steer.timeScale = 0;
          if (fade) steer.fadeIn(fade);
        } else if (old && old === actions.get('cycle')) actions.get('steer')!.fadeOut(fade);
        // All balance poses enter and leave with the main board action.
        if (pose === 'board' || (old && old === actions.get('board'))) {
          for (const key of boardClips) {
            if (key === 'board') continue;
            const action = actions.get(key)!;
            if (pose === 'board') {
              action.reset().play();
              if (fade) action.fadeIn(fade);
            } else action.fadeOut(fade);
          }
        }
        current = next;
      }
      if (pose === 'board') {
        for (const key of boardClips) actions.get(key)!.weight = stance?.[key] ?? Number(key === 'board');
      }
      if (pose === 'cycle') {
        actions.get('steer')!.time = steeringTime(steering);
        next.timeScale = 0;
        next.time = T.MathUtils.euclideanModulo(pedalAngle / (Math.PI * 2), 1);
        mixer.update(dt);
        if (rider && fade <= 0) {
          riding ??= playerKit(root, rider);
          riding?.show(true, pedalAngle, steering);
        }
        if (fade > 0) {
          settleWrists?.();
          fade -= dt;
        }
        return;
      }
      riding?.show(false, 0, 0);
      next.timeScale =
        speed < 0.18
          ? 1
          : (backwards ? -1 : 1) *
            T.MathUtils.clamp(
              (next.getClip().duration * speed) / ((run ? survivorRunStride : survivorWalkStride) * size),
              0,
              5,
            );
      if (role && pose === 'seated') next.timeScale = 0.83 + 0.33 * T.MathUtils.euclideanModulo(seed * 0.618034, 1);
      const rest = standing && actions.get('Idle');
      if (standing && next === rest) next.timeScale = standing.rate;
      // Align the leading foot with the first stride after the jump while
      // both feet are tucked, then let the normal gait advance from impact.
      if (jump && jump.phase > 0.16 && jump.phase <= 1 && speed > 0.18) {
        const { euclideanModulo, smoothstep } = T.MathUtils;
        const seconds = JUMP_DURATION_MS / 1000;
        const target = 0.02 + ((jump.phase - 1) * seconds - dt) * next.timeScale;
        const correction = euclideanModulo(target - next.time + 0.25, 0.5) - 0.25;
        const ease =
          smoothstep(jump.phase, 0.16, 0.4) * Math.min(1, dt / Math.max(0.001, (0.69 - jump.phase) * seconds));
        next.time = euclideanModulo(next.time + ease * correction, 1);
      }
      mixer.update(dt);
      if (playing && activityRig) {
        if (playing.kind === 'greeting' && playing.feet) spring?.plant(playing.feet);
        activityRig.apply(playing);
        if (playing.kind !== 'coin' && playing.kind !== 'balloon' && playing.kind !== 'driver' && !seated) settleWrists?.();
        if (playing.kind === 'greeting') activityRig.wave(playing);
      } else if (jump && spring) {
        spring.apply(jump.phase, jump.floor);
        // Keep the landing pose from the waist down. Fit the parcel
        // after the jump has shifted the shoulders.
        if (jump.parcel) activityRig?.apply(jump.parcel);
        settleWrists?.();
      } else if (chair && spring) {
        spring.plant(chair);
        settleWrists?.();
      } else if (typeof activity === 'object' && 'stairs' in activity && spring) {
        spring.plant(activity.stairs);
        settleWrists?.();
      } else if (standing && rest) {
        const idle = rest.isRunning() ? rest.getEffectiveWeight() : 0;
        const glance = typeof activity === 'object' && 'glance' in activity ? activity : undefined;
        standing.apply(dt, idle, next === actions.get('Walk') ? next.getEffectiveWeight() : 0, glance?.glance, glance?.nod);
        if (idle || fade > 0) settleWrists?.();
      } else if (pose === 'board' || (fade > 0 && !pose)) settleWrists?.();
      if (fade > 0) fade -= dt;
    },
    dispose() {
      disposed = true;
      poses?.cancel(root);
      riding?.dispose();
      mixer?.stopAllAction();
      skeleton?.dispose();
      root.removeFromParent();
    },
  };
}
