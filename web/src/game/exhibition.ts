import * as T from 'three';
import { frames } from '../../../shared/kunsten.ts';

type Ink = CanvasRenderingContext2D;
const names = ['Dijle', 'Oude Markt', 'Ladeuze', 'Vaartkom', 'Kruidtuin'];
const colours = [
  ['#e9b64a', '#f7e6be', '#bf4229', '#214747', '#518a86'],
  ['#86afb2', '#ffe8cb', '#ce4630', '#163b4b', '#327d76'],
  ['#d76644', '#ffe8cb', '#8f3129', '#192d45', '#d59f48'],
  ['#356779', '#ffe4a0', '#ec7650', '#172f3d', '#729889'],
  ['#e2af97', '#fff1c9', '#ba502b', '#123e40', '#427665'],
];

// Five original screen prints. Draw at frame resolution, keeping a mat around
// every print regardless of the aspect ratio of a player's postcard.
function screenprint(c: Ink, i: number) {
  const [sky, cream, red, ink, green] = colours[i];
  function rect(x: number, y: number, w: number, h: number, fill: string) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }
  function disk(x: number, y: number, r: number, fill: string) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function shape(pts: number[], fill: string) {
    c.fillStyle = fill;
    c.beginPath();
    for (let k = 0; k < pts.length; k += 2) c.lineTo(pts[k], pts[k + 1]);
    c.closePath();
    c.fill();
  }
  const sunX = [744, 263, 390, 696, 484][i];
  rect(0, 0, 1000, 700, sky);
  disk(sunX, 213, 147, i === 1 ? red : cream);
  if (i === 4) {
    for (let j = 0; j < 20; j++) {
      c.save();
      c.translate(142 + 39 * j, 665);
      c.rotate(Math.sin(j * 40) * 0.68);
      c.fillStyle = [ink, green, cream][j % 3];
      c.beginPath();
      c.ellipse(0, -232, 65, 215 + 59 * Math.sin(j), 0, 0, Math.PI * 2);
      c.fill();
      rect(-3, -397, 6, 412, sky);
      if (j % 4 === 0) disk(0, -390, 53, red);
      c.restore();
    }
  } else {
    const horizon = i === 1 ? 571 : 464;
    rect(0, horizon, 1000, 700 - horizon, i === 1 ? cream : ink);
    for (let j = 0; j < 9; j++) {
      const left = j * 112,
        top = horizon - 119 - 43 * Math.cos(j * 2.7 + i);
      const colour = [ink, red, cream, green][(j + i) % 4];
      rect(left, top, 111, horizon - top, colour);
      if ((j + i) % 2 === 0) shape([left, top + 1, left + 55, top - 83, left + 111, top + 1], colour);
      else for (let k = 0; k < 4; k++) rect(left + 14 * k, top - 17 * k, 111 - 28 * k, 18, colour);
      for (let k = 0; k < 3; k++)
        for (let n = 0; n < 3; n++)
          rect(left + 14 + 31 * k, top + 14 + 36 * n, 16, 24, colour === ink ? cream : ink);
    }
    if (i === 2 || i === 0) {
      const x = i === 2 ? 569 : 272;
      rect(x, 166, 118, 298, ink);
      rect(x - 9, 148, 136, 35, red);
      shape([x, 149, x + 59, 37, x + 118, 149], ink);
      for (const p of [x + 4, x + 114]) shape([p - 9, 149, p, 80, p + 9, 149], ink);
      disk(x + 59, 225, 32, cream);
      rect(x + 57, 202, 5, 24, ink);
      rect(x + 57, 222, 22, 5, ink);
      for (let k = 0; k < 3; k++) rect(x + 15 + 34 * k, 286, 19, 115, red);
    }
    if (i === 3) {
      shape([84, 489, 474, 489, 393, 553, 145, 553], red);
      rect(282, 81, 8, 442, ink);
      shape([269, 109, 269, 471, 99, 471], cream);
      shape([304, 134, 304, 470, 423, 470], green);
    }
    if (i !== 1) {
      for (let k = 0; k < 104; k++) {
        const x = (k * 87) % 1000,
          y = 476 + ((k * 71) % 195);
        if (i === 3 && x < 490 && y < 565) continue;
        rect(x, y, 22 + 28 * Math.cos(k * 11), 6, [green, red, cream, sky][k % 4]);
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const x = 172 + 321 * k;
        rect(x - 5, 469, 10, 218, ink);
        shape([x - 170, 507, x, 415, x + 170, 507], k === 1 ? ink : red);
        shape([x - 63, 507, x, 415, x + 58, 507], cream);
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const x = 86 + 66 * k,
      y = 149 - 26 * Math.sin(k * 1.7);
    shape([x, y, x + 22, y + 5, x + 43, y - 7, x + 22, y + 14], ink);
  }
  // Fine, deterministic speckle in the ink.
  for (let j = 1; j < 11300; j++) {
    c.globalAlpha = 0.132;
    rect((j * 311.67) % 1000, ((j + 109) * j * 12.713) % 700, 2.1, 2.1, j % 2 ? ink : cream);
  }
  c.globalAlpha = 1;
}

export function printTexture(width = 1024, height = 724) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, canvas, c: canvas.getContext('2d')! };
}

