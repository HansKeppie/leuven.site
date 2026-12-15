import * as T from 'three';
import { visitorPoint } from '../../../shared/stella.ts';
import { BrewerySound } from './brewerySound.ts';

export const bottleParts = [
  'Fles',
  'Bier',
  'Dop',
  'Etiket',
  'Vulkop',
  'Dopkop',
  'Klem',
  'Krat',
  'Volglicht',
  'Bandnok',
];
export const bottleDuration = 17.04;
const pct = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b);

export function bottleFrame(t: number) {
  const pour = pct(t, 1.81, 4.07);
  const nozzle = pct(t, 1.41, 1.78) * (1 - pct(t, 4.12, 4.43));
  const press = pct(t, 6.08, 6.63) * (1 - pct(t, 6.99, 7.44));
  const labelled = pct(t, 9.23, 10.48);
  const grip = pct(t, 11.38, 11.87) * (1 - pct(t, 14.61, 14.96));
  const carry = pct(t, 12.58, 13.63);
  const height = 0.569 * pct(t, 11.91, 12.53) - 0.513 * pct(t, 13.68, 14.53);
  const crate = 44.618 + 0.829 * pct(t, 15.03, 16.95);
  const depth =
    37.188 +
    1.443 * pct(t, 0, 1.39) +
    1.63 * pct(t, 4.5, 6.02) +
    1.685 * pct(t, 7.49, 9.19) +
    1.184 * pct(t, 10.56, 11.36) +
    1.024 * carry +
    crate -
    44.618;
  const caption =
    t < 4.5
      ? 'Follow the gold ring · Filling'
      : t < 7.49
        ? 'A red cap seals the bottle'
        : t < 10.56
          ? 'A paper label wraps around the bottle'
          : t < 14.61
            ? 'The gripper lifts it into the crate'
            : 'Packed · Watch the gold ring';
  return { pour, nozzle, press, capped: t >= 6.63, labelled, grip, height, carry, depth, crate, caption };
}

export function bottleRig(source: Map<string, T.BufferGeometry>, parent: T.Group, surface: T.Material) {
  const root = new T.Group();
  root.name = 'Op de band';
  parent.add(root);
  function piece(name: string, target: T.Group = root, mat = surface) {
    const part = new T.Mesh(source.get(name)!, mat);
    part.name = name;
    target.add(part);
    return part;
  }
  const tracked = new T.Group();
  tracked.name = 'Gouden fles';
  root.add(tracked);
  const glass = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.46, depthWrite: false });
  const bright = new T.MeshBasicMaterial({ vertexColors: true });
  piece('Fles', tracked, glass);
  const fill = piece('Bier', tracked, bright);
  const ring = piece('Volglicht', tracked, bright);
  const cap = piece('Dop');
  const label = piece('Etiket', tracked);
  const nozzle = piece('Vulkop');
  const press = piece('Dopkop');
  const grip = piece('Klem');
  const crate = piece('Krat');
  const belt = new T.InstancedMesh(source.get('Bandnok')!, bright, 33);
  belt.frustumCulled = false;
  root.add(belt);
  const empty = Array.from({ length: 3 }, () => piece('Fles'));
  const part = new T.Object3D();
  const x = -4.602,
    y = 1.169;
  function render(t: number) {
    const f = bottleFrame(t);
    const d = f.depth;
    tracked.position.set(x, y + f.height, -d);
    fill.visible = f.pour > 0;
    fill.scale.y = f.pour;
    // Carry the marker above the neck as the bottle enters its slot.
    // The base and the rest of the label remain behind the crate slats.
    ring.position.y = -0.032 + 1.116 * pct(t, 13.43, 14.31);
    nozzle.position.set(x, 2.411 - 0.277 * f.nozzle, -38.631);
    press.position.set(x, 2.455 - 0.25 * f.press, -40.261);
    cap.position.set(x, f.capped ? y + f.height + 0.978 : press.position.y - 0.058, f.capped ? -d : -40.261);
    label.visible = f.labelled > 0;
    label.position.y = 0.158;
    label.scale.y = f.labelled;
    label.rotation.y = 2 * Math.PI * f.labelled;
    grip.position.set(x, 2.335 + f.height - 0.414 * f.grip, -43.13 - 1.024 * f.carry);
    crate.position.set(x, 1.138, -f.crate);
    for (const [i, v] of empty.entries()) {
      const z = Math.min(d, 38.976) - 0.646 * (i + 1);
      v.visible = z > 36.6;
      v.position.set(x, y - 0.031, -z);
    }
    for (let i = 0; i < 33; i++) {
      part.position.set(-3.982, 0.994, -36.565 - i * 0.302);
      part.rotation.x = -d / 0.141;
      part.updateMatrix();
      belt.setMatrixAt(i, part.matrix);
    }
    belt.instanceMatrix.needsUpdate = true;
    return f;
  }
  render(0);
  return {
    render,
    dispose() {
      glass.dispose();
      bright.dispose();
      belt.dispose();
    },
  };
}

export function bottling(bottle: ReturnType<typeof bottleRig>) {
  let t = 0;
  const sound = new BrewerySound();
  const at = visitorPoint(-4.602, 41.41);
  return {
    visit(dt: number, looking: boolean, output?: GainNode) {
      if (!looking || t >= bottleDuration) {
        sound.dispose();
        return t >= bottleDuration ? 'Visit complete · Return through reception' : 'Look towards the bottling line';
      }
      t = Math.min(bottleDuration, t + dt);
      const frame = bottle.render(t);
      sound.update(output, 'line', at, 0.57);
      return frame.caption;
    },
    reset() {
      t = 0;
      sound.dispose();
      bottle.render(0);
    },
    dispose() {
      bottle.dispose();
      sound.dispose();
    },
  };
}
