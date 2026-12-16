import { berlinPassages } from './brusselsBerlin.ts';
import { hertogenPassages } from './brusselsHertogen.ts';
import { leiPassages } from './brusselsLei.ts';
import { gatePavements, alexandre, alexandreLocal, pianoPavements, blauwput, blauwputLocal, kinepolis, kinepolisLocal, cks, cksLocal, salonCorners, stair151, stair151Local, kamina, kaminaLocal, vanschoenwinkel, vanschoenwinkelLocal } from './diestWest.ts';
import { bondPassages } from './bondWest.ts';
import { localQuay, quay, onPier, onLookout } from './vaartkom.ts';
import { craenendonck, diestsevestSites, galerieLouisPierre, harvestSquare, layensSites, loempia, louisPierreSide, medina, meiers, standonckSites, tweebronnen, tweebronnenRecesses } from './fittedFronts.ts';
import { provincePoint, provinceLocal, provinceOpen } from './provincieplein.ts';
import { stationPoint, stationLocal, passageOpen } from './benedenplein.ts';
import { abdijmolen, allure, allureWall, argenta, argentaFace, argentaLocal, barboek, belBo, belBoDoor, belleVue, belleVueLocal, brouwers, celis, celisLocal, clubMet, clubMetSide, colpaert, colpaertLocal, coureur, coureurLocal, crelanDD, deBlick, deBlickSide, deBrugLocal, deBrugWall, demoSpel, dewit, dewitChamfer, dewitSide, docsBar, duigem, ecoWash, estilo, estiloLocal, excelsior, fietsenBram, fietsenBramLocal, fikaLab, flyBikes, flyBikesLocal, fomar, fomarLocal, footloose, fremozia, frisador, giraffe, giraffeLocal, gloria, go4Local, go4Wall, grotteke, guzzi, hairConcept, herbrand, herbrandLocal, hermans, hermansDoor, hermansLocal, hermansSide, ilDaino, interBikes, joker, kastaar, kastaarLocal, kempeneers, kempeneersLocal, kreatos, lagratcia, lekkerbekske, lembrechts, lembrechtsLocal, louis, louisLocal, maes, millLocal, moeys, moeysLocal, motoutlet, motoutletLocal, multipharma, multipharmaLocal, naturel, nieuwBlock, nieuwLocal, nouga, nuu, oliveera, openBakker, openBakkerLocal, pharmacare, pharmacareLocal, postKruidvat, postSide, printingShop, pypenFarm, pypenLocal, reynaert, reynaertEntry, reynaertHouse, reynaertSide, rijwegBeds, robberechts, rudi, salonLocal, sar, sarLocal, smederij, smederijLocal, sunWash, sunWashLocal, terEycken, tMore, tokio, torfs, vertier, vertierLocal, waypoint, weldadigheid, weldadigheidLocal, xocolata } from './fittedFronts.ts';
import { kiosk, kioskLocal } from './hogeschoolplein.ts';
import { bandagisterie, fakbar, mesAmis, orientHerent, pharmanema } from './fittedFronts.ts';
import type { GridFile, Point } from './game.ts';
import { kapelLocal, kapelPoint } from './kapel.ts';
import { hallPoint, hallLocal, theatre } from './indoor.ts';
import { hartPoint, hartLocal, shelter } from './heiligHart.ts';
import { southMat } from './arenaField.ts';
import { arenaLocal } from './roelants.ts';
import { campusLocal, campusPoint, passage } from './sportcampus.ts';

