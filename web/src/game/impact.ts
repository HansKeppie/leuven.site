import * as T from 'three';

export interface Impact {
  kind: 'car' | 'motor' | 'bike' | 'slide' | 'bump';
  x: number;
  z: number;
  yaw: number;
  power: number;
}

// Each hit has an initial transient, a short resonant body, and a tail.
// Schedule against the audio clock so the rattle survives a long frame.
export function impactSound(ctx: AudioContext, output: GainNode, noise: AudioBuffer, { kind, power }: Impact) {
  const car = kind === 'car',
    slide = kind === 'slide';
  const t = ctx.currentTime;
  const level = (0.32 + 0.68 * power) * (car ? 1 : 0.73);
  function envelope(start: number, volume: number, duration: number) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(level * volume, start + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    env.connect(output);
    return env;
  }
  function tone(offset: number, hz: number, end: number, volume: number, duration: number) {
    const node = ctx.createOscillator(),
      at = t + offset;
    node.frequency.setValueAtTime(hz, at);
    node.frequency.exponentialRampToValueAtTime(end, at + duration * 0.52);
    node.connect(envelope(at, volume, duration));
    node.start(at);
    node.stop(at + duration);
  }
  function burst(offset: number, hz: number, volume: number, duration: number) {
    const node = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      at = t + offset;
    node.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = 0.78;
    filter.frequency.setValueAtTime(hz, at);
    filter.frequency.exponentialRampToValueAtTime(0.38 * hz, at + duration);
    node.connect(filter).connect(envelope(at, volume, duration));
    node.start(at, 0.7 * offset, duration);
  }
  if (kind === 'bump') {
    tone(0, 141, 53, 0.33, 0.22);
    burst(0, 770, 0.48, 0.27);
    burst(0.048, 2230, 0.25, 0.19);
    return;
  }
  tone(0, car ? 132 : 181, car ? 34 : 52, car ? 0.59 : 0.36, 0.39);
  burst(0, slide ? 510 : 1860, 0.79, slide ? 0.31 : 0.21);
  if (slide) {
    burst(0.058, 2670, 0.39, 0.87);
    burst(0.18, 620, 0.22, 0.52);
    return;
  }
  burst(0.025, car ? 290 : 840, 0.85, car ? 0.65 : 0.42);
  if (car) burst(0.06, 4900, 0.29, 0.49);
  for (let i = 0; i < 5; i++) {
    const at = 0.035 + 0.018 * i * i;
    burst(at, 1800 + i * 690, 0.43 / (1 + i * 0.52), 0.095);
    const metal = (car ? 218 : 783) * (1 + i * 0.51);
    tone(at, metal, metal * 0.93, 0.088 / (i + 1), 0.29);
  }
  if (!car) {
    burst(0.49, 751, 0.57, 0.31);
    tone(0.5, kind === 'bike' ? 1320 : 409, kind === 'bike' ? 1240 : 331, 0.074, 0.47);
  }
}

