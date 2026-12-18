import { spoed, spoedPlan } from '../../../shared/spoed.ts';
import { kater, katerPlan } from '../../../shared/kater.ts';
import { via, viaPlan } from '../../../shared/via.ts';
import { stan } from '../../../shared/stan.ts';
import { zarza } from '../../../shared/zarza.ts';
import { valck } from '../../../shared/valck.ts';
import { taste } from '../../../shared/taste.ts';
import { otomat } from '../../../shared/otomat.ts';
import { nosh } from '../../../shared/nosh.ts';
import { staal } from '../../../shared/staal.ts';
import { mok } from '../../../shared/mok.ts';
import { madmum } from '../../../shared/madmum.ts';
import { besloten } from '../../../shared/comics.ts';
import { raffat } from '../../../shared/raffat.ts';
import { baracca } from '../../../shared/baracca.ts';
import { domus } from '../../../shared/domus.ts';
import { eastDisplays } from '../../../shared/diestWest.ts';
import { fittedFronts, frietverslinder, martens, motoutlet, tajPassage, torfs } from '../../../shared/fittedFronts.ts';
import type { StreetView, RevealShop } from './roomVisibility.ts';
import { fittedDisplay } from './fittedFronts.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hotels } from '../../../shared/martelarenplein.ts';
import { paintWindow, windowFinish } from './windowArt.ts';
import { loadStock, displays, type Stock } from './windowStock.ts';
import { venues } from './venues.ts';
import * as T from 'three';
import type { Shop, ShopSites } from './shopSites.ts';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';

const colours = ['#263433', '#852d27', '#253949', '#e6d9c4', '#672d39', '#384632', '#3b3230', '#e6e2d9'];
const fascias: Record<string, [string, string]> = {
  Lijnwinkel: ['#ffe12d', '#242629'],
  'H&M': ['#f3ede1', '#bd181d'],
  Zara: ['#f6efe3', '#211e19'],
  Veritas: ['#f4eedf', '#344829'],
  'ICI PARIS XL': ['#262029', '#fc91cd'],
  "Levi's": ['#c11e2a', '#fff7ef'],
  'Panos City': ['#702b17', '#ffd051'],
  Kruidvat: ['#d21220', '#fff3be'],
  Pearle: ['#07513f', '#e3efa2'],
  'Orange Shop': ['#1d1b19', '#ff7800'],
  Juttu: ['#eee6da', '#202728'],
  'Galeria Inno': ['#272427', '#fff9ec'],
  'Foot Locker': ['#dfd9cf', '#bb231d'],
  'Albert Heijn': ['#2396b4', '#fffefe'],
  'C&A': ['#ede8da', '#141c3e'],
  Hema: ['#bc2428', '#fff5eb'],
  HEMA: ['#bc2428', '#fff5eb'],
  'KIKO Milano': ['#151316', '#fffbfc'],
  Calzedonia: ['#201f21', '#fffefc'],
  'Casa Mia': ['#2a4334', '#f8dfbf'],
  'ICI Paris XL': ['#262029', '#fc91cd'],
  Rituals: ['#f4f1e7', '#35271e'],
};

// Each of the three fitted bays west of INNO has two pools of light.
// The second Orange window has only a low after-hours light.
const diestLights = eastDisplays.flatMap(({ name, x, z, width, yaw }) => {
  const power = name === 'Orange Shop' ? 0.72 : name === 'Orange display' ? 0.095 : name === 'Foot Locker' ? 1.56 : 0;
  if (!power) return [];
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [-1, 1].map((side) => ({
    x: x + side * 0.289 * width * c + 0.57 * s,
    z: z - side * 0.289 * width * s + 0.57 * c,
    strength: power * 0.25,
  }));
});

const displaysBySite = [...fittedFronts, kater, via, stan, zarza, valck, taste, otomat, nosh, staal, mok, madmum, besloten, raffat, baracca, domus, frietverslinder, martens, motoutlet, tajPassage, torfs];