// The walking grid and its finer wall mask use separate origins and opposite
// bit conventions. Only edit each surveyed footprint and its clearance.
export function athleticsGrid(grid: Omit<GridFile, 'bits'>, data: Uint8Array, subdivisions = 1) {
  const step = grid.step / subdivisions,
    width = grid.width * subdivisions,
    height = grid.height * subdivisions;
  function patch(
    centre: Point,
    local: typeof campusLocal,
    extent: number,
    isOpen: (u: number, v: number) => boolean | undefined,
  ) {
    const x0 = Math.floor((centre.x - grid.x0) / step),
      z0 = Math.floor((centre.z - grid.z0) / step);
    const range = Math.ceil(extent / step);
    for (let j = Math.max(0, z0 - range); j < Math.min(height, z0 + range + 1); j++) {
      for (let i = Math.max(0, x0 - range); i < Math.min(width, x0 + range + 1); i++) {
        const { u, v } = local(grid.x0 + (i + 0.5) * step, grid.z0 + (j + 0.5) * step);
        const open = isOpen(u, v);
        if (open === undefined) continue;
        const n = j * width + i;
        if (open === (subdivisions === 1)) data[n >> 3] |= 1 << (n & 7);
        else data[n >> 3] &= ~(1 << (n & 7));
      }
    }
  }
  if (subdivisions > 1) {
    patch(
      quay(13, 13),
      (x, z) => {
        const { u, d } = localQuay(x, z);
        return { u, v: d };
      },
      18,
      (u, d) => {
        if (u > -1 && u < 8 && d > -1.4 && d < 29.4) {
          if (d < -0.44 || d > 28.19 || u < 0.33) return true;
          return onLookout(u, d);
        }
        if (u < 11 || u > 29 || d < -1.5 || d > 4) return;
        // The quay wall stays solid alongside the stairs, even if a
        // coarse cell covers both sides. Leave room for the mooring cleats.
        if (d < -0.48) return true;
        return onPier(u, d);
      },
    );
  }
  patch(provincePoint(20, 13), provinceLocal, 34, provinceOpen);
  patch(stationPoint(-9, -10), stationLocal, 114, passageOpen);
  // The simplified tile projects into the pavement at Adecco and
  // closes the coffee bar's diagonal entrance. Keep the fitted walls.
  for (const { site, local } of gatePavements) {
    patch(site, local, 6, (u, d) => {
      if (Math.abs(u) < site.width / 2 + 0.27 && d > -0.16 && d < 2.45) return true;
    });
  }
  // Narrow, skewed tile corners used to cover the pavement at Vanden Tymplestraat.
  for (const { site, local } of pianoPavements) {
    patch(site, local, 8, (u, d) => {
      if (Math.abs(u) < site.width / 2 + 0.33 && d > -0.22 && d < 3.48) return true;
    });
  }
  patch(alexandre, alexandreLocal, 6, (u, d) => {
    if (u > 0.028 && u < 3.4 && d > -4.15 && d < 1.53) return true;
  });
  // Both passages go under a roof in the original street tile. The new
  // doors, posts and walls bound the parts that can actually be walked.
  patch(blauwput, blauwputLocal, 12, (u, d) => {
    if (Math.abs(u - 0.15) <= 1.65 && d > -9.33 && d < 1.42) return true;
  });
  patch(kinepolis, kinepolisLocal, 13, (u, d) => {
    if (u > -8.48 && u < 10.31 && d > -3.55 && d < 1.42) return true;
  });
  // The simplified tile comes to a point in front of the diagonal
  // Kamina entrance. A fitted wall still closes the doorway itself.
  patch(kamina, kaminaLocal, 3, (u, d) => {
    if (Math.abs(u) < kamina.width / 2 && d > 0 && d < 1.83) return true;
  });
  // The cut face of CKS replaces a sharp tip at the crossing.
  patch(cks, cksLocal, 3, (u, d) => {
    if (Math.abs(u) < cks.width / 2 && d > 0 && d < 1.93) return true;
  });
  for (const { door, local } of salonCorners) {
    patch(door, local, 3, (u, d) => {
      if (Math.abs(u) < door.width / 2 && d > 0 && d < 1.94) return true;
    });
  }
  // Recover the coarse pavement cell at 151 but keep the fine wall mask.
  if (subdivisions === 1) patch(stair151, stair151Local, 3, (u, d) => {
    if (u > -1.99 && u < -0.29 && d > 0 && d < 1.32) return true;
  });
  // At number 129 one coarse cell covers the left half of the pharmacy
  // approach. Retain the fine wall mask and the fitted glass boundary.
  if (subdivisions === 1) patch(vanschoenwinkel, vanschoenwinkelLocal, 4, (u, d) => {
    if (u > -2.52 && u < -1.14 && d > 0 && d < 1.34) return true;
  });
  // The gates and back walls remain solid through the individual fixture rows.
  for (const { opening, depth } of [...bondPassages, ...berlinPassages, ...hertogenPassages, ...leiPassages]) {
    patch(opening, hermansLocal(opening), Math.max(depth, opening.width / 2) + 2, (u, d) => {
      if (Math.abs(u) < opening.width / 2 && d > -depth && d < 1.94) return true;
    });
  }
  patch(kiosk, kioskLocal, 11, (u, v) => {
    if (Math.abs(u) < 6.7 && Math.abs(v) < 6.6) return true;
  });
  // The surveyed outline of Sint-Janspoort includes the upper room
  // over the path. Clear only the passage and the approach to the arches.
  patch(abdijmolen, millLocal, 22, (u, d) => {
    if (u > -20.5 && u < -6.33 && Math.abs(d - abdijmolen.gate) < 1.815) return true;
    if (u > -8.53 && u < abdijmolen.right && d > 0 && d < 2.7) return true;
  });
  // Follow the chamfer onto Karel Schurmansstraat. Both street
  // edges and the diagonal are bounded by the fitted wall fixtures.
  patch(belleVue, belleVueLocal, 11, (u, d) => {
    if (u > -4.98 && u < 9.43 && d > 0 && d < 1.77) return true;
    if (u > belleVue.turn && u < belleVue.corner && d > -0.293 && d <= 0) return true;
    if (u > -4.98 && u < -3.27 && d > -8.97 && d <= 0) return true;
    if (u >= -3.27 && u < -1.94 && d <= 0 && d > (u + 1.94) * 1.47 / 1.33) return true;
  });
  // The grid extends into the path at number 123. The fitted fixtures
  // stop walkers at the brickwork and the three kerb posts.
  patch(multipharma.wall, multipharmaLocal, 16, (u, d) => {
    if (u > -14.97 && u < 6.87 && d > -0.38 && d < 2.26) return true;
    if (u > 5.03 && u < 6.87 && d > -7.08 && d <= -0.38) return true;
  });
  // Waversebaan. The coarse footprint projects into the pavement,
  // across the street door and over the side ramp facing Wijngaardlaan.
  // The fitted walls, step, posts and wheel stops close the solid parts.
  patch(fomar, fomarLocal, 17, (u, d) => {
    if (u > -4.22 && u < 9.73 && d > -0.36 && d < 2.67) return true;
    if (u < fomar.left + fomar.slope * d + 0.31 && u > -6.94 && d > -15.37 && d < 1.24) return true;
  });
  // Blijde-Inkomststraat. Clear the coarse kerb cells between the
  // bakery corner and the flats. The fitted glass seals the frontage.
  patch(medina, hermansLocal(medina), 26, (u, d) => {
    if (u > medina.left - 2.11 && u < medina.left + 0.331 && d > -medina.depth - 0.89 && d < 1.717) return true;
    if (u > medina.left - 0.32 && u < medina.right + 0.18 && d > -0.36 && d < 1.717) return true;
  });
  // Craenendonck. The fitted arcade follows a slight bend in the road.
  // Reserve the pavement and the level entrance beside the trolleys.
  patch(craenendonck, hermansLocal(craenendonck), 15, (u, d) => {
    if (u > -13.65 && u < 8.322 && d > -0.432 && d < 1.661) return true;
    if (u > -3.345 && u < -0.866 && d > -2.272 && d <= -0.432) return true;
  });
  // 's-Meiersstraat. The terrace has its own table and planter fixtures.
  // Keep the passage beside the folded doors open to the back counter.
  patch(meiers, hermansLocal(meiers), 10, (u, d) => {
    if (u > -2.43 && u < 7.66 && d > -0.41 && d < 2.19) return true;
    if (u > -0.813 && u < 1.919 && d > -4.55 && d <= -0.41) return true;
  });
  // The parking lane on Ridderstraat. Clear coarse cells along the
  // glass and keep the turn onto the diagonal pedestrian entrance.
  patch(belBo, hermansLocal(belBo), 23, (u, d) => {
    if (u > -21.939 && u < 4.535 && d > -0.362 && d < 2.641) return true;
  });
  patch(belBoDoor, hermansLocal(belBoDoor), 6, (u, d) => {
    if (u > -3.44 && u < 3.461 && d > -0.47 && d < 3.251) return true;
  });
  patch(torfs, hermansLocal(torfs), 23, (u, d) => {
    if (u > -21.447 && u < 21.558 && d > -0.371 && d < 2.605) return true;
  });
  // The two street edges and furniture have their own fitted fixtures.
  // Keep the passage at 17 open up to the shop door, including the
  // coarse cell that covers the approach from Jodenstraat.
  patch(barboek, hermansLocal(barboek), 11, (u, d) => {
    if (u > -4.967 && u < 9.981 && d > -0.36 && d < 2.39) return true;
    if (Math.abs(u - barboek.entrance) < 1.413 && d > -4.932 && d <= -0.36) return true;
  });
  patch(tMore, hermansLocal(tMore), 10, (u, d) => {
    if (u > -3.996 && u < 6.811 && d > -0.363 && d < 2.314) return true;
    if (u > 4.024 + d * 0.033 && u < 6.811 && d <= -0.363 && d > -8.784) return true;
  });
  // Vlamingenstraat. Leave a path to the pull on the left leaf.
  // The fitted edge closes both projecting houses and the glazing.
  patch(loempia, hermansLocal(loempia), 11, (u, d) => {
    if (u > -6.21 && u < 7.09 && d > 1.17 + 0.053 * u && d < 3.36) return true;
    if (u > -2.011 && u < 1.997 && d > -0.421 && d < 1.538) return true;
  });
  // At Guzzi the jambs and menu have precise fixtures. Release the
  // coarse cells at the threshold and through the checkerboard hall.
  patch(guzzi, hermansLocal(guzzi), 7, (u, d) => {
    if (u > -4.891 && u < 5.938 && d > -0.351 && d < 1.764) return true;
    if (Math.abs(u - guzzi.door) < 0.77 && d > -3.125 && d <= -0.351) return true;
  });
  // Kerkstraat 62. Follow the actual step and wall past the two
  // coarse corners that block the pavement beside the glass.
  patch(rudi, hermansLocal(rudi), 5, (u, d) => {
    if (u > -3.16 && u < 3.42 && d > -0.43 && d < 2.027) return true;
  });
  // Nobelberg 51. The front and the east wall both touch the
  // pavement. Leave the bins, crates and hedge to their fixtures.
  patch(robberechts, hermansLocal(robberechts), 11, (u, d) => {
    if (u > -4.901 && u < 8.734 && d > -0.38 && d < 2.57) return true;
    if (d <= -0.38 && d > -8.95 && u > 7.091 + d * 0.274 && u < 9.61 + d * 0.274) return true;
  });
  // Follow the pavement around the chamfer onto Kerkstraat.
  // The wall, parked bike and one-way post retain separate fixtures.
  patch(nouga, hermansLocal(nouga), 11, (u, d) => {
    if (u > -9.488 && u < 7.852 && d > -0.472 && d < 2.084) return true;
    if (d > -2.287 && d <= -0.472 && u > 3.866 - d * 0.781 && u < 8.116) return true;
    if (d > -8.231 && d <= -2.287 && u > 6.045 + d * 0.243 && u < 8.116) return true;
  });
  // Weygenstraat 10B. Release the old shop corners on the two
  // approaches and the back lane. The wall and steps have fixtures.
  patch(lekkerbekske, hermansLocal(lekkerbekske), 17, (u, d) => {
    if (u > -4.04 && u < 6.44 && d > -15.47 && d < -12.64) return true;
    if (u > 3.411 && u < 6.58 && d > -13.41 && d < 2.27) return true;
    if (u > -10.52 && u < 4.52 && d > -0.59 && d < 2.45) return true;
  });
  // Vanden Tymplestraat 12. Clear the four coarse corners on the
  // sloping pavement. The wall, guards, cabinet and lamp stay solid.
  patch(footloose, hermansLocal(footloose), 10, (u, d) => {
    if (u > -8.727 && u < 7.997 && d > -0.811 - u * 0.02515 && d < 1.839) return true;
  });
  // Diestsesteenweg 22. The old rectangular corner covers the salon
  // threshold. The angled glass and side cabinets have precise fixtures.
  patch(kreatos, hermansLocal(kreatos), 11, (u, d) => {
    if (u > -6.842 && u < 7.994 && d > -1.589 - u * 0.15 && d < 1.871) return true;
    if (u < -6.457 && u > -8.244 && d > -7.283 && d < 1.58) return true;
  });
  // Herestraat 1. Recover both pavements up to the surveyed edges of
  // the glass. The old tile cuts across the second window on the west.
  patch(waypoint, hermansLocal(waypoint), 33, (u, d) => {
    if (u > -4.997 && u < 11.091 && d > -0.315 && d < 1.72) return true;
    if (d > -5.126 && d <= 0.36 && u > -6.241 && u < -3.46) return true;
    if (d > -30.846 && d <= -4.65 && u > -7.584 && u < -4.327) return true;
  });
  // Waversebaan 74. The old grid extends onto the menu and the
  // forecourt. Keep the table, windbreaks and door step as fixtures.
  patch(ilDaino, hermansLocal(ilDaino), 14, (u, d) => {
    if (u > ilDaino.left - 0.73 && u < ilDaino.right + 0.71 && d > -0.41 && d < 2.644) return true;
    if (d < 1.335 && d > -11.991 && Math.abs(u) > 5.825 && Math.abs(u) < 8.216) return true;
  });
  // The old post office has two public arches under the corner tower.
  // The fitted central pier and wall behind the glass remain solid.
  for (const [site, a, b] of [
    [deBlick, deBlick.left, deBlick.right], [deBlickSide, -8.523, 0],
    [postKruidvat, postKruidvat.left, postKruidvat.right], [postSide, 0, postKruidvat.end],
  ] as const) {
    patch(site, hermansLocal(site), 22, (u, d) => {
      if (u > a - 0.27 && u < b + 0.284 && d > -0.262 && d < 1.735) return true;
      if (site === postKruidvat && u > 0.592 && u < 5.17 && d > -3.928 && d < 0.46) return true;
    });
  }
  for (const site of diestsevestSites) {
    patch(site, hermansLocal(site), 10, (u, d) => {
      if (u > site.left - 0.13 && u < site.right + 0.13 && d > -0.174 && d < 1.709) return true;
      if (u > site.bayLeft && u < site.bayRight && d > site.recess - 0.122 && d < 0.244) return true;
    });
  }
  for (const face of standonckSites) {
    patch(face, hermansLocal(face), 11, (u, d) => {
      if (u > face.left - 0.12 && u < face.right + 0.11 && d > -0.183 && d < 1.735) return true;
    });
  }
  for (const face of [galerieLouisPierre, louisPierreSide, tweebronnen]) {
    const start = face === galerieLouisPierre ? galerieLouisPierre.garden : face.left;
    patch(face, hermansLocal(face), 31, (u, d) => {
      if (u > start - 0.18 && u < face.right + 0.18 && d > -0.255 && d < 1.68) return true;
      if (face === tweebronnen && d < 0.25) {
        for (const recess of tweebronnenRecesses)
          if (Math.abs(u - recess.u) < recess.half && d > recess.d - 0.08) return true;
      }
    });
  }
  for (const { walls } of layensSites) {
    for (const face of walls) {
      patch(face, hermansLocal(face), 9, (u, d) => {
        if (Math.abs(u) < face.half + 0.26 && d > -0.284 && d < 1.66) return true;
        if (face === harvestSquare && u > 2.14 && u < 3.636 && d > -0.683 && d < 0.24) return true;
      });
    }
  }
  // Heilige-Geeststraat. Follow the three short walls to Bankstraat
  // and free the approaches to the two neighbouring doors at 102.
  for (const [site, start, end] of [
    [dewit, dewit.left, dewit.end], [dewitChamfer, -2.472, 0], [dewitSide, -9.923, 0],
    [grotteke, grotteke.start, grotteke.end],
  ] as const) {
    patch(site, hermansLocal(site), 12, (u, d) => {
      if (u > start - 0.256 && u < end + 0.264 && d > -0.21 && d < 1.628) return true;
    });
  }
  // Groenstraat. The old outside wall seals the covered walk to
  // both printers' doors. The steel posts remain individual fixtures.
  patch(excelsior, hermansLocal(excelsior), 11, (u, d) => {
    if (u > excelsior.left - 0.337 && u < excelsior.end + 0.332 && d > -0.22 && d < 1.835) return true;
    if (u > excelsior.reveal - 0.054 && u < excelsior.right && d > -excelsior.inset - 0.13 && d <= -0.22) return true;
  });
  patch(ecoWash, hermansLocal(ecoWash), 14, (u, d) => {
    if (u > ecoWash.start - 0.308 && u < ecoWash.end + 0.188 && d > -0.24 && d < 1.719) return true;
  });
  // The secondary roof footprint at 162 cuts into the footway. Keep
  // the splayed entrance and both short kerb returns passable.
  for (const [site, start, end] of [
    [reynaert, reynaert.left, reynaert.turn], [reynaertEntry, 0, 2.729],
    [reynaertSide, 0, 3.539], [reynaertHouse, 0, 5.376],
  ] as const) {
    patch(site, hermansLocal(site), 12, (u, d) => {
      if (u > start - 0.349 && u < end + 0.349 && d > -0.267 && d < 1.806) return true;
    });
  }
  // Recover the narrow path along the cornice and around the end
  // of the block. The fitted fixtures retain steps and kerb signs.
  patch(clubMet, hermansLocal(clubMet), 12, (u, d) => {
    if (u > clubMet.left - 0.45 && u < clubMet.right && d > -0.27 && d < 1.835) return true;
  });
  patch(clubMetSide, hermansLocal(clubMetSide), 8, (u, d) => {
    if (u > -5.261 && u < 0.364 && d > -0.27 && d < 1.835) return true;
  });
  // Gloria. Clear the old brick face including the two glazed
  // recesses. The fitted jambs and doors stop the last step.
  patch(gloria, hermansLocal(gloria), 22, (u, d) => {
    if (u > gloria.left - 0.42 && u < gloria.right + 0.42 && d > -0.33 && d < 1.97) return true;
    if (Math.min(Math.abs(u - gloria.door), Math.abs(u - gloria.hall)) < 1.078 &&
      d > -gloria.inset - 0.13 && d <= -0.33) return true;
  });
  // Heerstraat. Open the paved return around the garage. The
  // fitted walls and step close the recess at its surveyed depth.
  patch(hairConcept, hermansLocal(hairConcept), 13, (u, d) => {
    if (u > hairConcept.left - 0.4 && u < hairConcept.corner && d > -0.29 && d < 1.667) return true;
    if (u > hairConcept.corner - 0.29 && u < hairConcept.right + 0.29 &&
      d > -hairConcept.inset - 0.29 && d < 1.667) return true;
  });
  // GRB WBN 571532 and 281788 run beneath upper floors. The fine
  // wall rows keep the sides solid where a grid cell spans the drive.
  patch(maes, hermansLocal(maes), 17, (u, d) => {
    if (u > -11.591 && u < 4.671 && d > -1.709 && d < 1.802) return true;
    if (u > -11.598 && u < -7.532 && d > -10.739 && d < -1.55) return true;
  });
  patch(fikaLab, hermansLocal(fikaLab), 14, (u, d) => {
    if (u > -9.542 && u < 3.344 && d > -0.113 && d < 2.12) return true;
    if (u > 3.282 && u < 7.791 && d > -1.66 && d < 1.86) return true;
  });
  patch(interBikes, hermansLocal(interBikes), 19, (u, d) => {
    if (u > -15.529 && u < -13.102 && d > -7.457 && d < 2.71) return true;
    if (u > -13.141 && u < 6.574 && d > (u < -4.81 ? 0.431 : -0.039) && d < 2.12) return true;
  });
  // Martelarenplaats. The two real doors at 3 sit up to two metres
  // behind the old display line. Fixtures follow each angled return.
  patch(nuu, hermansLocal(nuu), 15, (u, d) => {
    if (u > -8.723 && u < 5.62 && d > -3.08 && d < 2.31) return true;
    if (u >= 5.62 && u < 13.971 && d > 0.02 - 0.205 * u && d < 2.31) return true;
  });
  // Remove the detached block on the terrace by Vlamingenstraat 2.
  // Reserve the missing corner building and follow its two east walls.
  patch(printingShop, hermansLocal(printingShop), 22, (u, d) => {
    if (u > 3.28 && u < 18.97 && d >= -10.75 && d <= 5.64) {
      const wall = d > -4.88 ? 16.42 - d * 0.87 / 4.88 : 17.29 - (d + 4.88) * 0.7 / 5.87;
      return d > -0.18 || u > wall - 0.16;
    }
    if (u < -10.26 || u > 3.28) return;
    const edge = u < -7.9 ? -8.35 + (u + 10.26) * 3.94 / 2.36 : u < -3.24 ? (u + 3.24) * 4.41 / 4.66 : 0;
    if (d > edge - 0.23 && d < edge + 1.86) return true;
  });
  // Boekhandelstraat. Free the narrow footway and the two
  // recesses. Fitted walls stop movement at the doors.
  patch(joker, hermansLocal(joker), 20, (u, d) => {
    if (u < -4.18 || u > 18.1) return;
    const inset = (u > 1.79 && u < 3.95) || u > 7.88;
    if (d > (inset ? -1.53 : -0.15) && d < 1.59) return true;
  });
  // At 13B the old cells cross the curved entrance and the mouth
  // of the drive. The fitted walls stop movement at the doors.
  patch(crelanDD, hermansLocal(crelanDD), 20, (u, d) => {
    if (u < -17.57 || u > 7 || d > 5) return;
    if (d > (u < -11.445 ? -0.72 : -2.25)) return true;
  });
  // Eikstraat. Free the coarse building cells along the kerb.
  // Continuous fixtures above the two bends retain the exact wall.
  patch(terEycken, hermansLocal(terEycken), 41, (u, d) => {
    if (u < -11.69 || u > 39.41) return;
    const edge = u < 9.12 ? 0.07 : u < 30.23 ? 0.07 + (u - 9.12) * 0.081
      : u < 34.59 ? 1.78 + (u - 30.23) * 0.22248 : 2.75 + (u - 34.59) * 0.108;
    if (d > edge - 0.097 && d < edge + 1.672) return true;
  });
  // Reopen the bakery arch and the pavement beside the pump.
  // The old straight wall crosses the diagonal entrance.
  patch(demoSpel, hermansLocal(demoSpel), 34, (u, d) => {
    if (u > -14.26 && u < -3.23 && d <= -0.27 && d > -2.97) return false;
    if (u > -3.34 && u < 18.93 && d > -0.032 && d < 2.09) return true;
    if (u > 18.89 && u < 27.81 && d > -0.18 - (u - 18.91) * 0.037 && d < 1.94) return true;
    if (u > 27.67 && u < 30.82 && d > -2.23 && d < 2.11 && u + d > 27.035) return true;
    if (u > 29.32 - (d + 2.24) * 0.04 && u < 31.381 && d > -10.77 && d <= -2.23) return true;
  });
  // Rijweg. Restore the two recesses in the old rectangular footprint.
  // Keep the beds and staircase enclosures closed on both grids.
  patch(fremozia, hermansLocal(fremozia), 24, (u, d) => {
    if (u < -10.47 || u > 20.89 || d < -6.83 || d > 6.72) return;
    if (rijwegBeds.some(([a, b, start, end]) => u > a && u < b && d > start && d < end)) return false;
    if (d < 0 && d > -6.68 && ((u > -10.12 && u < -7.23) || (u > 17.78 && u < 20.67))) return false;
    if (u > -7.26 && u < 17.804 && d > -0.12 && d < 1.748) return true;
    if (u > -6.816 && u < -2.429 && d > -2.64 && d < 0) return true;
    if (u > 13.028 && u < 17.418 && d > -2.488 && d < 0) return true;
  });
  // Ravenstraat. Clear the porch at 17–19 and the covered drive at
  // 23 up to the courtyard. The fitted fixtures follow their returns.
  patch(tokio, hermansLocal(tokio), 24, (u, d) => {
    if (u > -2.843 && u < 22.67 && d > -0.55 && d < 1.74) return true;
    if (u > -2.38 && u < 2.397 && d > -2.51 && d < 0) return true;
    if (u > 8.215 && u < 10.968 && d > -7.241 && d < 0) return true;
  });
  // Kerkstraat. Clear the obsolete display and the driveway occupied
  // by the old tile at 26. The two brick fronts have separate fixtures.
  patch(frisador, hermansLocal(frisador), 17, (u, d) => {
    if (u > -4.74 && u < 6.011 && d > 0.761 && d < 2.532) return true;
    if (u > 5.819 && u < 14.32 && d > -8.754 && d < 4.388) return true;
    if (u > 6.601 && u < 8.114 && d > -14.247 && d < -8.59) return true;
  });
  // Weygenstraat. Let the fitted brickwork and seats define the edge
  // where the old garage footprint bled onto the terrace and side drive.
  patch(xocolata, hermansLocal(xocolata), 28, (u, d) => {
    if (u > -4.26 && u < 27.54 && d > -0.015 && d < 1.921) return true;
    if (u > -6.348 && u < -3.969 && d > -9.319 && d < 1.921) return true;
  });
  // Both doors and the pavement at Doc's Bar are set behind
  // the old map edge. The angled brickwork has its own fixtures.
  patch(docsBar, hermansLocal(docsBar), 13, (u, d) => {
    if (u > -12.02 && u < 9.721 && d > -0.057 && d < 1.784) return true;
    if (u > -5.091 && u < 3.981 && d > -1.574 && d < 0.113) return true;
  });
  // Brouwersstraat. The old salon overlapped the pavement. Restore
  // its width and the open half of the carriage entrance at 5.
  patch(brouwers, hermansLocal(brouwers), 18, (u, d) => {
    if (u > -16.617 && u < 15.073 && d > -0.193 && d < 1.648) return true;
    if (u > -10.775 && u < -8.986 && d > -2.475 && d < 0.466) return true;
  });
  // Vlinderlaan. Retain the side walls but open the full landing and
  // the entrance under the gable up to the fitted glass door.
  patch(bandagisterie, hermansLocal(bandagisterie), 11, (u, d) => {
    const { left, right, porch, front } = bandagisterie;
    if (u > left && u < right && d > -0.162 && d < 2.71) return true;
    if (u > porch[0] && u < porch[1] && d > front - 0.134 && d < 0.28) return true;
  });
  // The old tile closed off both the entrance and the garage.
  patch(pharmanema, hermansLocal(pharmanema), 10, (u, d) => {
    if (u > -5.28 && u < 6.7 && d > -0.189 && d < 2.41) return true;
    if (u > pharmanema.shopEnd && u < pharmanema.right && d > pharmanema.garageBack - 0.21 && d < 0.23)
      return true;
  });
  // Blijde-Inkomststraat. Clear the jagged edge of the old wall
  // up to the iron grilles and the recessed carriage door.
  patch(fakbar, hermansLocal(fakbar), 8, (u, d) => {
    if (u > fakbar.left && u < fakbar.right && d > -0.084 && d < 1.79) return true;
  });
  // Brusselsesteenweg. The old tile at 174 fills the forecourt in
  // front of the restaurant and the drive past the timber screen.
  patch(orientHerent, hermansLocal(orientHerent), 19, (u, d) => {
    if (u < -7.92 || u > 15.99) return;
    if (d > orientHerent.front - 0.28 && d < 2.44) return true;
    if (d > -5.14 && d < -1.32 && (u > 11.05 || u < -6.47)) return true;
  });
  patch(mesAmis, hermansLocal(mesAmis), 25, (u, d) => {
    if (u < -22.45 || u > 16.87) return;
    if (d > (u < mesAmis.start ? -2.69 : -0.21) && d < 2.41) return true;
  });
  // Duigemstraat. The old footprints project across the single-track
  // bend and into both margins of the farm drive. Keep the ditch intact.
  patch(duigem, hermansLocal(duigem), 24, (u, d) => {
    if (u > -10.178 && u < 7.529 && d > -0.356 && d < 2.196) return true;
    if (u > 4.407 - d * 0.078 && u < 7.521 && d > -9.441 && d < 0.6) return true;
    if (u > -12.383 && u < 8.608 && d > -18.255 && d < -8.739 + 0.074 * u) return true;
  });
  // The generated roofs at Gezusters Grégoirestraat cover the front
  // paths and about two metres of drive. Stop at the fitted brickwork.
  patch(oliveera, hermansLocal(oliveera), 18, (u, d) => {
    if (u > -10.713 && u < 18.061 && d > -2.335 && d < 2.151) return true;
  });
  // Pleinstraat. The front edge of the gravel used to stop two
  // metres short of the glass. The door and the house steps stay solid.
  patch(naturel, hermansLocal(naturel), 14, (u, d) => {
    if (u > naturel.left - 0.39 && u < naturel.right + 0.39 && d > -0.37 && d < 2.85) return true;
    if (u > 5.91 && u < 13.57 && d > 0.43 && d < 2.96) return true;
  });
  // Peter Benoitlaan 29. Follow the chamfer around the two pots.
  // Keep the passage under the neighbouring arch open to its door.
  patch(allure, hermansLocal(allureWall), 12, (u, d) => {
    if (u > -2.42 && u < 0.31 && d > -8.67 && d < 2.36) return true;
    if (u > 0 && u < 13.03 && d > -0.31 && d < 2.37) return true;
    if (u > 0 && u < allureWall.cut && d > u - allureWall.cut - 0.34 && d < 0) return true;
    if (Math.abs(u - allureWall.arch) < 1.034 && d > -1.8 && d < 0) return true;
  });
  // Mezenlaan. Remove the old grid teeth across the uphill footway
  // and open the parking bays between the two round concrete piers.
  patch(estilo, estiloLocal, 14, (u, d) => {
    if (u > -6.39 && u < 11.39 && d > -0.38 && d < 2.55) return true;
    if (u > -6.31 && u < estilo.left && d > -1.54 && d < 0) return true;
    if (u > 3.79 && u < 10.77 && d > -5.82 && d < 0) return true;
  });
  // Kapelstraat. Clear the path between the planted strips at number
  // 20. The fitted sill and the first step keep the door closed.
  patch(vertier, vertierLocal, 6, (u, d) => {
    if (Math.abs(u - vertier.door) < 1.52 && d > -0.27 && d < 2.26) return true;
  });
  // Schoolbergenstraat. The grid crosses the corner steps. Let the
  // fitted walls and fluted columns define the edge of the pavement.
  patch(kastaar, kastaarLocal, 9, (u, d) => {
    if (u > -6.31 && u < 7.07 && d > -0.26 && d < 2.08) return true;
    if (u > -6.31 && u < kastaar.left && d > -2.1 && d > u - kastaar.left - 0.34) return true;
  });
  // Paardenstraat. Allow the last step under the yellow lintel. Keep
  // spawns and destinations out of the beds behind the fitted kerbs.
  patch(moeys, moeysLocal, 13, (u, d) => {
    const offset = Math.abs(u - moeys.door);
    if (offset < 1.9 && d > -0.72 && d < 2.35) return true;
    if (offset >= 1.9 && offset < 10 && d > 0 && d < 2.87) return false;
  });
  // Neringenweg. The coarse cells extend beyond the glass and across
  // the striped entrance rails. The fitted fixtures retain both walls.
  patch(motoutlet, motoutletLocal, 15, (u, d) => {
    if (u > motoutlet.left - 0.45 && u < 11.06 && d > -0.36 && d < 2.35) return true;
    if (u > motoutlet.right - 0.38 && u < 11.06 && d > -9.34 && d <= 0) return true;
  });
  // The rectangular roof in the tile covers two distinct recesses.
  // Keep the side porch and lower residential drive open to the path.
  patch(pharmacare, pharmacareLocal, 14, (u, d) => {
    if (u > -6.02 && u < 11.79 && d > -0.29 && d < 2.38) return true;
    if (u > pharmacare.doorU - 0.28 && u < 11.79 && d > -3.36 && d < 0) return true;
    if (u > pharmacare.right && u < 11.79 && d > -7.81 && d < 0) return true;
    if (u > -6.53 && u < pharmacare.window + 0.25 && d > -6.95 && d < 0) return true;
  });
  // Number 10 has two separate thresholds on a paved strip.
  // The nearest occupied coarse cell extends 1.9 m into the path.
  patch(sar, sarLocal, 4, (u, d) => {
    if (u > sar.left && u < sar.right && d > -1.73 && d < 2.19) return d > 0;
  });
  // The former slaughterhouse is mapped as a solid block, including
  // the glass roof and the corridor from the east arch to the shops.
  patch(sunWash, sunWashLocal, 48, (u, d) => {
    if (u > sunWash.south - 1.26 && u < sunWash.north + 1.26 && Math.abs(d - sunWash.gallery) < 5.73)
      return true;
    if (Math.abs(u - sunWash.arch) < 2.26 && d > -21.46 && d < 6.44) return true;
  });
  // The coarse wall on Middelweg extends onto the paved forecourt.
  // The shutter and hoops have their own precise collision fixtures.
  patch(herbrand, herbrandLocal, 11, (u, d) => {
    if (u > -3.76 && u < herbrand.right && d > 0 && d < 2.18) return true;
  });
  // The mapped L around the chip shop is an overhang. Walk to
  // the bus shelter from the street or the glazed door from the court.
  patch(giraffe, giraffeLocal, 11, (u, d) => {
    if (u > -5.86 && u < giraffe.right && d > giraffe.front && d < 2.57) return true;
    if (u > -6.92 && u < giraffe.side && d > -giraffe.depth && d < 0.15) return true;
  });
  // Under the house on Borstelsstraat the 1.5 m grid can include
  // both the gatepost and the lane. Fixtures bound the bicycle passage.
  patch(coureur, coureurLocal, 9, (u, d) => {
    if (u > -4.03 && u < -0.47 && d > -coureur.depth && d < 1.77) return true;
    if (u > coureur.left && u < coureur.right && d > 0.04 && d < 1.77) return true;
  });
  // The Kouterstraat grid covers the shop floor and up to 2 m
  // of the approach. Keep the two channels beyond the court intact.
  patch(louis, louisLocal, 9, (u, d) => {
    if (u > louis.left - 0.5 && u < louis.right + 0.24 && d > -0.34 && d < 2.37) return true;
    if (u > 5.84 && u < louis.right + 0.113 * d && d > 2.32 && d < 5.68) return true;
  });
  // At Dorpstraat 151 the tile joins the two houses into the drive.
  // Leave the opening under the flat and the original pavement clear.
  patch(argenta, argentaLocal, 25, (u, d) => {
    if (u > -10.707 && u < 13.845 && d > argentaFace(u) - 0.55 && d < 3.156) return true;
    if (u > 1.18 && u < (d < -9.352 ? 5.911 : 4.411) && d > -21.618 && d < 1.513) return true;
    if (u > 10.786 && u < 13.862 && d > -9.558 && d < 1.11) return true;
  });
  // The old warehouse reaches over the forecourt at 34J. Its new
  // wall fixtures run to both ends of the yard. Keep the channel intact.
  patch(go4Wall, go4Local, 31, (u, d) => {
    if (u > -6.3 && u < 29.04 && d > -0.53 && d < 2.71) return true;
    if (d < 0 && d > -18.95 && u < -3.53 + 0.451 * d && u > -6.625 + 0.451 * d) return true;
    if (d < 0 && d > -18.95 && u < 29.242 && u > 26.365 + 0.451 * Math.min(0, d + 6.191)) return true;
  });
  // The Wijgmaalsesteenweg tile projects almost a metre over the
  // pavement. The fixtures follow the recessed row and curved corner.
  patch(deBrugWall, deBrugLocal, 26, (u, d) => {
    if (u > -20.1 && u < 15.9 && d > -1.33 && d < 2.33) return true;
    if (u > 13.3 && u < 22.3 && d < 0 && d > -17.281 && u > 14.1 - 0.44 * d) return true;
  });
  // The baked box extends three metres into the recessed entry
  // on Nieuwstraat. Exact wall and screen fixtures guard the new edge.
  patch(nieuwBlock, nieuwLocal, 20, (u, d) => {
    if (u < -5.943 || u > 15.41 || d < -19.34 || d > 5.937) return;
    if (d > -0.73 || d < -16.39 || u < -3.366 || u > 11.29) return true;
    if (u > 3.681 && d > -3.873) return true;
    if (u > 7.052 && d > -6.94) return true;
  });
  // Clear the former three-storey block out of the fruit yard and
  // restore the strip around the old barn at the street bend.
  patch(pypenFarm, pypenLocal, 31, (u, d) => {
    if (u > -17.98 && u < pypenFarm.left + 0.65 && d > -2.937 && d < 10.77) return true;
    if (u > -17.263 && u < 18.961 && d > pypenFarm.gable - 0.791 && d < 10.77) return true;
    if (u > pypenFarm.wall - 0.524 && u < 5.079 && d > pypenFarm.doors - 0.517 && d < 8.67) return true;
    if (u > 3.91 && u < 19.013 && d > -0.164 && d < 8.67) return true;
    if (u > 18.917 && u < pypenFarm.right && d > 6.56 && d < 9.84) return true;
  });
  // Blandenstraat. Both landings sit behind the wall recorded in
  // the city tile. Keep a continuous route to the side drive.
  patch(kempeneers, kempeneersLocal, 17, (u, d) => {
    if (u > kempeneers.left - 1.65 && u < 12.52 && d > -0.43 && d < 2.58) return true;
    if (u > -3.179 && u < 0.923 && d > -1.89 && d <= 0) return true;
    if (u > 0.707 && u < 4.072 && d > -1.305 && d <= 0) return true;
    if (u > kempeneers.right - d * 0.046 - 0.42 && u < 12.526 && d > -9.681 && d <= 0) return true;
  });
  // The corner shop has two pavements on different bearings.
  // Reserve the glass and street furniture in fittedFrontFixtures.
  patch(hermans, hermansLocal(hermans), 6, (u, d) => {
    if (u > hermans.left - 0.27 && u < hermans.right + 0.56 && d > -0.42 && d < 2.61) return true;
  });
  patch(hermansDoor, hermansLocal(hermansDoor), 5, (u, d) => {
    if (Math.abs(u) < 1.64 && d > -0.49 && d < 2.89) return true;
  });
  patch(hermansSide, hermansLocal(hermansSide), 19, (u, d) => {
    if (u > -hermansSide.span - 0.63 && u < 0.771 && d > -0.45 && d < 2.69) return true;
  });
  // Gebroeders Massantstraat. Restore the pavement occupied by cells
  // shared with the two displays. Fixtures preserve the glass line.
  patch(flyBikes, flyBikesLocal, 9, (u, d) => {
    if (u > flyBikes.left - 0.27 && u < flyBikes.right + 0.58 && d > -0.38 && d < 2.26) return true;
  });
  // Warotstraat 4. Clear the overlapping coarse cells in front of
  // the racks and ramp and between the house and its west neighbour.
  patch(smederij, smederijLocal, 14, (u, d) => {
    if (u > -6.86 && u < 8.53 && d > -0.28 && d < 2.34) return true;
    if (u > -6.83 && u < -4.23 && d <= 0 && d > -9.19) return true;
  });
  // Vilvoordsebaan 40A. The coarse map uses the surrounding
  // rectangle. Return the entrance recess and the two triangular
  // strips outside the angled showroom to the footway.
  patch(fietsenBram, fietsenBramLocal, 19, (u, d) => {
    if (u > -6.31 && u < 9.78 && d > -0.26 && d < 2.24) return true;
    if (u > -4.661 && u < 4.19 && d > -fietsenBram.depth - 0.329 && d < 0) return true;
    if (u < 4.27 || u > 10.79 || d < -17.11 || d > 0) return;
    if (d >= -10.4 && u > fietsenBram.right - d * 3.55 / 10.4 - 0.42) return true;
    if (d < -10.4 && u > 9.21 + (d + 10.79) * 3 / 6.37 - 0.42) return true;
  });
  // Schoolstraat 18. Recover the strip of paving by the door and
  // tables which shares coarse cells with the front of the shop.
  patch(openBakker, openBakkerLocal, 8, (u, d) => {
    if (u > openBakker.left && u < openBakker.right && d > -0.346 && d < 2.08) return true;
  });
  // Fietsen Colpaert. The 1.5 m grid blocked the space between
  // the bollards and the display, and the pavement around the corner.
  patch(colpaert, colpaertLocal, 11, (u, d) => {
    if (u > -6.73 && u < 6.8 && d > -0.331 && d < 2.38) return true;
    if (d > -colpaert.depth && d < 0 && u > 5.89 - d * 0.192 && u < 8.006 - d * 0.192) return true;
  });
  // The coarse cells in the Celis court cover the entrance as
  // well as the shop wall. Recover the pavement past the planter too.
  // Fixtures stop the walk at the threshold, bicycles and brickwork.
  patch(celis, celisLocal, 14, (u, d) => {
    if (u > -5.24 && u < 3.16 && d > -0.44 && d < 2.37) return true;
    if (u > 2.76 && u < 10.83 && d > 5.57 && d < 10.13) return true;
  });
  // Eénmeilaan 24. The 1.5 m grid blocks the pavement by the tree.
  // Leave the steps and covered entry clear up to the solid fixtures.
  patch(lembrechts, lembrechtsLocal, 6, (u, d) => {
    if (u > -3.51 && u < 3.51 && d > -0.84 && d < 2.41) return true;
    if (Math.abs(u - lembrechts.house) < 0.986 && d > -lembrechts.depth && d < 0) return true;
  });
  // Only the tiled vestibule at Weldadigheidsstraat 60 is open.
  // Keep the inner doors and the stepped residential entrance solid.
  patch(weldadigheid, weldadigheidLocal, 9, (u, d) => {
    if (Math.abs(u - weldadigheid.door) < 2.4 && d > -weldadigheid.depth && d < 1.22) return true;
  });
  // Mercatorpad 9. The original wall ran across the brick piers.
  // Stop short of the diagonal glazing and the canal on the west.
  patch(lagratcia, salonLocal, 14, (u, d) => {
    if (u < -11.54 || u > 3.68 || d < -4.31 || d > 1.14) return;
    return d > (subdivisions === 1 ? -2.91 : -2.54) - u * 0.199;
  });
  patch(campusPoint(-3.7, 74.3), campusLocal, 16, (u, v) => {
    if (u >= passage.left + 0.6 && u <= passage.right + 1.5 && v >= passage.start - 1.6 && v <= passage.end + 1.6)
      return true;
  });
  patch(campusPoint(2, -19), campusLocal, 12, (u, v) => {
    const across = Math.abs(u + 0.06 + (v + 7.25) * 0.164);
    if (v < -26.9 || v > -12.2 || across > 2.6) return;
    // The full 3.2 m slab includes kerbs. Keep feet within its 2.4 m path.
    if (subdivisions === 1) return across < 1.6 ? true : undefined;
    if (v >= -25 && v <= -13.6) return across < 1.1;
  });
  // The first two padel courts replace a shed. Keep the nets and
  // fencing solid using the same fixtures as the other three courts.
  patch(kapelPoint(-3, 3), kapelLocal, 14, (u, v) => {
    if (u > -10.5 && u < 3.8 && v > -7.3 && v < 13.95) return true;
  });
  // The old arena wall filled the spaces in front of the first row.
  // Keep the new curved seating solid and the narrow return by the
  // tennis enclosure open despite rounding of the coarse building mask.
  patch(hallPoint(-45, 24), hallLocal, 38, (u, v) => {
    if (u <= -68 || u >= -19 || v <= 1.3 || v >= 42) return;
    const r = Math.hypot(u - theatre.u, v - theatre.v);
    const a = Math.atan2(v - theatre.v, u - theatre.u);
    return (
      r < theatre.inner || r > theatre.outer || a < theatre.start || a > theatre.start + theatre.angle * theatre.count
    );
  });
  patch(hallPoint(-9, -18), hallLocal, 43, (u, v) => {
    if (u > -52 && u < 1.08 && v > -24.8 && v < -15.62) return true;
    if (u >= 1.08 && u < 36 && v > -24.8 && v < -21.01) return true;
  });
  // The sports canopy has no exterior walls. Replace its rasterised
  // footprint (including grid rounding) with the individual columns.
  patch(hartPoint(shelter.u, shelter.v), hartLocal, 40, (u, v) => {
    if (Math.abs(u - shelter.u) < 29.3 && Math.abs(v - shelter.v) < 18.4) return true;
  });
  // The Kessel-Lo landing mat now has fixtures at the edges of its padding.
  patch(southMat, arenaLocal, 9, (u, v) => {
    if (Math.abs(u - southMat.u) < 4.6 && Math.abs(v - southMat.v) < 5.9) return true;
  });
}
