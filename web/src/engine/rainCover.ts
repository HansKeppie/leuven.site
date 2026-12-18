import { bikeShelters, clinicRoof } from '../../../shared/gasthuisberg.ts';
import { motorwayPoint, motorwayBearing, rennesPoint, rennesBearing } from '../../../shared/rennes.ts';
import { spoed, spoedPlan } from '../../../shared/spoed.ts';
import { kater, katerPlan } from '../../../shared/kater.ts';
import { via, viaPlan } from '../../../shared/via.ts';
import { stan, stanPlan, stanSides } from '../../../shared/stan.ts';
import { zarza, zarzaPlan } from '../../../shared/zarza.ts';
import { valck, valckPlan } from '../../../shared/valck.ts';
import { trenteDoor, trentePlan } from '../../../shared/trente.ts';
import { taste, tastePlan } from '../../../shared/taste.ts';
import { otomat, otomatPlan } from '../../../shared/otomat.ts';
import { nosh, noshPlan } from '../../../shared/nosh.ts';
import { staal, steelPlan } from '../../../shared/staal.ts';
import { trattoriaPlan } from '../../../shared/guzzi.ts';
import { mok, mokPlan } from '../../../shared/mok.ts';
import { madmum, coffeePlan, coffeeWindows } from '../../../shared/madmum.ts';
import { besloten, comicPlan } from '../../../shared/comics.ts';
import { raffat, raffatPlan } from '../../../shared/raffat.ts';
import { baracca, baraccaPlan } from '../../../shared/baracca.ts';
import { domus, domusPlan } from '../../../shared/domus.ts';
import { lunchPlan } from '../../../shared/lukemieke.ts';
import { barboek, guzzi, lukemieke, mediterranee, werf } from '../../../shared/fittedFronts.ts';
import { castle } from '../../../shared/arenberg.ts';
import { stops } from '../../../shared/spoorlijn.ts';
import { brusselsestraat } from '../../../shared/streetDetails.ts';

// Use the same frames as railPoint, castlePoint and storefrontPoint.
function local({ x, z, yaw }: { x: number; z: number; yaw: number }) {
  const c = Math.cos(yaw).toFixed(8), s = Math.sin(yaw).toFixed(8);
  return `mat2(${c},${s},${(-Math.sin(yaw)).toFixed(8)},${c}) * (p.xz - vec2(${x},${z}))`;
}

const station = stops[0];
export const stationArch = { x: 1057.69, z: -169.61, yaw: -75.71 * Math.PI / 180 };
// Sound changes over several steps through the open arch. The hall is
// narrower than the roof and ends before the passage to the platforms.
export function ticketHallCover(x: number, z: number) {
  const dx = x - stationArch.x, dz = z - stationArch.z;
  if (Math.abs(dx) > 15 || Math.abs(dz) > 15) return 0;
  const c = Math.cos(stationArch.yaw), s = Math.sin(stationArch.yaw);
  const u = Math.abs(dx * c - dz * s), depth = -dx * s - dz * c;
  const edge = Math.min(9 - u, 11 - depth, depth + .5);
  const t = Math.max(0, Math.min(1, edge / 2.5));
  return t * t * (3 - 2 * t);
}

