import { brakeLight } from '../engine/brakePool.ts';
import { setHidden } from './visibility.ts';
import * as T from 'three';
import type { StreetBike } from './pullCyclist.ts';
import { h } from '../ui/dom.ts';
import type { Powertrain } from './powertrain.ts';

// The tach and the sound synthesis both follow the gearbox, even when
// the driven wheels are stopped and the engine is still spinning down.
export function instruments(root: HTMLElement) {
  const gear = h('strong'),
    speed = h('b');
  const tach = h('div', { class: 'drive-tach' }, h('i'));
  const tank = h('div', { class: 'drive-tank' }, h('i'));
  const gauge = h(
    'div',
    { class: 'drive-meter', hidden: true, 'aria-hidden': true },
    tach,
    h('div', { class: 'drive-readout' }, gear, speed, h('span', {}, 'km/h')),
    h('div', { class: 'drive-boost' }, h('span', {}, 'ϟ'), tank),
  );
  root.append(gauge);
  return (engine: Powertrain | undefined, v: number) => {
    setHidden(gauge, !engine);
    if (!engine) return;
    const value = String(Math.round(Math.abs(v) * 3.6));
    if (speed.textContent !== value) speed.textContent = value;
    const selected = engine.gear < 0 ? 'R' : String(engine.gear);
    if (gear.textContent !== selected) gear.textContent = selected;
    gauge.classList.toggle('boosting', engine.boosting);
    gauge.classList.toggle('upshift', engine.shift > 0.05);
    gauge.style.setProperty('--revs', engine.revs.toFixed(3));
    gauge.style.setProperty('--charge', engine.boost.toFixed(3));
  };
}

// One detachable LCD and brake light follow the active player's bike.
// No extra draws for the parked fleet or for the hidden cockpit.
export function bikeLights() {
  const lcd = document.createElement('canvas');
  lcd.width = 256;
  lcd.height = 80;
  const ink = lcd.getContext('2d')!;
  const map = new T.CanvasTexture(lcd);
  map.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(new T.PlaneGeometry(0.136, 0.043), new T.MeshBasicMaterial({ map }));
  face.rotation.set(0, -Math.PI / 2, -0.44, 'ZYX');
  face.position.set(-0.089, 1.085, 0);
  const stop = new T.Mesh(new T.BoxGeometry(0.012, 0.036, 0.158), new T.MeshBasicMaterial({ color: '#ff3925' }));
  stop.name = 'Motorcycle brake lamp';
  stop.position.set(-0.834, 0.845, 0);
  stop.rotation.z = 0.176;
  let last = '';
  return {
    update(bike: StreetBike | undefined, engine: Powertrain | undefined, speed: number, first: boolean) {
      if (!bike?.motor || !engine) {
        brakeLight();
        stop.removeFromParent();
        face.removeFromParent();
        return;
      }
      if (stop.parent !== bike.frame) bike.frame.add(stop);
      stop.visible = engine.braking;
      brakeLight(stop);
      if (face.parent !== bike.fork) bike.fork.add(face);
      face.visible = first;
      if (!first) return;
      const km = Math.round(speed * 3.6),
        rpm = Math.round(engine.revs * 17);
      const id = km + ':' + rpm + ':' + engine.gear;
      if (last === id) return;
      last = id;
      ink.fillStyle = '#062526';
      ink.fillRect(0, 0, 256, 80);
      ink.fillStyle = '#98fff8';
      ink.font = 'bold 59px monospace';
      ink.textAlign = 'right';
      ink.fillText(String(km), 135, 70);
      ink.font = 'bold 18px sans-serif';
      ink.fillText('km/h', 190, 67);
      ink.fillStyle = '#ffd176';
      ink.font = 'bold 46px monospace';
      ink.fillText(String(engine.gear), 245, 65);
      for (let i = 0; i < 17; i++) {
        ink.fillStyle = i >= rpm ? '#284a48' : i < 14 ? '#82f8ec' : '#ff7844';
        ink.fillRect(9 + 14 * i, 5, 11, 12);
      }
      map.needsUpdate = true;
    },
    dispose() {
      brakeLight();
      map.dispose();
      for (const mesh of [stop, face]) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
