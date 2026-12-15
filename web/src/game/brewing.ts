import * as T from 'three';
import { visitorPoint, stella } from '../../../shared/stella.ts';
import { bottling, type bottleRig } from './bottling.ts';
import { timeLapse, type tankRig } from './breweryTank.ts';
import { kettleDuration, boilDuration, type kettleRig } from './kettle.ts';
import { BrewerySound, type BreweryCue } from './brewerySound.ts';

const PI = Math.PI;
const gold = new T.Color('#ffb022');
const pale = new T.Color('#ffe3a2');
const tea = new T.Color('#ba732b');
const foam = new T.Color('#fff7da');
const blue = new T.Color('#82e6fc');
const pct = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b);

// One clock controls the visible material, the moving parts and the
// sound. Its seconds are for the exhibit, unrelated to production times.
export const maltDuration = 11.6;
export function maltFrame(t: number) {
  const fall = pct(t, 0, 0.24) * (1 - pct(t, 3.54, 4.2));
  const water = pct(t, 2.77, 3.48) * (1 - pct(t, 5.64, 6.21));
  const mix = pct(t, 1.22, 5.69) * (1 - pct(t, 6.48, 9.89));
  const drain = pct(t, 6.15, 6.82) * (1 - pct(t, 9.49, 10.15));
  const grain = pct(t, 6.96, 9.98);
  const wort = pct(t, 7.44, 10.87);
  const caption =
    t < 2.89
      ? 'Malt · Grain rolls into the mill'
      : t < 6.12
        ? 'Water swirls through the crushed malt'
        : t < 8.76
          ? 'The screen catches the spent grain'
          : 'Wort collects below the grain';
  const sound: BreweryCue = t < 2.89 ? 'roll' : t < 6.12 ? 'pour' : 'sieve';
  return { fall, water, mix, drain, grain, wort, caption, sound };
}

type MeshMap = Map<string, T.BufferGeometry>;
export const maltParts = ['Moutrol', 'Moutkorrel', 'Beslag', 'Wort', 'Water'];

export function maltRig(source: MeshMap, parent: T.Group, surface: T.Material) {
  const root = new T.Group();
  root.name = 'Mout';
  parent.add(root);
  function piece(name: string, x: number, y: number, d: number) {
    const mesh = new T.Mesh(source.get(name)!, surface);
    mesh.name = name;
    mesh.position.set(x, y, -d);
    root.add(mesh);
    return mesh;
  }
  const left = piece('Moutrol', -3.675, 1.947, 8.822);
  const right = piece('Moutrol', -3.675, 1.947, 9.335);
  const feed = piece('Water', -3.743, 1.97, 10.741);
  const mix = piece('Beslag', -3.735, 0.778, 10.767);
  const wort = piece('Wort', -3.735, 0.425, 12.45);
  const grains = new T.InstancedMesh(source.get('Moutkorrel')!, new T.MeshBasicMaterial(), 224);
  grains.name = 'Korrel';
  grains.frustumCulled = false;
  root.add(grains);
  const particle = new T.Object3D();
  function render(t: number, emptied = 0) {
    const frame = maltFrame(t);
    const { fall, water, drain, grain } = frame;
    const level = 0.778 + frame.mix * 1.044;
    left.rotation.x = Math.min(4.29, t) * 3.81;
    right.rotation.x = -left.rotation.x + PI / 12;
    feed.visible = water > 0;
    feed.position.y = level;
    feed.scale.set(water, 2.51 - level, water);
    mix.scale.y = frame.mix * 1.044;
    mix.visible = frame.mix > 0;
    wort.visible = frame.wort > 0 && emptied < 1;
    wort.scale.y = frame.wort * 0.561 * (1 - emptied);
    let n = 0;
    function put(x: number, y: number, d: number, c: T.Color, s: number) {
      particle.position.set(x, y, -d);
      particle.rotation.set(d * 14, y * 3 + x, d * 3);
      particle.scale.setScalar(s);
      particle.updateMatrix();
      grains.setColorAt(n, c);
      grains.setMatrixAt(n++, particle.matrix);
    }
    for (let i = 0; i < 32 && fall; i++) {
      const a = (t * 2.35 + i * 0.753) % 1;
      put(
        -3.65 + 0.088 * Math.cos(i * 13 + t * 3),
        2.522 - 0.624 * a * a,
        9.079 + 0.082 * Math.cos(i * 6.7),
        i % 3 ? gold : pale,
        fall,
      );
    }
    const chute = pct(t, 0.38, 0.95) * (1 - pct(t, 4.48, 4.95));
    for (let i = 0; i < 32 && chute; i++) {
      const a = (t * 1.26 + i * 0.618) % 1;
      put(
        -3.727 + 0.072 * Math.sin(i * 9),
        1.743 - 0.54 * a - 0.214 * a * a,
        9.078 + 1.314 * a,
        i % 4 ? pale : tea,
        chute * 1.28,
      );
    }
    for (let i = 0; i < 34 && frame.mix; i++) {
      const a = i * 7.615 + t * 2.9,
        r = 0.145 + (0.365 * (i % 9)) / 9;
      put(
        -3.733 + Math.sin(a) * r,
        level + 0.017 * Math.sin(5 * a),
        10.767 + Math.cos(a) * r,
        i % 5 === 0 ? tea : water > 0.57 ? foam : pale,
        1.17,
      );
    }
    for (let i = 0; i < 21 && water; i++) {
      const a = (t * 2.43 + i * 0.735) % 1;
      put(
        -3.741 + 0.076 * Math.sin(i * 0.7),
        level + (2.51 - level) * (1 - a * a),
        10.743 + 0.065 * Math.cos(i * 1.12),
        i % 4 ? blue : foam,
        water,
      );
    }
    for (let i = 0; i < 42 && drain; i++) {
      const a = (t * 1.38 + i * 0.726) % 1;
      if (a > pct(t, 6.15, 6.97)) continue;
      put(
        -3.773 + 0.061 * Math.cos(i * 3),
        1.674 + 0.323 * Math.sin(PI * a) - 0.39 * a * a,
        11.308 + 1.16 * a,
        i % 3 ? gold : tea,
        drain * 1.49,
      );
    }
    const filter = pct(t, 7.08, 7.42) * (1 - pct(t, 10.47, 10.96));
    for (let i = 0; i < 22 && filter; i++) {
      const a = (t * 1.64 + i * 0.832) % 1;
      put(-3.751 + 0.123 * Math.cos(i * 3), 1.194 - 0.739 * a * a, 12.445 + ((i % 3) - 1) * 0.172, gold, filter);
    }
    for (let i = 0; i < 40 && grain; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 40) * 0.406;
      put(
        -3.728 + r * Math.cos(a),
        1.242 + grain * (0.37 - r) * 0.36,
        12.45 + r * Math.sin(a),
        i % 2 ? pale : tea,
        grain * 2.74,
      );
    }
    grains.count = n;
    grains.instanceMatrix.needsUpdate = true;
    if (grains.instanceColor) grains.instanceColor.needsUpdate = true;
    return frame;
  }
  render(0);
  return {
    render,
    dispose() {
      grains.dispose();
      grains.material.dispose();
    },
  };
}