const arcade = { ...brusselsestraat, yaw: -brusselsestraat.bearing * Math.PI / 180 };
export const visibleRain = 0.01;
export const cafeCover = { left: -9.11, right: 5.42, back: -6.85, front: 1.61 };
export const rainCover = /* glsl */ `
  uniform float uAwningFloor;
  bool underCover(vec3 p) {
    vec2 ring = ${local({ ...rennesPoint(0, 0), yaw: rennesBearing })};
    if (abs(ring.x)<11.04 && abs(-ring.y-.066*ring.x+.284)<10.75 && p.y<53.35+.028*ring.y) return true;
    vec2 freeway = ${local({ ...motorwayPoint(0, 0), yaw: motorwayBearing })};
    if (abs(freeway.x)<11.04 && abs(-freeway.y-.108*freeway.x-.41)<21.8 && p.y<64.45+.029*freeway.y) return true;
    vec2 lunch = ${local(lukemieke)};
    if (p.y < 42.86 && abs(lunch.x) < ${lunchPlan.halfWidth} && lunch.y > -${lunchPlan.depth} && lunch.y < .15) return true;
    vec2 dining = ${local(raffat)};
    if (p.y < 41.16 && abs(dining.x + min(0.,dining.y)*${raffatPlan.skew}) < ${raffatPlan.halfWidth}
        && dining.y > -${raffatPlan.depth} && dining.y < .11) return true;
    vec2 pizzaRoom = ${local(guzzi)};
    if (p.y < 42.12 && abs(pizzaRoom.x + ${-trattoriaPlan.centre}) < ${trattoriaPlan.halfWidth}
        && pizzaRoom.y > -${trattoriaPlan.depth} && pizzaRoom.y < .1) return true;
    vec2 espresso = ${local(mok)};
    if (p.y < 29.12 && abs(espresso.x) < ${mokPlan.halfWidth} && espresso.y > -${mokPlan.depth} && espresso.y < .5) return true;
    vec2 joinery = ${local(staal)};
    if (p.y < 25.82 && abs(joinery.x) < ${steelPlan.halfWidth} && joinery.y > -${steelPlan.depth} && joinery.y < .5) return true;
    vec2 bagels = ${local(nosh)};
    if (p.y < 32.17 && abs(bagels.x+bagels.y*${noshPlan.skew}) < ${noshPlan.halfWidth} && bagels.y > -${noshPlan.depth} && bagels.y < .5) return true;
    vec2 lattice = ${local(trenteDoor)};
    if (p.y < 26.01 && lattice.y > -${trentePlan.depth} && lattice.y < .34 &&
        lattice.x > ${trentePlan.glass} && lattice.x < 3.83) return true;
    vec2 salon = ${local(taste)};
    if (p.y < 42.02 && salon.y > -${tastePlan.depth} && salon.y < .33 &&
      (salon.y > -${tastePlan.frontDepth} ? abs(salon.x) < ${tastePlan.halfWidth} :
      salon.x > ${tastePlan.rearLeft} && salon.x < ${tastePlan.rearRight})) return true;
    vec2 cornerBar = ${local(stan)};
    if (p.y < 40.3 && cornerBar.y < .16 && cornerBar.y > -${stanPlan.depth} &&
        ${stanSides.map(({a,b,c}) => `dot(cornerBar, vec2(${a},${b})) < ${-c}`).join(' && ')}) return true;
    vec2 guides = ${local(via)};
    if (p.y < 36.92 && abs(guides.x) < ${viaPlan.halfWidth} && guides.y > -${viaPlan.depth} && guides.y < .16) return true;
    vec2 clinic = ${local(clinicRoof)};
    if (abs(clinic.x) < ${clinicRoof.half}.0 && abs(clinic.y) < ${clinicRoof.width/2}.0 && p.y < 55.02-.045*clinic.x) return true;
    if (p.x < -1728. && p.x > -2244. && p.z > 11. && p.z < 359.) {
      vec2 eastRack = ${local(bikeShelters[0])};
      if (abs(eastRack.x)<4.03 && abs(eastRack.y)<1.52 && p.y<56.78-.006*eastRack.x-.017*eastRack.y) return true;
      vec2 westRack = ${local(bikeShelters[1])};
      if (abs(westRack.x)<4.03 && abs(westRack.y)<1.52 && p.y<64.79+max(dot(westRack,vec2(.018,.107)),dot(westRack,vec2(-.05,.164))-.093)) return true;
    }
    vec2 bay = ${local(spoed)};
    if (p.y < 62.1 && abs(bay.x - (${spoedPlan.centre})) < ${spoedPlan.halfWidth} && bay.y > -${spoedPlan.depth} && bay.y < .16) return true;
    vec2 jazz = ${local(kater)};
    if (p.y < 24.36 && abs(jazz.x) < ${katerPlan.halfWidth} && jazz.y > -${katerPlan.depth} && jazz.y < .16) return true;
    vec2 atrium = ${local(zarza)};
    if (p.y < 34.54 && abs(atrium.x) < ${zarzaPlan.halfWidth} && atrium.y > -${zarzaPlan.depth} && atrium.y < .5) return true;
    vec2 hearth = ${local(valck)};
    if (p.y < 33.71 && abs(hearth.x+hearth.y*${valckPlan.skew}) < ${valckPlan.halfWidth} && hearth.y > -${valckPlan.depth} && hearth.y < .5) return true;
    vec2 slices = ${local(otomat)};
    if (p.y < 36.03 && abs(slices.x+slices.y*${otomatPlan.skew}) < ${otomatPlan.halfWidth} && slices.y > -${otomatPlan.depth} && slices.y < .5) return true;
    if (abs(slices.x+.21)<3.8 && slices.y>0. && slices.y<1.66 && p.y<35.99-.205*slices.y) return true;
    vec2 coffee = ${local(madmum)};
    if (p.y < 35.36 && coffee.y > -${coffeePlan.depth} && coffee.y < .13
        && coffee.x > -${coffeePlan.halfWidth} && coffee.x < ${coffeePlan.halfWidth} - coffee.y * ${coffeePlan.splay}) return true;
    vec2 awning = ${local(coffeeWindows)};
    if (awning.x > .11 && awning.x < 7.27 && awning.y > 0. && awning.y < 2.04 && p.y < 35.32 - awning.y * .337) return true;
    vec2 comics = ${local(besloten)};
    if (p.y < 26.84 && abs(comics.x) < ${comicPlan.halfWidth} && comics.y > -${comicPlan.depth} && comics.y < .54) return true;
    vec2 pizza = ${local(baracca)};
    if (p.y < 34.78 && abs(pizza.x) < ${baraccaPlan.halfWidth} && pizza.y > -${baraccaPlan.depth} && pizza.y < .49) return true;
    vec2 taps = ${local(domus)};
    if (p.y < 35.85 && abs(taps.x) < ${domusPlan.halfWidth} && taps.y > -${domusPlan.depth} && taps.y < .44) return true;
    // The bookshop includes the covered passage off Schrijnmakersstraat.
    vec2 books = ${local(barboek)};
    if (p.y < 24.01 && books.x > -4.4 && books.x < 9.11 && books.y > -12.22 && books.y < 0.) return true;
    // Dining room and the slatted awning at Hogeschoolplein 5.
    vec2 cafe = ${local(werf)};
    if (p.y < 37.46 && cafe.x > ${cafeCover.left} && cafe.x < ${cafeCover.right}
        && cafe.y > ${cafeCover.back} && cafe.y < ${cafeCover.front}) return true;
    // Pepas has an angled entrance. Leave both pavements wet right up
    // to the sill but keep the tiles and the counter dry behind the bevel.
    if (p.y < 35.72 && p.z > 294.06 && p.z < 298.5 && p.x < -2.1875 && p.x > -8.38
        && p.z < min(297.25 - (p.x + 2.1875) * .74074, 298.5 + (p.x + 3.875) * .2894)) return true;
    // The fold-out canopy slopes 398 mm over 1.201 m of pavement.
    if (uAwningFloor > -99.) {
      vec2 stall = ${local(mediterranee)};
      if (abs(stall.x) < 1.99 && stall.y > .14 && stall.y < 1.36
          && p.y < uAwningFloor + 2.986 - .398 * (stall.y - .159) / 1.201) return true;
    }
    // Use the same roof for falling drops and puddles on the ticket hall floor.
    vec2 hall = ${local(stationArch)};
    if (abs(hall.x) < 11.16 && hall.y < 0. && hall.y > -19.5 && p.y < 45.1) return true;
    // The 25 vaults and glazing between their trusses in perrons.py.
    // Wrap into the nearest bay so rain can still fall onto the curved roof.
    vec2 track = ${local(station)};
    if (abs(track.x) < 100. && track.y > -66.55 && track.y < 5.05) {
      vec2 bay = mod(track + vec2(20.,9.27), vec2(40.,14.32)) / vec2(20.,7.16) - 1.;
      return p.y < ${station.y} + 7.59 + dot(vec2(6.406,1.285), 1. - bay * bay);
    }
    // Include the stone balconies above both ends of the carriageway.
    vec2 gate = ${local(castle)};
    if (abs(gate.x - 7.2) < 3.54 && gate.y > -14.088 && gate.y < 3.371)
      return p.y < ${castle.y} + 5.66;
    // The balcony across the three arches on Brusselsestraat.
    vec2 gallery = ${local(arcade)};
    return abs(gallery.x) < ${arcade.width / 2} && gallery.y > -3.2 && gallery.y < 0. && p.y < 31.74;
  }
`;
