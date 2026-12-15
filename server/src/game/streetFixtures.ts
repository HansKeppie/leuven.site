import { fittedFrontFixtures } from '../../../shared/fittedFronts.ts';
import { breweryFixtures } from '../../../shared/deHoorn.ts';
import { approachFixtures } from '../../../shared/heverlee.ts';
import { pondFixtures } from '../../../shared/parkabdij.ts';
import { engelsFixtures, engelsObstruction } from '../../../shared/engelsPlein.ts';
import { provinceFixtures } from '../../../shared/provincieplein.ts';
import { stationRacks, stationObstacles } from '../../../shared/benedenplein.ts';
import { hooverFixtures } from '../../../shared/hooverplein.ts';
import { schoolFixtures } from '../../../shared/hogeschoolplein.ts';
import { jacobParking } from '../../../shared/jacobParking.ts';
import { bruulFixtures } from '../../../shared/bruul.ts';
import { southParking } from '../../../shared/philipsGardens.ts';
import { northParking } from '../../../shared/philipsNorth.ts';
import { rectorFurniture } from '../../../shared/rector.ts';
import { oudebaanParking } from '../../../shared/oudebaanParking.ts';
import { oudebaanFixtures } from '../../../shared/oudebaan.ts';
import { onChoirPath } from '../../../shared/margarethaplein.ts';
import { dijleFixtures } from '../../../shared/dijle.ts';
import { southernFixtures } from '../../../shared/southernGrounds.ts';
import { kapelFixtures } from '../../../shared/kapel.ts';
import { denayerBikes, denayerFixtures } from '../../../shared/denayer.ts';
import { hallFixtures } from '../../../shared/indoor.ts';
import { hertogFixtures, schoolBikes } from '../../../shared/hertogstraat.ts';
import { hartFixtures } from '../../../shared/heiligHart.ts';
import { boudewijnFixtures } from '../../../shared/boudewijn.ts';
import { skateparkFixtures } from '../../../shared/sportpleinpark.ts';
import { driveFixtures, sportpleinParking } from '../../../shared/sportpleinpad.ts';
import { fieldFixtures } from '../../../shared/arenaField.ts';
import { standFixtures } from '../../../shared/arenaStand.ts';
import { campusFixtures, campusBikes } from '../../../shared/sportcampus.ts';
import { sportkotFixtures } from '../../../shared/sportkot.ts';
import { marketDayFixtures, remyParking } from '../../../shared/beckerRemy.ts';
import { groteMarktFixtures } from '../../../shared/groteMarkt.ts';
import { squareTraffic, vismarktFixtures } from '../../../shared/vismarkt.ts';
import { diestFurniture, diestWestFixtures } from '../../../shared/diestWest.ts';
import { onStationRoad } from '../../../shared/martelarenplein.ts';
import { parkFixtures } from '../../../shared/stadspark.ts';
import { castleFixtures } from '../../../shared/arenberg.ts';
import { gardenFixtures } from '../../../shared/kruidtuin.ts';
import { vaartstraatFixtures } from '../../../shared/vaartstraatBridge.ts';
import { quayFixtures } from '../../../shared/vaartkom.ts';
import { stadiumFixtures, stadiumParking } from '../../../shared/denDreef.ts';
import { churchFixtures } from '../../../shared/sintMichiel.ts';
import { platformFixtures } from '../../../shared/spoorlijn.ts';
import { libraryFixtures } from '../../../shared/bibliotheek.ts';
import { porticoFixtures } from '../../../shared/kunsten.ts';
import { begijnhofFixtures } from '../../../shared/begijnhof.ts';
import { dimensions, footprints, livingFile } from '../../../shared/livingCity.ts';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { marketFixtures, marketTerracesPath } from '../../../shared/marketTerraces.ts';
import { streetDetailsFile, streetFixtures, type StreetLayouts } from '../../../shared/streetDetails.ts';

export function readStreetLayouts(cityStatic: string): StreetLayouts {
  function read(name: string) {
    const path = join(cityStatic, name);
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined;
  }
  const details = read(join('game', streetDetailsFile));
  return {
    tracks: read(join('game','station-tracks.json')),
    living: squareTraffic(read(livingFile) ?? []).map(rectorFurniture).map(diestFurniture).filter(
      ([kind, x, z]) => !onStationRoad(x, z, dimensions[kind][1] / 2) && !onChoirPath(kind, x, z) && !engelsObstruction(kind, x, z),
    ).concat(campusBikes, sportpleinParking, schoolBikes, denayerBikes),
    terraces: read(marketTerracesPath),
    details,
    corridorFrontage: read(join('game', 'corridor-frontage.json')),
  };
}

export function readStreetFixtures(cityStatic: string) {
  const { terraces, details, living } = readStreetLayouts(cityStatic);
  return [...marketDayFixtures(), ...remyParking.flatMap(footprints), ...oudebaanParking.flatMap(footprints), ...northParking.flatMap(footprints), ...southParking.flatMap(footprints), ...stationRacks.flatMap(footprints), ...jacobParking.flatMap(footprints), ...groteMarktFixtures(), ...vismarktFixtures(), ...diestWestFixtures(), ...breweryFixtures(), ...fittedFrontFixtures(), ...oudebaanFixtures(), ...parkFixtures(), ...bruulFixtures(), ...schoolFixtures(), ...hooverFixtures(), ...pondFixtures(), ...castleFixtures(), ...gardenFixtures(), ...quayFixtures(), ...engelsFixtures(), ...vaartstraatFixtures(), ...libraryFixtures(), ...platformFixtures(), ...approachFixtures(), ...stationObstacles, ...provinceFixtures(), ...stadiumFixtures(), ...sportkotFixtures(), ...campusFixtures(), ...standFixtures(), ...fieldFixtures(), ...driveFixtures(), ...skateparkFixtures(), ...boudewijnFixtures(), ...hartFixtures(), ...hertogFixtures(), ...hallFixtures(), ...denayerFixtures(), ...kapelFixtures(), ...southernFixtures(), ...dijleFixtures(), ...churchFixtures(), ...stadiumParking.flatMap(footprints), ...porticoFixtures(), ...begijnhofFixtures(), ...marketFixtures(terraces), ...streetFixtures(details), ...(living ?? []).flatMap(footprints)];
}
