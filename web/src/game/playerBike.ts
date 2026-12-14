import * as T from 'three';
import { steerAngle, pedal } from './cycleFit.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { wheelRadius, type Cycle } from './cycling.ts';

export function playerBike(scene: T.Scene) {
  const root = new T.Group();
  root.name = 'Leuven · city bike';
  root.visible = false;
  scene.add(root);
  const material = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.18, roughness: 0.43 });
  let disposed = false,
    loading = false;
  const fork = new T.Group(),
    crank = new T.Group();
  const wheels = [new T.Group(), new T.Group()];
  const pedals = [new T.Group(), new T.Group()];
  root.add(fork, crank, wheels[0], ...pedals);
  fork.add(wheels[1]);
  wheels[0].position.set(0, wheelRadius, -0.53);
  fork.position.set(0, wheelRadius, 0.55);
  crank.position.set(0, 0.317, 0);
  async function load() {
    loading = true;
    const { scene: kit } = await modelFile('Fiets');
    if (disposed) return;
    const part = (name: string, parent: T.Group) => {
      const source = kit.getObjectByName(name);
      if (!(source instanceof T.Mesh)) throw Error('Missing bicycle part ' + name);
      const mesh = new T.Mesh(source.geometry, material);
      mesh.name = name;
      parent.add(mesh);
    };
    part('Kader', root);
    part('Vork', fork);
    part('Kruk', crank);
    for (const rim of wheels) part('Wiel', rim);
    for (const side of pedals) part('Pedaal', side);
    receiveStreetSun(root);
  }
  return {
    root,
    get steering() {
      return fork.rotation.y;
    },
    update(state: Cycle, x: number, y: number, z: number, reduced: boolean) {
      if (!loading && !state.round) void load().catch((e) => console.warn('Bicycle model unavailable', e));
      root.position.set(x, y + 0.008, z);
      root.rotation.set(-state.grade, state.yaw + Math.PI, reduced ? 0 : state.bank, 'YXZ');
      fork.rotation.y = state.round ? 0 : steerAngle(state.turn);
      for (const wheel of wheels) wheel.rotation.x = state.wheel;
      crank.rotation.x = state.crank;
      for (let i = 0; i < 2; i++) pedal(i * 2 - 1, state.crank, pedals[i].position);
      root.visible = !state.round;
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      material.dispose();
    },
  };
}
