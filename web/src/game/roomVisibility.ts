import { jazzRoom, katerPlan } from '../../../shared/kater.ts';
import { travelCafe, viaPlan } from '../../../shared/via.ts';
import { frontPoint } from '../../../shared/fittedFronts.ts';
import { stanRoom, stanGlazing } from '../../../shared/stan.ts';
import { glassRoom, zarzaPlan } from '../../../shared/zarza.ts';
import { musselRoom, valckPlan } from '../../../shared/valck.ts';
import { latticeRoom } from '../../../shared/trente.ts';
import { salon, tastePlan } from '../../../shared/taste.ts';
import { pizzaHall, otomatPlan } from '../../../shared/otomat.ts';
import { bagelBar, noshPlan } from '../../../shared/nosh.ts';
import { steelCafe, steelPlan } from '../../../shared/staal.ts';
import { trattoria } from '../../../shared/guzzi.ts';
import type { BayMotion } from './spoedSound.ts';
import type { ReadingList } from './readingList.ts';
import { mokBar, mokPlan } from '../../../shared/mok.ts';
import { coffeeHouse, coffeePlan } from '../../../shared/madmum.ts';
import type { Espresso } from './espresso.ts';
import type { Pizza } from './pizza.ts';
import { comicShop } from '../../../shared/comics.ts';
import type { Roster } from '../../../shared/presence.ts';
import { peacockRoom } from '../../../shared/raffat.ts';
import { pizzeria } from '../../../shared/baracca.ts';
import type { Frustum, Mesh, Object3D, Texture } from 'three';
import type { Point } from '../../../shared/game.ts';
import { chipShop, shopPoint } from '../../../shared/pepas.ts';
import { lunchRoom } from '../../../shared/lukemieke.ts';
import { domusPlan, taproom } from '../../../shared/domus.ts';
import bookPlan from '../../../shared/barboek.json' with { type: 'json' };
import { bookshop } from '../../../shared/barboek.ts';
import { deWerf } from '../../../shared/werf.ts';

export type HiddenWindow = { target: Point; meshes: Object3D[]; contact?: Texture };
export type StreetView = {
  eye: Point;
  visitor?: Point;
  others?: Roster;
  frustum: Frustum;
  motionStep?: number;
  bay?: BayMotion;
  pizza?: Pizza;
  espresso?: Espresso;
  wetting?: Mesh;
  reduced?: boolean;
  reading?: ReadingList;
  hiddenWindows?: HiddenWindow[];
  returnView?: Point;
};
export type RevealShop = (view?: StreetView) => void;

type PublicRoom = typeof jazzRoom | typeof travelCafe | typeof stanRoom | typeof glassRoom | typeof musselRoom | typeof latticeRoom | typeof salon | typeof pizzaHall | typeof bagelBar | typeof steelCafe | typeof trattoria | typeof mokBar | typeof coffeeHouse | typeof comicShop | typeof peacockRoom | typeof pizzeria | typeof lunchRoom | typeof chipShop | typeof deWerf | typeof bookshop | typeof taproom;
type Opening = readonly [Point, Point, number, number];

// Looking in from the street, list the left jamb first. The same
// three openings supply the daylight estimate at the counter.
export const chipWindows: readonly Opening[] = [
  [chipShop.point(-0.66, 0), chipShop.point(0.66, 0), 0.02, 2.49],
  [shopPoint(0.16, 0), shopPoint(3.02, 0), 0.48, 2.51],
  [{ x: -7.44, z: 297.47 }, { x: -4.06, z: 298.45 }, 0.48, 2.51],
];

