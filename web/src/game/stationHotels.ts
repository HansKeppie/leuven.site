import * as T from 'three';
import { hotels, flowerBowls, eaves, ridgeRise, roofDepth, type SquareFront } from '../../../shared/martelarenplein.ts';
import { storefrontPoint } from '../../../shared/streetDetails.ts';
import { gameAsset } from './assets.ts';
import { wallFinish, carvedFinish } from './masonry.ts';
import { modelFile } from './pedestrian.ts';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { paintWindow, windowFinish } from './windowArt.ts';

type Part =
  | 'Boog'
  | 'Kruisraam'
  | 'Balustrade'
  | 'Royale'
  | 'Kolommen'
  | 'Nering'
  | 'Koepel'
  | 'Industriekoepel'
  | 'Dakkapel'
  | 'Fronton'
  | 'Kapiteel'
  | 'Bekroning'
  | 'Bloembak';
type Stamp = (part: Part, x: number, y: number, z: number, sx?: number, sy?: number, yaw?: number) => void;

const cream = '#e6ddc9',
  sandstone = '#cfbfa8',
  grey = '#888277',
  slate = '#475260',
  brass = '#c9a266';
const fascias: Record<string, [string, string, string?]> = {
  klimop: ['#373f3d', '#abdfb8', 'AUX   MILLE   COLONNES'],
  royale: ['#494542', '#f7ccb6', 'HÔTEL    LA  ROYALE'],
  industrie: ['#d3c7ac', '#463b2d', 'BIÈRES  ARTOIS     HÔTEL  DE  L’INDUSTRIE'],
  sport: ['#aa2421', '#ffefcc'],
  depot: ['#19191e', '#ecede5', 'HET   DEPOT'],
  gare: ['#f3e7cf', '#8e3524', 'HÔTEL     MALON'],
};

