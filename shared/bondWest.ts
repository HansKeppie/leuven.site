import arcades from './bondArcades.json' with { type: 'json' };
import terminus from './bondEnd.json' with { type: 'json' };
import boutique from './bondEast.json' with { type: 'json' };
import square from './bondSquare.json' with { type: 'json' };
import station from './bondStation.json' with { type: 'json' };
import gallery from './bondGallery.json' with { type: 'json' };
import crossing from './bondCrossing.json' with { type: 'json' };
import theatre from './bondTheatre.json' with { type: 'json' };
import plan from './bondWest.json' with { type: 'json' };
import { street } from './shopStreet.ts';

function block(data: typeof plan | typeof theatre | typeof crossing | typeof arcades | typeof gallery | typeof station | typeof square | typeof boutique | typeof terminus) {
  const line = street(data);
  const displays = data.fronts.map(([name, trade, a, b, u, d]) =>
    line.display(name, trade, Number(a), Number(b), Number(u), Number(d)),
  );
  return { centre: line.point(data.centre), displays };
}
export const { centre: bondCentre, displays: bondDisplays } = block(plan);
export const { centre: theatreCentre, displays: theatreDisplays } = block(theatre);
export const { centre: crossingCentre, displays: crossingDisplays } = block(crossing);
export const { centre: arcadesCentre, displays: arcadesDisplays } = block(arcades);
export const { centre: galleryCentre, displays: galleryDisplays } = block(gallery);
export const { centre: stationCentre, displays: stationDisplays } = block(station);
export const { centre: squareCentre, displays: squareDisplays } = block(square);
export const { centre: boutiqueCentre, displays: boutiqueDisplays } = block(boutique);
export const { centre: terminusCentre, displays: terminusDisplays } = block(terminus);
export const bondPassages = terminus.passages.map(([index, left, right, depth, height]) => {
  const site = terminusDisplays[index];
  const u = (left + right) / 2;
  const opening = {
    ...site,
    x: site.x + Math.cos(site.yaw) * u,
    z: site.z - Math.sin(site.yaw) * u,
    width: right - left,
  };
  return { site, opening, left, right, depth, height, grade: Number(terminus.fronts[index][6]) };
});
export const terminusStands = terminus.stands;
export const boutiqueStands = boutique.stands;
export const squareStands = square.stands;
export const stationStands = station.stands;
export const galleryStands = gallery.stands;
export const galleryTables = gallery.tables;
export const arcadesStands = arcades.stands;
export const theatreStands = theatre.stands;
export const crossingStands = crossing.stands;
export const allBondDisplays = [...bondDisplays, ...theatreDisplays, ...crossingDisplays, ...arcadesDisplays, ...galleryDisplays, ...stationDisplays, ...squareDisplays, ...boutiqueDisplays, ...terminusDisplays];
