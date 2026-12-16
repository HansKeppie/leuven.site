import { berlinDisplays, berlinPassages, berlinStands } from './brusselsBerlin.ts';
import { hertogenDisplays, hertogenPassages, hertogenStands } from './brusselsHertogen.ts';
import { leiDisplays, leiPassages, leiStands } from './brusselsLei.ts';
import { allBondDisplays, bondPassages, arcadesDisplays, arcadesStands, terminusDisplays, terminusStands, boutiqueDisplays, boutiqueStands, squareDisplays, squareStands, stationDisplays, stationStands, galleryDisplays, galleryStands, galleryTables, crossingDisplays, crossingStands, theatreDisplays, theatreStands } from './bondWest.ts';
import { street } from './shopStreet.ts';
import gate from './diestGate.json' with { type: 'json' };
import vintage from './diestVintage.json' with { type: 'json' };
import piano from './diestPiano.json' with { type: 'json' };
import cinema from './diestCinema.json' with { type: 'json' };
import spar from './diestSpar.json' with { type: 'json' };
import coffee from './diestCoffee.json' with { type: 'json' };
import salon from './diestSalon.json' with { type: 'json' };
import corner from './diestCorner.json' with { type: 'json' };
import gables from './diestGables.json' with { type: 'json' };
import sports from './diestSports.json' with { type: 'json' };
import terrace from './diestTerrace.json' with { type: 'json' };
import arcade from './diestArcade.json' with { type: 'json' };
import east from './diestEast.json' with { type: 'json' };
import fashion from './diestFashion.json' with { type: 'json' };
import junction from './diestJunction.json' with { type: 'json' };
import survey from './diestWest.json' with { type: 'json' };
import type { Site } from './livingCity.ts';
import type { Fixture } from './game.ts';

const west = street(survey);
export const diestSpot = west.point;
export const diestCentre = diestSpot(survey.centre);
export const diestWidth = survey.joints.at(-1)![0] - survey.joints[0][0];

// Each frontage reserves its own piece of the curved building line. Even
// the unsigned door and the unit for sale have their own fitted frames.
export const diestDisplays = survey.fronts.map(([name, trade], i) => {
  const [a, b] = survey.joints[i],
    [u, d] = survey.joints[i + 1];
  return west.display(name, trade, a, b, u, d);
});