export function brewTour(
  malt: ReturnType<typeof maltRig>,
  kettle: ReturnType<typeof kettleRig>,
  tank: ReturnType<typeof tankRig>,
  bottle: ReturnType<typeof bottleRig>,
) {
  const lapse = timeLapse(tank),
    line = bottling(bottle);
  let offer = false;
  let t = 0,
    k = 0;
  const sound = new BrewerySound(),
    room = new BrewerySound();
  const stations = {
    roll: visitorPoint(-3.7, 9.078),
    pour: visitorPoint(-3.7, 10.767),
    sieve: visitorPoint(-3.7, 12.45),
    inlet: visitorPoint(-4.3, 13.8),
    boil: visitorPoint(-4.9, 15.72),
    cool: visitorPoint(-4.2, 18.901),
    hall: visitorPoint(-5.71, 15.72),
  };
  return {
    get action() {
      return offer ? lapse.action : undefined;
    },
    press() {
      if (offer) lapse.press();
    },
    visit(dt: number, place: { u: number; depth: number } | undefined, yaw: number, output?: GainNode) {
      offer = false;
      const d = place?.depth ?? -1;
      room.update(output, d > 0 ? 'hall' : undefined, stations.hall, 0.23 * pct(d, 0, 6.51));
      if (!place) {
        if (t || k) {
          t = k = 0;
          malt.render(0);
          kettle.render(0);
          lapse.reset();
          line.reset();
        }
        sound.dispose();
        return;
      }
      const station = d < 7.7 ? 0 : d < 13.96 ? 1 : d < 17.83 ? 2 : d < 25.65 ? 3 : d < 35.89 ? 4 : 5;
      const centre =
        station === 1 ? 10.77 : station === 2 ? 15.72 : station === 3 ? 18.9 : station === 4 ? 30.41 : 41.41;
      const bearing = stella.yaw + PI / 2 - Math.atan2(centre - d, 3.7 + place.u);
      // A walk along the glass should not start a scene in peripheral vision.
      const looking = Math.sin(yaw - stella.yaw) > 0.42 && Math.cos(yaw - bearing) > 0.57;
      function watch(caption: string, cue?: keyof typeof stations) {
        sound.update(output, cue, stations[cue ?? 'hall']);
        return caption;
      }
      if (station !== 4) lapse.visit(0, false);
      if (station !== 5) line.visit(0, false);
      if (!station) return watch('Reception · Walk to the brewhouse');
      if (t < maltDuration) {
        if (station !== 1) return watch('Start at the malt mill by reception');
        if (!looking) return watch('Malt · Look towards the mill');
        t = Math.min(maltDuration, t + dt);
        const frame = malt.render(t);
        return watch(frame.caption, frame.sound);
      }
      if (station === 1) return watch('Wort · Follow the amber pipe');
      if (k < boilDuration && station !== 2) return watch('Look back at the kettle under the hop chute');
      if (k >= boilDuration && station === 2) return watch('Follow the pipe to the blue cooler');
      if (k >= kettleDuration) {
        // The tank cutaway is optional. Continuing past the clock also
        // reaches the bottling line with the same batch.
        if (station === 5) return watch(line.visit(dt, looking && Math.abs(d - 41.41) < 3.15, output));
        if (station === 3) return watch('Cooled wort · Follow the pipe to the tanks');
        offer = looking && Math.abs(d - 30.41) < 2.57;
        const caption = lapse.visit(dt, offer, output);
        return watch(
          offer
            ? caption
            : lapse.done
              ? 'Time lapse complete · Continue along the gallery'
              : 'Stop beside the clock and look left',
        );
      }
      if (station >= 4) return watch('Follow the pipe to the blue cooler');
      if (!looking) return watch(station === 2 ? 'Look towards the hop chute' : 'Look towards the blue cooler');
      k = Math.min(k < boilDuration ? boilDuration : kettleDuration, k + dt);
      const frame = kettle.render(k);
      if (k <= 4) malt.render(maltDuration, frame.arrival);
      return watch(frame.caption, frame.cue);
    },
    dispose() {
      malt.dispose();
      kettle.dispose();
      lapse.dispose();
      line.dispose();
      sound.dispose();
      room.dispose();
    },
  };
}