function windowDisplay(
  [name, street, type, x, z, rotation, width]: Shop,
  openings: Set<RevealShop>,
  atlas?: HTMLImageElement,
) {
  const fitted = displaysBySite.find((site) => x === site.x && z === site.z);
  if (fitted) return fittedDisplay(fitted.file, openings);
  const panel = document.createElement('canvas');
  panel.width = 768;
  panel.height = 448;
  const c = panel.getContext('2d')!;
  const seed = Math.abs(Math.floor(rotation * 642 + name.charCodeAt(0)));
  const base = colours[seed % colours.length];
  const [fascia, letter] = fascias[name] ?? [base, base.startsWith('#e') ? '#242525' : '#fff0d4'];
  const trim = name === 'Lijnwinkel' ? '#d9d9cc' : fascia;
  const food = /bakery|pastry|cafe|bar|restaurant|fast_food|ice_cream|pub/.test(type);
  c.fillStyle = fascia;
  c.fillRect(0, 0, 768, 448);
  paintWindow(c, type, seed, atlas);
  c.fillStyle = '#18252b55';
  c.fillRect(317, 107, 134, 313);
  c.fillStyle = '#0000002a';
  c.fillRect(7, 84, 754, 6);
  c.fillStyle = letter;
  c.font =
    name === 'Lijnwinkel'
      ? 'bold 57px Arial'
      : food
        ? 'italic 600 58px Georgia'
        : seed % 3
          ? '600 54px Arial'
          : '56px Georgia';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(
    food
      ? name
      : name
          .toUpperCase()
          .split('')
          .join(name.length < 10 ? ' ' : ''),
    384,
    46,
    690,
  );
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const panels = [new T.PlaneGeometry(width, 3.54).translate(0, 1.76, 0.422)];
  const m = streetModel();
  m.box(0, 1.59, 0.188, width, 3.9, 0.45, trim);
  m.box(0, 3.57, 0.352, width + 0.05, 0.113, 0.35, '#c6b8a2');
  m.box(0, 2.799, 0.362, width, 0.086, 0.32, trim);
  const stock = displayStock(type);
  for (const s of [-1, 1]) {
    const centre = s * 0.289 * width;
    for (const k of stock ? [0.49, 0.09] : [0.49, 0.09, 0.282])
      m.box(s * k * width, 1.396, 0.48, k === 0.49 ? 0.094 : 0.06, 2.79, 0.16, trim);
    m.box(centre, 0.126, 0.502, 0.394 * width, 0.25, 0.209, trim);
    m.box(centre, 0.263, 0.531, 0.396 * width, 0.032, 0.246, '#b7b0a5');
    m.box(s * 0.067 * width, 1.142, 0.546, 0.034, 0.63, 0.055, '#cda767');
    if (stock === 'Patisserie' || stock === 'Pralines' || stock === 'Koffie') {
      for (const y of stock === 'Koffie' ? [0.86] : [0.644, 0.958, 1.272]) {
        m.box(centre, y - 0.021, 0.567, 0.389 * width, 0.042, 0.261, '#ab7843');
        for (const edge of [-1, 1])
          m.box(centre + edge * 0.178 * width, y - 0.143, 0.543, 0.018, 0.272, 0.016, '#bdb193');
      }
      m.box(centre, 0.448, 0.555, 0.389 * width, 0.335, 0.207, trim);
    }
    if (!stock && seed % 2) m.box(centre, 2.284, 0.494, 0.397 * width, 0.051, 0.081, trim);
  }
  if (type === 'pharmacy') {
    const x = width * 0.397;
    m.box(x, 3.126, 0.82, 0.057, 0.085, 0.89, '#293631');
    for (const [w, h] of [
      [0.263, 0.791],
      [0.791, 0.263],
    ]) {
      m.box(x, 2.873, 1.212, 0.159, h, w, '#075035');
      m.box(x, 2.873, 1.212, 0.167, h - 0.081, w - 0.081, '#57fc86');
    }
  }
  if (food) {
    const cloth = seed % 3 === 0 ? '#eadfc5' : seed % 2 ? '#282c29' : '#8c3026';
    const awning = new T.BoxGeometry(width * 0.97, 0.06, 1.47).rotateX(0.26).translate(0, 2.64, 1.08);
    m.paint(awning, cloth);
    const stripes = seed % 4 === 0 || type === 'bakery' || type === 'ice_cream';
    if (stripes) {
      const size = (width * 0.97) / 17;
      for (let j = -7; j <= 7; j += 2) {
        const shade = cloth === '#eadfc5' ? trim : '#eadfc5';
        m.paint(new T.BoxGeometry(size, 0.009, 1.47).rotateX(0.26).translate(j * size, 2.676, 1.09), shade);
        m.box(j * size, 2.34, 1.781, size, 0.231, 0.009, shade);
      }
    }
    m.box(0, 2.34, 1.76, width * 0.97, 0.23, 0.036, cloth);
    for (const s of [-1, 1]) m.rod([s * 0.43 * width, 2.06, 0.412], [s * 0.43 * width, 2.46, 1.75], 0.025, '#2e3430');
  }
  // Reuse the lettering strip of each shop's own material. Orient both
  // sides separately so the name can be read walking either direction.
  if (type !== 'pharmacy' && width > 3.64 && name.length < 20 && (seed % 3 === 0 || fascias[name])) {
    const x = (seed % 2 ? 1 : -1) * 0.36 * width;
    const signWidth = name.length > 11 ? 1.403 : 1.142;
    const signHeight = 0.471;
    const y = food ? 3.457 : 3.093;
    const depth = 1.153;
    m.box(x, y + 0.307, 0.995, 0.057, 0.063, 1.503, '#292d2d');
    for (const s of [-1, 1]) {
      m.box(x, y + 0.251, depth + s * 0.364, 0.038, 0.259, 0.041, '#382f26');
      const plate = new T.PlaneGeometry(signWidth, signHeight);
      const uv = plate.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setY(j, 0.826 + 0.166 * uv.getY(j));
      panels.push(plate.rotateY((s * Math.PI) / 2).translate(x + s * 0.049, y, depth));
    }
    m.box(x, y, depth, 0.092, signHeight + 0.043, signWidth + 0.041, trim);
  }
  const face = new T.Mesh(mergeGeometries(panels)!, windowFinish(map));
  for (const geometry of panels) geometry.dispose();
  const shop = new T.Mesh(m.finish(), new T.MeshStandardMaterial({ vertexColors: true }));
  shop.add(face);
  shop.name = street + ' · ' + name;
  receiveStreetSun(shop);
  return {
    shop,
    face,
    stock,
    dispose() {
      shop.removeFromParent();
      shop.geometry.dispose();
      shop.material.dispose();
      face.geometry.dispose();
      face.material.dispose();
      map.dispose();
    },
  };
}