// Every opening has its own view into the room. Keep one texture per frontage
// and use the same moving view/reflections as the street's smaller windows.
function cafeWindows(front: SquareFront, openings: number, atlas?: HTMLImageElement) {
  const panel = document.createElement('canvas');
  const w = Math.min(2048, Math.round(front.width * 128));
  panel.width = w;
  panel.height = 448;
  const c = panel.getContext('2d')!;
  const [ink, letter] = fascias[front.id] ?? ['#333c3b', '#e2ccb3'];
  c.fillStyle = ink;
  c.fillRect(0, 0, w, 448);
  for (let i = 0; i < openings; i++) {
    c.save();
    c.translate((i * w) / openings, 0);
    c.scale(w / openings / 768, 1);
    paintWindow(c, i % 2 ? 'restaurant' : 'pub', i + Math.round(front.x), atlas);
    c.restore();
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = letter;
  c.font =
    front.id === 'klimop' ? 'italic bold 60px Georgia' : front.id === 'depot' ? 'bold 57px Arial' : 'bold 55px Georgia';
  c.fillText(front.name.toLocaleUpperCase('nl-BE').split('').join(' '), w / 2, 47, w * 0.94);
  if (front.id === 'royale') {
    c.font = 'italic 49px Georgia';
    c.fillStyle = '#efe1c4';
    c.fillText('Brasserie', w * 0.164, 48, w * 0.226);
    c.fillText('Hotel', w * 0.84, 48, w * 0.19);
  }
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const print = new T.Mesh(new T.PlaneGeometry(front.width - 0.057, 4.04), windowFinish(map));
  print.name = 'Martelarenplein · windows · ' + front.id;
  print.position.set(0, 1.96, 0.307);
  return print;
}

function natteLorePoster() {
  // Keep the café window visible until the print has loaded, including on a failed request.
  const map = new T.TextureLoader().load(gameAsset('materials/nattelore-hors-saison.webp'), () => {
    poster.visible = true;
  });
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const poster = new T.Mesh(
    new T.PlaneGeometry(1.06, 1.59),
    new T.MeshStandardMaterial({ map, roughness: 0.93, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.22 }),
  );
  poster.name = 'Affiche NatteLore';
  poster.visible = false;
  // Left bay, clear of the door and just in front of the projecting window bars.
  poster.position.set(-2.36, 1.51, 0.449);
  return poster;
}

function inscription(text: string, width: number, level: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 74;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#d3c5a9';
  c.fillRect(0, 0, 1024, 74);
  c.textAlign = 'center';
  c.font = 'bold 54px Georgia';
  c.fillStyle = '#fff5d5';
  c.fillText(text, 513, 60, 994);
  c.fillStyle = '#665746';
  c.fillText(text, 512, 58, 994);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const title = new T.Mesh(new T.PlaneGeometry(width, 0.58), new T.MeshStandardMaterial({ map }));
  title.name = 'Martelarenplein · lettering · ' + text;
  title.position.set(0, level, 0.613);
  return title;
}

// Upper walls are keyed to the exact street-plane direction. Keep the brick
// bond at life size regardless of each bay's width and filter distant joints.
function elevation(front: SquareFront, root: T.Group, stamp: Stamp, wall: T.Material, atlas?: HTMLImageElement) {
  const m = streetModel(),
    { width: w, roof, bays, id } = front,
    span = w / bays;
  const twin = roof === 'twin',
    flat = roof === 'flat',
    industrial = roof === 'dome';
  const openings = id === 'klimop' || id === 'gare' ? 3 : bays;
  const step = w / openings;
  const light = id === 'lace' || id === 'guild';
  const brick = light
    ? '#c2bbab'
    : id === 'gare'
      ? '#d69856'
      : id === 'sport'
        ? '#b66c43'
        : id === 'industrie'
          ? '#9b6551'
          : '#a35b46';
  const screen = flat ? '#403b40' : id === 'klimop' ? '#edece5' : '#3e4140';
  const height = eaves(front);
  const depth = roofDepth(front);
  m.box(0, 1.55, -0.118, w, 4.94, 0.793, screen);
  m.box(0, 4.003, 0.28, w, 0.178, 0.45, cream);
  m.box(0, 3.92, 0.293, w, 0.061, 0.398, grey);
  m.box(0, 0.11, 0.343, w, 0.263, 0.191, slate);
  root.add(cafeWindows(front, openings, atlas));
  if (id === 'sport') root.add(natteLorePoster());
  for (let i = 0; i < openings; i++) {
    const x = (i - (openings - 1) / 2) * step;
    const entrance = Math.abs(x) < 0.01;
    const stone = flat ? '#565056' : id === 'klimop' ? '#a29889' : '#736e66';
    for (const s of [-1, 1]) {
      const u = x + s * (step / 2 - 0.078);
      m.box(u, 1.5, 0.36, 0.176, 3.36, 0.158, stone);
      m.box(u, 2.964, 0.362, 0.268, 0.24, 0.286, sandstone);
      m.box(u, 0.297, 0.356, 0.277, 0.699, 0.303, grey);
      m.box(x + s * step * 0.256, 1.253, 0.356, 0.054, 2.6, 0.111, screen);
      if (entrance) m.box(x + s * 0.129, 1.248, 0.433, 0.039, 0.517, 0.077, brass);
    }
    m.box(x, 1.25, 0.354, 0.085, 2.53, 0.152, screen);
    m.box(x, 2.42, 0.352, step, 0.09, 0.148, screen);
    if (!flat) {
      m.paint(
        new T.TorusGeometry(1, 0.049, 5, 20, Math.PI).scale(step * 0.434, 0.709, 1).translate(x, 2.416, 0.388),
        screen,
      );
      for (let j = 1; j <= 5; j++) {
        m.rod(
          [x, 2.443, 0.369],
          [x + step * 0.431 * Math.cos((j * Math.PI) / 6), 2.44 + 0.69 * Math.sin((j * Math.PI) / 6), 0.369],
          0.019,
          screen,
          5,
        );
      }
      // Canvas slopes over the windows and stops clear of the doorway.
      if (!entrance && front.terrace) {
        const fabric = id === 'weyer' ? '#594a43' : industrial ? '#d3c9b0' : '#ede7d6';
        m.paint(new T.BoxGeometry(step - 0.105, 0.075, 1.787).rotateX(0.315).translate(x, 2.941, 1.19), fabric);
        m.box(x, 2.55, 2.022, step - 0.107, 0.247, 0.067, fabric);
        m.box(x, 2.456, 2.056, step - 0.11, 0.037, 0.019, industrial ? '#8f3732' : '#a79672');
        for (const s of [-1, 1]) {
          const u = x + s * (step * 0.5 - 0.132);
          m.rod([u, 2.263, 0.411], [u, 2.684, 2.012], 0.026, grey);
          m.rod([u, 2.679, 2.029], [u, 3.188, 0.407], 0.027, screen);
        }
      } else {
        for (const side of [-1, 1]) {
          const u = x + side * (step / 2 - 0.171);
          m.disk(u, 2.149, 0.553, 0.081, 0.117, 0.253, '#ffe5ab', 10, 2);
          m.disk(u, 2.307, 0.553, 0.042, 0.152, 0.091, brass);
          m.rod([u, 2.355, 0.557], [u, 2.437, 0.389], 0.026, screen);
        }
      }
    }
  }

  // The roof closes over both side walls so the gables also read from a glider.
  m.box(
    0,
    (height + 4) * 0.5,
    -depth * 0.5 + 0.199,
    w,
    height - 4,
    depth,
    flat ? '#b2aea6' : brick,
    flat || light ? 0 : 1,
  );
  m.box(0, height, -depth * 0.5 + 0.18, w + 0.074, 0.281, depth + 0.135, slate);
  if (industrial || roof === 'pediment') {
    // At Industrie the ridge follows the return down Bondgenotenlaan.
    // The short hip faces the square, with dormers on both visible slopes.
    const half = w / 2 + 0.046,
      rise = ridgeRise(front);
    const points = [
      [-half, 0, 0],
      [half, 0, 0],
      [half, 0, -depth],
      [-half, 0, -depth],
      [0, rise, -half],
      [0, rise, -depth],
    ];
    const shell = new T.BufferGeometry();
    const faces = [0, 1, 4, 1, 2, 5, 1, 5, 4, 3, 0, 4, 3, 4, 5, 2, 3, 5];
    shell.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        faces.flatMap((i) => points[i]),
        3,
      ),
    );
    shell.translate(0, height, 0.23);
    shell.computeVertexNormals();
    m.paint(shell, slate);
  } else if (!flat) {
    const pitch = Math.atan2(ridgeRise(front), depth * 0.5),
      length = depth / 2 / Math.cos(pitch);
    for (const s of [-1, 1]) {
      m.paint(
        new T.BoxGeometry(w + 0.038, 0.178, length + 0.14)
          .rotateX(s * pitch)
          .translate(0, height + depth * 0.25 * Math.tan(pitch), 0.22 - depth * 0.5 + s * depth * 0.25),
        slate,
      );
      const side = new T.Shape();
      side.moveTo(-0.207, height - 0.113);
      side.lineTo(depth * 0.5 - 0.2, height + depth * 0.5 * Math.tan(pitch));
      side.lineTo(depth - 0.198, height - 0.113);
      m.paint(
        new T.ShapeGeometry(side)
          .rotateY((s * Math.PI) / 2)
          .translate(s * w * 0.5, 0, -(depth - 0.392) * (1 - s) * 0.5),
        brick,
        1,
      );
    }
  }
  // Leave the ground floor, awnings and seating at their original height.
  // Distribute the two upper rows between the shop and the attic band.
  const upper = height - (twin || roof === 'pediment' ? 2.58 : 1.11);
  const storey = (upper - 4.2) / 2;
  const windows = [4.2 + storey * 0.18, 4.2 + storey * 1.18];
  const windowScale = storey * 0.283;
  for (const y of [4.23, 4.2 + storey, height - 0.53, height - 0.224, height + 0.017]) {
    m.box(0, y, 0.292, w + 0.068, 0.168, 0.507, cream);
    m.box(0, y - 0.137, 0.243, w, 0.093, 0.426, grey);
  }
  const arched = !industrial && !light && !flat && id !== 'klimop' && id !== 'gare';
  if (!flat)
    for (let k = 0; k <= bays; k++) {
      const x = ((k - bays / 2) * (w - 0.32)) / bays;
      m.box(x, 4.2 + storey, 0.23, 0.337, 2 * storey, 0.243, sandstone);
      for (let j = 0; j < 12; j++) m.box(x, 4.545 + (j * storey) / 6, 0.318, 0.355, 0.037, 0.142, cream);
      for (const y of [4.45, 3.93 + storey, upper - 0.16]) m.box(x, y, 0.321, 0.564, 0.224, 0.361, cream);
    }
  for (let i = 0; i < bays; i++) {
    const x = (i - (bays - 1) / 2) * span;
    if (flat) {
      m.box(x, 5.291, 0.268, span - 0.198, 2.21, 0.09, '#333844');
      m.box(x, 7.093, 0.292, span, 0.957, 0.145, '#282635');
      continue;
    }
    for (const y of windows) {
      stamp(arched ? 'Boog' : 'Kruisraam', x, y, 0.238, Math.min(span / 2.422, 1.205), windowScale);
      if (y === windows[0] || arched || id === 'klimop')
        stamp('Balustrade', x, y, 0.238, Math.min(span / 2.422, 1.205), windowScale * 0.741);
    }
    if (twin) for (const side of [-1, 1]) stamp('Kruisraam', x + side * 0.573, upper + 0.263, 0.217, 0.522, 0.634);
    if (!light)
      for (let i = 0; i < 8; i++)
        m.box(x + ((i - 3.5) * span) / 8, height - 0.428, 0.517, 0.117, 0.128, 0.145, sandstone);
  }
  const sign = fascias[id]?.[2];
  if (sign && !twin) {
    if (roof === 'pediment') root.add(inscription(sign, 3.107, 4.27));
    else root.add(inscription(sign, flat ? 7.04 : Math.min(w - 0.37, 10), flat ? 9.47 : height - 0.863));
  }
  if (twin || industrial) {
    const side = twin ? 1 : -1;
    const towerX = side * (w * 0.5 - span * 0.5);
    stamp(twin ? 'Koepel' : 'Industriekoepel', towerX, height, 0.312);
    // The corner buildings continue around onto Bondgenotenlaan.
    for (let j = 0; j < 4; j++)
      for (const y of windows) {
        stamp('Kruisraam', side * (w * 0.5 + 0.04), y, -1.17 - j * 2.452, 0.961, windowScale, (side * Math.PI) / 2);
      }
    for (let i = 0; i < 4; i++) {
      const dz = -1.172 - i * 2.452;
      m.box(side * (w * 0.5 + 0.084), 2.055, dz, 0.146, 3.966, 2.451, grey);
      m.box(side * (w * 0.5 + 0.178), 1.804, dz, 0.127, 2.995, 2.122, '#324048');
      for (const y of [0.491, 2.561, 3.166]) m.box(side * (w * 0.5 + 0.25), y, dz, 0.079, 0.095, 2.088, cream);
      m.box(side * (w * 0.5 + 0.25), 1.801, dz, 0.088, 2.98, 0.081, cream);
      m.box(side * (w * 0.5 + 0.32), 3.637, dz, 0.54, 0.694, 2.438, id === 'industrie' ? '#d8c99f' : '#474441');
      if (twin) stamp('Kruisraam', side * (w * 0.5 + 0.04), upper + 0.263, dz, 0.656, 0.634, (side * Math.PI) / 2);
    }
    for (const y of [4.133, 4.2 + storey, height - 0.121])
      m.box(side * w * 0.5, y, -depth / 2 + 0.198, 0.53, 0.215, depth, cream);
  }
  if (twin) {
    for (const k of [-2, 1]) {
      stamp('Royale', span * k, height, 0.273, 1, 1.157);
      stamp('Boog', span * k, height + 0.294, 0.383, 1.055, 0.887);
    }
  } else if (industrial) {
    for (const k of [0, 1]) stamp('Dakkapel', k * span, height, -0.318, 1, 0.91);
    for (const z of [-4.71, -7.03, -9.32]) stamp('Dakkapel', -w / 2 + 0.563, height, z, 0.94, 0.9, -Math.PI / 2);
  } else if (roof === 'pediment') {
    stamp('Fronton', 0, upper, 0.451);
    stamp('Fronton', w / 2 + 0.19, upper, -depth / 2, 0.98, 1, Math.PI / 2);
    m.box(0, upper, 0.296, w + 0.22, 0.187, 0.496, cream);
    m.box(w / 2, upper, -depth / 2, 0.54, 0.187, depth, cream);
    for (const side of [-1, 1]) stamp('Kruisraam', side * 2 * span, upper + 0.271, 0.207, 0.623, 0.601);
    for (let j = 0; j < 4; j++) {
      const z = -1.24 - j * 2.554;
      for (const y of windows) stamp('Kruisraam', w / 2 + 0.018, y, z, 0.867, windowScale, Math.PI / 2);
      m.box(w / 2 + 0.032, 1.626, z, 0.134, 3.611, 2.349, '#3b4341');
    }
    for (const y of [4.23, 4.2 + storey, height]) m.box(w / 2, y, -depth / 2 + 0.18, 0.48, 0.189, depth, cream);
  } else if (!flat) {
    const scale = Math.min(w / 7, 1.39);
    stamp(roof === 'arch' ? 'Kolommen' : 'Nering', 0, height, 0.23, scale, 1);
    const count = id === 'klimop' ? 3 : 2;
    for (let i = 0; i < count; i++)
      stamp('Kruisraam', (i - (count - 1) / 2) * 1.127 * scale, height + 0.234, 0.399, scale * 0.489, 0.763);
  }
  const mesh = new T.Mesh(m.finish(), wall);
  mesh.name = 'Martelarenplein · ' + (front.name || id);
  root.add(mesh);
  return mesh;
}

