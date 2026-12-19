import { setHidden } from './visibility.ts';
import * as THREE from 'three';
import { storefrontPoint, type CentralStorefront } from '../../../shared/streetDetails.ts';
import type { RoamDrop } from '../../../shared/game.ts';
import { h } from '../ui/dom.ts';
import type { Translate } from './navigationLanguage.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';

const glazes = [
  ['Jade', '#439a84'],
  ['Cobalt', '#3158bd'],
  ['Honey', '#d78938'],
];
const strokes = ['Pull up the walls', 'Round the belly', 'Finish the rim'];
type Stoneware = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

export function potteryWorkbench(
  scene: THREE.Scene,
  shop: CentralStorefront | undefined,
  floor: (x: number, z: number) => number,
  t: Translate,
  travel: (drop: RoamDrop) => void,
  stop: () => void,
  resume: () => void,
  signal: AbortSignal,
) {
  // Match roodhuys()'s window shelf and the frontage ground sample.
  const place = shop && storefrontPoint(shop, .575, .36);
  const foot = shop && storefrontPoint(shop, 0, .5);
  const yaw = shop ? (180 - shop.bearing) * Math.PI / 180 : 0;
  const visit = h('button', { class: 'roam-bus', hidden: !shop }, 'Pottery · Parijsstraat');
  visit.onclick = () => {
    if (shop) travel({ ...storefrontPoint(shop, .575, 2.7), yaw });
  };
  const start = h('button', { class: 'roam-action', hidden: true }, 'Shape pottery (F)');
  const end = h('button');
  const hint = h('small', { role: 'status' });
  const action = h('button', { class: 'roam-action' });
  const samples = glazes.map(([, color], i) => h('button', {
    style: '--sample:' + color,
    onclick() { glaze = i; describe(); },
  }));
  const palette = h('div', { role: 'group' }, samples);
  const panel = h('dialog', { class: 'pottery-view' },
    h('header', {}, h('div', {}, h('strong', {}, '’t Rood Huys'), hint), end),
    h('footer', {}, palette, action));
  const root = new THREE.Group();
  root.rotation.y = yaw;
  let clay: Stoneware | undefined;
  let wheel: THREE.Object3D;
  let loading = false, failed = false;
  let glaze = 0, step = 0, started: number | undefined;
  // Keep the last finished piece in this street session, even while the
  // player is trying another glaze or the frontage is out of draw range.
  let display: number | undefined;
  function describe() {
    const done = step === strokes.length;
    palette.hidden = done;
    samples.forEach((button, i) => button.setAttribute('aria-pressed', String(i === glaze)));
    hint.textContent = done ? t('On display for this visit') : t('Choose a glaze') + ' · ' + (step + 1) + ' / 3';
    action.textContent = t(done ? 'New piece' : strokes[step]);
  }
  function pose(progress: number) {
    if (!clay) return;
    const weights = clay.morphTargetInfluences!;
    for (let i = 0; i < weights.length; ++i) weights[i] = Math.max(0, 1 - Math.abs(progress - (i + 1)));
    wheel.rotation.y = clay.rotation.y = progress * Math.PI * 2;
    const finish = Math.max(0, progress - 2);
    clay.material.color.set('#cc8b6a').lerp(new THREE.Color(glazes[glaze][1]), finish);
    clay.material.roughness = .87 - finish * .46;
  }
  function restore() {
    started = undefined;
    glaze = display ?? 0;
    step = display === undefined ? 0 : strokes.length;
    pose(step);
  }
  async function load() {
    loading = true;
    try {
      const file = await modelFile('Potter');
      if (signal.aborted) return;
      const model = file.scene.clone(true);
      wheel = model.getObjectByName('Draaischijf')!;
      clay = model.getObjectByName('Steengoed') as Stoneware;
      clay.material = clay.material.clone();
      clay.material.metalness = 0;
      root.add(model);
      receiveStreetSun(root);
      scene.add(root);
      restore();
      failed = false;
    } catch {
      failed = true;
    } finally {
      loading = false;
    }
  }
  start.onclick = () => {
    if (!clay) {
      if (!loading) void load();
      return;
    }
    stop();
    panel.setAttribute('aria-label', t('Pottery · Parijsstraat'));
    palette.setAttribute('aria-label', t('Choose a glaze'));
    samples.forEach((button, i) => { button.textContent = t(glazes[i][0]); });
    end.textContent = t('Leave workbench');
    describe();
    panel.showModal();
    action.focus();
  };
  action.onclick = () => {
    if (started !== undefined) return;
    if (step === strokes.length) {
      step = 0;
      pose(step);
      describe();
    } else started = performance.now();
  };
  end.onclick = () => panel.close();
  panel.onclose = () => {
    restore();
    resume();
  };
  signal.addEventListener('abort', () => {
    root.removeFromParent();
    clay?.material.dispose();
  }, { once: true });

  const target = new THREE.Vector3();
  return {
    start, visit, panel,
    update(x: number, z: number, standing: boolean) {
      if (!place || !foot) return;
      const distance = Math.hypot(x - place.x, z - place.z);
      root.visible = distance < 80;
      setHidden(start, !standing || distance > 2.8 || (!clay && !failed) || loading);
      if (!root.visible) return;
      if (!clay && !loading && !failed) void load();
      root.position.set(place.x, floor(foot.x, foot.z) + .7225, place.z);
      const label = t(failed ? 'Retry workbench (F)' : 'Shape pottery (F)');
      if (start.textContent !== label) start.textContent = label;
    },
    frame(cam: THREE.PerspectiveCamera, now: number, reduced: boolean) {
      if (started !== undefined) {
        const u = reduced ? 1 : THREE.MathUtils.clamp((now - started) / 650, 0, 1);
        pose(step + u * u * (3 - 2 * u));
        if (u === 1) {
          started = undefined;
          if (++step === strokes.length) display = glaze;
          describe();
        }
      }
      root.localToWorld(cam.position.set(0, .339, .39));
      cam.lookAt(root.localToWorld(target.set(0, .137, 0)));
    },
  };
}