const crossing = street(junction);
export const junctionSpot = crossing.point;
export const junctionCentre = junctionSpot(junction.centre);
function spans(fronts: typeof junction.fronts, line = crossing) {
  return fronts.map(([name, trade, a, b, u, d]) =>
    line.display(name, trade, Number(a), Number(b), Number(u), Number(d)),
  );
}
export const junctionDisplays = spans(junction.fronts);
export const fashionCentre = junctionSpot(fashion.centre);
export const fashionDisplays = spans(fashion.fronts);
export const eastCentre = junctionSpot(east.centre);
export const eastDisplays = spans(east.fronts);
// The corner at Vital Decosterstraat is fitted to the map axes.
// Split the long side at the change of grade and roofline.
const arcadeStreet = street(arcade);
export const arcadeCentre = arcadeStreet.point(arcade.centre);
export const arcadeDisplays = spans(arcade.fronts, arcadeStreet);
export const kamina = arcadeDisplays[4];
function shopFrame(site: typeof kamina) {
  const c = Math.cos(site.yaw), s = Math.sin(site.yaw);
  return (x: number, z: number) => {
    const dx = x - site.x, dz = z - site.z;
    return { u: dx * c - dz * s, v: dx * s + dz * c };
  };
}
export const kaminaLocal = shopFrame(kamina);
// The Panos room supplies the bakery frontage and passable threshold.
// Only its pavement flags and chairs use the same frame as the surrounding shops.
const terraceStreet = street(terrace);
export const terraceCentre = terraceStreet.point(terrace.centre);
export const terraceDisplays = spans(terrace.fronts, terraceStreet);
const terraceSites = [...terraceDisplays, ...spans([terrace.bakery], terraceStreet)];
const sportsStreet = street(sports);
export const sportsCentre = sportsStreet.point(sports.centre);
export const sportsDisplays = spans(sports.fronts, sportsStreet);
const gableStreet = street(gables);
export const gableCentre = gableStreet.point(gables.centre);
export const gableDisplays = spans(gables.fronts, gableStreet);
export const vanschoenwinkel = gableDisplays[8];
export const vanschoenwinkelLocal = shopFrame(vanschoenwinkel);
const cornerStreet = street(corner);
export const cornerCentre = cornerStreet.point(corner.centre);
export const cornerDisplays = spans(corner.fronts, cornerStreet);
export const cks = cornerDisplays[15];
export const cksLocal = shopFrame(cks);
const salonStreet = street(salon);
export const salonCentre = salonStreet.point(salon.centre);
export const salonDisplays = spans(salon.fronts, salonStreet);
// Each angled shop door replaces a projecting corner of the simplified tile.
// Share the same cut with the walking grid and the building material.
export const salonCorners = [7, 14, 18].map((i) => {
  const door = salonDisplays[i];
  return { door, local: shopFrame(door) };
});
export const stair151 = salonDisplays[16];
export const stair151Local = shopFrame(stair151);
const coffeeStreet = street(coffee);
export const coffeeCentre = coffeeStreet.point(coffee.centre);
export const coffeeDisplays = spans(coffee.fronts, coffeeStreet);
const sparStreet = street(spar);
export const sparCentre = sparStreet.point(spar.centre);
export const sparDisplays = spans(spar.fronts, sparStreet);
const cinemaStreet = street(cinema);
export const cinemaCentre = cinemaStreet.point(cinema.centre);
export const cinemaDisplays = spans(cinema.fronts, cinemaStreet);
export const blauwput = cinemaDisplays[8], kinepolis = cinemaDisplays[11];
export const blauwputLocal = shopFrame(blauwput), kinepolisLocal = shopFrame(kinepolis);
const pianoStreet = street(piano);
export const pianoCentre = pianoStreet.point(piano.centre);
export const pianoDisplays = spans(piano.fronts, pianoStreet);
export const alexandre = pianoDisplays[12];
const davidtsWindow = pianoDisplays[2], davidtsDoor = pianoDisplays[3];
const nina = pianoDisplays[6], mkt = pianoDisplays[7], joens = pianoDisplays[13], shopGo = pianoDisplays[14];
export const pianoPavements = [davidtsWindow, davidtsDoor, nina, mkt, joens, shopGo].map((site) => ({
  site, local: shopFrame(site),
}));
export const alexandreLocal = shopFrame(alexandre);
const vintageStreet = street(vintage);
export const vintageCentre = vintageStreet.point(vintage.centre);
export const vintageDisplays = spans(vintage.fronts, vintageStreet);
const gateStreet = street(gate);
export const gateCentre = gateStreet.point(gate.centre);
export const gateDisplays = spans(gate.fronts, gateStreet);
export const gatePavements = [gateDisplays[1], gateDisplays[5]].map((site) => ({
  site, local: shopFrame(site),
}));
export const allDiestDisplays = [...diestDisplays, ...junctionDisplays, ...fashionDisplays, ...eastDisplays, ...arcadeDisplays, ...terraceDisplays, ...sportsDisplays, ...gableDisplays, ...cornerDisplays, ...salonDisplays, ...coffeeDisplays, ...sparDisplays, ...cinemaDisplays, ...pianoDisplays, ...vintageDisplays, ...gateDisplays];

// The tile placed the tree in the centre of MANO’s doorway. In the
// station-side view it stands out by the first flag and the passage.
export const manoTree = { x: 283.4375, z: -56 };

// The survey places the second trunk directly on HEMA’s approach.
// Move it beside the display at 92 and keep its crown and size.
export const hemaTree = { x: 491.125, z: -103.125 };

// Keep the tree on the edge of the cycle parking, outside the approach to 232.
export const shopGoTree = { x: 877.0625, z: -243.5625 };

export function shiftDiestTrees(data: Int16Array, cx: number, cz: number, terrain: (x: number, z: number) => number) {
  if (cx !== 500 || cz !== -500) return;
  for (let j = 0; j < data.length; j += 4) {
    const target = data[j] === -3506 && data[j + 2] === 7145 ? manoTree
      : data[j] === -97 && data[j + 2] === 6330 ? hemaTree
      : data[j] === 6062 && data[j + 2] === 4098 ? shopGoTree
      : undefined;
    if (!target) continue;
    const { x, z } = target;
    data[j] = (x - cx) * 16;
    data[j + 1] = Math.round(terrain(x, z) * 16);
    data[j + 2] = (z - cz) * 16;
  }
}

