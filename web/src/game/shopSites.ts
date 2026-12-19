import { spoed, spoedPlan } from '../../../shared/spoed.ts';
import { kater, katerPlan } from '../../../shared/kater.ts';
import { via, viaPlan } from '../../../shared/via.ts';
import { stan, stanPlan, stanGlazing } from '../../../shared/stan.ts';
import { madmum, coffeePlan } from '../../../shared/madmum.ts';
import { berlinDisplays } from '../../../shared/brusselsBerlin.ts';
import { hertogenDisplays } from '../../../shared/brusselsHertogen.ts';
import { leiDisplays } from '../../../shared/brusselsLei.ts';
import { Neighbourhood } from '../../../shared/livingCity.ts';
import { groeve, vleugelsHerent } from '../../../shared/fittedFronts.ts';
import { abdijmolen, allure, allureWall, alma, antonius, argenta, argentaFace, artBarber, auFlan, barboek, barFit, belBo, belleVue, biotoop, blokkenNext, boule, bouleBevel, bouleSide, bouleWall, brouwers, brusselsWest, celis, clubMet, clubMetSide, colpaert, craquele, crelanDD, davidts, deBlick, deBlickSide, deBrug, deBrugWall, delendeker, delvaux, delvauxCut, delvauxSide, demoSpel, deRaaf, designDistrict, dewit, dewitChamfer, dewitSide, docsBar, duigem, ecoWash, estilo, excelsior, fietsenBram, flyBikes, fomar, footloose, fremozia, frietverslinder, frisador, frontPoint, gielis, giraffe, gloria, go4, go4Wall, grensstraat, groenveld, groenveldCorner, groenveldSide, grotteke, guzzi, hairConcept, halveShelter, herbrand, hermans, hermansDoor, hermansSide, ilDaino, joker, kastaar, kempeneers, kreatos, kwadraat, lagratcia, lama, lamaParijs, lekkerbekske, louis, lucien, maakleerplek, maHua, mamaye, mamayeGable, martens, moeys, motoutlet, multipharma, naturel, nectar, nieuwRoute, nieuwstraat, nijvelseCorner, nobelberg, nouga, nuu, oliveera, openBakker, parkpoort, paswerkerij, pharmacare, postKruidvat, postSide, printingShop, pureHair, pypenFarm, rawette, rawetteSide, rebost, reynaert, reynaertEntry, reynaertHouse, reynaertSide, robberechts, rosetta, rudi, ruimtevaart, sizoo, smederij, sunWash, superClean, tajMahal, tajPassage, tenHalve, terEycken, tMore, tokio, torfs, trente, vanDeMoer, vertier, vleugels, washoek, waypoint, weldadigheid, xocolata } from '../../../shared/fittedFronts.ts';
import { canalAngle, quay, warehousePoint, warehouseYaw } from '../../../shared/vaartkom.ts';
import { gameAsset } from './assets.ts';
import { allDiestDisplays } from '../../../shared/diestWest.ts';
import { allBondDisplays } from '../../../shared/bondWest.ts';
import { terminusWindow, boutiqueWindow, squareWindow, stationWindow, galleryWindow, arcadesWindow, bondWindow, crossingWindow, theatreWindow } from './bondWest.ts';
import { diestReplaced } from './diestWest.ts';
import { bandagisterie, brusselsesteenwegSites, fakbar, orientHerent, pharmanema } from '../../../shared/fittedFronts.ts';
import { marketFronts } from '../../../shared/vismarkt.ts';
import { acco, craenendonck, diestsevestSites, filosofia, mediterranee, galerieLouisPierre, iceMonki, kaminsky, layensSites, loempia, louisPierreSide, medina, meiers, standonckSites, tweebronnen } from '../../../shared/fittedFronts.ts';

// Name, street, trade, centre of the wall, yaw towards the pavement, span.
export type Shop = [string, string, string, number, number, number, number];
// Reserve the actual window spans for the fitted displays in Haven.glb.
// The old Florida and Nagelmackers pins lie on adjoining properties.
const quayWindows = new Map<string, [number, number, number]>([
  ['HOP Gastrobar', [-84.55, -18.132, 11.99]],
  ['Uniglobe Axon Travel', [-18.335, -16.451, 12.73]],
  ['Noordoever', [20.356, -16.43, 13.43]],
  ['UNIZO', [67.142, -16.033, 11.345]],
  ['Madmum', [137.45, -15.556, 13.08]],
  ['Florida Food Bar', [188.903, -16.17, 13.854]],
]);

