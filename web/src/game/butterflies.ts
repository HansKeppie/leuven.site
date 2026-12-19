import * as T from 'three';
import { butterflyBody, butterflyPose } from './butterflyMotion.ts';
import { h } from '../ui/dom.ts';
import { setHidden } from './visibility.ts';
import { stops, butterflyPath } from '../../../shared/kruidtuin.ts';

type Stop = (typeof stops)[number];
const key = 'leuven.vlinders';
const labels = ['Aglais io', 'Gonepteryx rhamni', 'Vanessa atalanta', 'Polyommatus icarus', 'Anthocharis cardamines'];
const notes = [
  'Look for four blue eyespots on the deep red wings.',
  'A tiny orange dot marks each leaf-shaped yellow wing.',
  'Scarlet bands cross the black forewings just below the white spots.',
  'A dark line runs along the blue wings, inside the pale fringe.',
  'Look for a black dot where each orange tip meets the white wing.',
];
// Paint the field journal once. The two halves become the live wing textures.
function specimen(i: number, wingsOnly = false) {
  const sheet = h('canvas', { width: 960, height: 600, role: 'img', 'aria-label': stops[i].nl });
  const g = sheet.getContext('2d')!;
  g.translate(480, 300);
  g.scale(2, 2);
  const brown = '#36282b';
  const base = ['#b83821', '#f0df4c', '#2b2627', '#418dd0', '#f4f3dc'][i];
  let seed = 127 + i;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  function dot(x: number, y: number, r: number, c: string, aspect = 1) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, r, r * aspect, 0, 0, Math.PI * 2);
    g.fill();
  }
  function fill(path: string, color: string) {
    g.fillStyle = color;
    g.fill(new Path2D(path));
  }
  for (const sign of [-1, 1]) {
    g.save();
    g.scale(sign, 1);
    for (const hind of [true, false]) {
      g.save();
      const outline = hind
        ? i === 1
          ? 'M2 -5 Q116 -49 138 31 Q161 83 92 112 L77 125 Q52 101 29 99 Q4 85 2 -5Z'
          : 'M2 -9 Q111 -35 142 30 Q164 56 145 77 Q145 94 128 97 Q120 118 101 112 Q84 127 72 114 Q47 121 32 102 Q19 104 15 80 Q3 51 2 -9Z'
        : i === 1
          ? 'M0 1 Q142 -152 208 -122 Q173 -73 183 -21 Q183 26 90 22 Q45 20 0 1Z'
          : 'M1 1 C44 -65 138 -127 187 -119 Q219 -115 202 -83 Q210 -66 192 -53 Q197 -35 177 -24 Q174 -7 157 -3 Q154 15 133 18 Q75 39 1 1Z';
      const wing = new Path2D(outline);
      g.clip(wing);
      const wash = g.createRadialGradient(31, 8, 2, 68, 1, 152);
      wash.addColorStop(0, ['#543131', '#b3ac47', '#4c3831', '#133777', '#646452'][i]);
      wash.addColorStop(0.47, base);
      wash.addColorStop(0.84, ['#df6440', '#fff274', '#282125', '#688aea', '#fff8e4'][i]);
      wash.addColorStop(1, brown);
      g.fillStyle = wash;
      g.fill(wing);
      if (i === 2)
        fill(
          hind ? 'M10 58 Q75 135 151 42 L162 133 H21Z' : 'M134 -133 Q85 -72 84 46 L121 44 Q97 -69 175 -122Z',
          '#e74627',
        );
      if (i === 4 && !hind) {
        fill('M134 -110 Q92 -55 127 44 L230 16 L221 -142Z', '#fb8123');
        fill('M166 -129 Q212 -74 203 -40 L227 -123Z', brown);
        dot(111, -36, 8, brown);
      }
      const count = hind ? 9 : 10;
      for (let k = 0; k < count; k++) {
        const angle = (hind ? 0.12 : -0.96) + k * (hind ? 0.169 : 0.133);
        const x = Math.cos(angle) * 219,
          y = Math.sin(angle) * 175;
        g.strokeStyle = i === 1 ? '#79532554' : '#32162663';
        g.lineWidth = 0.77;
        g.beginPath();
        g.moveTo(2, 0);
        g.bezierCurveTo(53, 0, x * 0.53, y * 0.69, x, y);
        g.stroke();
      }
      if (i === 0) {
        const x = hind ? 91 : 157,
          y = hind ? 78 : -66;
        if (!hind)
          fill(
            'M37 -56 L52 -26 L68 -32 L53 -69 L76 -77 L87 -44 L105 -47 L81 -101 L125 -122 L153 -71 L211 -51 L211 -127 L92 -145Z',
            brown,
          );
        dot(x, y, 34, '#f1bc64');
        dot(x + 1, y + 1, 28, '#342433');
        dot(x + 6, y - 3, 20, '#142444');
        dot(x + 3, y + 1, 15, '#40539d');
        dot(x + 9, y - 6, 9, '#73bcce');
        dot(x - 6, y - 14, 4, '#fff8cd');
      }
      if (i === 1) dot(hind ? 92 : 119, hind ? 49 : -44, 4.35, '#c98631');
      if (i === 2 || i === 0 || i === 3) {
        for (let k = 0; k < 8; k++) {
          const a = 0.27 + k * 0.175;
          if (hind)
            dot(
              82 + 56 * Math.cos(a * 1.83),
              47 + 57 * Math.sin(a * 1.83),
              i === 2 ? 3.8 : 2.5,
              i === 2 ? brown : '#efe5cc',
            );
          else if (i !== 3) dot(193 - k * 7.9, -88 + k * 13, 2 + (k % 3), i === 2 ? '#fffbd9' : '#f8d689');
        }
        if (!hind && i === 2) {
          dot(161, -59, 9, '#fffbe6', 0.82);
          dot(144, -41, 5, '#fffbe6');
        }
      }
      for (let j = 0; j < 8000; j++)
        dot(rand() * 210, rand() * 250 - 125, 0.22 + rand() * 0.63, rand() < 0.5 ? '#190c1640' : '#faf2d53a');
      g.lineWidth = i === 3 ? 15 : 5;
      g.strokeStyle = i === 1 ? '#b59f3e' : brown;
      g.stroke(wing);
      g.strokeStyle = i === 3 ? '#ece7d7' : '#ead5aa9a';
      g.setLineDash([1, 1]);
      g.lineWidth = i === 3 ? 7 : 2;
      g.stroke(wing);
      g.restore();
    }
    if (!wingsOnly) {
      g.strokeStyle = brown;
      g.lineWidth = 1.5;
      g.stroke(new Path2D('M2 -21 Q15 -53 39 -62'));
      dot(39, -62, 2, brown, 1.56);
    }
    g.restore();
  }
  if (wingsOnly) return sheet;
  dot(0, 12, 6, brown, 6);
  dot(0, -7, 8, '#413426', 2.45);
  dot(0, -28, 6, brown);
  for (let j = 0; j < 84; j++) dot(rand() * 10 - 5, rand() * 63 - 22, 0.8, '#f0c77c61');
  return sheet;
}
export function butterflyTrail(
  scene: T.Scene,
  flower: (i: number) => T.Vector3,
  still: boolean,
  floor: (x: number, z: number) => number,
  saveFocus: () => void,
  arrival: (stop: Stop, direction?: Stop['at']) => void,
) {
  const known = new Set<string>();
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(list)) for (const { nl } of stops) if (list.includes(nl)) known.add(nl);
  } catch {
    /* Private browsing. */
  }
  const plates = new Map<number, HTMLCanvasElement>();
  function plate(i: number) {
    if (!plates.has(i)) plates.set(i, specimen(i));
    return plates.get(i)!;
  }
  const count = () => known.size + ' / ' + stops.length;
  const next = () => stops.find((s) => !known.has(s.nl));
  let active = -1;
  const destination = () => next() ?? stops[active + 1];
  const start = h('button', {
    class: 'roam-bus',
    'aria-label': 'Kruidtuin butterfly walk',
    onclick: () => arrival(next() ?? stops[0]),
  });
  const label = () => {
    start.textContent = 'Kruidtuin butterfly walk · ' + (next() ? count() : 'Replay');
  };
  label();
  const field = h('dialog', { class: 'field-journal', 'aria-label': 'Kruidtuin field journal', onclose: saveFocus });
  const strip = h('div', { class: 'field-strip' });
  const title = h('h2'),
    latin = h('em'),
    caption = h('p'),
    number = h('strong', { role: 'status' }),
    art = h('div', { class: 'field-plate' });
  const close = () => field.close();
  const petals = new T.InstancedMesh(
    new T.CircleGeometry(0.098, 7),
    new T.MeshBasicMaterial({ color: 0xffca57, side: T.DoubleSide }),
    180,
  );
  petals.visible = false;
  petals.name = 'Vlinderpad';
  scene.add(petals);
  let trail: Stop | undefined;
  function walk(n: Stop) {
    const path = butterflyPath(active, stops.indexOf(n));
    const t = new T.Object3D();
    t.rotation.x = -Math.PI / 2;
    let count = 0;
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        b = path[j];
      const len = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 1.07);
      for (let k = 1; k <= len; k++) {
        const x = a.x + ((b.x - a.x) * k) / len,
          z = a.z + ((b.z - a.z) * k) / len;
        t.position.set(x, floor(x, z) + 0.081, z);
        t.updateMatrix();
        petals.setMatrixAt(count++, t.matrix);
      }
    }
    petals.count = count;
    petals.instanceMatrix.needsUpdate = true;
    petals.computeBoundingSphere();
    trail = n;
    arrival(n, path[1]);
  }
  const follow = h(
    'button',
    {
      onclick: () => {
        close();
        const n = destination();
        if (n) walk(n);
      },
    },
    'Walk to next',
  );
  const jump = h(
    'button',
    {
      onclick: () => {
        close();
        const n = destination();
        if (n) arrival(n);
      },
    },
    'Next butterfly',
  );
  function display(i: number) {
    const s = stops[i];
    title.textContent = s.nl;
    latin.textContent = s.en + ' · ' + labels[i];
    caption.textContent = notes[i];
    number.textContent = (next() ? 'Field journal' : 'Collection complete') + ' · ' + count();
    art.replaceChildren(plate(i));
    jump.hidden = follow.hidden = !destination();
    strip.replaceChildren(
      ...stops.map((entry, j) => {
        const seen = known.has(entry.nl);
        const button = h('button', {
          'aria-label': seen ? entry.nl : 'Unseen butterfly ' + (j + 1),
          'aria-pressed': String(j === i),
          disabled: !seen,
          onclick: () => display(j),
        });
        if (!seen) button.textContent = String(j + 1).padStart(2, '0');
        else {
          const thumb = h('canvas', { width: 144, height: 90 });
          thumb.getContext('2d')!.drawImage(plate(j), 0, 0, 144, 90);
          button.append(thumb);
        }
        return button;
      }),
    );
  }
  field.append(
    h('header', {}, h('span', {}, 'Kruidtuin · Leuven'), number),
    art,
    title,
    latin,
    caption,
    strip,
    h('footer', {}, follow, jump, h('button', { onclick: close }, 'Close')),
  );
  const observe = h('button', {
    class: 'roam-action',
    hidden: true,
    onclick: () => {
      if (active < 0) return;
      known.add(stops[active].nl);
      try {
        localStorage.setItem(key, JSON.stringify([...known]));
      } catch {
        /* Keep the journal open for this session. */
      }
      label();
      display(active);
      if (document.pointerLockElement) document.exitPointerLock();
      field.showModal();
    },
  });
  let clock = 0;
  const geometry = new T.PlaneGeometry(0.144, 0.18).translate(0.072, 0, 0);
  const body = butterflyBody(),
    shell = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const swarm = stops.map(() => new T.Group());
  const materials: T.MeshBasicMaterial[] = [];
  function populate(i: number) {
    const tex = new T.CanvasTexture(specimen(i, true));
    tex.colorSpace = T.SRGBColorSpace;
    tex.repeat.x = 0.5;
    tex.offset.x = 0.5;
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, map: tex, alphaTest: 0.49 });
    materials.push(mat);
    for (const s of [-1, 1]) {
      const wing = new T.Mesh(geometry, mat);
      wing.scale.x = s;
      wing.rotation.x = -Math.PI / 2;
      swarm[i].add(wing);
    }
    const insect = new T.Mesh(body, shell);
    insect.name = 'Vlinder';
    swarm[i].add(insect);
    swarm[i].name = stops[i].nl;
    scene.add(swarm[i]);
  }
  return {
    start,
    observe,
    field,
    update(x: number, z: number, dt: number, canReach: boolean, enabled: boolean, marker?: string) {
      if (!still) clock += dt;
      active = -1;
      if (trail?.spot !== marker) trail = undefined;
      petals.visible = enabled && !!trail && canReach;
      for (const [i, s] of stops.entries()) {
        const m = swarm[i],
          dist = Math.hypot(s.at.x - x, s.at.z - z);
        m.visible = enabled && dist < 25;
        if (!m.visible) continue;
        if (dist < 2.32 && canReach) active = i;
        if (!m.parent) populate(i);
        const { u, d, h, yaw, pitch, bank, wing } = butterflyPose(clock, i, still);
        const point = flower(i);
        const a = s.at.yaw,
          c = Math.cos(a),
          q = Math.sin(a);
        m.position.set(point.x + c * u + q * d, point.y + h, point.z - q * u + c * d);
        m.rotation.set(pitch, a + yaw, bank, 'YXZ');
        m.children[0].rotation.y = wing;
        m.children[1].rotation.y = -wing;
      }
      setHidden(observe, active < 0);
      if (active >= 0) {
        const name = stops[active].nl;
        const text = known.has(name) ? 'View ' + name + ' (F)' : 'Spot butterfly (F)';
        if (observe.textContent !== text) observe.textContent = text;
      }
    },
    dispose() {
      field.close();
      petals.removeFromParent();
      petals.geometry.dispose();
      petals.material.dispose();
      petals.dispose();
      geometry.dispose();
      body.dispose();
      shell.dispose();
      for (const mat of materials) {
        mat.map?.dispose();
        mat.dispose();
      }
      for (const m of swarm) m.removeFromParent();
      plates.clear();
    },
  };
}