export const cafeBays = [
  [-7.81, 2.145],
  [-4.773, 2.145],
  [-2.29, 2.145],
  [3.813, 2.821],
] as const;
const lunchWindows: readonly Opening[] = [
  [lunchRoom.point(-0.66, 0.15), lunchRoom.point(0.66, 0.15), 0.14, 3.56],
  ...[0, 1.91].map((x): Opening => [lunchRoom.at(x - 0.66, 0.15), lunchRoom.at(x + 0.66, 0.15), 1.076, 3.56]),
];
const raffatOpening: Opening = [peacockRoom.point(-1.54, .16), peacockRoom.point(1.54, .16), .19, 3.04];
const corner = coffeeHouse.at(coffeePlan.halfWidth, 0);
const coffeeGlass: readonly Opening[] = [
  [coffeeHouse.at(-coffeePlan.halfWidth, .15), corner, .05, 3.2],
  [corner, coffeeHouse.at(coffeePlan.halfWidth + coffeePlan.depth * coffeePlan.splay, -coffeePlan.depth), .38, 2.99],
];
const guzziFront: Opening = [trattoria.at(-4.22,.55),trattoria.at(2.32,.55),.07,3.54];
const mokFront: Opening = [mokBar.at(-mokPlan.halfWidth, .54), mokBar.at(mokPlan.halfWidth, .54), .06, 3.02];
const steelFront: Opening = [steelCafe.at(-steelPlan.halfWidth, .54), steelCafe.at(steelPlan.halfWidth, .54), .06, 3.38];
const noshFront: Opening = [bagelBar.at(-noshPlan.halfWidth, .54), bagelBar.at(noshPlan.halfWidth, .54), .06, 3.44];
const trenteFront: Opening = [latticeRoom.point(-.72, .24), latticeRoom.point(.72, .24), .611, 3.12];
const tasteFront: Opening = [salon.at(-tastePlan.halfWidth, .36), salon.at(tastePlan.halfWidth, .36), .04, 3.21];
const stanFront = stanGlazing.map((bay): Opening => [
  frontPoint(bay, -bay.width, .15), frontPoint(bay, bay.width, .15), .07, 3.19,
]);
const viaFront: Opening = [travelCafe.at(-viaPlan.halfWidth, .24), travelCafe.at(viaPlan.halfWidth, .24), .08, 3.461];
const katerFront: Opening = [jazzRoom.at(-katerPlan.halfWidth, .24), jazzRoom.at(katerPlan.halfWidth, .24), .08, 3.461];
const zarzaFront: Opening = [glassRoom.at(-zarzaPlan.halfWidth, .54), glassRoom.at(zarzaPlan.halfWidth, .54), .06, 3.42];
const valckFront: Opening = [musselRoom.at(-valckPlan.halfWidth, .54), musselRoom.at(valckPlan.halfWidth, .54), .06, 2.71];
const otomatFront: Opening = [pizzaHall.at(-otomatPlan.halfWidth, .54), pizzaHall.at(otomatPlan.halfWidth, .54), .06, 3.52];
const comicFront: Opening = [comicShop.at(-2.98, 0.56), comicShop.at(2.98, 0.56), 0, 2.84];
const pizzaWindows: readonly Opening[] = [[pizzeria.at(-5.09, 0.52), pizzeria.at(5.09, 0.52), 0.17, 2.52]];
const taproomWindows: readonly Opening[] = [[taproom.at(-2.39, 0.51), taproom.at(2.39, 0.51), 0, 2.5]];
const readingWindows: readonly Opening[] = [
  [bookshop.point(-1.32, 0), bookshop.point(1.32, 0), 0, 2.98],
  ...[0.293, 2.814, 5.418].map((x): Opening => [bookshop.at(x - 0.62, 0), bookshop.at(x + 0.62, 0), 0.78, 2.9]),
];
const cafeWindows: readonly Opening[] = [
  [deWerf.point(-0.69, 0.16), deWerf.point(0.69, 0.16), 0.53, 3.0],
  ...cafeBays.map(([x, w]): Opening => [deWerf.point(x - w / 2, 0.16), deWerf.point(x + w / 2, 0.16), 0.869, 3.0]),
];

// Midpoint of the brick pier between the door and the right window.
// On a narrow screen its sightline and the view through the glass can
// have almost disjoint sets of buildings and vehicles.
const cafePier = centre([cafeWindows[0][1], cafeWindows[4][0], 0, 3]);
const pierView: Opening = [cafePier, cafePier, 0, 3];

// Test the whole rectangle against each plane of the current view.
// Allow for deep sills and the camera near plane at a grazing angle.
// A false positive only costs a draw. A false negative would leave
// a blank window, even if it lasted for only one frame of a turn.
function through(opening: Opening, { eye, frustum }: StreetView, level: number) {
  const [a, b] = opening;
  const dx = b.x - a.x,
    dz = b.z - a.z;
  if ((eye.z - a.z) * dx - (eye.x - a.x) * dz < -0.24 * Math.hypot(dx, dz)) return false;
  return inView(opening, frustum, level);
}

function inView([a, b, bottom, top]: Opening, frustum: Frustum, level: number) {
  for (const plane of frustum.planes) {
    const { x, y, z } = plane.normal;
    const edge = Math.max(a.x * x + a.z * z, b.x * x + b.z * z);
    if (edge + (level + (y > 0 ? top : bottom)) * y + plane.constant < -0.16) return false;
  }
  return true;
}

// From inside these two rooms every sightline to the street crosses
// the full front wall, including the passage and the shop windows.
// Test a plane just inside the reveal to include oblique views and
// allow a little extra height at the sill and ceiling.
const barFront: Opening = [taproom.at(-domusPlan.halfWidth, -0.4), taproom.at(domusPlan.halfWidth, -0.4), -0.32, 5.6];
const bookFront: Opening = [bookshop.at(bookPlan.left, -0.65), bookshop.at(bookPlan.right, -0.65), -0.16, 3.2];
export function streetHidden(
  room: Pick<typeof taproom, 'visit'>,
  eye: Point & { y: number },
  frustum: Frustum,
  floor: number,
) {
  if (room !== bookshop && room !== taproom) return false;
  const front = room === bookshop ? bookFront : barFront;
  if (eye.y < floor + 0.1 || eye.y > floor + front[3] - 0.24) return false;
  const position = room.visit(eye);
  if (!position?.inside || position.d > -1.32) return false;
  // The floor in the bookshop starts beyond the open arch.
  if (room === bookshop && position.d > -5.46) return false;
  return !inView(front, frustum, floor);
}

