import * as THREE from 'three';
import { dressMarketWall, type AddBox, type AddPane, type AddWall, type MarketWall } from './marketFacade.ts';

type Point = [number, number];

/** All dimensions are local metres along the baked footprint edge and above the street. */
export function dressEasternFront(
  wall: MarketWall, kind: string, seed: number, ground: number,
  addBox: AddBox, addPane: AddPane, addWall: AddWall, addPlaque: (corners: THREE.Vector3[]) => void,
) {
  const { a, b, eaves } = wall;
  const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dx = (b[0] - a[0]) / width, dz = (b[1] - a[1]) / width;
  const civic = kind === 'regavleugel';
  const elevation = (h: number) => civic && h > 4.2 ? 4.2 + (h - 4.2) * 1.32 : h;
  const pos = (u: number, h: number, d: number) =>
    new THREE.Vector3(a[0] + dx * u - dz * d, ground + elevation(h), a[1] + dz * u + dx * d);
  const height = (h: number) => {
    const actual = wall.base + h - ground;
    return civic && actual > 4.2 ? 4.2 + (actual - 4.2) / 1.32 : actual;
  };
  const stamp = new THREE.Object3D();
  const yaw = -Math.atan2(dz, dx);
  function box(u: number, h: number, d: number, w: number, t: number, depth: number, color: string, angle = 0) {
    stamp.position.copy(pos(u, h, d));
    stamp.rotation.set(0, yaw, angle, 'YXZ');
    stamp.scale.set(w, elevation(h + t / 2) - elevation(h - t / 2), depth);
    stamp.updateMatrix();
    addBox(stamp.matrix, color);
  }
  function face(corners: Point[], d: number, finish: number, color: string) {
    addWall(corners.map(([u, v]) => pos(u, v, d)), corners.flatMap(([u, v]) => [u / 2.85, v / 2.85]),
      finish, new THREE.Color(color));
  }
  const rectangle = (x: number, y: number, w: number, h: number): Point[] =>
    [[x - w / 2, y], [x + w / 2, y], [x - w / 2, y + h], [x + w / 2, y + h]];
  const trim = '#93938b', edge = '#b2afa1', deep = '#565b58';
  const blue = '#7b8384', slate = '#5c6569', drip = '#969e9d';
  const pale = '#d1c5a9';
  const oak = kind === 'regavleugel' ? '#634e3e' : ['#37473e', '#674b40', '#43515a'][seed % 3];

  // Elliptical wooden fanlight and the individually cut stones around it.
  function arch(u: number, spring: number, rx: number, ry: number, band: number, wooden: boolean) {
    const n = 15;
    const point = (angle: number, outer: number): Point =>
      [u + (rx + outer) * Math.cos(angle), spring + (ry + outer) * Math.sin(angle)];
    for (let i = 0; i < n; i++) {
      const t0 = Math.PI * i / n, t1 = Math.PI * (i + 1) / n;
      face([[u, spring], point(t0, 0), [u, spring], point(t1, 0)], .154, 1, '#414b49');
      const up = i === 7 ? band * 1.22 : band;
      face([point(t1 - .007, 0), point(t0 + .007, 0), point(t1 - .007, up), point(t0 + .007, up)],
        .316, 1, i % 3 ? blue : drip);
    }
    for (let i = 1; i < 8; i++) {
      const t = i * Math.PI / 8;
      const ex = rx * Math.cos(t), ey = ry * Math.sin(t);
      box(u + ex / 2, spring + ey / 2, .192, Math.hypot(ex, ey), .038, .046,
        wooden ? '#ab9576' : '#c4c0af', Math.atan2(ey, ex));
    }
  }

  function door(u: number, w: number, h: number, civic: boolean) {
    const margin = civic ? .3 : .14;
    box(u, h / 2, .135, w + margin * 2, h, .13, deep);
    for (const sign of [-1, 1]) {
      const side = u + sign * (w + margin) / 2;
      const stones = Math.ceil(h / (civic ? .36 : .48));
      for (let i = 0; i < stones; i++)
        box(side, (i + .5) * h / stones, .254, margin + (i % 3 === 0 ? .045 : 0),
          h / stones - .012, .249, i % 4 ? blue : drip);
      const leaf = u + sign * w / 4, leafW = w / 2 - .018;
      box(leaf, h / 2, .17, leafW, h - .025, .085, oak);
      for (const [bottom, panelH] of [[.13, h * .33], [h * .41, h * .5]]) {
        box(leaf, bottom + panelH / 2, .214, leafW - .13, panelH, .03, '#403b33');
        box(leaf, bottom + panelH / 2, .227, leafW - .19, panelH - .07, .034, oak);
        box(leaf, bottom + panelH / 2, .251, leafW - .27, panelH - .15, .026,
          civic ? '#715947' : oak);
      }
      box(u + sign * .081, 1.1, .253, .068, .18, .04, '#695b42');
      box(u + sign * .079, 1.14, .3, .075, .068, .082, '#b39b6d');
    }
    box(u, .046, .255, w + margin * 2, .10, .45, drip);
    if (civic) {
      arch(u, h, w / 2, .67, margin, true);
      box(u, h - .023, .26, w, .102, .16, oak);
    } else {
      box(u, h + .072, .255, w + margin * 2 + .09, .17, .27, edge);
    }
  }

  function window(u: number, bottom: number, w: number, h: number, central: boolean, divided = true) {
    const trimW = central ? .17 : .103, frame = central ? blue : trim;
    const corners = rectangle(u, bottom, w, h);
    addPane(corners.map(([x, y]) => pos(x, y, .143)), [dx, dz], civic ? 40 + (Math.round(u * 7) % 4) : Math.round(u) % 4);
    for (const sign of [-1, 1]) {
      const side = u + sign * (w / 2 + trimW / 2);
      box(side, bottom + h / 2, .207, trimW, h + .13, .22, frame);
      box(u + sign * (w / 2 - .029), bottom + h / 2, .20, .061, h, .093, '#d4cbb7');
      if (central) {
        const stones = Math.ceil(h / .35);
        for (let j = 0; j < stones; j++) box(side, bottom + (j + .5) * h / stones,
          .276, trimW + .028, h / stones - .019, .125, j % 4 === 1 ? drip : blue);
      }
    }
    box(u, bottom - .095, .218, w + trimW * 2 + .06, .146, .24, slate);
    box(u, bottom - .018, .254, w + trimW * 2 + .13, .084, .39, drip);
    box(u, bottom + h + .079, .228, w + trimW * 2 + .035, .161, .25, frame);
    const cols = Math.max(2, Math.round(w / (civic ? .36 : 1.05)));
    const rows = civic ? Math.max(3, Math.round(h / .46)) : 2;
    for (let i = 1; i < cols; i++) box(u + w * (i / cols - .5), bottom + h / 2,
      .178, .027, h, .049, '#d0ccbd');
    for (let j = 1; j < rows; j++) box(u, bottom + h * j / rows, .178,
      w, .032, .05, '#cbc7ba');
    if (divided) {
      box(u, bottom + h * .51, .248, w, .12, .195, frame);
      box(u, bottom + h / 2, .246, central ? .13 : .067, h, .173, frame);
    }
  }

  if (kind === 'regavleugel') {
    // Official inventory 42151: three main bays between two lower wings of
    // three and four bays, with giant pilasters and a rusticated blue-stone portal.
    const l = width * .208, r = width * .632, mid = (l + r) / 2;
    const step = (r - l) / 3, crown = 14.45;
    // The survey samples the roof behind the parapet as well as the eave.
    // Keep that silhouette and carry the slate down to each piece of coping.
    const breaks = [l, mid - 3.65, mid + 3.65, r];
    for (let i = 1; i < eaves.length; i++) {
      const [x0, h0] = eaves[i - 1], [x1, h1] = eaves[i];
      const roof = (x: number) => height(THREE.MathUtils.lerp(h0, h1, (x - x0) / (x1 - x0))) - .04;
      const spans = [x0, ...breaks.filter((x) => x > x0 && x < x1), x1];
      for (let k = 1; k < spans.length; k++) {
        const a = spans[k - 1], b = spans[k], u = (a + b) / 2;
        const cap = u < l || u > r ? 8.43 : Math.abs(u - mid) <= 3.65 ? crown + 1.7 : crown + .27;
        const hA = roof(a), hB = roof(b);
        const crossings = [a];
        if ((hA < cap) !== (hB < cap)) crossings.push(a + (b - a) * (cap - hA) / (hB - hA));
        crossings.push(b);
        for (let k = 1; k < crossings.length; k++) {
          const left = crossings[k - 1], right = crossings[k];
          const low = Math.min(roof(left), cap), high = Math.min(roof(right), cap);
          face([[left, -.45], [right, -.45], [left, low], [right, high]], .104, 2, '#fffdf8');
          if (roof((left + right) / 2) > cap)
            face([[left, cap], [right, cap], [left, roof(left)], [right, roof(right)]], .104, 2, '#525b63');
        }
      }
    }
    const opening = 1.45;
    for (const [start, end] of [[0, mid - opening], [mid + opening, width]]) {
      box((start + end) / 2, .22, .152, end - start, .75, .22, blue);
      box((start + end) / 2, .61, .184, end - start, .105, .29, drip);
    }
    for (const [start, end, count] of [[0, l, 3], [r, width, 4]]) {
      const bay = (end - start) / count;
      box((start + end) / 2, 4.12, .169, end - start, .105, .236, trim);
      box((start + end) / 2, 8.29, .191, end - start, .17, .30, pale);
      box((start + end) / 2, 8.42, .217, end - start, .094, .39, edge);
      for (let i = 0; i < count; i++) {
        const u = start + (i + .5) * bay, w = bay * .62;
        window(u, .81, w, 2.62, false);
        window(u, 4.92, w, 2.76, false);
        box(u, 4.23, .155, w * .78, .7, .07, '#b9b29d');
        box(u, 4.23, .195, w * .66, .55, .058, pale);
        // The narrow dormers have a painted cheek, one sash and a zinc drip.
        // Leave the surveyed roof clear wherever it falls below their cap.
        const endSample = eaves.findIndex(([x]) => x >= u);
        if (endSample > 0) {
          const [a, h0] = eaves[endSample - 1], [b, h1] = eaves[endSample];
          const limit = height(THREE.MathUtils.lerp(h0, h1, (u - a) / (b - a)));
          if (limit > 10.02) {
            const dw = Math.min(1.05, bay * .62);
            box(u, 9.02, .189, dw, 1.11, .26, pale);
            const glass = rectangle(u, 8.59, dw * .67, .78);
            addPane(glass.map(([x, y]) => pos(x, y, .331)), [dx, dz], 42);
            box(u, 8.99, .347, .045, .78, .065, edge);
            box(u, 9.03, .351, dw * .67, .035, .066, edge);
            for (const sign of [-1, 1]) box(u + sign * dw * .25, 9.65, .219,
              Math.hypot(dw * .56, .34), .098, .46, slate, -sign * Math.atan2(.34, dw * .56));
          }
        }
      }
    }
    for (const u of [l + .16, mid - step * .64, mid + step * .64, r - .16]) {
      box(u, 1.92, .224, .66, 3.78, .32, pale);
      box(u, 3.95, .228, .81, .29, .38, trim);
      box(u, 4.15, .274, .89, .125, .48, edge);
      const top = crown - .41;
      box(u, (4.22 + top) / 2, .226, .71, top - 4.22, .302, pale);
      face(rectangle(u, 4.22, .615, top - 4.22), .381, 2, '#f4f1e7');
      for (const sign of [-1, 1]) box(u + sign * .325, (4.22 + top) / 2,
        .349, .047, top - 4.22, .105, '#c2b9a2');
      box(u, top + .09, .255, .86, .2, .41, trim);
      box(u, top + .238, .291, 1.01, .11, .52, edge);
    }
    door(mid, 2.25, 2.82, true);
    const plaque = mid - 1.84;
    box(plaque, 1.7, .241, .67, .42, .07, '#2b485e');
    addPlaque(rectangle(plaque, 1.51, .62, .38).map(([x, y]) => pos(x, y, .28)));
    for (const sign of [-1, 1]) {
      const u = mid + sign * step;
      window(u, .78, 1.51, 2.73, true);
      window(u, 4.94, 1.54, 3.71, true);
      window(u, 9.91, 1.58, 2.97, true);
      box(u, 13.53, .181, 1.31, .54, .12, trim);
      box(u, 13.53, .252, 1.14, .38, .08, pale);
    }
    for (const [bottom, high] of [[4.9, 3.87], [9.9, 3.31]]) {
      window(mid, bottom, 2.67, high, true);
      const sill = bottom - .74;
      box(mid, sill, .256, 3.23, .13, .42, slate);
      box(mid, bottom - .08, .293, 3.12, .115, .45, drip);
      for (const side of [-1, 0, 1]) box(mid + side * 1.41, sill + .34, .261, .21, .71, .31, blue);
      for (const side of [-1, 1]) for (const offset of [.31, .58, .85, 1.12]) {
        const u = mid + offset * side;
        box(u, sill + .32, .269, .075, .54, .139, blue);
        box(u, sill + .27, .267, .135, .215, .182, drip);
      }
    }
    arch(mid, 13.27, 1.34, .78, .24, false);
    for (const [v, h, d, color] of [[crown, .18, .36, trim], [crown + .15, .115, .45, pale],
      [crown + .25, .085, .57, blue]] as const) {
      box(mid, v, d / 2 + .09, r - l + .2, h, d, color);
    }
    // Shallow triangular pediment over the central opening. Its relief stays
    // within the sampled eaves, including on the roof's steep south return.
    for (const sign of [-1, 1]) {
      const run = 1.97, rise = .74;
      box(mid + sign * run / 2, crown + .69, .29, Math.hypot(run, rise),
        .155, .46, drip, -sign * Math.atan2(rise, run));
    }
    const rail = crown + 1.72;
    box(mid, rail, .227, 7.25, .16, .37, slate);
    for (let i = -8; i <= 8; i++) {
      const u = mid + i * .396;
      box(u, rail + .37, .231, .09, .66, .16, trim);
      box(u, rail + .29, .233, .143, .25, .21, edge);
    }
    for (const side of [-1, 0, 1])
      box(mid + side * 3.52, rail + .37, .213, .33, .77, .31, trim);
    box(mid, rail + .76, .237, 7.42, .16, .4, edge);
    return;
  }

  const top = 2.89;
  dressMarketWall(wall, seed, top + ground - wall.base, addBox, addPane, addWall);
  const shop = kind === 'dewit';
  const doorX = (seed & 1 ? .17 : .83) * width, doorW = shop ? 1.02 : .92;
  const left = doorX < width / 2 ? doorX + doorW / 2 + .24 : .22;
  const right = doorX < width / 2 ? width - .22 : doorX - doorW / 2 - .24;
  face(rectangle(width / 2, -.37, width, top + .37), .094, shop ? 2 : 1, shop ? '#a0aac0' : '#d1c6b0');
  for (const [start, end] of [[0, doorX - doorW / 2 - .14], [doorX + doorW / 2 + .14, width]]) {
    box((start + end) / 2, .22, .16, end - start, .65, .21, blue);
    box((start + end) / 2, .58, .2, end - start, .084, .29, drip);
  }
  door(doorX, doorW, 2.38, false);
  const glazing = right - left - .22, u = (left + right) / 2;
  if (glazing > .65) {
    const spring = shop ? 2.03 : 2.51;
    window(u, .73, glazing, spring - .73, false, false);
    if (shop) arch(u, spring + .12, glazing / 2, .47, .16, false);
    else box(u, 2.57, .243, glazing + .31, .14, .32, edge);
  }
  box(width / 2, top - .041, .226, width, .14, .31, trim);
  box(width / 2, top + .04, .237, width + .05, .09, .37, edge);
}