type Chip = { p: T.Vector3; v: T.Vector3; age: number; life: number; spark: boolean; size: number; ground: number };
export function impactEffects(scene: T.Scene, floor: (x: number, z: number) => number) {
  const chips: Chip[] = [];
  const shards = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ toneMapped: false }), 72);
  shards.frustumCulled = shards.visible = false;
  scene.add(shards);
  const object = new T.Object3D();
  const haze = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < 1024; i++) {
    const radius = Math.hypot((i % 32) - 15.5, (i >> 5) - 15.5) / 16;
    haze.set([255, 255, 255, 255 * Math.max(0, 1 - radius * radius) ** 2], i * 4);
  }
  const map = new T.DataTexture(haze, 32, 32);
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  const puffs = Array.from({ length: 12 }, () => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, age: 0, life: 0, velocity: new T.Vector3(), size: 0 };
  });
  let next = 0;
  function emit({ kind, x, z, yaw, power }: Impact, reduced: boolean) {
    if (kind === 'bump') return;
    const slide = kind === 'slide',
      car = kind === 'car';
    const y = floor(x, z) + (slide ? 0.09 : car ? 0.52 : 0.37);
    const speed = (car ? 5 : 3) * (0.5 + power);
    for (let i = 0; i < (reduced ? 3 : (car ? 38 : slide ? 8 : 21) * (0.45 + power)); i++) {
      const a = yaw + (Math.random() - 0.5) * Math.PI;
      const s = speed * (0.2 + 0.8 * Math.random());
      const spark = !slide && !reduced && i % 3 === 0;
      const p = new T.Vector3(x, y, z),
        v = new T.Vector3(Math.sin(a) * s, Math.random() * s * 0.82, Math.cos(a) * s);
      chips.push({
        p,
        v,
        age: 0,
        life: spark ? 0.16 + Math.random() * 0.23 : 0.6 + Math.random() * 0.72,
        spark,
        size: slide ? 0.025 : 0.025 + 0.05 * Math.random(),
        ground: floor(x, z),
      });
      if (chips.length > shards.instanceMatrix.count) chips.shift();
    }
    for (let i = 0; i < (reduced ? 1 : 6); i++) {
      const puff = puffs[next++ % puffs.length];
      // A hard bumper hit pushes the dust up over the bonnet. Stagger
      // the plumes so the initial spray of bright chips reads clearly.
      const plume = car && !reduced && i % 2 === 0;
      puff.age = plume ? -0.035 * i : 0;
      puff.life = plume ? 0.96 + 0.91 * power : 0.84;
      puff.sprite.material.opacity = 0;
      puff.sprite.position.set(x, y + (plume ? 0.28 : 0), z);
      puff.sprite.material.color.set(slide ? 0xb7a58b : 0x9f9b93);
      puff.size = (0.7 + power) * (reduced ? 0.5 : 1);
      const a = yaw + (Math.random() - 0.5) * 3;
      puff.velocity.set(Math.sin(a), 0.2 + Math.random() * 0.42, Math.cos(a)).multiplyScalar(0.5 + Math.random());
      if (plume) puff.velocity.y += 0.72 + power * 0.58;
      puff.sprite.visible = true;
    }
  }
  const color = new T.Color();
  function update(dt: number) {
    for (const puff of puffs) {
      if (!puff.sprite.visible) continue;
      puff.age += dt;
      if (puff.age < 0) continue;
      const t = puff.age / puff.life;
      puff.sprite.visible = t < 1;
      puff.sprite.position.addScaledVector(puff.velocity, dt * (1 - 0.76 * t));
      puff.sprite.scale.setScalar(puff.size * (0.21 + 1.68 * t));
      puff.sprite.material.opacity = 0.38 * Math.max(0, 1 - t) ** 2;
    }
    if (!chips.length) return;
    for (let i = chips.length - 1; i >= 0; i--) {
      const chip = chips[i];
      if ((chip.age += dt) >= chip.life) {
        chips.splice(i, 1);
        continue;
      }
      const { p, v, age, life, spark, size } = chip;
      v.y -= 9.81 * dt;
      p.addScaledVector(v, dt);
      if (p.y < chip.ground + 0.02) {
        p.y = chip.ground + 0.02;
        v.y = -v.y * 0.37;
        v.x *= 0.63;
        v.z *= 0.63;
      }
      object.position.copy(p);
      if (spark) {
        object.lookAt(p.clone().add(v));
        object.scale.set(0.017, 0.017, 0.026 * v.length());
      } else {
        object.rotation.set(age * 15, i, age * 9);
        object.scale.set(size, 0.35 * size, 0.66 * size);
      }
      object.scale.multiplyScalar(1 - T.MathUtils.smoothstep(age / life, 0.62, 1));
      object.updateMatrix();
      shards.setMatrixAt(i, object.matrix);
      shards.setColorAt(i, color.set(spark ? 0xffce68 : i % 2 ? 0x494442 : 0x9f917b));
    }
    shards.count = chips.length;
    shards.visible = !!chips.length;
    shards.instanceMatrix.needsUpdate = true;
    if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
  }
  return {
    emit,
    update,
    dispose() {
      shards.removeFromParent();
      shards.dispose();
      shards.geometry.dispose();
      shards.material.dispose();
      for (const { sprite } of puffs) {
        sprite.removeFromParent();
        sprite.material.dispose();
      }
      map.dispose();
    },
  };
}
