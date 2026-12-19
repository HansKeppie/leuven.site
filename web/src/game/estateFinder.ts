import * as T from 'three';
import type { Point } from '../../../shared/game.ts';
import { axleOffset } from './livingVehicles.ts';

function chirp(output: GainNode, source: T.Vector3) {
  const ctx = output.context;
  const pan = ctx.createPanner();
  pan.panningModel = 'equalpower';
  pan.refDistance = 5;
  pan.rolloffFactor = 1.1;
  pan.positionX.value = source.x;
  pan.positionY.value = source.y + 0.8;
  pan.positionZ.value = source.z;
  const tone = ctx.createOscillator(),
    envelope = ctx.createGain(),
    t = ctx.currentTime;
  tone.type = 'sine';
  tone.frequency.setValueAtTime(1160, t);
  tone.frequency.exponentialRampToValueAtTime(1690, t + 0.077);
  envelope.gain.setValueAtTime(0, t);
  envelope.gain.linearRampToValueAtTime(0.11, t + 0.016);
  envelope.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);
  tone.connect(envelope).connect(pan).connect(output);
  tone.onended = () => {
    tone.disconnect();
    envelope.disconnect();
    pan.disconnect();
  };
  tone.start(t);
  tone.stop(t + 0.22);
}

// Stay attached to the original car through every change of driver.
// Route to the clear ground where the driver last stood beside the door.
export function estateFinder(body: T.Object3D, slot: number) {
  const lamps = new T.InstancedMesh(
    new T.BoxGeometry(0.012, 0.062, 0.105),
    new T.MeshBasicMaterial({ color: new T.Color(1.7, 0.49, 0.032), transparent: true, opacity: 0, depthWrite: false }),
    4,
  );
  lamps.name = 'Estate indicators';
  const half = axleOffset('car', slot) + 0.72;
  let index = 0;
  for (const end of [-1, 1])
    for (const side of [-1, 1]) {
      lamps.setMatrixAt(
        index++,
        new T.Matrix4().makeTranslation(end * (half + 0.058), end > 0 ? 0.657 : 0.719, side * 0.689),
      );
    }
  lamps.visible = false;
  body.add(lamps);
  let last = -Infinity,
    flashing = false;
  const marker = { name: 'Green estate', x: 0, z: 0, radius: 1.75 };
  let ready = false;
  function hide() {
    lamps.visible = false;
    flashing = false;
  }
  return {
    marker,
    get ready() {
      return ready;
    },
    remember(p: Point) {
      marker.x = p.x;
      marker.z = p.z;
      ready = true;
    },
    collect() {
      ready = false;
      hide();
    },
    locate(still: boolean, output?: GainNode, now = performance.now()) {
      if (!ready || now - last < 3000) return;
      last = now;
      flashing = !still;
      if (output) chirp(output, body.getWorldPosition(new T.Vector3()));
    },
    update(still: boolean, now?: number) {
      if (!flashing) return;
      const t = ((now ?? performance.now()) - last) / 960;
      if (still || t >= 1 || t < 0) {
        hide();
        return;
      }
      lamps.visible = true;
      lamps.material.opacity = 0.96 * Math.sin(t * Math.PI) ** 2;
    },
    dispose() {
      lamps.removeFromParent();
      lamps.dispose();
      lamps.geometry.dispose();
      lamps.material.dispose();
    },
  };
}
