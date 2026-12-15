import * as T from 'three';
import { U } from '../engine/env.ts';
import { fountainCentre, hooverJets } from '../../../shared/hooverplein.ts';

export function hooverFountain(scene: T.Scene, floor: (x: number, z: number) => number, reduced: boolean) {
  const water = new T.Group();
  water.name = 'Speelfontein';
  const jets = new T.InstancedMesh(
    new T.CylinderGeometry(0.026, 0.017, 1, 6),
    new T.MeshBasicMaterial({ color: 0xb8e6fc, transparent: true, opacity: 0.61, depthWrite: false }),
    hooverJets.length,
  );
  const plates = new T.InstancedMesh(
    new T.CylinderGeometry(0.104, 0.109, 0.016, 16),
    new T.MeshStandardMaterial({ color: 0x596568, metalness: 0.55, roughness: 0.34 }),
    jets.count,
  );
  plates.frustumCulled = false;
  plates.name = 'Sproeikoppen';
  const perJet = 16;
  const drops = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.021, 0),
    new T.MeshBasicMaterial({ color: 0xe3f6ff, transparent: true, opacity: 0.89, depthWrite: false }),
    jets.count * perJet,
  );
  water.add(plates, jets, drops);
  jets.name = 'Waterstralen';
  jets.frustumCulled = drops.frustumCulled = false;
  const matrix = new T.Matrix4();
  const levels = hooverJets.map(() => 0);
  // Keep the launch height of each drop until it lands. Changing the
  // pressure mid-flight must not change its trajectory or scramble time.
  const age = new Float32Array(drops.count),
    peaks = new Float32Array(drops.count);
  let last = -1,
    activity = 0;
  return {
    update(x: number, z: number, dt: number, revision: number, winter: boolean) {
      const distance = Math.hypot(x - fountainCentre.x, z - fountainCentre.z);
      water.visible = distance < 100 && !winter;
      if (!water.visible) return;
      if (!water.parent) scene.add(water);
      if (last !== revision) {
        for (const [i, p] of hooverJets.entries()) {
          levels[i] = floor(p.x, p.z);
          plates.setMatrixAt(i, matrix.makeTranslation(p.x, levels[i], p.z));
        }
        plates.instanceMatrix.needsUpdate = true;
        last = revision;
      }
      const time = reduced ? 0 : U.uTime.value;
      activity += (Math.max(0, 1 - distance / 12) - activity) * (1 - Math.exp(-dt * 1.8));
      drops.visible = !reduced && distance < 50;
      jets.material.opacity = 0.61 - 0.27 * U.uNight.value;
      drops.material.opacity = 0.89 - 0.52 * U.uNight.value;
      for (const [i, p] of hooverJets.entries()) {
        const phase = p.group * Math.PI * 0.5 + time * 1.86;
        const height = reduced ? 0.52 : 0.29 + (0.83 + 0.88 * activity) * (0.5 + 0.5 * Math.sin(phase));
        const h = 0.68 * height;
        matrix.makeScale(1, h, 1).setPosition(p.x, levels[i] + h * 0.5, p.z);
        jets.setMatrixAt(i, matrix);
        if (!drops.visible) continue;
        // Launch speed sqrt(2gh) and a full ballistic arc per droplet.
        const flight = Math.sqrt((8 * height) / 9.81);
        for (let j = 0; j < perJet; j++) {
          const n = i * perJet + j;
          if (!peaks[n]) {
            peaks[n] = height;
            age[n] = (flight * ((j + 0.1 * i) % perJet)) / perJet;
          }
          age[n] += dt;
          let duration = Math.sqrt((8 * peaks[n]) / 9.81);
          if (age[n] >= duration) {
            age[n] = (age[n] - duration) % flight;
            peaks[n] = height;
            duration = flight;
          }
          const t = age[n] / duration;
          const radius = 0.015 + t * t * (0.14 + 0.09 * Math.sin(n));
          const a = n * 2.39996;
          matrix.makeScale(1, 1 + 3.9 * Math.abs(1 - 2 * t), 1);
          matrix.setPosition(
            p.x + radius * Math.cos(a),
            levels[i] + 4 * peaks[n] * t * (1 - t),
            p.z + radius * Math.sin(a),
          );
          drops.setMatrixAt(n, matrix);
        }
      }
      jets.instanceMatrix.needsUpdate = true;
      if (drops.visible) drops.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      water.removeFromParent();
      for (const mesh of [plates, jets, drops]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.dispose();
      }
    },
  };
}