function displayStock(type: string): Stock | undefined {
  switch (type) {
    case 'clothes':
    case 'boutique':
    case 'fashion':
      return 'Kleding';
    case 'books':
      return 'Boeken';
    case 'chocolate':
    case 'confectionery':
      return 'Pralines';
    case 'bakery':
    case 'pastry':
      return 'Patisserie';
    case 'cafe':
      return 'Koffie';
  }
}

// Pool the detailed goods across the whole street. A street with 30 shops
// needs at most one draw per product, independent of how many bays are lit.
function shopGoods(scene: T.Scene) {
  const batches = new Map<Stock, T.InstancedMesh>();
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  material.customProgramCacheKey = () => 'front-display';
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    outgoingLight+=diffuseColor.rgb*vec3(.35,.29,.219);
    #include <opaque_fragment>`,
    );
  };
  const poses = new Map<Stock, T.Matrix4[]>();
  function add(kind: Stock, shop: T.Object3D, width: number) {
    if (!poses.has(kind)) poses.set(kind, []);
    const frames = poses.get(kind)!;
    shop.updateMatrix();
    for (const sign of [-1, 1]) {
      const x = sign * width * 0.289;
      const place = (u: number, y: number, d: number, sx: number, sy: number, sz: number) => {
        frames.push(new T.Matrix4().makeScale(sx, sy, sz).setPosition(u, y, d).premultiply(shop.matrix));
      };
      const count = Math.max(1, Math.floor(width * 0.372)),
        span = (width * 0.37) / count;
      for (let i = 0; i < count; i++) {
        const u = x + (i - (count - 1) * 0.5) * span;
        if (kind === 'Boeken') place(u, 0.28, 0.519, span, 0.92, 0.49);
        else if (kind === 'Kleding') place(u, 0.28, 0.542, Math.min(1.05, span * 0.88), 1.02, 0.36);
        else
          for (const y of kind === 'Koffie' ? [0.86] : [0.644, 0.958, 1.272])
            place(u, y, 0.563, Math.min(span, 1.09), 1, 0.53);
      }
    }
  }
  function submit() {
    for (const [kind, batch] of batches) batch.visible = poses.has(kind);
    for (const [kind, instances] of poses) {
      const geometry = displays.get(kind);
      if (!geometry) continue;
      let batch = batches.get(kind);
      if (!batch || batch.instanceMatrix.count < instances.length) {
        batch?.removeFromParent();
        batch?.dispose();
        batch = new T.InstancedMesh(geometry, material, Math.max(32, T.MathUtils.ceilPowerOfTwo(instances.length)));
        batch.name = 'Etalage · ' + kind;
        receiveStreetSun(batch);
        batches.set(kind, batch);
        scene.add(batch);
      }
      batch.count = instances.length;
      const target = batch;
      instances.forEach((transform, i) => target.setMatrixAt(i, transform));
      batch.instanceMatrix.needsUpdate = true;
      batch.computeBoundingSphere();
    }
    poses.clear();
  }
  return {
    add,
    submit,
    dispose() {
      for (const batch of batches.values()) {
        batch.removeFromParent();
        batch.dispose();
      }
      material.dispose();
    },
  };
}