export function roomVisible(room: PublicRoom, view: StreetView, level: number) {
  if (room.visit(view.eye)?.inside) return true;
  if (room === peacockRoom) return through(raffatOpening,view,level);
  if (room === coffeeHouse) return through(coffeeGlass[0],view,level) || through(coffeeGlass[1],view,level);
  if (room === trattoria) return through(guzziFront, view, level);
  if (room === mokBar) return through(mokFront, view, level);
  if (room === steelCafe) return through(steelFront, view, level);
  if (room === bagelBar) return through(noshFront, view, level);
  if (room === latticeRoom) return through(trenteFront, view, level);
  if (room === salon) return through(tasteFront, view, level);
  if (room === stanRoom) return stanFront.some(bay => through(bay, view, level));
  if (room === travelCafe) return through(viaFront, view, level);
  if (room === jazzRoom) return through(katerFront, view, level);
  if (room === glassRoom) return through(zarzaFront, view, level);
  if (room === musselRoom) return through(valckFront, view, level);
  if (room === pizzaHall) return through(otomatFront, view, level);
  if (room === comicShop) return through(comicFront, view, level);
  if (room === pizzeria) return through(pizzaWindows[0], view, level);
  const windows =
    room === lunchRoom
      ? lunchWindows
      : room === chipShop
        ? chipWindows
        : room === bookshop
          ? readingWindows
          : room === taproom
            ? taproomWindows
            : cafeWindows;
  for (const window of windows) if (through(window, view, level)) return true;
  return false;
}

// A narrow view at a brick pier can just miss the next window.
// The near plane normal points forward, including during touch drags.
export function nextWindow({ eye, frustum, hiddenWindows }: StreetView) {
  if (!hiddenWindows) return;
  const forward = frustum.planes[5].normal;
  for (const { target } of hiddenWindows) {
    const x = target.x - eye.x, z = target.z - eye.z;
    if (x * x + z * z <= 4.5 * 4.5 && forward.x * x + forward.z * z > 0) return target;
  }
}

function centre([a, b]: Opening) {
  return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
}

// Bind only the indoor meshes from this copy of the model. Never hide
// its façade or remove the opening cut in the underlying street tile.
export function roomDisplay(model: Object3D, room: PublicRoom, contact?: Texture) {
  const names =
    room === trattoria ? ['Guzzi_Room'] :
    room === mokBar ? ['Mok_Room', 'Mok_Led'] :
    room === steelCafe ? ['Staal_Room', 'Staal_Led'] :
    room === bagelBar ? ['Nosh_Room', 'Nosh_Led'] :
    room === latticeRoom ? ['Trente_Room', 'Trente_Led', 'Trente_ShopGlass'] :
    room === salon ? ['Taste_Room', 'Taste_Led'] :
    room === stanRoom ? ['Stan_Room', 'Stan_Led'] :
    room === travelCafe ? ['ViaVia_Room', 'ViaVia_Led'] :
    room === jazzRoom ? ['Kater_Room', 'Kater_Led'] :
    room === glassRoom ? ['Zarza_Room', 'Zarza_Led'] :
    room === musselRoom ? ['Valck_Room', 'Valck_Led'] :
    room === pizzaHall ? ['Otomat_Room', 'Otomat_Led'] :
    room === coffeeHouse ? ['Madmum_Room', 'Madmum_Led', 'Madmum_Screen'] :
    room === comicShop ? ['Besloten_Room', 'Besloten_Led'] :
    room === peacockRoom ? ['Raffat_Room', 'Raffat_Led'] :
    room === pizzeria ? ['Baracca_Room', 'Baracca_Led'] :
    room === lunchRoom
      ? ['Lukemieke_Room', 'Lukemieke_Led']
      : room === chipShop
        ? ['Pepas_Room', 'Pepas_Counter', 'Pepas_Light', 'Pepas_Neon']
        : room === bookshop
          ? ['Barboek_Room', 'Barboek_Led']
          : room === taproom
            ? ['Domus_Room', 'Domus_Led', 'Domus_Goblets']
            : ['Werf_Room', 'Werf_Led'];
  const meshes = names.map((name) => model.getObjectByName(name)).filter((m): m is Object3D => !!m);
  const pane = room === chipShop ? chipWindows[2] : room === deWerf ? cafeWindows[4] : undefined;
  const hidden = pane && { target: centre(pane), meshes, contact };
  return (view: StreetView, level: number) => {
    const show = roomVisible(room, view, level);
    for (const mesh of meshes) mesh.visible = show;
    if (!show && hidden) view.hiddenWindows?.push(hidden);
    if (show && room === deWerf && through(cafeWindows[4], view, level)) {
      const dx = cafePier.x - view.eye.x, dz = cafePier.z - view.eye.z;
      const forward = view.frustum.planes[5].normal;
      // Only a short sideways look back from the right window. Walking
      // along the shopfront or seeing the pier needs no extra work.
      if (dx * dx + dz * dz < 3 * 3 && forward.x * dx + forward.z * dz > 0.4 &&
          !inView(pierView, view.frustum, level)) view.returnView = cafePier;
    }
  };
}
