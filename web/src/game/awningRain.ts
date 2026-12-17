import * as T from 'three';
import { mediterranee } from '../../../shared/fittedFronts.ts';
import { U } from '../engine/env.ts';

const beads = 12;
// The blue valance in mediterranee.py ends at 2.288 m. Collect a bead
// just beneath the hem, then release it in front of the wooden trays.
export function awningDrop(i: number, time: number, rain: number, still: boolean) {
  const period = 1.4 + (i * 13 % 11) * .17;
  const phase = (time / period + i * .618034) % 1;
  const fall = still ? 0 : Math.max(0, .68 - (1 - phase) * period);
  const size = .009 * (.32 + .68 * Math.min(1, phase * 2.6)) * Math.sqrt(rain);
  return {
    x: -1.87 + i * .34 + .056 * Math.sin(72 * i),
    y: 2.284 - 4.905 * fall * fall,
    z: 1.37 + .063 * fall,
    size,
    length: size * (1.55 + 7 * fall),
  };
}

export function awningRain(scene: T.Scene) {
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshBasicMaterial({ color: '#c9e6f4', transparent: true, depthWrite: false }),
    beads,
  );
  drops.name = 'Méditerranée · canopy drips';
  drops.visible = false;
  drops.rotation.y = mediterranee.yaw;
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
  drops.boundingSphere = new T.Sphere(new T.Vector3(0, 1.15, 1.37), 2.4);
  const matrix = new T.Matrix4();
  scene.add(drops);
  let time = 0, stationaryRain = -1;
  return {
    update(dt: number, x: number, z: number, height: (file: string) => number | undefined, reduced: boolean) {
      const rain = U.uShower.value;
      const floor = rain > .01 && Math.abs(x - mediterranee.x) < 44 && Math.abs(z - mediterranee.z) < 44
        ? height(mediterranee.file) : undefined;
      // The same loaded front controls both rain and the puddle pass.
      U.uAwningFloor.value = floor ?? -100;
      drops.visible = false;
      if (floor === undefined || Math.hypot(x - mediterranee.x, z - mediterranee.z) > 18) {
        stationaryRain = -1;
        return;
      }
      if (!reduced) time += dt;
      drops.visible = true;
      drops.position.set(mediterranee.x, floor, mediterranee.z);
      drops.material.opacity = (.82 - U.uNight.value * .37) * Math.min(1, rain * 3);
      // Damped rain approaches its target asymptotically. Quantise only
      // the stationary bead scale, leaving light and placement independent.
      const intensity = reduced ? Math.round(rain * 1000) / 1000 : rain;
      if (reduced && stationaryRain === intensity) return;
      stationaryRain = reduced ? intensity : -1;
      for (let i = 0; i < beads; i++) {
        const d = awningDrop(i, time, intensity, reduced);
        matrix.makeScale(d.size, d.length, d.size).setPosition(d.x, d.y, d.z);
        drops.setMatrixAt(i, matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      U.uAwningFloor.value = -100;
      drops.removeFromParent();
      drops.geometry.dispose();
      drops.material.dispose();
      drops.dispose();
    },
  };
}