function fitQuayWindow(shop: Shop) {
  if (shop[0] === 'Nagelmackers') {
    shop[0] = 'UNIZO';
    shop[2] = 'office';
  }
  if (shop[0] === 'Entrepot') {
    const { x, z } = warehousePoint(0.895, 0.53);
    shop.splice(3, 4, x, z, warehouseYaw, 17.48);
  }
  const fit = quayWindows.get(shop[0]);
  if (fit) {
    const [u, d, width] = fit;
    const { x, z } = quay(u, d);
    shop.splice(3, 4, x, z, -canalAngle, width);
  }
}
export async function shopSites(signal: AbortSignal) {
  let shops: Shop[] = [];
  try {
    const response = await fetch(gameAsset('windows.json'), { signal });
    if (!response.ok) throw Error('Missing shop locations');
    shops = await response.json();
  } catch (e) {
    if (!signal.aborted) console.warn('Shop windows unavailable', e);
  }
  // One restaurant spans the block. The independent placement samples the
  // lower Muntstraat pavement and keeps procedural doors out of the passage.
  const taj = shops.find(([, , , x, z]) => x === tajMahal.x && z === tajMahal.z);
  if (taj) {
    const { x, z, yaw, right, left } = tajPassage;
    shops.push([taj[0], 'Muntstraat', taj[2], x, z, yaw, right - left]);
  }
  const index = new Neighbourhood<Shop>();
  index.add(spoed.x, spoed.z, ['Spoed UZ Leuven', 'Herestraat', 'hospital', spoed.x, spoed.z, spoed.yaw, 2 * spoedPlan.halfWidth]);
  index.add(kater.x, kater.z, ['De Blauwe Kater', 'Mechelsestraat', 'cafe', kater.x, kater.z, kater.yaw, 2 * katerPlan.halfWidth]);
  index.add(via.x, via.z, ['ViaVia', 'Naamsesteenweg', 'cafe', via.x, via.z, via.yaw, 2 * viaPlan.halfWidth]);
  // Split long, angled walls so every point stays inside the 7 m
  // neighbourhood lookup, including the ends of the building.
  function reserveWall(shop: Shop, site: Parameters<typeof frontPoint>[0], edge: number[][]) {
    for (let j = 1; j < edge.length; j++) {
      const [a, b] = edge[j - 1], [c, d] = edge[j];
      const yaw = site.yaw + Math.atan2(b - d, c - a);
      const length = Math.hypot(c - a, d - b), n = Math.ceil(length / 8);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const { x, z } = frontPoint(site, a + t * (c - a), b + t * (d - b));
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, length / n]);
      }
    }
  }
  // Reserve every fitted span, including the unmarked units, corner
  // displays and side streets outside the original shop survey.
  // The simplified tile still supplies the old diagonal wall anchors.
  // Reserve them too so the mailbox and number plate miss the new windows.
  for (const [x, z, yaw, width] of [
    [816.01, -242.9, -1.154, 9.91],
    [827.32, -238.07, 0.415, 16.59],
    [879.64, -241.27, -2.663, 7.32],
  ]) index.add(x, z, ['Diestsestraat', 'Diestsestraat', 'retail', x, z, yaw, width]);
  shops = shops.filter((shop) => !diestReplaced(shop) && !bondWindow(shop) && !theatreWindow(shop) && !crossingWindow(shop) && !arcadesWindow(shop) && !galleryWindow(shop) && !stationWindow(shop) && !squareWindow(shop) && !boutiqueWindow(shop) && !terminusWindow(shop));
  const brusselsDisplays = [...berlinDisplays, ...hertogenDisplays, ...leiDisplays];
  shops = shops.filter(([, street, , x, z]) =>
    street !== 'Brusselsestraat' || !brusselsDisplays.some(site => Math.hypot(site.x - x, site.z - z) < 1.28),
  );
  for (const { name, trade, x, z, yaw, width } of brusselsDisplays) {
    // Split the long terrace wall for the seven-metre neighbourhood lookup.
    for (const u of width > 13 ? [-width / 4, width / 4] : [0]) {
      const a = x + u * Math.cos(yaw), b = z - u * Math.sin(yaw);
      index.add(a, b, [name, 'Brusselsestraat', trade, a, b, yaw, u ? width / 2 : width]);
    }
  }
  for (const { name, trade, x, z, yaw, width } of allBondDisplays)
    index.add(x, z, [name, 'Bondgenotenlaan', trade, x, z, yaw, width]);
  for (const { name, trade, x, z, yaw, width } of allDiestDisplays)
    index.add(x, z, [name, 'Diestsestraat', trade, x, z, yaw, width]);
  for (const shop of shops) {
    if (shop[0] === 'Motoutlet' && shop[1] === 'Neringenweg') {
      // The survey pin is on the car showroom at 3102. The shop at
      // 3106 shares its long straight wall with Boels across the lane.
      const { x, z, yaw, right, left, boels, selekt } = motoutlet;
      shop.splice(3, 4, x, z, yaw, right - left);
      // Split long fronts for the 7 m neighbourhood lookup.
      for (const [site, u, d, width, angle] of [
        [motoutlet, (boels + left) / 2, 0, left - boels, 0],
        [motoutlet, left / 2, 0, -left, 0], [motoutlet, right / 2, 0, right, 0],
        [motoutlet, right, -5, 10, Math.PI / 2], [motoutlet, 7.443, -15.75, 11.5, Math.PI / 2],
        [selekt, -6.418, 0, 8.16, 0], [selekt, 1.742, 0, 8.16, 0],
        [selekt, -13.842, -4.731, 11.61, -0.956], [selekt, 8.426, -1.856, 6.41, 0.621],
      ] as const) {
        const centre = frontPoint(site, u, d);
        index.add(centre.x, centre.z, [shop[0], shop[1], shop[2], centre.x, centre.z, site.yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === acco.x && shop[4] === acco.z) {
      reserveWall(shop, acco, [[acco.left, 0], [acco.right, 0]]);
      continue;
    }
    if (shop[3] === kaminsky.x && shop[4] === kaminsky.z) {
      reserveWall(shop, kaminsky, [[0.79, -14.263], [-12.634, -2.152], [kaminsky.left, 0.038], [kaminsky.right, 0]]);
      continue;
    }
    if (shop[3] === mediterranee.pin[0] && shop[4] === mediterranee.pin[1]) {
      const { x, z, yaw, right, left } = mediterranee;
      shop.splice(3, 4, x, z, yaw, right - left);
      reserveWall(shop, mediterranee, [[left, 0], [right, 0]]);
      continue;
    }
    if (shop[3] === filosofia.pin[0] && shop[4] === filosofia.pin[1]) {
      const { x, z, yaw, right, left } = filosofia;
      shop.splice(3, 4, x, z, yaw, right - left);
      reserveWall(shop, filosofia, [[left, 0], [right, 0]]);
      continue;
    }
    if (shop[3] === loempia.pin[0] && shop[4] === loempia.pin[1]) {
      const { x, z, yaw, right, left } = loempia;
      shop.splice(3, 4, x, z, yaw, right - left);
      reserveWall(shop, loempia, loempia.edge);
      continue;
    }
    if (shop[3] === medina.x && shop[4] === medina.z) {
      // The survey point sits on the neighbouring frosted panes. The
      // fitted model also replaces the automatic door behind number 31A.
      const { left, right, depth, window, jamb } = medina;
      shop[6] = jamb - window;
      reserveWall(shop, medina, [[left - 0.084, -depth], [left, 0], [right, 0]]);
      continue;
    }
    if (shop[1] === "'s Meiersstraat" && (shop[0] === 'Ongefilterd' || shop[0] === 'Masalatop')) {
      const { left, join, right } = meiers;
      const [a, b] = shop[0] === 'Ongefilterd' ? [left, join] : [join, right];
      shop[6] = b - a;
      reserveWall(shop, meiers, [[a, 0], [b, 0]]);
      continue;
    }
    if (shop[1] === 'Craenendonck' && (shop[0] === 'Färm' || shop[0] === 'Euronight')) {
      // Keep both search pins, but reserve the full span of each sign.
      // Färm continues across the adjoining pale house up to number 9.
      const { left, join, right, yaw } = craenendonck;
      const [a, b] = shop[0] === 'Färm' ? [join, right] : [left, join];
      const { x, z } = frontPoint(craenendonck, (a + b) / 2, 0);
      shop[6] = b - a;
      index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, b - a]);
      continue;
    }
    // The Vismarkt model supplies the pop-up studio shown in September 2024.
    if (shop[1] === 'Vismarkt') {
      if (shop[0] === 'Queens') {
        shop[0] = 'Atelier der levende kunsten';
        shop[2] = 'art';
      }
      const wall = marketFronts.get(shop[0]);
      if (wall) shop.splice(3, 4, wall.x, wall.z, wall.yaw, wall.width);
    }
    const west = brusselsWest.find((site) => shop[3] === site.x && shop[4] === site.z);
    if (west) {
      // The window pin can sit on the overhang or well off centre.
      // Reserve the real panes, both passages and the old tiled wall.
      shop[6] = west.right - west.left;
      const spans = [...west.walls];
      if (west.file === 'Maes') spans.push([-11.59, 0, 0, 0], [0, 0, 4.65, 0]);
      if (west.file === 'InterBikes') spans.push([-15.54, 0.59, -11.41, 0.53]);
      for (const [u, d, a, b] of spans) {
        const { x, z } = frontPoint(west, (u + a) / 2, (d + b) / 2);
        const yaw = west.yaw + Math.atan2(d - b, a - u);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, Math.hypot(u - a, d - b)]);
      }
      continue;
    }
    if (shop[1] === 'Martelarenplaats' && (shop[0] === 'Nuu.' || shop[0] === 'De Frietverslinder')) {
      const cafe = shop[0] === 'Nuu.';
      const { x, z, yaw, width } = frietverslinder;
      if (cafe) shop[6] = nuu.right - nuu.left;
      else shop.splice(3, 4, x, z, yaw, width);
      // Suppress procedural details on the tile as well as both
      // recesses, the chip shop and the original pin on number 5.
      const edge = cafe ? nuu.edge : frietverslinder.edge;
      const spans = cafe ? [[-7.29, 0.03, 4.46, 0]] : [[4.46, 0, 9.52, -1.27], [9.53, -1.33, 13.47, -2.32]];
      for (let i = 1; i < edge.length; i++) spans.push([...edge[i - 1], ...edge[i]]);
      for (const [u, d, a, b] of spans) {
        const p = frontPoint(nuu, (u + a) / 2, (d + b) / 2);
        const angle = nuu.yaw + Math.atan2(d - b, a - u);
        index.add(p.x, p.z, [shop[0], shop[1], shop[2], p.x, p.z, angle, Math.hypot(u - a, d - b)]);
      }
      continue;
    }
    if (shop[3] === crelanDD.x && shop[4] === crelanDD.z) {
      const { yaw, left, right, wall } = crelanDD;
      shop[5] = yaw;
      shop[6] = right - left;
      for (let i = 1; i < wall.length; i++) {
        const [u, d] = wall[i - 1], [a, b] = wall[i];
        const { x, z } = frontPoint(crelanDD, (u + a) / 2, (d + b) / 2);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + Math.atan2(d - b, a - u), Math.hypot(u - a, d - b)]);
      }
      continue;
    }
    const row = [terEycken, maHua, joker, pureHair, printingShop].find(site => shop[3] === site.x && shop[4] === site.z);
    if (row) {
      // Keep stock overlays off each surveyed wall, including the
      // Hôtel d’Eynatten frontage and Cera’s return along Boekhandelstraat.
      const origin = row === printingShop ? printingShop : row === joker || row === pureHair ? joker : terEycken;
      const { edge, left, right } = row;
      shop[6] = right - left;
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [a, b] = edge[i];
        const { x, z } = frontPoint(origin, (u + a) / 2, (d + b) / 2);
        const yaw = origin.yaw + Math.atan2(d - b, a - u);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, Math.hypot(u - a, d - b)]);
      }
      continue;
    }
    const hubertus = [demoSpel, auFlan].find(site => shop[3] === site.x && shop[4] === site.z);
    if (hubertus) {
      // The frontage includes both doors at 3 and the old wall across
      // the corner at 11. Keep the adjoining three houses clear too.
      const { edge, left, right } = hubertus;
      shop[6] = right - left;
      const spans = hubertus === auFlan ? [[27.49, -0.02, 29.38, -0.04]] : [];
      for (let i = 1; i < edge.length; i++) spans.push([...edge[i - 1], ...edge[i]]);
      for (const [u, d, a, b] of spans) {
        const { x, z } = frontPoint(demoSpel, (u + a) / 2, (d + b) / 2);
        const yaw = demoSpel.yaw + Math.atan2(d - b, a - u);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, Math.hypot(u - a, d - b)]);
      }
      continue;
    }
    const rijweg = [fremozia, barFit].find((site) => shop[3] === site.x && shop[4] === site.z);
    if (rijweg) {
      // Three bays for the flooring showroom, two for the health
      // centre. Also reserve the old wall across the recessed entries.
      const { edge, left, right } = rijweg;
      shop[6] = right - left;
      const spans = rijweg === fremozia ? [[left, 0, -2.23, 0]] : [[12.77, 0, right, 0]];
      for (let i = 1; i < edge.length; i++) spans.push([...edge[i - 1], ...edge[i]]);
      for (const [u, d, a, b] of spans) {
        const { x, z } = frontPoint(fremozia, (u + a) / 2, (d + b) / 2);
        const yaw = fremozia.yaw + Math.atan2(d - b, a - u);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, Math.hypot(u - a, d - b)]);
      }
      continue;
    }
    const raven = [tokio, deRaaf].find((site) => shop[3] === site.x && shop[4] === site.z);
    if (raven) {
      // The old straight wall and both sides of each recess must
      // stay free of automatic doors, mailboxes and cables.
      const { edge, left, right } = raven;
      shop[6] = right - left;
      const spans = raven === tokio ? [[left, 0, right, 0], [8.23, 0, 10.95, 0]] : [[left, 0, right, 0]];
      for (let i = 1; i < edge.length; i++) spans.push([...edge[i - 1], ...edge[i]]);
      for (const [u, d, a, b] of spans) {
        const { x, z } = frontPoint(raven, (u + a) / 2, (d + b) / 2);
        const yaw = raven.yaw + Math.atan2(d - b, a - u);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, Math.hypot(u - a, d - b)]);
      }
      continue;
    }
    if (shop[1] === 'Ridderstraat' && (shop[0] === 'Bel&Bo' || shop[0] === 'Schoenen Torfs')) {
      // The display in the survey faces the back of Torfs. Reserve
      // the new frontage and all returns in the 7 m window lookup.
      const site = shop[0] === 'Bel&Bo' ? belBo : torfs;
      const { x, z, yaw, edge } = site;
      shop.splice(3, 4, x, z, yaw, site === belBo ? 26.311 : 42.813);
      for (let j = 0; j < edge.length; j++) {
        const [u, d] = edge[j], [a, b] = edge[(j + 1) % edge.length];
        const span = Math.hypot(a - u, b - d);
        const count = Math.ceil(span / 10);
        for (let k = 0; k < count; k++) {
          const t = (k + 0.5) / count;
          const p = frontPoint(site, u + (a - u) * t, d + (b - d) * t);
          index.add(p.x, p.z, [shop[0], shop[1], shop[2], p.x, p.z, yaw + Math.atan2(d - b, a - u), span / count]);
        }
      }
      continue;
    }
    if (shop[3] === frisador.x && shop[4] === frisador.z) {
      // The detached gables at 28 and 26 share the approach from
      // Kerkstraat. Both already have their own doors and windows.
      shop[6] = Math.hypot(frisador.right - frisador.left, 0.26);
      for (const edge of [frisador.edge, frisador.next]) {
        for (let i = 1; i < edge.length; i++) {
          const [u, d] = edge[i - 1], [a, b] = edge[i];
          const { x, z } = frontPoint(frisador, (u + a) / 2, (d + b) / 2);
          const yaw = frisador.yaw + Math.atan2(d - b, a - u);
          index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, Math.hypot(u - a, d - b)]);
        }
      }
      continue;
    }
    if (shop[3] === xocolata.x && shop[4] === xocolata.z) {
      // Only the rebuilt parlour gets a marker. Its own modelling also
      // covers both gables and the old counter under the grey house.
      shop[6] = xocolata.right - xocolata.left;
      const { edge } = xocolata;
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [a, b] = edge[i];
        const { x, z } = frontPoint(xocolata, (u + a) / 2, (d + b) / 2);
        const yaw = xocolata.yaw + Math.atan2(d - b, a - u);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, Math.hypot(u - a, d - b)]);
      }
      continue;
    }
    if (shop[3] === docsBar.x && shop[4] === docsBar.z) {
      // Retain one bar marker. Suppress automatic wall details along
      // both the old frontage and the two real angles of the entrance.
      shop[6] = docsBar.right - docsBar.left;
      const { edge } = docsBar;
      for (let j = 1; j < edge.length; j++) {
        const [u, d] = edge[j - 1], [a, b] = edge[j];
        const { x, z } = frontPoint(docsBar, (u + a) / 2, (d + b) / 2);
        const yaw = docsBar.yaw + Math.atan2(d - b, a - u);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, Math.hypot(u - a, d - b)]);
      }
    }
    if (shop[3] === brouwers.x && shop[4] === brouwers.z) {
      // Body Centrum moved in 2020. Keep one loading point but no
      // active business or procedural doors on the two townhouses.
      const { left, join, right, yaw } = brouwers;
      shop[0] = shop[1];
      shop[2] = 'residential';
      shop[6] = join - left;
      for (const [a, b] of [[-16.647, left], [left, -6.11], [-6.11, join], [join, 7.991], [7.991, right]]) {
        const { x, z } = frontPoint(brouwers, (a + b) / 2, 0);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, b - a]);
      }
      continue;
    }
    if (shop[3] === bandagisterie.x && shop[4] === bandagisterie.z) {
      // Include both outer posters in the shop width. The one
      // replacement model also covers the two gables and rear wall.
      const { left, right, posters, depth } = bandagisterie;
      shop[6] = posters[1] - posters[0] + 2.012;
      reserveWall(shop, bandagisterie, [[left, -depth], [left, 0], [right, 0], [right, -depth], [left, -depth]]);
      continue;
    }
    if (shop[3] === pharmanema.x && shop[4] === pharmanema.z) {
      // The old pin anchors the entire house. Include its two side
      // walls to suppress the generated doors beside the balconies.
      const { left, right, shopEnd, depth } = pharmanema;
      shop[6] = shopEnd - left;
      reserveWall(shop, pharmanema, [[left, -depth], [left, 0], [right, 0], [right, -depth], [left, -depth]]);
      continue;
    }
    if (shop[3] === fakbar.x && shop[4] === fakbar.z) {
      // Both sides of the banner spell the name with a K.
      shop[0] = 'Fakbar Letteren';
      shop[6] = fakbar.right - fakbar.left;
      reserveWall(shop, fakbar, [[fakbar.left, 0], [fakbar.right, 0]]);
      continue;
    }
    const winksele = brusselsesteenwegSites.find(({ x, z }) => shop[3] === x && shop[4] === z);
    if (winksele) {
      // The 2026 snapshot misclassified Orient as a plumbing shop.
      // Suppress generated doors at the old pin and the recessed wall.
      if (winksele === orientHerent) shop[2] = 'restaurant';
      else shop[0] = 'Close to your body by mes amis';
      const { start, end, left, right, edge } = winksele;
      shop[6] = end - start;
      reserveWall(shop, winksele, edge);
      reserveWall(shop, winksele, [[left, 0], [right, 0]]);
      continue;
    }
    if (shop[3] === duigem.x && shop[4] === duigem.z) {
      // The old pin still loads the whole farm. Reserve both the surveyed
      // outline and the original tile doors on the narrower workshop.
      shop[6] = Math.hypot(14.4, 0.54);
      for (const edge of [
        duigem.edge,
        [[-40.55, 3.21], [-11.08, 3.93], [-11.01, 0], [4.45, 0.03], [5.16, -8.49], [-14.23, -8.97], [-14, -16.63]],
        [[-16.45, -18.45], [3.91, -18.35], [3.98, -40.25]],
      ]) reserveWall(shop, duigem, edge);
      continue;
    }
    if (shop[3] === oliveera.x && shop[4] === oliveera.z) {
      // Cover both the generated wall and the measured row behind it.
      // Keep the survey point as the single anchor for the four fronts.
      const { left, right, yaw } = oliveera;
      shop[6] = right - left;
      for (const [u, d, width, angle] of [
        ...[[-10.85, left], [left, right], [right, 11.02], [11.02, 18.06]].flatMap(([a, b]) =>
          [0, -2.039].map((v) => [(a + b) / 2, v, b - a, 0])),
        [-10.54, -3.892, 7.8, -Math.PI / 2], [-10.54, -11.719, 7.86, -Math.PI / 2],
      ]) {
        const { x, z } = frontPoint(oliveera, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === grensstraat.x && shop[4] === grensstraat.z) {
      // Mountain Lab now directs visitors to Klundert. Keep the original
      // coordinates for loading the two house fronts on Grensstraat.
      shop[0] = shop[1];
      shop[2] = 'residential';
      const { adjoining, left, right, yaw } = grensstraat;
      shop[6] = right - left;
      for (const [u, d, width, angle] of [
        [0, 0, shop[6], 0], [(adjoining + left) / 2, 0, left - adjoining, 0],
        [right, -5.97, 11.99, Math.PI / 2], [adjoining, -3.81, 7.72, -Math.PI / 2],
        [adjoining, -11.54, 7.72, -Math.PI / 2],
      ]) {
        const { x, z } = frontPoint(grensstraat, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === davidts.x && shop[4] === davidts.z) {
      // Keep the historical survey point for loading. Both halves
      // of the house have ordinary windows and a common terrace.
      shop[0] = shop[1];
      shop[2] = 'residential';
      shop[6] = davidts.right - davidts.left;
      for (const [u, d, width, yaw] of [
        [-8.54, 0, 8.4, 0], [-0.09, 0, shop[6], 0], [-4.3, 2, 9.1, 0],
        [-12.74, -3.48, 6.96, -Math.PI / 2], [-12.74, -10.41, 6.93, -Math.PI / 2],
        [4.16, -3.48, 6.96, Math.PI / 2], [4.16, -10.42, 7.04, Math.PI / 2],
        [-8.54, -13.84, 8.4, Math.PI], [-0.09, -13.93, shop[6], Math.PI],
      ]) {
        const { x, z } = frontPoint(davidts, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, davidts.yaw + yaw, width]);
      }
      continue;
    }
    if (shop[0] === 'Atelier Lotte Martens' && shop[1] === 'Paternosterstraat') {
      // Move the marker off the party wall. Suppress generated doors
      // on both wings and returns as well as on the three recessed bays.
      const { x, z, yaw, right, left, walls } = martens;
      shop.splice(3, 4, x, z, yaw, right - left);
      for (let i = 1; i < walls.length; i++) {
        const [u, d] = walls[i - 1], [v, w] = walls[i];
        const centre = frontPoint(martens, (u + v) / 2, (d + w) / 2);
        index.add(centre.x, centre.z, [
          shop[0], shop[1], shop[2], centre.x, centre.z, yaw + Math.atan2(d - w, v - u), Math.hypot(u - v, d - w),
        ]);
      }
      continue;
    }
    if (shop[3] === paswerkerij.x && shop[4] === paswerkerij.z) {
      // The business lists Paswerkerij as its registered office.
      // Retain the survey point to load both residential frontages.
      shop[0] = shop[1];
      shop[2] = 'residential';
      shop[6] = paswerkerij.right - paswerkerij.left;
      // Suppress procedural doors at the set-back walls and on
      // the straight walls of the two simplified map tiles.
      for (const edge of [
        ...paswerkerij.edges,
        [[-10.74, 0], [7.6, 0]],
        [[-22.78, 5.43], [-4.4, 5.43]],
        [[-16.3, -12.56], [7.6, -12.56]],
        [[-22.78, 17.98], [-4.4, 17.98]],
      ]) {
        for (let i = 1; i < edge.length; i++) {
          const [u, d] = edge[i - 1], [v, w] = edge[i];
          const length = Math.hypot(u - v, d - w), n = Math.ceil(length / 8);
          const yaw = paswerkerij.yaw + Math.atan2(d - w, v - u);
          for (let j = 0; j < n; j++) {
            const t = (j + 0.5) / n;
            const { x, z } = frontPoint(paswerkerij, u + t * (v - u), d + t * (w - d));
            index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, length / n]);
          }
        }
      }
      continue;
    }
    if (shop[3] === kwadraat.x && shop[4] === kwadraat.z) {
      shop[6] = kwadraat.right - kwadraat.left;
      // Suppress generated windows on both entrances, around the
      // return under the passage and along the first adjoining house.
      for (const [u, d, width, yaw] of [
        [0.32, 0, shop[6], 0], [-4.47, -4.735, 9.47, -Math.PI / 2],
        [-8.627, -9.45, 8.391, 0], [5.176, -5.839, 11.793, Math.PI / 2],
        [8.599, -4.042, 3.54, -Math.PI / 2], [9.476, -2.338, 1.922, 0],
        [10.396, -1.132, 2.501, -Math.PI / 2], [15.114, 0.106, 9.529, 0],
        [19.838, -5.731, 11.785, Math.PI / 2],
      ]) {
        const { x, z } = frontPoint(kwadraat, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, kwadraat.yaw + yaw, width]);
      }
      continue;
    }
    if (shop[1] === 'Schrijnmakersstraat') {
      const site = [barboek, tMore].find(({ x, z }) => x === shop[3] && z === shop[4]);
      if (site) {
        shop[0] = site === barboek ? 'Barbóék' : "T'more enjoy";
        shop[6] = site.right - site.left;
        // The neighbourhood lookup reaches 7 m. Split the longer
        // bookshop face, leaving its old survey key for the loader.
        for (const t of [0.25, 0.75]) {
          const { x, z } = frontPoint(site, site.left + t * shop[6], 0);
          index.add(x, z, [shop[0], shop[1], shop[2], x, z, site.yaw, shop[6] / 2]);
        }
        // Each adjoining house contributes one window bay where the
        // surveyed party line divides a generated window.
        const bay = site === barboek ? 10.214 : -4.497;
        const q = frontPoint(site, bay, 0);
        index.add(q.x, q.z, [shop[0], shop[1], shop[2], q.x, q.z, site.yaw, 1.81]);
        if (site === tMore) {
          const { x, z } = frontPoint(site, 4.351, -site.depth / 2);
          index.add(x, z, [shop[0], 'Vaartstraat', shop[2], x, z, site.yaw + Math.PI / 2 + 0.033, site.depth]);
        }
        continue;
      }
    }
    if (shop[3] === guzzi.x && shop[4] === guzzi.z) shop[6] = guzzi.right - guzzi.left;
    if (shop[3] === rudi.x && shop[4] === rudi.z) shop[6] = rudi.right - rudi.left;
    if (shop[3] === nouga.x && shop[4] === nouga.z) {
      // The garage and living room share a wall with the salon.
      const { edges } = nouga;
      shop[6] = 2.437;
      for (let i = 1; i < edges.length; i++) {
        const [u, d] = edges[i - 1], [a, b] = edges[i];
        const { x, z } = frontPoint(nouga, (u + a) / 2, (d + b) / 2);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, nouga.yaw + Math.atan2(d - b, a - u), Math.hypot(a - u, b - d)]);
      }
      continue;
    }
    if (shop[3] === lekkerbekske.x && shop[4] === lekkerbekske.z) {
      // The old pin faces the lane behind the house. Cover the two
      // wings and the seam where the tile joins them at the tower.
      const { edge } = lekkerbekske;
      shop[6] = 7.563;
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [a, b] = edge[i];
        const span = Math.hypot(a - u, b - d), n = Math.ceil(span / 9);
        const yaw = lekkerbekske.yaw + Math.atan2(d - b, a - u);
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) / n;
          const { x, z } = frontPoint(lekkerbekske, u + t * (a - u), d + t * (b - d));
          index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, span / n]);
        }
      }
      continue;
    }
    if (shop[3] === footloose.x && shop[4] === footloose.z) {
      // The former pub has a painted gate and blind arches. Reserve
      // both halves of the long wall for the seven-metre lookup.
      shop[6] = Math.hypot(footloose.right - footloose.left, 0.403);
      for (const u of [-4.517, 3.494]) {
        const { x, z } = frontPoint(footloose, u, -0.188 - u * 0.02515);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, footloose.yaw + footloose.turn, shop[6] / 2]);
      }
      continue;
    }
    if (shop[3] === kreatos.x && shop[4] === kreatos.z) {
      // Remove the old square shop and number plates, including the
      // return on IJzerenwegstraat and the short wall beside the door.
      shop[6] = kreatos.right - kreatos.left;
      for (const [u, d, angle, width] of [
        [-3.388, 0, 0, 6.84], [4.001, 0, 0, 7.92],
        [-6.821, -3.622, -Math.PI / 2, 7.3], [7.928, -1.101, Math.PI / 2, 2.204],
        [-1.927, -0.686, kreatos.turn, 5.414], [4.336, -1.625, kreatos.turn, 7.292],
      ]) {
        const { x, z } = frontPoint(kreatos, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, kreatos.yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === waypoint.x && shop[4] === waypoint.z) {
      // The display continues around the corner and along the far
      // window on Tervuursesteenweg. Keep the entrance free of awnings.
      shop[6] = waypoint.right - waypoint.left;
      for (const [u, d, angle, width] of [
        [0, 0, 0, shop[6]], [7.28, 0.248, 0, 7.24],
        [-3.701, -2.418, -1.555, 4.85], [-4.597, -8.171, -1.55, 6.61],
        [-4.781, -16.932, -1.55, 10.96], [-7.275, -24.165, -1.55, 12.611],
      ]) {
        const { x, z } = frontPoint(waypoint, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, waypoint.yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === ilDaino.x && shop[4] === ilDaino.z) {
      // Both sides of the blade read IL DAINO. The imported label
      // transposes two letters. Leave the other Waversebaan record alone.
      shop[0] = 'Il Daino';
      shop[6] = ilDaino.right - ilDaino.left;
      // The tile has extra doors on the gable and behind the terrace.
      for (const [u, d, angle] of [[0, 0, 0], [0, -11.937, 0], [6.125, -5.933, Math.PI / 2], [-5.983, -5.974, Math.PI / 2]]) {
        const { x, z } = frontPoint(ilDaino, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, ilDaino.yaw + angle, shop[6]]);
      }
      continue;
    }
    if (shop[3] === argenta.x && shop[4] === argenta.z) {
      const { left, right, yaw } = argenta;
      shop[6] = Math.hypot(right - left, argentaFace(right) - argentaFace(left));
      // Drop the tile doors on the three fronts, the returns and the
      // old 33 m wall that ran across the new opening into the court.
      for (const [u, d, length, angle] of [
        [-7.225, -1.2, 5.89, 0], [0.225, 0, 9.16, 0], [11.154, 0.136, 3.861, 0],
        [-7.225, -15.135, 5.89, 0], [0.164, -33.4, 9.16, 0], [10.626, -9.02, 3.9, 0],
        [-10.156, -8.13, 13.91, Math.PI / 2], [-4.389, -16.7, 33.41, Math.PI / 2],
        [4.772, -16.7, 33.41, Math.PI / 2], [8.948, -4.356, 9.23, Math.PI / 2],
        [12.827, -4.556, 9.228, Math.PI / 2],
      ]) {
        const count = Math.ceil(length / 9.5);
        for (let i = 0; i < count; i++) {
          const offset = length * ((i + 0.5) / count - 0.5);
          const { x, z } = frontPoint(argenta, u + Math.cos(angle) * offset, d - Math.sin(angle) * offset);
          index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, length / count]);
        }
      }
      continue;
    }
    if (shop[3] === go4.x && shop[4] === go4.z) {
      // The tenant stops at the party wall. Suppress generated
      // panes on the glass return and the other unit as well.
      shop[6] = go4Wall.joint - go4Wall.left;
      // At full detail the ground floor steps in below the frame.
      // The coarser tile runs straight from the corner.
      const edges = [
        [-13.319, -19.4], [-4.56, 0.03], [27.44, 0.02], [19.188, -19.4],
        [19.916, -19.4], [25.93, -6.04], [27.467, -6.04], [27.44, 0.02],
      ];
      for (let i = 1; i < edges.length; i++) {
        const [u, d] = edges[i - 1], [v, w] = edges[i];
        const span = Math.hypot(v - u, d - w), count = Math.ceil(span / 8.1);
        const yaw = go4.yaw + Math.atan2(d - w, v - u);
        for (let j = 0; j < count; j++) {
          const t = (j + 0.5) / count;
          const { x, z } = frontPoint(go4, u + t * (v - u), d + t * (w - d));
          index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, span / count]);
        }
      }
      continue;
    }
    if (shop[3] === deBrug.x && shop[4] === deBrug.z) {
      // The shutter and the restaurant door share one long sign. Cover
      // the original tile windows around the bevel and onto Vaartdijk.
      shop[6] = deBrugWall.right - deBrugWall.left;
      for (const [u, d, width, angle] of [
        [-15.92, 0, 8.123, 0], [-7.81, 0, 8.123, 0], [0.311, 0, 8.123, 0], [8.429, 0, 8.123, 0],
        [13.8, -0.64, 3, Math.atan2(1.25, 2.62)], [16.88, -6.34, 10.77, Math.atan2(10.16, 3.54)],
        [-19.93, -5.8, 11.6, Math.PI / 2],
      ]) {
        const { x, z } = frontPoint(deBrug, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, deBrug.yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === nieuwstraat.x && shop[4] === nieuwstraat.z) {
      // The apartment address has no shop window in the 2022 photos.
      // Keep the search record but suppress panels on all four tile faces.
      shop[6] = 3.009;
      for (const u of [0.35, 7.94]) {
        for (const d of [0, -16.53]) {
          const { x, z } = frontPoint(nieuwstraat, u, d);
          index.add(x, z, [shop[0], shop[1], shop[2], x, z, nieuwstraat.yaw, 7.6]);
        }
      }
      for (const u of [-3.43, 11.71]) {
        for (const d of [-4.13, -12.39]) {
          const { x, z } = frontPoint(nieuwstraat, u, d);
          index.add(x, z, [shop[0], shop[1], shop[2], x, z, nieuwstraat.yaw + Math.PI / 2, 8.263]);
        }
      }
      continue;
    }
    if (shop[3] === pypenFarm.x && shop[4] === pypenFarm.z) {
      // July 2021. Keep the fruit board on the shed's side wall.
      // The display marker sits on the old tile bearing.
      const { left, right, wall, gable, doors, yaw } = pypenFarm;
      shop[0] = 'Hoeve Pypen';
      shop[6] = 4.534 - wall;
      for (const [u, d, width, offset] of [
        [(left + wall) / 2, gable, wall - left, 0], [left, 2.668, 8.87, -Math.PI / 2],
        [wall, 2.668, 8.87, Math.PI / 2], [0.58, doors, shop[6], 0], [4.534, -0.668, 2.2, -Math.PI / 2],
        [8.22, 0.422, 7.381, 0], [15.74, 0.422, 7.71, 0], [23.427, 0.422, 7.71, 0],
        [right, -3.944, 8.74, Math.PI / 2], [right, -12.664, 8.74, Math.PI / 2],
        [-14.044, -5.681, 7.86, -Math.PI / 2], [-14.044, -13.49, 7.86, -Math.PI / 2],
      ]) {
        const { x, z } = frontPoint(pypenFarm, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + offset, width]);
      }
      continue;
    }
    if (shop[3] === gielis.x && shop[4] === gielis.z) {
      // The name also occurs on Brusselsestraat. Fit only number 3
      // and the return around the garage beside its north gable.
      shop[6] = Math.hypot(gielis.right - gielis.left, 0.33);
      for (const [site, u, d, width, yaw] of [
        [gielis, -0.904, -0.101, shop[6], 0], [gielis, -6.301, -1.34, 2.72, -Math.PI / 2],
        [gielis, -7.917, -2.698, 3.22, 0], [gielis, -9.616, -6.301, 7.25, -Math.PI / 2],
        [blokkenNext, 3.94, 0, 7.881, 0], [blokkenNext, 11.797, 0, 7.89, 0],
        [blokkenNext, blokkenNext.width, -5.175, 10.36, Math.PI / 2],
      ] as const) {
        const { x, z } = frontPoint(site, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, site.yaw + yaw, width]);
      }
      continue;
    }
    if (shop[3] === robberechts.x && shop[4] === robberechts.z) {
      // The white box sign at number 51 spells the surname in full.
      shop[0] = 'Beenhouwerij Robberechts';
      const { left, right, rear, yaw } = robberechts;
      shop[6] = right - left;
      const front = frontPoint(robberechts, (left + right) / 2, 0);
      index.add(front.x, front.z, [shop[0], shop[1], shop[2], front.x, front.z, yaw, shop[6]]);
      const angle = Math.atan2(-rear[1], rear[0] - right);
      const width = Math.hypot(rear[0] - right, rear[1]) / 2;
      for (const t of [0.25, 0.75]) {
        const { x, z } = frontPoint(robberechts, right + (rear[0] - right) * t, rear[1] * t);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === nobelberg.x && shop[4] === nobelberg.z) {
      // Keep the glazed office, night shop and the two side doors on
      // the same stepped brick façade free of automatic windows.
      shop[6] = nobelberg.right - nobelberg.left;
      for (const [u, d, width, angle] of [
        [-9.705, 4.048, 7.688, 0], [-5.867, 2.298, 3.578, Math.PI / 2],
        [-1.482, 0.283, 8.806, 0], [2.928, -1.462, 4.112, Math.PI / 2],
        [4.71, -3.526, 3.61, 0], [6.5, -6.502, 5.94, Math.PI / 2],
        [8.856, -9.438, 4.72, 0], [11.214, -11.435, 4.07, Math.PI / 2],
      ]) {
        const { x, z } = frontPoint(nobelberg, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, nobelberg.yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === tenHalve.x && shop[4] === tenHalve.z) {
      // The business name is fixed above a garage. Reserve both sides
      // of the house too, including the return along the public drive.
      const { left, right } = tenHalve;
      shop[6] = 2.566;
      for (const [site, u, d, w, angle] of [
        [tenHalve, -0.71, 0.083, 10.62, 0],
        [tenHalve, left - 0.446, -4.113, 9.03, -Math.PI / 2],
        [tenHalve, left - 0.446, -12.143, 7.83, -Math.PI / 2],
        [tenHalve, right, -4.113, 9.03, Math.PI / 2],
        [tenHalve, right, -12.143, 7.83, Math.PI / 2],
        [halveShelter, 0, 0, halveShelter.width, 0],
      ] as const) {
        const { x, z } = frontPoint(site, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, site.yaw + angle, w]);
      }
      continue;
    }
    if (shop[3] === nieuwRoute.x && shop[4] === nieuwRoute.z) {
      // Reserve both the tiled and fitted wall lines. Number 120 has
      // its own angled entrance. The garage is separate from the shop.
      const { corner, shopLeft, shopRight, end, wall } = nieuwRoute;
      shop[6] = shopRight - shopLeft;
      for (const [site, a, b, d] of [
        [wall, corner, shopLeft, 0], [wall, shopLeft, shopRight, 0], [wall, shopRight, end, 0],
        [nijvelseCorner, -nijvelseCorner.width, 0, 0],
        [nieuwRoute, -15.07, -3.71, 1.25], [nieuwRoute, -3.71, 4.46, 0],
      ] as const) {
        const { x, z } = frontPoint(site, (a + b) / 2, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, site.yaw, b - a]);
      }
      continue;
    }
    if (shop[3] === superClean.x && shop[4] === superClean.z) {
      // Reserve each house separately so both joins are within the 7 m
      // search. Only the right-hand entrance at 16 belongs to the laundry.
      const { south, left, right, north, signLeft, yaw } = superClean;
      shop[6] = right - signLeft;
      for (const [a, b] of [[south, left], [left, right], [right, north]]) {
        const { x, z } = frontPoint(superClean, (a + b) / 2, 0);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, b - a]);
      }
      continue;
    }
    if (shop[3] === nectar.x && shop[4] === nectar.z) {
      // The plain garage at number 8 shares the shop's middle pier.
      // Keep the procedural post box and extra doorway off this pair.
      const { left, right, east, yaw } = nectar;
      shop[6] = right - left;
      const { x, z } = frontPoint(nectar, (left + east) / 2, 0);
      index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, east - left]);
      continue;
    }
    if (shop[3] === artBarber.x && shop[4] === artBarber.z) {
      const { left, right, shopLeft, yaw } = artBarber;
      shop[0] = 'Art Barber Shop';
      shop[1] = 'Tessenstraat';
      shop[6] = right - shopLeft;
      const { x, z } = frontPoint(artBarber, (left + right) / 2, 0);
      index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, right - left]);
      continue;
    }
    if (shop[3] === rebost.x && shop[4] === rebost.z) {
      shop[0] = 'Lo Rebost';
      shop[2] = 'wine';
      shop[6] = rebost.right - rebost.left;
      // The short brick return had a second, generated green door.
      const { x, z } = frontPoint(rebost, rebost.right, -rebost.returnDepth / 2);
      index.add(x, z, [shop[0], shop[1], shop[2], x, z, rebost.yaw + Math.PI / 2, rebost.returnDepth]);
    }
    if (shop[3] === sunWash.x && shop[4] === sunWash.z) {
      // Suppress procedural doors at both ends of the passage and
      // between the arches along the lawn and under the glass roof.
      for (const [a, b, d] of [
        [-44.5, 6.24, 0], [-24.01, -14.46, 4.6],
        [-44.5, 6.24, -20.29], [-44.5, 6.24, -31.96],
      ]) {
        const sections = Math.ceil((b - a) / 11);
        const width = (b - a) / sections;
        for (let i = 0; i < sections; i++) {
          const { x, z } = frontPoint(sunWash, a + width * (i + 0.5), d);
          index.add(x, z, [shop[0], shop[1], shop[2], x, z, sunWash.yaw, width]);
        }
      }
      for (const [u, d, width] of [
        [sunWash.south, sunWash.gallery, 11.84], [sunWash.north, sunWash.gallery, 11.84],
        [-15.46, sunWash.door, 8.44], [sunWash.front, sunWash.door, 5.76],
      ]) {
        const { x, z } = frontPoint(sunWash, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, sunWash.yaw - Math.PI / 2, width]);
      }
      continue;
    }
    if (shop[3] === vleugelsHerent.x && shop[4] === vleugelsHerent.z) {
      // Two spans keep the bakery front inside the display search.
      const { left, right, yaw } = vleugelsHerent;
      for (const u of [left / 2, right / 2]) {
        const { x, z } = frontPoint(vleugelsHerent, u, 0);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, (right - left) / 2]);
      }
      continue;
    }
    if (shop[3] === groeve.x && shop[4] === groeve.z) {
      // Reserve the whole white front in four spans, so the seven-metre
      // display search keeps procedural doors off the passage and band.
      const { left, right, yaw } = groeve;
      const step = (right - left) / 4;
      for (let k = 0; k < 4; k++) {
        const { x, z } = frontPoint(groeve, left + (k + 0.5) * step, 0);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, step]);
      }
      continue;
    }
    if (shop[3] === herbrand.x && shop[4] === herbrand.z) {
      // Include the low south wing and the two returns beside the
      // drive. Keep each span inside the seven-metre display search.
      const { left, right, yaw } = herbrand;
      for (const [u, d, angle, width] of [
        [(left - 4.42) / 2, 0, yaw, -4.42 - left],
        [(right - 4.42) / 2, 0, yaw, right + 4.42],
        [left, -5.08, yaw - Math.PI / 2, 10.16],
        [right, -1.72, yaw + Math.PI / 2, 3.44],
        [6.01, -3.46, yaw, 3.12],
        [7.56, -5.24, yaw + Math.PI / 2, 3.54],
        [9.02, -7.02, yaw, 2.94],
      ]) {
        const { x, z } = frontPoint(herbrand, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, angle, width]);
      }
      continue;
    }
    if (shop[3] === groenveld.x && shop[4] === groenveld.z) {
      // Split the 16.62 m front at the hall to stay within the 7 m
      // display search. Also suppress the fan and mailbox on the side.
      for (const [site, a, b] of [
        [groenveld, groenveld.left, -5.35],
        [groenveld, -5.35, groenveld.right],
        [groenveldCorner, 0, 1.706],
        [groenveldSide, 0, groenveld.depth],
      ] as const) {
        const { x, z } = frontPoint(site, (a + b) / 2, 0);
        index.add(x, z, [shop[0], site === groenveldSide ? 'Tervuursesteenweg' : shop[1], shop[2], x, z, site.yaw, b - a]);
      }
      continue;
    }
    if (shop[3] === boule.x && shop[4] === boule.z) {
      // The pub occupies both street elevations. Leave the taller
      // neighbour and its own door beyond the small projecting sign.
      for (const [site, u, width] of [
        [boule, (boule.right + boule.left) / 2, boule.right - boule.left],
        [bouleSide, boule.depth / 2, boule.depth],
        [bouleBevel, -1.145, 2.29],
        [bouleWall, -3.192, 6.384],
      ] as const) {
        const { x, z } = frontPoint(site, u, 0);
        index.add(x, z, [shop[0], site === bouleSide ? 'Vaartstraat' : shop[1], shop[2], x, z, site.yaw, width]);
      }
      continue;
    }
    if (shop[3] === abdijmolen.x && shop[4] === abdijmolen.z) {
      // Split the mill and both sides of the gatehouse to stay within
      // the 7 m display search around each procedural door or window.
      const { left, right, yaw } = abdijmolen;
      for (const t of [0.25, 0.75]) {
        const p = frontPoint(abdijmolen, left + t * (right - left), 0.19);
        index.add(p.x, p.z, [shop[0], shop[1], shop[2], p.x, p.z, yaw, (right - left) / 2]);
        for (const u of [-17.62, left]) {
          const q = frontPoint(abdijmolen, u, (t - 0.5) * 26.4);
          index.add(q.x, q.z, [shop[0], shop[1], shop[2], q.x, q.z, yaw + Math.PI / 2, 13.2]);
        }
      }
      continue;
    }
    if (shop[3] === fomar.x && shop[4] === fomar.z) {
      // The former garage is now the same office on both streets.
      // Reserve the older house at 201 separately from the shop span.
      const { left, join, right, yaw, slope } = fomar;
      shop[0] = 'FØMAR';
      shop[2] = 'office';
      shop[6] = join - left;
      for (const [u, d, width, angle] of [
        [0, 0, join - left, 0], [(join + right) / 2, -0.14, right - join, 0.048],
        [left - slope * 5.12, -5.12, 10.33, Math.atan(slope) - Math.PI / 2],
        [-4.658, fomar.garage, 4.81, Math.atan(slope) - Math.PI / 2],
        [8.732, -4.187, 7.82, Math.PI / 2], [9.754, -8.11, 2.35, 0],
        [10.774, -10.78, 5.347, Math.PI / 2], [7.73, -14.29, 6.12, Math.PI - 0.29],
        [0.26, -15.06, 9.19, Math.PI],
      ]) {
        const { x, z } = frontPoint(fomar, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, width]);
      }
      continue;
    }
    if (shop[1] === 'Jodenstraat') {
      // Retain both marker keys. Break the two long walls into spans
      // that fit the seven metre search for old procedural doors.
      const west = shop[3] === deBlick.x && shop[4] === deBlick.z;
      if (west || (shop[3] === postKruidvat.x && shop[4] === postKruidvat.z)) {
        const spans = west ? [
          [deBlick, deBlick.left, deBlick.right], [deBlickSide, -8.529, 0],
        ] as const : [
          [postKruidvat, postKruidvat.left, postKruidvat.right], [postSide, 0, postKruidvat.end],
        ] as const;
        shop[6] = west ? deBlick.right - deBlick.left : 4.659;
        for (const [face, a, b] of spans) {
          const n = Math.ceil((b - a) / 11);
          const width = (b - a) / n;
          for (let k = 0; k < n; k++) {
            const { x, z } = frontPoint(face, a + width * (k + 0.5), 0);
            index.add(x, z, [shop[0], shop[1], shop[2], x, z, face.yaw, width]);
          }
        }
        continue;
      }
    }
    if (shop[1] === 'Rijschoolstraat' || shop[1] === 'Standonckstraat' || shop[1] === 'Diestsevest') {
      const site = [galerieLouisPierre, tweebronnen, ...standonckSites, ...diestsevestSites]
        .find((s) => s.x === shop[3] && s.z === shop[4]);
      if (site) {
        if (site === tweebronnen) {
          shop[0] = 'De Bib Leuven Tweebronnen';
          shop[2] = 'library';
        }
        shop[6] = site.right - site.left;
        // The windows reach well beyond the seven metre lookup radius.
        // Reserve the entire run, including the gate and Vaartstraat wall.
        for (const face of site === galerieLouisPierre ? [site, louisPierreSide] : [site]) {
          const start = face === galerieLouisPierre ? galerieLouisPierre.garden : face.left;
          for (let u = start; u < face.right; u += 9) {
            const width = Math.min(9, face.right - u);
            const { x, z } = frontPoint(face, u + width / 2, 0);
            index.add(x, z, [shop[0], shop[1], shop[2], x, z, face.yaw, width]);
          }
        }
        continue;
      }
    }
    const layens = layensSites.find(({ pin }) => pin[0] === shop[3] && pin[1] === shop[4]);
    if (layens) {
      const { name, trade, walls } = layens;
      const site = walls[0];
      shop[0] = name;
      shop[2] = trade;
      shop.splice(3, 4, site.x, site.z, site.yaw, 2 * site.half);
      for (const { x, z, yaw, half } of walls)
        index.add(x, z, [name, shop[1], trade, x, z, yaw, 2 * half]);
      continue;
    }
    if (shop[1] === 'Heilige-Geeststraat') {
      // Suppress the extra doors, shelf and awning on the adjoining
      // houses as well as the salon's angled pane and Bankstraat side.
      const salon = shop[3] === dewit.x && shop[4] === dewit.z;
      if (salon || (shop[3] === grotteke.x && shop[4] === grotteke.z)) {
        const site = salon ? dewit : grotteke;
        shop[6] = site.right - site.left;
        const spans = salon ? [
          [dewit, dewit.left, dewit.end], [dewitChamfer, -2.472, 0], [dewitSide, -9.923, 0],
        ] as const : [
          [grotteke, grotteke.start, grotteke.left], [grotteke, grotteke.left, grotteke.end],
        ] as const;
        for (const [face, start, end] of spans) {
          const { x, z } = frontPoint(face, (start + end) / 2, 0);
          index.add(x, z, [shop[0], shop[1], shop[2], x, z, face.yaw, end - start]);
        }
        continue;
      }
    }
    if (shop[1] === 'Groenstraat') {
      const site = [excelsior, ecoWash].find(s => shop[3] === s.x && shop[4] === s.z);
      if (site) {
        // Reserve the full adjoining wall, including the two doors
        // behind the printer's office. Keep the original marker keys.
        shop[6] = site === excelsior ? excelsior.right - excelsior.left : 3.214;
        const { left, right } = site;
        for (const [a, b, d] of [
          [left, (left + right) / 2, 0], [(left + right) / 2, right, 0],
          [right, site.end, 0],
          site === excelsior ? [excelsior.reveal, right, -excelsior.inset] : [ecoWash.start, left, 0.219],
        ]) {
          const { x, z } = frontPoint(site, (a + b) / 2, d);
          index.add(x, z, [shop[0], shop[1], shop[2], x, z, site.yaw, b - a]);
        }
        continue;
      }
    }
    if (shop[3] === reynaert.x && shop[4] === reynaert.z) {
      // Separate the door from the café window. The same red elevation
      // continues around the poster case beside the door to number 128.
      shop[6] = 6.875;
      for (const [site, start, end] of [
        [reynaert, reynaert.left, -3.436], [reynaert, -3.436, reynaert.turn],
        [reynaertEntry, 0, 2.729], [reynaertSide, 0, 3.539], [reynaertHouse, 0, 5.376],
      ] as const) {
        const { x, z } = frontPoint(site, (start + end) / 2, 0);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, site.yaw, end - start]);
      }
      continue;
    }
    if (shop[3] === clubMet.x && shop[4] === clubMet.z) {
      // The sandwich shop now lists Maria-Theresiastraat 12A. Only
      // two white residential doorways face Brabançonnestraat.
      shop[0] = 'Brabançonnestraat 117';
      shop[2] = 'residential';
      const { left, seam, right } = clubMet;
      shop[6] = right - left;
      for (const [site, u, d, width] of [
        [clubMet, 0, 0, seam - left], [clubMet, (seam + right) / 2, 0.074, right - seam],
        [clubMetSide, clubMet.returnEnd / 4, 0, -clubMet.returnEnd / 2],
        [clubMetSide, 3 * clubMet.returnEnd / 4, 0, -clubMet.returnEnd / 2],
      ] as const) {
        const { x, z } = frontPoint(site, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, site.yaw, width]);
      }
      continue;
    }
    if (shop[3] === gloria.x && shop[4] === gloria.z) {
      // The centre glazing is only part of the block. Reserve all four
      // faces in sections within the 7 m display lookup radius.
      shop[6] = 10.823;
      const { left, right, rearLeft, rearRight, yaw } = gloria;
      for (const [a, b, c, e] of [
        [left, 0, right, 0], [right, 0, rearRight, -16.296],
        [rearRight, -16.296, rearLeft, -14.566], [rearLeft, -14.566, left, 0],
      ]) {
        const length = Math.hypot(c - a, e - b), n = Math.ceil(length / 12);
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n;
          const { x, z } = frontPoint(gloria, a + t * (c - a), b + t * (e - b));
          index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + Math.atan2(b - e, c - a), length / n]);
        }
      }
      continue;
    }
    if (shop[3] === hairConcept.x && shop[4] === hairConcept.z) {
      // One glazed opening, a boarded garage and a separate house
      // door in the setback. Suppress default doors on the returns.
      const { left, right, corner, inset, depth, yaw } = hairConcept;
      shop[6] = 2.248;
      for (const [u, d, span, angle] of [
        [(left + corner) / 2, 0, corner - left, 0], [corner, -inset / 2, inset, Math.PI / 2],
        [(corner + right) / 2, -inset, right - corner, 0], [(left + right) / 2, -depth, right - left, Math.PI],
        [left, -depth / 4, depth / 2, -Math.PI / 2], [left, -3 * depth / 4, depth / 2, -Math.PI / 2],
        [right, -(depth + inset) / 2, depth - inset, Math.PI / 2],
      ]) {
        const { x, z } = frontPoint(hairConcept, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, span]);
      }
      continue;
    }
    if (shop[3] === naturel.x && shop[4] === naturel.z) {
      // The entrance is the last pane. Keep the address marker
      // on the salon and reserve the separate house for its own door.
      const { left, right, depth, yaw } = naturel;
      shop[6] = right - left;
      for (const [u, d, span, angle] of [
        [(left + right) / 2, 0, right - left, 0], [(left + right) / 2, -depth, right - left, Math.PI],
        [left, -depth / 2, depth, -Math.PI / 2], [right, -depth / 2, depth, Math.PI / 2],
        [9.8, 0.64, 7.32, 0], [13.43, -4.06, 9.28, Math.PI / 2], [6.11, -1.41, 4.22, -Math.PI / 2],
        [5.311, -3.5, 1.552, 0], [4.51, -8.68, 10.4, -Math.PI / 2], [6.16, -13.81, 3.35, Math.PI],
        [7.96, -11.32, 4.86, Math.PI / 2], [10.74, -8.79, 5.31, Math.PI],
      ]) {
        const { x, z } = frontPoint(naturel, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, span]);
      }
      continue;
    }
    if (shop[3] === allure.x && shop[4] === allure.z) {
      // One former salon wrapping the corner. Suppress the generic
      // doors on both windows, the bevel and the garage.
      const { width, cut, depth, yaw } = allureWall;
      shop[6] = width - cut;
      for (const [u, d, span, angle] of [
        [(width + cut) / 2, 0, width - cut, 0], [cut / 2, -cut / 2, cut * Math.SQRT2, -Math.PI / 4],
        [0, -(depth + cut) / 2, depth - cut, -Math.PI / 2], [width / 2, -depth, width, Math.PI],
      ]) {
        const { x, z } = frontPoint(allureWall, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, span]);
      }
      continue;
    }
    if (shop[3] === estilo.x && shop[4] === estilo.z) {
      // The stepped corner is a single display. Retire the extra
      // doors on the old returns now inside the open parking bays.
      const { left, right, door, turn, road, yaw } = estilo;
      shop[6] = 3.954 - left;
      for (const [u, d, width, angle] of [
        [0, -0.02, shop[6], 0], [door.u, door.d, 1.636, turn], [-5.51, -0.934, 1.812, 0.6125],
        [-7.053, -1.607, 2.876, road], [3.94, -1.126, 2.202, Math.PI / 2],
        [4.525, -2.256, 1.183, 0], [5.163, -3.355, 2.138, Math.PI / 2],
        [8.126, -4.252, 5.829, -0.059], [right, -2.052, 4.065, Math.PI / 2],
      ]) {
        const { x, z } = frontPoint(estilo, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === vertier.x && shop[4] === vertier.z) {
      // The only café entrance is in the old stables. Keep automatic
      // doors off the bent wall, tall gable and separate side entrance.
      const { bend, right, north, yaw } = vertier;
      shop[6] = right - bend;
      for (const [u, d, width, angle] of [
        [(bend + right) / 2, -0.019, right - bend, 0], [-9.4115, -1.7505, 10.542, north],
        [-13.634, -5.979, 5.21, -1.865], [-8.286, -7.128, 9.581, Math.PI - 0.284],
        [7.966, -4.39, 8.752, 1.512], [8.482, -13.127, 8.752, 1.512],
      ]) {
        const { x, z } = frontPoint(vertier, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === kastaar.x && shop[4] === kastaar.z) {
      // One entrance on the chamfer. The long wall facing the square
      // has three windows. A single roller shutter joins the next house.
      const { left, right, door, turn, yaw } = kastaar;
      shop[6] = right - left;
      for (const [u, d, width, angle] of [
        [0, 0, right - left, 0], [door.u, door.d, 2.907, turn],
        [-5.827, -7.665, 11.234, -Math.atan2(11.227, 0.388)], [5.223, 0.05, 3.297, -0.04],
        [-2.731, -14.41, 6.94, Math.PI + 0.331], [3.434, -4.44, 8.86, 1.541],
      ]) {
        const { x, z } = frontPoint(kastaar, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === moeys.x && shop[4] === moeys.z) {
      // One showroom across four bays. Split the two long elevations
      // to cover their full width within the 7 m neighbourhood lookup.
      const { left, right, yaw } = moeys;
      shop[6] = right - left;
      for (const [u, d, width, angle] of [
        [left / 2, 0, -left, 0], [right / 2, 0, right, 0],
        [left, -6, 12, -Math.PI / 2], [right, -6, 12, Math.PI / 2],
        [left / 2, -12, -left, Math.PI], [right / 2, -12, right, Math.PI],
      ]) {
        const { x, z } = frontPoint(moeys, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === pharmacare.x && shop[4] === pharmacare.z) {
      // The glass facing the road has no door. Keep generic entries
      // off both the side porch and the drive below the overhang.
      const { left, right, yaw, depth } = pharmacare;
      for (const [u, d, width, angle] of [
        [(left + right) / 2, 0, right - left, 0],
        [left, -depth / 2, depth, -Math.PI / 2],
        [right, -depth / 2, depth, Math.PI / 2],
        [(left + right) / 2, -depth, right - left, Math.PI],
      ]) {
        const { x, z } = frontPoint(pharmacare, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === delvaux.x && shop[4] === delvaux.z) {
      // One commercial window and a separate entrance on Paul Delvauxwijk.
      // Keep generic doors away from the diagonal and the two side shutters too.
      // The generated awning next door runs up to the number 1 plate.
      const { x, z } = frontPoint(delvaux, (delvaux.right + delvaux.join) / 2, 0);
      index.add(x, z, [shop[0], shop[1], shop[2], x, z, delvaux.yaw, delvaux.join - delvaux.right]);
      shop[6] = 2.93;
      for (const [site, width] of [
        [delvaux, delvaux.right - delvaux.left], [delvauxCut, delvauxCut.width], [delvauxSide, delvauxSide.width],
      ] as const) {
        const { x, z, yaw } = site;
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, width]);
      }
      continue;
    }
    if (shop[3] === multipharma.x && shop[4] === multipharma.z) {
      // Reserve the paired façades and the returns below the shared
      // roof. A generic numbered door used to cover the drive window.
      const { wall, right } = multipharma;
      for (const [u, d, width, angle] of [
        [0, 0, right * 2, 0], [-10, -0.155, 9.91, 0],
        [right, -6.98, 13.97, Math.PI / 2], [-14.95, -5.67, 10.74, -Math.PI / 2],
      ]) {
        const { x, z } = frontPoint(wall, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, wall.yaw + angle, width]);
      }
      continue;
    }
    if (shop[3] === kempeneers.x && shop[4] === kempeneers.z) {
      const { left, right, yaw } = kempeneers;
      shop[0] = 'Bakkerij Kempeneers';
      shop[6] = right - left;
      // The garage belongs to the same building. Cover the plain
      // gable beside the driveway and its slightly angled return.
      for (const [u, d, width, angle] of [
        [(left + right) / 2, 0, right - left, yaw],
        ...[3.835, 11.505].map((t) => [right + 0.046 * t, -t, 7.68, yaw + 1.525]),
      ]) {
        const { x, z } = frontPoint(kempeneers, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, angle, width]);
      }
      continue;
    }
    if (shop[3] === hermans.x && shop[4] === hermans.z) {
      shop[6] = hermans.right - hermans.left;
      const half = hermansSide.span / 2;
      for (const [wall, width, offset] of [
        [hermans, shop[6], 0], [hermansDoor, 2.071, 0],
        [hermansSide, half, -half / 2], [hermansSide, half, -half * 1.5],
      ] as const) {
        const { x, z } = frontPoint(wall, offset, 0);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, wall.yaw, width]);
      }
      continue;
    }
    if (shop[3] === louis.x && shop[4] === louis.z) {
      const { left, right, yaw, west } = louis;
      shop[6] = right - left;
      for (const [u, d, width, angle] of [
        [(left + right) / 2, 0, right - left, yaw],
        ...[3.29, 9.87].map((t) => [left - t * Math.cos(west), t * Math.sin(west), 6.58, yaw + west]),
        [8.44, 2.706, 5.61, yaw - 1.465], [11.662, 5.164, 4.529, yaw + 0.288],
      ]) {
        const { x, z } = frontPoint(louis, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, angle, width]);
      }
      continue;
    }
    if (shop[3] === smederij.x && shop[4] === smederij.z) {
      // The window pin sits west of centre. Reserve the two façades
      // and the returns down the passages to the rear.
      const { left, right, yaw } = smederij;
      shop[6] = right - left;
      for (const [u, d, width, angle] of [
        [(left + right) / 2, 0, right - left, yaw], [(left + right) / 2, -19.2, right - left, yaw],
        ...[left, right].flatMap((x) => [-4.8, -14.4].map((z) => [x, z, 9.6, yaw + Math.PI / 2])),
      ]) {
        const { x, z } = frontPoint(smederij, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, angle, width]);
      }
      continue;
    }
    if (shop[3] === fietsenBram.x && shop[4] === fietsenBram.z) {
      // Keep doors and mailboxes off both the generated rectangle
      // and the sloped display facing the roundabout.
      const { left, right, yaw, sideAngle } = fietsenBram;
      shop[6] = right - left;
      for (const [u, d, width, angle] of [
        [-1.076, 0, 6.87, yaw], [5.733, 0, 6.986, yaw],
        [-2.616, -fietsenBram.depth, 2.29, yaw], [6.605, -5.2, 11.02, yaw + sideAngle],
        [2.468, -17.22, 13.768, yaw],
        ...[-4.392, 9.194].flatMap((x) => [-4.33, -12.947].map((z) => [x, z, 8.682, yaw + Math.PI / 2])),
      ]) {
        const { x, z } = frontPoint(fietsenBram, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, angle, width]);
      }
      continue;
    }
    if (shop[3] === belleVue.x && shop[4] === belleVue.z) {
      // The 3.7 m pin describes one window. Suppress the additional
      // stocked doorway on the return and the square corner overlay.
      const { left, turn, doorU, doorD, corner, doorAngle, yaw } = belleVue;
      for (const [u, d, width, angle] of [
        [(turn + corner) / 2, 0, corner - turn, yaw],
        [doorU, doorD, 2, yaw + doorAngle],
        [left, -5.3, 7.72, yaw - Math.PI / 2],
      ]) {
        const { x, z } = frontPoint(belleVue, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, angle, width]);
      }
      continue;
    }
    if (shop[3] === colpaert.x && shop[4] === colpaert.z) {
      // Reserve the garage, chamfer and Van Bladelstraat return,
      // including the unwanted door on the angled generated gable.
      const { left, corner, doorU, doorD, side, end, depth, setback, yaw } = colpaert;
      for (const [u, d, width, angle] of [
        [(left + corner) / 2, 0, corner - left, yaw],
        [doorU, doorD, 1.88, yaw + colpaert.doorAngle],
        [(side + end) / 2, -(setback + depth) / 2, 6.264, yaw + colpaert.sideAngle],
      ]) {
        const { x, z } = frontPoint(colpaert, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, angle, width]);
      }
      continue;
    }
    if (shop[3] === celis.x && shop[4] === celis.z) {
      // The generated gable across the court also carries a green door.
      const { left, right, wing, end, yaw } = celis;
      for (const [u, d, width, angle] of [
        [(left + right) / 2, 0, right - left, yaw],
        [right, wing / 2, wing, yaw - Math.PI / 2],
        [(right + end) / 2, wing, end - right, yaw],
        [0.35, 4.4, 9.84, yaw],
      ]) {
        const { x, z } = frontPoint(celis, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, angle, width]);
      }
      continue;
    }
    if (shop[3] === giraffe.x && shop[4] === giraffe.z) {
      // Reserve all sides of the pavilion, including the two inner
      // edges of the L-shaped canopy represented as walls in the tile.
      const { left, right, front, depth, side, yaw } = giraffe;
      for (const v of [0, front, -depth]) {
        const p = frontPoint(giraffe, 0, v);
        index.add(p.x, p.z, [shop[0], shop[1], shop[2], p.x, p.z, yaw, right - left]);
      }
      for (const u of [left, side, right]) {
        const p = frontPoint(giraffe, u, -depth / 2);
        index.add(p.x, p.z, [shop[0], shop[1], shop[2], p.x, p.z, yaw - Math.PI / 2, depth]);
      }
      continue;
    }
    if (shop[3] === delendeker.x && shop[4] === delendeker.z) {
      // The window survey omits the garage and steps. The eastern
      // party wall is exposed in the game and has no separate entrance.
      const { wall, left, right } = delendeker;
      index.add(wall.x, wall.z, [shop[0], shop[1], shop[2], wall.x, wall.z, wall.yaw, right - left]);
      const side = frontPoint(wall, left, -6.4375);
      index.add(side.x, side.z, [shop[0], shop[1], shop[2], side.x, side.z, wall.yaw - Math.PI / 2, 12.875]);
      continue;
    }
    if (shop[3] === craquele.x && shop[4] === craquele.z) {
      shop[0] = 'Craquelé';
      shop[2] = 'pottery';
      const { x, z, yaw } = craquele.end;
      index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, 6.91]);
      // Extend the reservation over the garage shutters in the same wall.
      for (const [u, width] of [[-0.85, 10.56], [-9.44, 6.62], [-16.47, 7.44]]) {
        const a = frontPoint(craquele, u, 0);
        index.add(a.x, a.z, [shop[0], shop[1], shop[2], a.x, a.z, shop[5], width]);
      }
    }
    // Keep procedural doors off the faculty windows beside the Alma lobby.
    if (shop[3] === alma.x && shop[4] === alma.z) {
      for (const [u, d, yaw, width] of [
        [-16, -4.4, alma.yaw, 12], [-6.5, -4, alma.yaw, 7],
        [6.43, -3.65, alma.yaw, 4], [8.44, 1.15, alma.yaw - Math.PI / 2, 10],
        [8.44, 9.55, alma.yaw - Math.PI / 2, 8],
      ]) {
        const { x, z } = frontPoint(alma, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, width]);
      }
    }
    // Include the covered passage in the door check, keeping the display
    // at its original survey point on the grocery windows.
    if (shop[3] === biotoop.x && shop[4] === biotoop.z) {
      const { x, z } = frontPoint(biotoop, biotoop.passage, 0);
      index.add(x, z, [shop[0], shop[1], shop[2], x, z, biotoop.yaw, 12.93]);
    }
    if (shop[3] === rosetta.x && shop[4] === rosetta.z) {
      // The 2023 café replaces Coffee & Bagel at the same survey point.
      // Reserve the two tile fronts and the wall on Maria-Theresiastraat.
      shop[0] = 'Rosetta (July 2023)';
      const { left, right, yaw } = rosetta;
      for (const [u, d, bearing, width] of [
        [-0.57, 0, yaw, 10.54],
        [(4.69 + right) / 2, -1.12, yaw + 0.083, right - 4.69],
        [left, -3.37, yaw - Math.PI / 2, 6.74],
      ]) {
        const { x, z } = frontPoint(rosetta, u, d);
        index.add(x, z, [shop[0], shop[1], shop[2], x, z, bearing, width]);
      }
      continue;
    }
    // The survey points cover only part of these fronts. Keep generic
    // doors off the full walls, including the two showroom returns.
    const wall = [iceMonki, ruimtevaart, antonius, lagratcia, lucien, mamaye, parkpoort, rawette, vanDeMoer, designDistrict, weldadigheid, openBakker, flyBikes].find((site) => shop[3] === site.x && shop[4] === site.z);
    if (wall) {
      if (wall === flyBikes) shop[6] = wall.right - wall.left;
      if (wall === openBakker) {
        shop[0] = 'De Open Bakker · Au Flan Breton';
        shop[6] = openBakker.right - openBakker.shopLeft;
      }
      if (wall === antonius) shop[0] = 'Sint-Antoniusschool';
      const { left, right, yaw } = wall;
      const { x, z } = frontPoint(wall, (left + right) / 2, 0);
      index.add(x, z, [shop[0], shop[1], shop[2], x, z, yaw, right - left]);
      if (wall === mamaye) {
        // Remove the extra door, market awning and shelf on the abbey side.
        const side = frontPoint(mamayeGable, -mamaye.depth / 2, 0);
        index.add(side.x, side.z, [shop[0], 'Sint-Geertruiabdij', shop[2], side.x, side.z, mamayeGable.yaw, mamaye.depth]);
      }
      if (wall === rawette) {
        // Cover the return including the narrow door and the garage.
        // Each half has its own entry in the local wall index.
        for (const u of [rawette.depth * 0.25, rawette.depth * 0.75]) {
          const side = frontPoint(rawetteSide, u, 0);
          index.add(side.x, side.z, [shop[0], 'Sint-Barbarastraat', shop[2], side.x, side.z, rawetteSide.yaw, rawette.depth / 2]);
        }
      }
      if (wall === designDistrict) {
        const d = designDistrict.depth;
        const q = frontPoint(wall, right, -d / 2);
        index.add(q.x, q.z, [shop[0], 'Ravenstraat', shop[2], q.x, q.z, yaw + Math.PI / 2, d]);
      }
      if (wall === lucien) {
        const q = frontPoint(wall, left, -9);
        index.add(q.x, q.z, [shop[0], 'Diestsesteenweg', shop[2], q.x, q.z, yaw - Math.PI / 2, 18]);
        const east = frontPoint(wall, (left + right) / 2, -17.86);
        index.add(east.x, east.z, [shop[0], 'Blauwputplein', shop[2], east.x, east.z, yaw + Math.PI, right - left]);
      }
      continue;
    }
    // Keep a single display on the corner. Index its second elevation
    // so the generic mailbox and number plate stay off the glass bricks.
    if (shop[3] === trente.x && shop[4] === trente.z) {
      shop[0] = trente.file;
      const { x, z } = frontPoint(trente, trente.left + 0.078, -4.6);
      index.add(x, z, [trente.file, 'Grasmushof', shop[2], x, z, trente.sideYaw, 9.2]);
    }
    // The bakery wraps around a diagonal door. Reserve the original
    // Diestsevest wall too, including its generated green doorway.
    if (shop[3] === vleugels.x && shop[4] === vleugels.z) {
      const { x, z } = frontPoint(vleugels, 4.884, -3);
      index.add(x, z, [shop[0], 'Diestsevest', shop[2], x, z, vleugels.yaw + 1.481, 5.94]);
    }
    // The automatic address plate would land on the Tervuursevest pane.
    if (shop[3] === washoek.x && shop[4] === washoek.z) {
      const { x, z } = frontPoint(washoek, -7.695, -5.185);
      index.add(x, z, [shop[0], 'Tervuursevest', shop[2], x, z, washoek.sideYaw, 5.81]);
    }
    // Keep the mill arch, silo wall and gated concrete tower free of
    // generic doors. The one signed entrance faces Stapelhuisstraat.
    if (shop[3] === maakleerplek.x && shop[4] === maakleerplek.z) {
      const { x, z } = frontPoint(maakleerplek, 8.375, 2.655);
      index.add(x, z, [shop[0], shop[1], shop[2], x, z, maakleerplek.millYaw, 9.47]);
      for (const [u, d] of [[244.44, 84.92], [199.9, 51.14]]) {
        const q = quay(u, d);
        index.add(q.x, q.z, [shop[0], shop[1], shop[2], q.x, q.z, Math.PI - canalAngle, 18.4]);
      }
    }
    if (shop[0] === 'Bar Stan' && shop[1] === 'Constantin Meunierstraat') {
      // The old pin reserves only one of the two glazed walls. Keep
      // the automatic door and number plate off the opposite window.
      reserveWall(shop, stan, stanPlan.front);
      shop.splice(3, 4, stan.x, stan.z, stan.yaw, 2 * stanGlazing[1].width);
    }
    if (shop[0] === 'Madmum' && shop[1] === 'Tiensestraat') {
      // Keep the side windows free of procedural doors after moving
      // the display centre from the long wall to the corner entrance.
      index.add(shop[3], shop[4], [...shop]);
      shop.splice(3, 4, madmum.x, madmum.z, madmum.yaw, 2 * coffeePlan.halfWidth);
    }
    if (shop[1] === 'Vaartkom') fitQuayWindow(shop);
    // The automatic brown door and mailbox overlap the painted llama.
    if (shop[3] === lama.x && shop[4] === lama.z) {
      const { x, z } = frontPoint(lamaParijs, -lama.depth / 2, 0);
      index.add(x, z, [shop[0], 'Parijsstraat', shop[2], x, z, lamaParijs.yaw, lama.depth]);
    }
    // Sizoo has a second pair of arches facing Louis Melsensstraat.
    if (shop[3] === sizoo.x && shop[4] === sizoo.z) {
      const { x, z } = frontPoint(sizoo, 5.03, -3.65);
      index.add(x, z, [shop[0], 'Louis Melsensstraat', shop[2], x, z, sizoo.sideYaw, 5.77]);
    }
    index.add(shop[3], shop[4], shop);
  }
  return {
    shops,
    hasDisplay(x: number, z: number) {
      for (const [, , , a, b, yaw, w] of index.near(x, z, 7)) {
        const dx = x - a,
          dz = z - b,
          s = Math.sin(yaw),
          c = Math.cos(yaw);
        if (Math.abs(dx * s + dz * c) < 0.74 && Math.abs(dx * c - dz * s) < w * 0.5 + 0.875) return true;
      }
      return false;
    },
  };
}
export type ShopSites = ReturnType<typeof shopSites>;