export function highStreets(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  signal: AbortSignal,
  sites: ShopSites,
  prepareBay?: (group: T.Object3D) => Promise<unknown>,
) {
  let shops: Shop[] = [],
    lastX = Infinity,
    lastZ = Infinity;
  const visible = new Map<Shop, ReturnType<typeof windowDisplay>>();
  // Retain one hospital per street session. The geometry is already
  // cached. Disposing its materials forced a synchronous relink every
  // time someone jumped back from the bus stop.
  let hospital: ReturnType<typeof fittedDisplay> | undefined;
  const lights: { x: number; y: number; z: number; strength: number }[] = [];
  const goods = shopGoods(scene);
  const openings = new Set<RevealShop>();
  function revealInteriors(view?: StreetView) {
    for (const reveal of openings) reveal(view);
  }
  let atlas: HTMLImageElement | undefined;
  const image = new Image();
  image.src = '/game/materials/market-interiors.webp';
  void Promise.all([
    sites,
    image
      .decode()
      .then(() => image)
      .catch(() => undefined),
  ])
    .then(([data, texture]) => {
      if (signal.aborted) return;
      atlas = texture;
      shops = data.shops.filter(
        ([name, street, , x, z]) =>
          (street !== 'Muntstraat' || (x === tajPassage.x && z === tajPassage.z)) &&
          !(street === 'Philipslaan' && name === 'Voeding Karine') &&
          !(street === 'Oudebaan' && ['Apotheek Spaanse Kroon', 'Den Bureau', 'Kapsaloon Look', 'Kapsalon Look', 'Jos Smets'].includes(name)) &&
          !(street === 'Naamsesteenweg' && name === 'Nat King Cole') &&
          street !== 'Vaartkom' &&
          !(street === 'Naamsestraat' && name === 'Bar Bao') &&
          !(street === 'Tiensestraat' && name === 'Pureto') &&
          !(street === 'Leopold Vanderkelenstraat' && name === 'Think Chocolate') &&
          !(street === 'Pater Damiaanplein' && name === 'Soigneur') &&
          !(street === 'Herbert Hooverplein' && name === 'Alaboneur') &&
          !(street === 'Diestsestraat' && name === 'Galeria Inno') &&
          street !== 'Vismarkt' &&
          // Ongefilterd and Masalatop share a single fitted model.
          !(street === "'s Meiersstraat" && name === 'Masalatop') &&
          // The Färm marker loads the entire row, including number 3.
          !(street === 'Craenendonck' && name === 'Euronight') &&
          !(street === 'Sluisstraat' && ['Grand Café De Hoorn', 'De Smidse'].includes(name)) &&
          !(street === 'Rector De Somerplein' && name === 'Burger King') &&
          !(
            street === 'Baron August de Becker Remyplein' &&
            ['Café Tempo', 'Memorijs', 'Multipharma', 'Pizza Hut'].includes(name)
          ) &&
          !(street === 'Martelarenplein' && hotels.some((h) => h.name === name)) &&
          !venues.some((v) => Math.hypot(x - v.x, z - v.z) < 0.5),
      );
      // The central street list supplies the painted shopfront separately.
      shops.push([mok.name, 'Diestsestraat', mok.trade, mok.x, mok.z, mok.yaw, mok.width]);
      shops.push(['Het Besloten Land', 'Parijsstraat', 'books', besloten.x, besloten.z, besloten.yaw, 5.96]);
      shops.push(['Baracca', 'Tiensestraat', 'restaurant', baracca.x, baracca.z, baracca.yaw, 10.36]);
      shops.push(['ViaVia', 'Naamsesteenweg', 'cafe', via.x, via.z, via.yaw, 2 * viaPlan.halfWidth]);
      shops.push(['Spoed UZ Leuven', 'Herestraat', 'hospital', spoed.x, spoed.z, spoed.yaw, 2 * spoedPlan.halfWidth]);
      shops.push(['De Blauwe Kater', 'Mechelsestraat', 'cafe', kater.x, kater.z, kater.yaw, 2 * katerPlan.halfWidth]);
      shops.push(['Zarza', 'Bondgenotenlaan', 'restaurant', zarza.x, zarza.z, zarza.yaw, zarza.width]);
      shops.push(['De Valck', 'Tiensestraat', 'restaurant', valck.x, valck.z, valck.yaw, 6.69]);
      shops.push(['Domus', 'Tiensestraat', 'restaurant', domus.x, domus.z, domus.yaw, 4.96]);
      lastX = Infinity;
    })
    .catch((e) => {
      if (!signal.aborted) console.warn('Shop windows unavailable', e);
    });
  let revision = -1;
  let loading = false;
  let queue: Shop[] = [];
  const dist = (shop: Shop, x: number, z: number) => Math.hypot(shop[3] - x, shop[4] - z);
  return {
    lights,
    // All the painted display windows share a program. Use a single
    // real pane without compiling its parent or preparing any texture.
    turnWindow() {
      for (const display of visible.values()) if ('face' in display) return display.face;
    },
    loadedHeight(file: string) {
      for (const { shop } of visible.values()) {
        if (shop.name === file && shop.children.length) return shop.position.y;
      }
    },
    update(x: number, z: number, heightRevision: number, view?: StreetView) {
      const moved = heightRevision !== revision || Math.hypot(x - lastX, z - lastZ) >= 4;
      if (!moved && !queue.length) return revealInteriors(view);
      if (moved) {
        lastX = x;
        lastZ = z;
        for (const [shop, display] of visible)
          if (dist(shop, x, z) > 92) {
            if (hospital && display === hospital && hospital.shop.children.length) hospital.detachBay();
            else {
              display.dispose();
              if (display === hospital) hospital = undefined;
            }
            visible.delete(shop);
          }
        queue = shops
          .filter((shop) => !visible.has(shop) && dist(shop, x, z) < 79)
          .sort((a, b) => dist(b, x, z) - dist(a, x, z));
      }
      // Fill the view nearest first. Spread distant canvas generation and
      // texture uploads across frames on dense streets and after fast travel.
      const end = performance.now() + 4;
      let added = 0;
      while (queue.length) {
        const shop = queue.pop()!;
        const [, , , a, b, yaw] = shop;
        const display = a === spoed.x && b === spoed.z
          ? (hospital ??= fittedDisplay(spoed.file, openings, prepareBay))
          : windowDisplay(shop, openings, atlas);
        display.shop.rotation.y = yaw;
        display.shop.position.set(a, floor(a + Math.sin(yaw), b + Math.cos(yaw)), b);
        scene.add(display.shop);
        visible.set(shop, display);
        if (++added >= 5 || performance.now() >= end) break;
      }
      lights.length = 0;
      for (const light of diestLights) {
        if (Math.hypot(light.x - x, light.z - z) < 79)
          lights.push({ ...light, y: floor(light.x, light.z) + 1.38 });
      }
      for (const [span, display] of visible) {
        const [, , , a, b, yaw, width] = span;
        if (heightRevision !== revision) display.shop.position.y = floor(a + Math.sin(yaw), b + Math.cos(yaw));
        if (!display.stock || Math.hypot(a - x, b - z) > 32) continue;
        if (displays.size) goods.add(display.stock, display.shop, width);
        else if (!loading) {
          loading = true;
          void loadStock().then(() => {
            lastX = Infinity;
          });
        }
      }
      goods.submit();
      revealInteriors(view);
      revision = heightRevision;
    },
    dispose() {
      goods.dispose();
      for (const display of visible.values()) if (display !== hospital) display.dispose();
      hospital?.dispose();
      visible.clear();
    },
  };
}
