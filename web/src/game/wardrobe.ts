import * as T from 'three';
import { h } from '../ui/dom.ts';
import { runnerWear } from './runnerWear.ts';
import type { pedestrian } from './pedestrian.ts';

export const innoView = { x: 289.77, z: -60.26, yaw: 0.079 };
const options = [
  [3, 'Teal'],
  [4, 'Bordeaux'],
  [1, 'Cinnamon'],
  [5, 'Saffron'],
  [0, 'Denim'],
  [6, 'Indigo'],
  [9, 'Sage'],
  [10, 'Ivory'],
] as const;
const storageKey = 'leuven.jacket';

// Local coordinates keep the shop lighting stable through day and night.
function roomMaterial() {
  const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 localPos,vFacing;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      localPos=position;vFacing=normal;`,
      );
    shader.fragmentShader =
      'varying vec3 localPos,vFacing;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 p=localPos;
      vec3 n=normalize(vFacing);
      float edge=length(vec2(abs(p.x)-.92,p.z+1.12));
      vec3 ray=vec3(-.6,2.7,.83)-p;
      float sun=max(0.,dot(n,normalize(ray)));
      float ao=.64+.36*smoothstep(.0,.32,min(p.y+.10,p.z+1.40));
      float side=1.-smoothstep(.0,1.08,edge);
      float spot=exp(-.47*dot(p.xz,p.xz));
      outgoingLight *= ao * (.35+.47*sun+min(1.,side*1.7)*vec3(.8,.59,.38)+.46*spot);
      outgoingLight *= 1.-.73*exp(-dot(p.xz*vec2(4.,6.),p.xz*vec2(4.,6.)));
      vec2 stool=p.xz-(p.x<0.?vec2(-1.53,-.278):vec2(1.142,-.48));
      outgoingLight *= 1.-.62*exp(-16.*dot(stool,stool));
      if (edge < .034 && p.y<2.17) outgoingLight+=vec3(2.2,1.5,.83);
      #include <opaque_fragment>`,
      );
  };
  return m;
}

export function fittingRoom(scene: T.Scene, player: ReturnType<typeof pedestrian>, close: () => void) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const saved = localStorage.getItem(storageKey);
    const match = options.find(([slot]) => String(slot) === saved);
    if (match) player.setJacket(match[0]);
  } catch {
    /* Storage is optional. */
  }
  let original = player.jacket;
  let suite: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial> | undefined;
  let lastHeight = 0,
    lastWidth = 0,
    freeHeight = 1;
  let angle = 0,
    target = 0;
  const shade = h('strong', { 'aria-live': 'polite' });
  const swatches = options.map(([slot, name], i) =>
    h(
      'button',
      {
        title: name + ' (' + (i + 1) + ')',
        'aria-label': name,
        style: '--dye:#' + runnerWear[slot].sleeve.toString(16).padStart(6, '0'),
        onclick: () => choose(i),
      },
      h('span', {}, String(i + 1)),
    ),
  );
  function choose(i: number) {
    const [slot, name] = options[i];
    player.setJacket(slot);
    shade.textContent = name;
    swatches.forEach((s, j) => s.setAttribute('aria-pressed', String(i === j)));
  }
  function finish(save: boolean) {
    if (!panel.open) return;
    if (save) {
      try {
        localStorage.setItem(storageKey, String(player.jacket));
      } catch {
        /* Keep it for this visit. */
      }
    } else player.setJacket(original);
    suite!.visible = false;
    panel.close();
    close();
  }
  const panel = h(
    'dialog',
    {
      class: 'fitting-room',
      'aria-label': 'INNO fitting room',
      oncancel: (e: Event) => {
        e.preventDefault();
        finish(false);
      },
    },
    h(
      'header',
      {},
      h('span', {}, 'INNO  /  Diestsestraat'),
      h('button', { onclick: () => finish(false), 'aria-label': 'Cancel' }, '×'),
    ),
    h('div', { class: 'jacket-title' }, h('span', {}, 'Cotton jacket'), shade),
    h('div', { class: 'jacket-swatches' }, swatches),
    h(
      'footer',
      {},
      h(
        'button',
        {
          onclick: () => {
            target += Math.PI;
          },
        },
        'Turn around',
      ),
      h('button', { onclick: () => finish(true) }, 'Wear jacket'),
    ),
  );
  return {
    panel,
    open(geometry: T.BufferGeometry) {
      if (!suite) {
        suite = new T.Mesh(geometry, roomMaterial());
        suite.name = 'Paskamer';
        scene.add(suite);
      }
      suite.visible = true;
      original = player.jacket;
      choose(
        Math.max(
          0,
          options.findIndex(([i]) => i === original),
        ),
      );
      angle = target = 0.12;
      lastWidth = 0;
      panel.showModal();
      swatches.find((s) => s.getAttribute('aria-pressed') === 'true')?.focus({ preventScroll: true });
    },
    key(e: KeyboardEvent) {
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      if (e.key === 'Escape') finish(false);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        target += ((e.key === 'ArrowLeft' ? -1 : 1) * Math.PI) / 4;
      else if (/^[1-8]$/.test(e.key)) {
        choose(+e.key - 1);
        swatches[+e.key - 1].focus({ preventScroll: true });
      } else if (e.key === 'Enter' && swatches.includes(e.target as HTMLButtonElement)) finish(true);
      else return;
      e.preventDefault();
    },
    camera(cam: T.PerspectiveCamera, y: number, dt: number) {
      if (!suite?.visible) return;
      const pos = suite.position.set(289.0, y + 0.34, -70.35);
      angle = reduced ? target : T.MathUtils.damp(angle, target, 8, dt);
      player.root.position.copy(pos);
      player.root.rotation.set(0, angle, 0, 'YXZ');
      player.root.visible = true;
      player.update(dt, 0);
      // Keep the entire figure inside the clear area beside or above the controls.
      const narrow = cam.aspect <= 1;
      if (lastWidth !== innerWidth || lastHeight !== innerHeight) {
        lastWidth = innerWidth;
        lastHeight = innerHeight;
        freeHeight = T.MathUtils.clamp(panel.getBoundingClientRect().top / lastHeight, 0.535, 0.74);
      }
      const h = narrow ? 1.245 / freeHeight : 1.242;
      const range = h / Math.tan((cam.fov * Math.PI) / 360);
      cam.position.set(
        pos.x + (narrow ? 0 : h * cam.aspect * 0.31),
        pos.y + (narrow ? 2.175 - h : 0.95),
        pos.z + range,
      );
      cam.rotation.set(0, 0, 0);
      if (narrow && cam.position.y < pos.y + 0.17) {
        // Keep the lens above the rug on short portrait screens.
        const lift = pos.y + 0.17 - cam.position.y;
        cam.position.y += lift;
        cam.rotation.x = -Math.atan2(lift, range);
      }
    },
    get light() {
      if (!suite?.visible) return;
      const p = suite.position;
      return { x: p.x - 0.58, y: p.y + 2.64, z: p.z + 1.685, distance: 0, steady: true, strength: 1.29 };
    },
    dispose() {
      suite?.removeFromParent();
      suite?.material.dispose();
      panel.close();
    },
  };
}
