import * as T from 'three';
import { visitorPoint } from '../../../shared/stella.ts';
import { BrewerySound } from './brewerySound.ts';

export const tankParts = ['Tankluik', 'Tankinhoud', 'Wijzer'];
export const tankDuration = 14.2;
const pct = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b);

export function tankFrame(t: number) {
  const lid = pct(t, 0, 0.81);
  const level = pct(t, 0.74, 3.54);
  const rising = pct(t, 2.7, 4.52) * (1 - pct(t, 7.36, 11.59));
  const clear = pct(t, 7.14, 13.42);
  const angle = -(2 * Math.PI * 3) * pct(t, 1.08, 13.86);
  const caption =
    t < 2.8
      ? 'Time lapse · The same batch arrives'
      : t < 7.36
        ? 'Time lapse · Fermentation'
        : t < 12.15
          ? 'Time lapse · Maturation'
          : 'Time lapse · The amber colour clears';
  return { lid, level, rising, clear, angle, caption };
}

export function tankRig(source: Map<string, T.BufferGeometry>, parent: T.Group, surface: T.Material) {
  const root = new T.Group();
  root.name = 'Lagertank';
  parent.add(root);
  function piece(name: string, x: number, y: number, d: number, mat = surface) {
    const part = new T.Mesh(source.get(name)!, mat);
    part.name = name;
    part.position.set(x, y, -d);
    root.add(part);
    return part;
  }
  const cover = piece('Tankluik', -3.308, 1.68, 30.41);
  const liquid = new T.MeshBasicMaterial({ color: '#ad5a18' });
  const fill = piece('Tankinhoud', -3.592, 0.736, 30.41, liquid);
  const needle = piece('Wijzer', -3.52, 1.702, 29.473);
  const bubbles = new T.InstancedMesh(source.get('Batch')!, new T.MeshBasicMaterial({ color: '#ffefbd' }), 86);
  bubbles.name = 'Bellen';
  bubbles.frustumCulled = false;
  root.add(bubbles);
  const pale = new T.Color('#ffb931');
  const dark = new T.Color('#aa5119');
  const bubble = new T.Object3D();
  function render(t: number) {
    const frame = tankFrame(t);
    const { lid, level, rising, clear, angle } = frame;
    cover.position.z = -30.41 - lid * 1.63;
    cover.visible = lid < 1;
    fill.scale.y = 1.621 * level;
    fill.visible = level > 0;
    liquid.color.copy(dark).lerp(pale, clear);
    needle.rotation.x = angle;
    bubbles.count = rising > 0 ? 86 : 0;
    for (let i = 0; i < bubbles.count; i++) {
      const phase = (i * 0.618 + t * (0.24 + 0.043 * (i % 9))) % 1;
      bubble.position.set(
        -3.522,
        0.748 + phase * 1.61 * level,
        -30.41 + 0.38 * Math.sin(i * 12.98) + 0.022 * Math.cos(phase * 13 + i),
      );
      bubble.scale.setScalar((0.092 + 0.18 * ((i * 0.68) % 1)) * rising * (1 - 0.38 * phase));
      bubble.updateMatrix();
      bubbles.setMatrixAt(i, bubble.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    return frame;
  }
  render(0);
  return {
    render,
    dispose() {
      bubbles.dispose();
      bubbles.material.dispose();
      liquid.dispose();
    },
  };
}

export function timeLapse(tank: ReturnType<typeof tankRig>) {
  let t = 0,
    mode: 'closed' | 'playing' | 'paused' | 'done' = 'closed';
  const sound = new BrewerySound();
  const at = visitorPoint(-3.63, 30.41);
  return {
    get action() {
      return mode === 'closed'
        ? 'Look inside (E)'
        : mode === 'paused'
          ? 'Resume time lapse (E)'
          : mode === 'done'
            ? 'Replay time lapse (E)'
            : 'Pause time lapse (E)';
    },
    get done() {
      return mode === 'done';
    },
    press() {
      if (mode === 'playing') {
        mode = 'paused';
        sound.dispose();
        return;
      }
      if (mode === 'done') {
        t = 0;
        tank.render(0);
      }
      mode = 'playing';
    },
    visit(dt: number, looking: boolean, output?: GainNode) {
      if (!looking || mode !== 'playing') {
        sound.dispose();
        if (mode === 'done') return 'Time lapse complete · Continue along the gallery';
        return mode === 'paused' ? 'Time lapse paused' : 'Look inside the illustrated tank';
      }
      t = Math.min(tankDuration, t + dt);
      const frame = tank.render(t);
      if (t >= tankDuration) {
        mode = 'done';
        sound.dispose();
      } else sound.update(output, 'tank', at, 0.58 * (1 - frame.clear));
      return frame.caption;
    },
    reset() {
      t = 0;
      mode = 'closed';
      sound.dispose();
      tank.render(0);
    },
    dispose() {
      tank.dispose();
      sound.dispose();
    },
  };
}