// Share the carved geometry between all ten buildings. Only fetch the kit on
// approach. A terrain refinement can change each façade's foot independently.
export function stationHotels(scene: T.Scene, floor: (x: number, z: number) => number) {
  const block = new T.Group();
  block.name = 'Martelarenplein · hotels';
  const anchors: { root: T.Group; x: number; z: number }[] = [];
  const parts = new Map<Part, { anchor: T.Group; local: T.Matrix4 }[]>();
  const batches = new Map<Part, T.InstancedMesh>();
  const wall = wallFinish(),
    carved = carvedFinish();
  const casters: T.Mesh[] = [];
  let loading = false,
    disposed = false,
    revision = -1;

  function anchor(x: number, z: number, bearing: number, foot = { x, z }) {
    const root = new T.Group();
    root.position.set(x, floor(foot.x, foot.z), z);
    root.rotation.y = ((180 - bearing) * Math.PI) / 180;
    anchors.push({ root, x: foot.x, z: foot.z });
    block.add(root);
    const stamp: Stamp = (part, x, y, z, sx = 1, sy = 1, yaw = 0) => {
      const local = new T.Matrix4()
        .makeRotationY(yaw)
        .scale(new T.Vector3(sx, sy, 1))
        .setPosition(x, y, z);
      if (!parts.has(part)) parts.set(part, []);
      parts.get(part)!.push({ anchor: root, local });
    };
    return { root, stamp };
  }
  function regrade() {
    for (const { root, x, z } of anchors) {
      root.position.y = floor(x, z);
      root.updateMatrix();
    }
    const transform = new T.Matrix4();
    for (const [name, batch] of batches) {
      parts
        .get(name)!
        .forEach(({ anchor, local }, i) => batch.setMatrixAt(i, transform.multiplyMatrices(anchor.matrix, local)));
      batch.instanceMatrix.needsUpdate = true;
      batch.computeBoundingSphere();
    }
    block.updateMatrixWorld(true);
  }
  async function build() {
    const atlas = new Image();
    atlas.src = '/game/materials/market-interiors.webp';
    const [file, image] = await Promise.all([
      modelFile('Martelaren'),
      atlas
        .decode()
        .then(() => atlas)
        .catch(() => undefined),
    ]);
    if (disposed) return;
    for (const site of hotels) {
      const { root, stamp } = anchor(site.x, site.z, site.bearing, storefrontPoint(site, 0, 0.57));
      casters.push(elevation(site, root, stamp, wall, image));
    }
    const station = { x: 1057.69, z: -169.61, bearing: 255.71 };
    const { stamp } = anchor(station.x, station.z, station.bearing, storefrontPoint(station, 0, 0.55));
    stamp('Bekroning', 0, 17.92, -0.079);
    for (const x of [-10.05, -4.13, 4.13, 10.05]) stamp('Kapiteel', x, 12.989, 1.079);
    for (const [x, z] of flowerBowls) anchor(x, z, 0).stamp('Bloembak', 0, 0, 0);

    for (const [name, list] of parts) {
      const mesh = file.scene.getObjectByName(name);
      if (!(mesh instanceof T.Mesh)) throw Error('Missing stonework ' + name);
      const batch = new T.InstancedMesh(mesh.geometry, carved, list.length);
      batch.name = 'Martelarenplein · ' + name;
      batches.set(name, batch);
      block.add(batch);
      casters.push(batch);
    }
    receiveStreetSun(block);
    regrade();
    scene.add(block);
  }
  return {
    update(x: number, z: number, next: number) {
      block.visible = Math.hypot(x - 999, z + 148) < 360;
      if (!block.visible) return;
      if (!loading) {
        loading = true;
        void build().catch((e) => console.warn('Station quarter unavailable', e));
      }
      if (next !== revision) {
        regrade();
        revision = next;
      }
    },
    get casters() {
      return block.visible ? casters : [];
    },
    dispose() {
      disposed = true;
      block.removeFromParent();
      block.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        else if (o instanceof T.Mesh) {
          o.geometry.dispose();
          if (o.material !== wall) {
            o.material.map?.dispose();
            o.material.dispose();
          }
        }
      });
      wall.dispose();
      carved.dispose();
    },
  };
}
