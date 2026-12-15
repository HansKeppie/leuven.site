import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { broadFit } from '../../../web/src/game/pedestrianFit.ts';
import { survivorGait } from '../../../web/src/game/survivorRun.ts';

const loader = new GLTFLoader();
loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new T.Texture() }));
const { scene, animations } = await loader.parseAsync(
  Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
  '',
);
const idle = animations.find((c) => c.name === 'Idle')!;
const clothes = ['shirt', 'Tailored_fittings', 'manpants'].map((name) => scene.getObjectByName(name) as T.SkinnedMesh);

it('fits chest and waist, pockets and trousers without stretching the shared rig or source mesh', () => {
  for (const item of clothes) {
    const original = item.geometry;
    const before = original.getAttribute('position');
    const points = before.array.slice();
    const cut = broadFit(original);
    expect(broadFit(original)).toBe(cut);
    expect(before.array).toEqual(points);
    for (const name of ['skinIndex', 'skinWeight', 'uv'])
      expect(cut.getAttribute(name).array).toEqual(original.getAttribute(name).array);
    const p = cut.getAttribute('position');
    const measure = (g: typeof p, maxY: number, minY: number) => {
      const box = new T.Box3();
      for (let i = 0; i < g.count; i++)
        if (g.getY(i) < maxY && g.getY(i) > minY) box.expandByPoint(new T.Vector3().fromBufferAttribute(g, i));
      return box.getSize(new T.Vector3());
    };
    const [maxY, minY] = item.name === 'manpants' ? [1.6, 1.35] : [2.2, 1.7];
    const start = measure(before, maxY, minY),
      end = measure(p, maxY, minY);
    expect(end.x / start.x).toBeGreaterThan(1.22);
    expect(end.z / start.z).toBeGreaterThan(1.28);
  }
});

it.each([idle, survivorGait(scene, idle, 'Walk')!, survivorGait(scene, idle, 'Run')!])(
  'keeps animated cuffs, collar and ankles fitted in $name',
  (clip) => {
    scene.scale.setScalar(0.54);
    const mixer = new T.AnimationMixer(scene);
    const action = mixer.clipAction(clip).play();
    const pairs = clothes.map((mesh) => {
      const original = mesh.geometry,
        fit = broadFit(original);
      const p = original.getAttribute('position');
      const seams = Array.from({ length: p.count }, (_, i) => i).filter(
        (i) => p.getY(i) < 0.32 || p.getY(i) > 2.8 || Math.abs(p.getX(i)) > 1.08,
      );
      return { mesh, original, fit, seams };
    });
    let drift = 0;
    for (let i = 0; i < 16; i++) {
      action.time = (clip.duration * i) / 16;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      for (const { mesh, original, fit, seams } of pairs) {
        expect(seams.length).toBeGreaterThan(0);
        const positions = seams.map((index) => mesh.getVertexPosition(index, new T.Vector3()));
        mesh.geometry = fit;
        for (const [j, index] of seams.entries())
          drift = Math.max(drift, mesh.getVertexPosition(index, new T.Vector3()).distanceTo(positions[j]));
        mesh.geometry = original;
      }
    }
    mixer.stopAllAction();
    expect(drift).toBeLessThan(1e-6);
  },
);