const key = 'leuven.exhibition';
type Print = { name: string; jpg: string };
export function exhibition() {
  const works: Print[] = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(saved))
      for (const p of saved.slice(0, frames.length)) {
        if (
          typeof p?.name === 'string' &&
          typeof p.jpg === 'string' &&
          p.jpg.startsWith('data:image/jpeg;base64,')
        )
          works.push(p);
      }
  } catch {
    /* Pictures can still be displayed during a private session. */
  }
  let prints: ReturnType<typeof printTexture>[] = [];
  function paint(i: number) {
    const sheet = prints[i];
    if (!sheet) return;
    const { texture, c, canvas } = sheet;
    const work = works[i];
    c.fillStyle = '#fffaea';
    c.fillRect(0, 0, canvas.width, canvas.height);
    if (work) {
      const image = new Image();
      image.onload = () => {
        if (works[i] !== work || prints[i] !== sheet) return;
        const scale = Math.min(980 / image.width, 676 / image.height),
          w = image.width * scale,
          h = image.height * scale;
        c.drawImage(image, (1024 - w) * 0.5, (724 - h) * 0.5, w, h);
        texture.needsUpdate = true;
      };
      image.src = work.jpg;
    } else {
      c.save();
      c.translate(56, 42);
      c.scale(0.912, 0.912);
      screenprint(c, i);
      c.restore();
    }
    texture.needsUpdate = true;
  }
  function refresh() {
    prints.forEach((_, i) => paint(i));
    try {
      localStorage.setItem(key, JSON.stringify(works));
      return true;
    } catch {
      return false;
    }
  }
  return {
    attach(room: T.Group) {
      if (prints.length) return;
      const paper = new T.PlaneGeometry(3.21, 2.29);
      for (const [i, [u, d, q]] of frames.entries()) {
        const print = printTexture();
        prints.push(print);
        paint(i);
        const mesh = new T.Mesh(paper, new T.MeshBasicMaterial({ map: print.texture }));
        mesh.name = 'M · Prent ' + (i + 1);
        mesh.position.set(u, 1.989, d);
        mesh.rotation.y = (q * Math.PI) / 2;
        room.add(mesh);
      }
    },
    get count() {
      return works.length;
    },
    get full() {
      return works.length >= frames.length;
    },
    title(i: number) {
      return works[i]?.name ?? names[i];
    },
    hang(source: HTMLCanvasElement, name: string) {
      const thumb = document.createElement('canvas');
      const scale = Math.min(1, 1060 / source.width, 900 / source.height);
      thumb.width = Math.max(1, Math.round(source.width * scale));
      thumb.height = Math.max(1, Math.round(source.height * scale));
      thumb.getContext('2d')!.drawImage(source, 0, 0, thumb.width, thumb.height);
      works.unshift({ name, jpg: thumb.toDataURL('image/jpeg', 0.91) });
      works.splice(frames.length);
      return refresh();
    },
    takeDown(i: number) {
      if (i < 0 || i >= works.length) return;
      works.splice(i, 1);
      refresh();
    },
    dispose() {
      prints = [];
    },
  };
}