// Keep the fitted walls solid at the closed doors and display panes. A
// shorter second line follows the trestle bench outside number 23.
export function diestWestFixtures() {
  const fixtures: Fixture[] = [];
  const passages = [...bondPassages, ...berlinPassages, ...hertogenPassages, ...leiPassages];
  for (const site of [...allDiestDisplays, ...allBondDisplays, ...berlinDisplays, ...hertogenDisplays, ...leiDisplays]) {
    const { name, x, z, yaw, width } = site;
    function line(mid: number, span: number, depth: number, radius: number, top: number) {
      const n = Math.ceil(span / 0.435);
      for (let i = 0; i < n; i++) {
        const u = mid + span * ((i + 0.5) / n - 0.5);
        fixtures.push({
          x: x + u * Math.cos(yaw) + depth * Math.sin(yaw),
          z: z - u * Math.sin(yaw) + depth * Math.cos(yaw),
          radius,
          parts: [{ radius, bottom: 0, top }],
        });
      }
    }
    const passage = passages.find((p) => p.site === site);
    if (passage) {
      // Keep the pavement open up to the back wall of each covered entry.
      const { left, right, depth, height } = passage;
      line((left - width / 2) / 2, left + width / 2, 0.195, 0.31, height);
      line((right + width / 2) / 2, width / 2 - right, 0.195, 0.31, height);
      for (const u of [left, right])
        for (let d = 0; d > -depth; d -= 0.36) line(u, 0.1, d, 0.208, height);
      line((left + right) / 2, right - left, -depth, 0.23, height);
      continue;
    }
    if (site === alexandre) {
      // The former bakery's right-hand bay is a covered access drive.
      line(-1.765, 3.63, 0.237, 0.34, 3.41);
      line(3.399, 0.335, 0.211, 0.23, 3.41);
      for (const u of [0.087, 3.359])
        for (let d = 0; d > -4.18; d -= 0.37) line(u, 0.1, d, 0.204, 3.21);
      line(1.717, 3.34, -4.067, 0.257, 3.21);
      continue;
    }
    if (site === kinepolis) {
      // The pavement runs under the striped canopy, up to the florist and ticket doors.
      line(-11.8, 6.85, 0.135, 0.3, 2.85);
      line(12.71, 5.06, 0.135, 0.3, 4.5);
      line(0.919, 18.554, -3.382, 0.27, 4.5);
      for (const u of [-8.358, 10.196])
        for (let d = -0.3; d > -3.4; d -= 0.4) line(u, 0.1, d, 0.233, 4.5);
      continue;
    }
    if (site === blauwput) {
      // Walk under the lintel at 215. Keep both solid piers and the lane sides.
      line(-1.92, 0.88, 0.21, 0.3, 3.3);
      line(2.057, 0.57, 0.21, 0.3, 3.3);
      for (const u of [-1.52, 1.825])
        for (let d = 0; d > -9.45; d -= 0.39) line(u, 0.1, d, 0.2, 3.35);
      line(0.15, 3.37, -9.18, 0.194, 3.35);
      continue;
    }
    line(0, width, 0.237, 0.34, 3.54);
    if (site === galleryDisplays[9])
      for (const mid of galleryTables) line(mid, 1.48, 1.56, 0.302, 0.92);
    if (name === 'Brasserie Deauville') {
      // Leave both the separate residential door and the middle aisle free.
      for (const depth of junction.aisles) for (const mid of junction.tables) line(mid, 1.58, depth, 0.355, 0.92);
      for (const mid of junction.palms) line(mid, 0.54, 3.55, 0.292, 1.14);
    }
    if (name === 'Taverne Memling') {
      for (const depth of arcade.aisles) for (const mid of arcade.tables) line(mid, 1.49, depth, 0.31, 0.92);
    }
    if (name === 'Marengo') {
      for (const d of terrace.aisles) for (const u of terrace.tables) line(u, 1.53, d, 0.317, 0.93);
      for (const u of [-2.856, 2.854]) for (const d of [0.94, 1.44, 1.94, 2.44]) line(u, 0.24, d, 0.142, 1.38);
    }
    if (name === 'Marengo side') {
      line(0, width - 0.51, 0.624, 0.269, 0.99);
      for (const u of terrace.side) {
        line(u, 0.694, 1.291, 0.319, 0.76);
        line(u, 0.46, 1.888, 0.256, 0.92);
      }
    }
    if (site === berlinDisplays[1]) line(-1.893, 4.256, 0.697, 0.24, 0.55);
    if (site === berlinDisplays[9]) line(0.128, 3.402, 0.702, 0.24, 0.55);
    if (name === 'Kebab side') for (const u of [-1.6, 1.38]) line(u, 1.72, 0.772, 0.302, 0.79);
    if (name === 'Plenty') line(2.653, 1.811, 2.024, 0.312, 0.895);
    if (name === 'LagoMkind') line(-0.769, 2.43, 0.723, 0.224, 0.482);
  }
  function addStands(stands: number[][], displays: typeof eastDisplays) {
    for (const [i, u, d, radius, top] of stands) {
      const { x, z, yaw } = displays[i];
      fixtures.push({
        x: x + u * Math.cos(yaw) + d * Math.sin(yaw),
        z: z - u * Math.sin(yaw) + d * Math.cos(yaw),
        radius,
        parts: [{ radius, bottom: 0, top }],
      });
    }
  }
  addStands(fashion.stands, fashionDisplays);
  addStands(east.stands, eastDisplays);
  addStands(arcade.stands, arcadeDisplays);
  addStands(terrace.stands, terraceSites);
  addStands(sports.stands, sportsDisplays);
  addStands(gables.stands, gableDisplays);
  addStands(corner.stands, cornerDisplays);
  addStands(salon.stands, salonDisplays);
  addStands(coffee.stands, coffeeDisplays);
  addStands(spar.stands, sparDisplays);
  addStands(cinema.stands, cinemaDisplays);
  addStands(piano.stands, pianoDisplays);
  addStands(gate.stands, gateDisplays);
  addStands(theatreStands, theatreDisplays);
  addStands(crossingStands, crossingDisplays);
  addStands(arcadesStands, arcadesDisplays);
  addStands(galleryStands, galleryDisplays);
  addStands(stationStands, stationDisplays);
  addStands(squareStands, squareDisplays);
  addStands(boutiqueStands, boutiqueDisplays);
  addStands(berlinStands, berlinDisplays);
  addStands(hertogenStands, hertogenDisplays);
  addStands(leiStands, leiDisplays);
  addStands(terminusStands, terminusDisplays);
  // Four chairs around each coffee table. Leave the corner entrance unobstructed.
  const { chairOffset: offset } = sports;
  for (const [i, u, d] of sports.stands) {
    if (sportsDisplays[i].name !== 'IzyCoffee') continue;
    addStands([[i, u - offset, d, 0.286, 0.88], [i, u + offset, d, 0.286, 0.88],
      [i, u, d - offset, 0.286, 0.88], [i, u, d + offset, 0.286, 0.88]], sportsDisplays);
  }
  for (const tree of [manoTree, hemaTree, shopGoTree])
    fixtures.push({ ...tree, radius: 0.194, parts: [{ radius: 0.194, bottom: 0, top: 2.6 }] });
  return fixtures;
}

// Keep the menu between the café tables and palm. Park the bicycle
// alongside the first display, clear of the separate stair door at 43.
export function diestFurniture(site: Site): Site {
  const [kind, a, b, , seed] = site;
  function beside({ x, z, yaw }: typeof kamina, u: number, d: number): Site {
    return [kind, x + u * Math.cos(yaw) + d * Math.sin(yaw), z - u * Math.sin(yaw) + d * Math.cos(yaw), yaw, seed];
  }
  if (kind === 'bike') {
    // Align the bikes with the windows and keep a walking strip behind them.
    if (a === 916.47 && b === -270.16) return beside(gateDisplays[1], 1.285, 2.36);
    if (a === 923.55 && b === -274.67) return beside(gateDisplays[2], -4.25, 2.36);
    if (a === 209.46 && b === -35.11) return beside(eastDisplays[0], -1.962, 1.852);
  }
  if (kind === 'menu' && a === 162.34 && b === -11.81) return beside(junctionDisplays[0], -4.88, 3.396);
  return site;
}
