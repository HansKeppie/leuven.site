import { setHidden } from './visibility.ts';
import { chalkCourse } from './chalkCourse.ts';
import { pavingDoor } from './roomOverlay.ts';
import { nearWestBridge, westBridgeRoof, westBridgeCeiling, WestBridgeTravel } from '../../../shared/rennes.ts';
import { spoed, spoedArrival, emergencyRoom } from '../../../shared/spoed.ts';
import { kater, katerArrival, jazzRoom, katerDoor, katerSteps } from '../../../shared/kater.ts';
import { via, viaArrival, travelCafe, viaDoor, viaSteps } from '../../../shared/via.ts';
import { stan, stanArrival, stanRoom, stanSteps } from '../../../shared/stan.ts';
import { zarza, zarzaArrival, zarzaLevel, glassRoom, zarzaDoor, zarzaSteps } from '../../../shared/zarza.ts';
import { valck, valckArrival, musselRoom, valckDoor, valckSteps } from '../../../shared/valck.ts';
import { trente, trenteArrival, latticeRoom, trenteDoor, trenteSteps } from '../../../shared/trente.ts';
import { taste, tasteArrival, salon, tasteDoor, tasteSteps } from '../../../shared/taste.ts';
import { otomat, otomatArrival, pizzaHall, otomatDoor, otomatSteps } from '../../../shared/otomat.ts';
import { nosh, noshArrival, bagelBar, noshDoor } from '../../../shared/nosh.ts';
import { staal, steelArrival, steelCafe, steelDoor } from '../../../shared/staal.ts';
import { guzziDoor, guzziArrival, trattoria } from '../../../shared/guzzi.ts';
import { guzzi } from '../../../shared/fittedFronts.ts';
import { mok, mokArrival, mokBar, mokDoor } from '../../../shared/mok.ts';
import { madmum, coffeeArrival, coffeeDoor, coffeeHouse } from '../../../shared/madmum.ts';
import { besloten, comicArrival, comicDoor, comicShop } from '../../../shared/comics.ts';
import { peacockRoom, raffat, raffatArrival, raffatLevel, raffatPace } from '../../../shared/raffat.ts';
import { baracca, pizzaArrival, pizzaDoor, pizzeria } from '../../../shared/baracca.ts';
import { squareClues, squareStart } from './squareClues.ts';
import { waferMenu, waferPickup } from './waferDelivery.ts';
import { sampleStreetWind } from '../engine/streetWind.ts';
import { prepareTurn, turnTextures } from './turnPrograms.ts';
import { prepareCivicTurn, prepareLanding, prepareStationTraffic, streetPrograms, streetTileBudget } from './streetPrograms.ts';
import { streetHidden, type StreetView, type HiddenWindow } from './roomVisibility.ts';
import { closeUpCamera } from '../engine/closeUp.ts';
import { fruitStand, marketBag } from './marketBag.ts';
import { diningSpot, tableMemory } from './tableMemory.ts';
import { puzzleSpot, windowPuzzle } from './windowPuzzle.ts';
import { framedShop } from './shopWalk.ts';
import { SpiralTravel, spiralHeading } from '../../../shared/stationSpiral.ts';
import { stationSpiral } from './stationSpiral.ts';
import { cafeSeat, cafeLift, grandCafe, hoornWalk, inCafe, nearHoorn, cafeOpening, brewingHall, inHall, hallOpening, hallLift } from '../../../shared/hoornVisit.ts';
import { brewerySeats, breweryLocal } from '../../../shared/deHoorn.ts';
import { abbeySeats } from '../../../shared/parkabdij.ts';
import { sluiceSeats } from '../../../shared/sluispark.ts';
import { engelsCeiling, engelsRoof } from '../../../shared/engelsPlein.ts';
import { provinceRoof } from '../../../shared/provincieplein.ts';
import { provinceSquare } from './provincieplein.ts';
import { lowerSquare } from './benedenplein.ts';
import { stationRacks, stationCeiling } from '../../../shared/benedenplein.ts';
import { hooverSeats } from '../../../shared/hooverplein.ts';
import { hooverFountain } from './hooverplein.ts';
import { schoolSeats } from '../../../shared/hogeschoolplein.ts';
import { hallRoof } from '../../../shared/lakenhal.ts';
import { jacobParking } from '../../../shared/jacobParking.ts';
import { jacobRoof } from '../../../shared/jacobsplein.ts';
import { southParking } from '../../../shared/philipsGardens.ts';
import { underpassCeiling } from '../../../shared/hoegaard.ts';
import { northParking } from '../../../shared/philipsNorth.ts';
import { standInBasket } from './basketMotion.ts';
import { views as balloonViews } from './balloon.ts';
import { lostCar } from './lostCar.ts';
import { oostStart } from './oostWalk.ts';
import { navigationLanguage } from './navigationLanguage.ts';
import { oudebaanParking } from '../../../shared/oudebaanParking.ts';
import { valducRoof } from '../../../shared/valduc.ts';
import { pharmacyRoof } from '../../../shared/spaanseKroon.ts';
import {
  onSquare,
  arrival as marketArrival,
  boarding,
  nearGate,
  inLane,
  pitch as marketPitch,
} from '../../../shared/kerstmarkt.ts';
import { christmasMarket } from './kerstmarkt.ts';
import { butterflyTrail } from './butterflies.ts';
import { potteryWorkbench } from './pottery.ts';
import {
  gardenSeats,
  gardenPoint,
  localGarden,
  gardenWalk,
  glasshouse,
  inGarden,
  atGate,
  fromGate,
  orangerie,
  type Glasshouse,
} from '../../../shared/kruidtuin.ts';
import { botanicalGarden } from './kruidtuin.ts';
import { atPier, landing, lookoutSeats, quaySeats } from '../../../shared/vaartkom.ts';
import { vaartkom } from './vaartkom.ts';
import { lessonAction, changeHands, advanceLesson, handover, lesson } from './lesson.ts';
import { destination as boatBerth, launchAt, crossDeck, transferBoat, dockLabel, inReach } from './mooring.ts';
import { castOff, boatYaw, cruiseStatus, steer, gates, recoverBoat, type Cruise } from './boating.ts';
import {
  frames,
  galleryPoint,
  galleryWalk,
  museum,
  museumArrival,
  foyer,
  theatre,
  theatreArrival,
  viewingSpot,
} from '../../../shared/kunsten.ts';
import { kunsten } from './kunsten.ts';
import { theatreProgramme } from './foyer.ts';
import { postcards } from './postcards.ts';
import { sunsetOuting } from './sunset.ts';
import { BakeryRound } from './deliveries.ts';
import {
  audience, entranceHall, fanlightView, fountainView, fonskeSite, hotelApproach, hotelSeats, inspectingFanlight, tafelrondView,
} from '../../../shared/groteMarkt.ts';
import hallPlan from '../../../shared/onthaal.json' with { type: 'json' };
import { atStation, stationDoor, stops as stations } from '../../../shared/spoorlijn.ts';
import {
  forecourt as stadiumGate,
  ground as field,
  stadiumRoof,
  stairsLift,
  byGate,
  inGround,
  stadiumParking,
} from '../../../shared/denDreef.ts';
import {
  churchArrival,
  churchPoint,
  churchLocal,
  churchRoof,
  churchSteps,
  atChurch,
  churchViews,
  naveWalk,
  church,
} from '../../../shared/sintMichiel.ts';
import { landingResult, distanceToCentre } from './precisionLanding.ts';
import { carillon } from './carillon.ts';
import { organConsole } from './organ.ts';
import { sintMichiel, naveLayer } from './sintMichiel.ts';
import { garages } from './motorcycles.ts';
import { bikeLights, instruments } from './instruments.ts';
import { poleVault } from './poleVault.ts';
import { athletics } from './athletics.ts';
import { denDreef } from './denDreef.ts';
import { railway } from './railway.ts';
import { fromPlatform, heverleeTransfer, rampJoin } from './heverleeTransfer.ts';
import { entranceGuide, pictureQuiz } from './leeszaal.ts';
import { university, hallLayer } from './bibliotheek.ts';
import {
  libraryArrival,
  hallEntrance,
  localLibrary,
  libraryRoof,
  readingWalk,
  readingHeight,
  type LibraryVisit,
} from '../../../shared/bibliotheek.ts';
import { fittingRoom, innoView } from './wardrobe.ts';
import { winkelstraten } from './winkelstraten.ts';
import { groteMarkt } from './groteMarkt.ts';
import { streetGuitar } from './streetGuitar.ts';
import { coinInHand, COIN_GESTURE, COIN_RELEASE } from './coinPose.ts';
import { coinAim } from './coinAim.ts';
import { gameAsset } from './assets.ts';
import { woensdag } from './woensdag.ts';
import { vismarkt } from './vismarkt.ts';
import { brewery } from './deHoorn.ts';
import { cafeChairs, departure, pickup, vismarktView, terraceView } from '../../../shared/vismarkt.ts';
import { parkPiano } from './parkPiano.ts';
import { stadspark } from './stadspark.ts';
import {
  deckHeight,
  bandstand,
  stagePoint,
  localStage,
  nearStage,
  stageLift,
  stageWalk,
  parkSeats,
  parkView,
  pondView,
  stageView,
  steps,
} from '../../../shared/stadspark.ts';
import { arenberg } from './arenberg.ts';
import {
  castleArrival,
  parkStop,
  castleWalk,
  atGate as nearCastleGate,
  gateCamera,
  gateLift,
  boardingLawn,
  millBank,
  court,
  gateway,
} from '../../../shared/arenberg.ts';
import { begijnhof } from './begijnhof.ts';
import {
  courses,
  diningTables,
  outside,
  pendants,
  replacesPost,
  type DiningTable,
} from '../../../shared/muntstraat.ts';
import { restaurantStreet } from './muntstraat.ts';
import { chairs, dinnerTrail, towardNextTable } from './dining.ts';
import { bikeRacks, type ParkedBike } from './bikeRack.ts';
import { bikeStart, canRemount, cycleMotion, cycleStep, dismount, mount, parkBike, type Cycle } from './cycling.ts';
import { circuitMenu, type StationCircuit } from './stationCircuit.ts';
import { stationHotels } from './stationHotels.ts';
import { shopSites } from './shopSites.ts';
import { liftControls, ceiling } from './gliderLift.ts';
import { byBrewery, inBrewery, localBrewery, stella, visitorCamera, visitorWalk } from '../../../shared/stella.ts';
import { brewery as stellaTour } from './stella.ts';
import { barboek, werf } from '../../../shared/fittedFronts.ts';
import { lunchRoom, lunchArrival, lunchDoor } from '../../../shared/lukemieke.ts';
import { domus, domusArrival, domusDoor, taproom, tapSteps } from '../../../shared/domus.ts';
import { espressoBar } from './espressoBar.ts';
import { pizzaOven } from './pizzaOven.ts';
import { musselLayer } from './musselLid.ts';
import { bagelLayer } from './bagelOrder.ts';
import { musselService } from './musselService.ts';
import { bagelCounter } from './bagelCounter.ts';
import { lunchGame } from './lunchGame.ts';
import { comicAlbum } from './comicAlbum.ts';
import { issueCard } from './issueCard.ts';
import { reservationCard } from './reservationCard.ts';
import { reservationLayer } from './reservation.ts';
import { tableCards } from './tableCards.ts';
import { bookmarkGame } from './bookmarkGame.ts';
import { serveCoffee } from './coffeeSurface.ts';
import { atCoffeeBar, bookArrival, bookDoor, bookshop } from '../../../shared/barboek.ts';
import { cafePace, deWerf } from '../../../shared/werf.ts';
import { aislePoint, cafeArrival, seatTaken, windowSeat, type WindowChair } from '../../../shared/werfSeats.ts';
import { cafeCamera, cafeLevel, cafeMotion, taproomCamera } from './cafeStairs.ts';
import { chipShop, pepas } from '../../../shared/pepas.ts';
import { noor } from './friesDelivery.ts';
import { entranceFocus } from './entranceFocus.ts';
import { friesTicket } from './friesTicket.ts';
import { trayService } from './trayService.ts';
import { orderCounter } from './chipOrders.ts';
import { shopExposure } from './shopExposure.ts';
import { frituur } from './pepas.ts';
import { chipCustomers } from './chipCustomers.ts';
import { shopRooms } from './shopRooms.ts';
import { chocolateCounter } from './chocolates.ts';
import { doorstep, nearVenue, shopWalk, type Venue } from './venues.ts';
import {
  squareLights,
  squarePlantings,
  tempoSeats,
  remy,
  remyParking,
  marketHours,
  openSquare,
  marketEntrance,
  tempoView,
  iceView,
  flowerTable,
} from '../../../shared/beckerRemy.ts';
import { terrace, type CafeSeat } from './terrace.ts';
import { rooks } from './skyline.ts';
import { districts } from './districts.ts';
import { highStreets } from './highStreets.ts';
import { kritieke } from './kritieke.ts';
import { stadhuis } from './stadhuis.ts';
import { pieterskerk } from './pieterskerk.ts';
import { type Tier } from '../engine/device.ts';
import { StreetParking, parkedApproach, type Bay } from './streetParking.ts';
import { overlaps, parkedCar } from './parkedCar.ts';
import { population } from './population.ts';
import { followCamera } from './follow.ts';
import { streetConditions, streetWeather, rainLevel } from './livingTime.ts';
import { streetTransit } from './livingTransit.ts';
import { livingCity } from './livingCity.ts';
import * as THREE from 'three';
import type { Engine } from '../engine/engine.ts';
import { STREET_LAMP_LIGHTS, U } from '../engine/env.ts';
import { h } from '../ui/dom.ts';
import { ticketHallCover } from '../engine/rainCover.ts';
import { stationPrints } from './stationPrints.ts';
import { clinicDrips } from './clinicDrips.ts';
import { canvasRunoff } from './canvasRunoff.ts';
import { awningRain } from './awningRain.ts';
import { tyreSpray } from './tyreSpray.ts';
import { streetRain } from './streetRain.ts';
import { impactEffects, type Impact } from './impact.ts';
import { riderFall } from './riderFall.ts';
import { GameAudio } from './audio.ts';
import { moveStick } from './moveStick.ts';
import { driveBrake } from './driveBrake.ts';
import { boardingPoint, type Boarding } from './busTrip.ts';
import { busPlanner, walkFromStop } from './busPlanner.ts';
import { audioControls } from './audioControls.ts';
import { loadStreetMaterials, loadStreetStone, loadTownHallRelief } from './materials.ts';
import { streetTurf } from './streetTurf.ts';
import './street.css';
import './chocolates.css';
import './windowPuzzle.css';
import { Traversal } from './traversal.ts';
import { multiplayer } from './multiplayer.ts';
import { contactShadows } from './contact.ts';
import { shopMirror } from './shopMirror.ts';
import { cabinLook } from './cabinLook.ts';
import { driverWindow } from './windowWater.ts';
import { reverseLights } from './reverseLights.ts';
import { rearMirror } from './rearMirror.ts';
import { poseQueue } from './poseQueue.ts';
import { wetHeadlights } from './wetHeadlights.ts';
import { streetActorShadows } from './streetLighting.ts';
import { bandagisterie, filosofia, lukemieke, mediterranee, vlinderPaving, wilseleLevel } from '../../../shared/fittedFronts.ts';
import { streetSky } from './streetSky.ts';
import { addShopfronts } from './shopfronts.ts';
import { addCentralStorefronts } from './leuvenCentralFronts.ts';
import { addLeuvenStreetscape } from './leuvenStreetscape.ts';
import { addMechelsestraatShops } from './mechelsestraatShop.ts';
import { addMechelsestraat } from './mechelsestraat.ts';
import { addStreetDetails } from './streetDetails.ts';
import type { StreetLayouts } from '../../../shared/streetDetails.ts';
import { addMarketTerraces } from './streetPropsFinish.ts';
import { streetMinimap } from './minimap.ts';
import { createStreetProp } from './art.ts';
import { parkedShadows } from './parkedShadows.ts';
import { nearbyProps, placeLamp, type StreetProp } from './nearbyProps.ts';
import { excursions, entrance, type Outing } from './excursions.ts';
import { jumpFrom, jumpShadow } from './jump.ts';
import { guide, guideDirections, mapMarker, type Marker } from './guide.ts';
import { pavementTrail } from './pavement.ts';
import { actionPress } from './actionPress.ts';
import { thermalCue } from './thermalCue.ts';
import { flightTips } from './flightTips.ts';
import { walkTips } from './walkTips.ts';
import { keyboardLayout } from './keyboardLayout.ts';
import { actionKeys } from './actionKeys.ts';
import { gamepad, navigateGuide } from './gamepad.ts';
import { streetSpeech } from './streetSpeech.ts';
import { localProgress } from './localProgress.ts';
import { lookSettings } from './cameraLook.ts';
import { bikeLens } from '../engine/bikeLens.ts';
import { travelMotion } from './travelMotion.ts';
import { copyLocation, linkedView } from './locationLink.ts';
import { stairMotion, stepPace } from './churchStairs.ts';
import { clueLight } from './clueLight.ts';
import { galleryCamera } from './galleryCamera.ts';
import { canResume, resumeGround, type returnPoints } from './returnPoint.ts';
import {
  moveRunner,
  STREET_EYE_HEIGHT,
  type Explorer,
  type Point,
  type RoamDrop,
  type StreetLightMode,
} from '../../../shared/game.ts';

declare const __STREET_LAYOUTS__: StreetLayouts;
export function enterStreet(
  en: Engine,
  start: RoamDrop,
  leave: () => void,
  streets: readonly [string, number, number][],
  link: (drop: RoamDrop) => void,
  memory: ReturnType<typeof returnPoints>,
  resuming: boolean,
  mapPin?: Marker,
) {
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(72, 1, 0.06, 2300);
  scene.background = new THREE.Color(0xadc2bb);
  const fog = (scene.fog = new THREE.FogExp2(0xadc2bb));
  const ambient = new THREE.HemisphereLight();
  scene.add(en.city.group, cam, ambient);
  const atmosphere = en.sky.clone();
  atmosphere.onBeforeRender = en.sky.onBeforeRender;
  scene.add(atmosphere);
  const sun = new THREE.DirectionalLight();
  sun.layers.enable(musselLayer);
  ambient.layers.enable(musselLayer);
  sun.layers.enable(bagelLayer);
  ambient.layers.enable(bagelLayer);
  sun.layers.enable(reservationLayer);
  ambient.layers.enable(reservationLayer);
  scene.add(sun);
  const sky = streetSky(fog, sun, ambient);
  const clueChanged = clueLight();
  const oldDof = en.post.dof,
    oldEdges = en.post.edgeK;
  en.post.dof = 0;
  en.post.edgeK = 0;
  const previous = {
    traffic: U.uTrafficOn.value,
    plain: U.uPlain.value,
    xray: U.uXray.value,
    focus: U.uFocusDist.value,
  };
  const cancel = new AbortController(),
    { signal } = cancel;
  U.uStreet.value = 1;
  void loadStreetMaterials(en.r);
  void loadStreetStone(en.r).catch(() => {});
  U.uTrafficOn.value = U.uXray.value = U.uPlain.value = U.uShadowOn.value = U.uReflOn.value = 0;
  U.uFocusDist.value = 20;
  const audio = new GameAudio();
  const source = __STREET_LAYOUTS__;
  const layouts = { ...source, living: source.living?.concat(squarePlantings, remyParking, stadiumParking, oudebaanParking, northParking, southParking, jacobParking, stationRacks) };
  const parking = new StreetParking(layouts.living ?? []);
  parking.addMotors();
  let parkedOffer: Bay | undefined;
  const facesDoor = entranceFocus();
  const traversal = new Traversal(
    en.city.version,
    signal,
    layouts,
    (x, z) => en.city.height(x, z),
    en.city.streetDecks(),
    en.city.meta.pedestrianGrades,
    parking.fixtures,
  );
  // Hold the layout for the visit. A stall must never appear around a
  // walker at opening time. Keep the existing flower-market link playable.
  traversal.remyMarket = marketHours(new Date()) || Math.hypot(start.x - marketEntrance.x, start.z - marketEntrance.z) < .02;
  // The modelled turf is level, about half a metre above the terrain
  // scan at midfield. Keep shoes on it after the final glider flare.
  const baseFloor = (x: number, z: number) =>
    Math.abs(x - field.x) < 70 && Math.abs(z - field.z) < 70 && inGround({ x, z })
      ? field.y
      : traversal.height(x, z, en.city.height(x, z));
  // Model placement still samples the underlying ground. Walkers
  // follow the elevated terrace only while the fitted house is in view.
  let vlinderHouse: THREE.Object3D | undefined;
  const floor = (x: number, z: number) => {
    const ground = baseFloor(x, z);
    if (U.uWilseleDrive.value.w) return wilseleLevel(x, z, ground);
    if (Math.abs(x - bandagisterie.x) > 13 || Math.abs(z - bandagisterie.z) > 13) return ground;
    if (!vlinderHouse?.parent) vlinderHouse = scene.children.find(child => child.name === bandagisterie.file);
    return vlinderHouse?.children.length ? vlinderPaving(x, z, vlinderHouse.position.y, ground) : ground;
  };
  const spiral = new SpiralTravel();
  const bridgeTravel = new WestBridgeTravel();
  const initialView = linkedView(new URLSearchParams(location.search));
  bridgeTravel.update(start, initialView.level);
  const playerFloor = (x: number, z: number) => bridgeTravel.upper && nearWestBridge(x, z)
    ? traversal.streetLevel(x, z, en.city.height(x, z))
    : spiral.height(x, z) ?? floor(x, z);
  const clearSpiral = stationSpiral(scene);
  const follow = followCamera(scene, playerFloor),
    rain = streetRain(scene),
    spray = tyreSpray(scene),
    canopy = awningRain(scene),
    runoff = canvasRunoff(scene, floor),
    platformDrips = clinicDrips(scene, floor),
    prints = stationPrints(scene, floor);
  const prepareMesh = prepareLanding(en.r, scene, cam, () => en.post.rt, en.city.streetGround(), follow.model.root, signal);
  const turf = streetTurf(scene, floor, (x, z) => traversal.canPlant(x, z));
  // The ground can finish loading on the very first movement frame.
  prepareMesh(turf.mesh, 'uniforms');
  // The full 30CC building replaces the old ground-floor shopfront.
  const central = (layouts.details?.centralStorefronts ?? []).filter((s) => s.id !== 'schouwburg');
  const leuvenStreetscape = addLeuvenStreetscape(
    scene,
    floor,
    layouts.corridorFrontage,
    layouts.details?.civicFurnishings,
  );
  const motion = travelMotion();
  const rideExposure = bikeLens();
  let reduced = motion.reduced;
  const stepMotion = stairMotion(playerFloor);
  const galleryEye = galleryCamera();
  const werfMotion = cafeMotion(playerFloor);
  const viaMotion = cafeMotion(playerFloor, viaSteps);
  const katerMotion = cafeMotion(playerFloor, katerSteps);
  const stanMotion = cafeMotion(playerFloor, stanSteps);
  const zarzaMotion = cafeMotion(playerFloor, zarzaSteps);
  const valckMotion = cafeMotion(playerFloor, valckSteps);
  const latticeMotion = cafeMotion(playerFloor, trenteSteps);
  const salonMotion = cafeMotion(playerFloor, tasteSteps);
  const hallMotion = cafeMotion(playerFloor, otomatSteps);
  const tapMotion = cafeMotion(playerFloor, tapSteps);
  const stadium = denDreef(
    scene,
    audio,
    () => {
      en.sDirty = true;
      propTick = -Infinity;
    },
    reduced,
  );
  const playFountain = hooverFountain(scene, floor, reduced);
  const tracks = athletics(scene, floor, () => {
    en.sDirty = true;
  });
  const football = stadium.match;
  let pendingMatch: 'free' | 'penalties' | undefined;
  const clearProvince = provinceSquare(scene, traversal.terrace);
  const clearLowerSquare = lowerSquare(scene, (x, z) => en.city.height(x, z));
  const rail = railway(
    scene,
    (x, z) => en.city.height(x, z),
    audio,
    () => {
      en.sDirty = true;
      propTick = -Infinity;
    },
    leuvenStreetscape.shed,
  );
  const shopfronts = addShopfronts(
    en.r,
    cam,
    scene,
    floor,
    signal,
    new Set(central.flatMap((shop) => shop.replaces ?? [])),
  );
  const centralStorefronts = addCentralStorefronts(scene, floor, central);
  const terraces = addMarketTerraces(scene, floor, layouts.terraces, central);
  const restaurantSeats = diningTables.flatMap(chairs);
  const hof = begijnhof(scene, () => {
    en.sDirty = true;
    propTick = -Infinity;
  });
  let reading: LibraryVisit | undefined;
  let nave: { view: number } | undefined, churchPending: boolean | undefined;
  let churchDismissed = false;
  const sanctuary = sintMichiel(scene, () => {
    en.sDirty = true;
    propTick = -Infinity;
  });
  const library = university(
    scene,
    () => {
      en.sDirty = true;
      propTick = -Infinity;
    },
    leuvenStreetscape.library,
  );
  const shoppingStreets = winkelstraten(scene, floor, signal, () => {
    en.sDirty = true;
  });
  const musician = streetGuitar(scene, floor, (x, z, a, b) => traversal.soundOccluded(x, z, a, b));
  const mainSquare = groteMarkt(
    scene,
    floor,
    () => {
      en.sDirty = true;
      propTick = -Infinity;
    },
    leuvenStreetscape.tafelrond,
  );
  const fishMarket = vismarkt(scene, floor, () => {
    en.sDirty = true;
    propTick = -Infinity;
  });
  const hoorn = brewery(scene, () => {
    en.sDirty = true;
    propTick = -Infinity;
  }, floor);
  const musicPark = stadspark(scene, floor, () => {
    en.sDirty = true;
    propTick = -Infinity;
  });
  const park = arenberg(scene, floor, () => {
    en.sDirty = true;
    propTick = -Infinity;
  });
  const prepareSpare = (meshes: THREE.Mesh[], portraits?: () => THREE.Texture[] | undefined) =>
    prepareTurn(en.r, scene, cam, () => en.post.rt, signal, meshes, portraits);
  const lane = restaurantStreet(scene, floor, diningTables, restaurantSeats, (lamps) => prepareSpare([lamps]));
  const dinner = dinnerTrail(restaurantSeats);
  const soundWall = (x: number, z: number, a: number, b: number) => traversal.soundOccluded(x, z, a, b);
  const cafes = terrace(
    scene,
    [
      ...terraces.seats,
      ...restaurantSeats,
      ...quaySeats().map((seat) => ({ ...seat, bench: true })),
      ...gardenSeats().map((seat) => ({ ...seat, bench: true })),
      ...parkSeats().map((seat) => ({ ...seat, bench: true })),
      ...cafeChairs(),
      ...tempoSeats(),
      ...hotelSeats.map((seat) => ({ ...seat })),
      ...schoolSeats(),
      ...hooverSeats,
      ...sluiceSeats,
      ...abbeySeats,
      ...lookoutSeats().map((seat) => ({ ...seat, bench: true })),
      ...brewerySeats(),
    ],
    floor,
  );
  type Order = { table: DiningTable; side: number; served: boolean };
  let order: Order | undefined;
  let seated: (RoamDrop & { window?: { chair: WindowChair; pitch: number } }) | undefined;
  let seatFacing = 0;
  let cycle: Cycle | undefined;
  let lastRide: Cycle['taken'];
  const racks = bikeRacks(playerFloor);
  let parkedBike: ParkedBike | undefined = racks.restore();
  let take: ReturnType<typeof people.offer>;
  let motorBrake = false;
  let bikeHint = 0,
    bellAt = -Infinity;
  const storefronts = shopSites(signal);
  const living =
    layouts.living &&
    livingCity(
      scene,
      floor,
      layouts.living,
      false,
      signal,
      layouts.terraces,
      (x, z) => en.city.nearbyStreetWater(x, z),
      storefronts,
      parking,
    );
  const climate = living && streetWeather();
  const streetDetails = addStreetDetails(scene, floor, layouts);
  const mechelsestraat = addMechelsestraat(scene, floor, layouts.details?.mechelsestraat);
  const mechelsestraatShops = addMechelsestraatShops(scene, floor, layouts.details?.mechelsestraat);
  const bicycleShadows = parkedShadows();
  let propTick = -Infinity;
  const propTemplates = new Map<string, THREE.Group>(),
    visibleProps = new Map<number, THREE.Group>();
  const nearby = new Set<number>();
  let props: StreetProp[] = [];
  let propsAt = nearbyProps(props);
  void fetch('/city/street-props.json?v=' + encodeURIComponent(en.city.version), { signal })
    .then((r) => (r.ok ? r.json() : []))
    .then((list: typeof props) => {
      // Remove bicycles intersecting the trolley rack on Weldadigheidsstraat,
      // the hoops at Middelweg 52, the stands by Doc's Bar, the row on
      // Eikstraat, the Vlinderlaan terrace, Crelan and Pharmanema's garage. Move Ma Hua's lamp to the arch.
      props = list.filter(([kind, x, z]) => kind !== 'barrier' && kind !== 'crate' &&
        !(kind === 'bike' && ((x === 3165.8 && z === 1722.65) ||
          (x === -46.58 && z === -1568.79) || (x === 69.85 && z === -1812.55) ||
          (x === 252.4 && z === 1030.82) || (x === -593.86 && z === 2350.02) ||
          (x === 126.33 && z === 124.37) || (x === -595.17 && z === 2357.18) || (x === -594.9 && z === 2355) || (x === -839.36 && z === -241.27))) &&
        !(kind === 'wall-lamp' && x === 100.85 && z === 113.76));
      props.forEach(([kind, x, z, angle], i) => {
        if (kind === 'bike') parking.addProp(x, z, (angle * Math.PI) / 180, i);
      });
      props.forEach(placeLamp);
      propsAt = nearbyProps(props);
      propTick = -Infinity;
    })
    .catch(() => {});
  const rooms = shopRooms(scene, floor);
  const reflectHeadlights = wetHeadlights();
  const reversing = reverseLights();
  const glassRain = driverWindow();
  const customers = chipCustomers(scene, floor, audio);
  const fries = frituur(scene, floor, (mesh) => en.r.compileAsync(mesh, cam, scene));
  const exposure = shopExposure();
  const factory = stellaTour(scene, () => {
    en.sDirty = true;
    propTick = -Infinity;
  });
  let lastRoom: typeof pepas | typeof grandCafe | typeof stella | Venue | Glasshouse | typeof museum | LibraryVisit | typeof church | undefined;
  let showPrint = false;
  const windows = highStreets(scene, baseFloor, signal, storefronts, prepareMesh);
  const areas = districts(scene, floor);
  const flock = rooks();
  flock.position.set(424, floor(424, 144) + 18, 144);
  scene.add(flock);
  const townHall = stadhuis(scene);
  const hospital = kritieke(scene, () => {
    en.sDirty = true;
  }, prepareMesh);
  const southPortal = pieterskerk(scene);
  const forecourt = stationHotels(scene, floor);
  const arts = kunsten(
    scene,
    centralStorefronts.group,
    () => {
      en.sDirty = true;
      propTick = -Infinity;
    },
    reduced,
  );
  const garden = botanicalGarden(
    scene,
    floor,
    () => {
      en.sDirty = true;
      propTick = -Infinity;
    },
    reduced,
  );
  const harbour = vaartkom(
    scene,
    () => {
      en.sDirty = true;
    },
    reduced,
  );
  let boat: Cruise | undefined,
    launchPending = false,
    lastHorn = -Infinity;
  let bestRun = 0;
  try {
    const saved = Number(localStorage.getItem('leuven.vaartkom'));
    if (Number.isFinite(saved) && saved > 0) bestRun = saved;
  } catch {
    /* Private session */
  }
  const winter = christmasMarket(scene, floor, reduced, () => {
    en.sDirty = true;
    propTick = -Infinity;
  });
  const risingAir = thermalCue(scene, floor);
  const flight = excursions(scene, en, floor, (x, z) =>
    Math.max(
      park.height(x, z),
      musicPark.height(x, z),
      hoorn.height(x, z),
      hof.height(x, z),
      hospital.height(x, z),
      arts.height(x, z),
      factory.height(x, z),
      garden.height(x, z),
      harbour.height(x, z),
      engelsRoof(x, z),
      westBridgeRoof(x, z),
      winter.height(x, z),
      libraryRoof(x, z),
      stadiumRoof(x, z),
      churchRoof(x, z),
      jacobRoof(x, z),
      hallRoof(x, z),
      provinceRoof(x, z),
      rail.heightAt(x, z),
      tracks.eastRoof(x, z),
      tracks.abbeyRoof(x, z),
      valducRoof(x, z),
      pharmacyRoof(x, z),
    ),
  );
  const car = parkedCar(scene, playerFloor, start);
  const visitor = lostCar(scene, playerFloor, (value) => t(value), () => look.focus(), (key) => {
    unlock();
    key.locate(reduced, audio.effectsOutput);
  });
  const glance = cabinLook();
  const trafficReady = prepareStationTraffic(start, car.parked, prepareMesh);
  let carOffer: ReturnType<typeof car.prompt>;
  const people = population(
    scene, floor, signal, audio, (x, z) => traversal.footing(x, z),
    (x, z) => traversal.streetLevel(x, z, en.city.height(x, z)),
    {
      // Pedestrians steer around the visitor's car. It cannot be driven
      // away or substituted for the one saved by Find my car.
      get root() { return visitor.parked ?? car.root; },
      blocks(p, kind, facing) {
        if (car.blocks(p, kind, facing)) return true;
        const parked = visitor.parked;
        return !!parked && (visitor.blocks(p) || !!overlaps(1, parked.position, parked.rotation.y, p, kind, { facing }));
      },
    }, playerFloor, parking, prepareMesh, poseQueue(cam.position, en.frustum), en.quality === 'mini',
  );
  const contacts = contactShadows(scene, floor);
  const actorShadows = streetActorShadows(en.r, follow.model.root);
  const prepareStreet = streetPrograms(
    en.r, scene, cam, () => en.city.streetMaterials(),
    trafficReady ? undefined : () => {
      for (const actor of people.traffic()) if (actor.vehicle) return actor.vehicle.streetMeshes();
    },
    people.rainwear,
  );
  let streetDraws = 0;
  const marketMotor = garages.find((bay) => bay.square === 'Grote Markt')!;
  let marketFrames = 60;
  const tileBudget = streetTileBudget();
  const mirror = shopMirror(en.r, follow.model.root);
  const rear = rearMirror(en.r, scene);
  const shadowCasters: THREE.Object3D[] = [];
  const projection = new THREE.Matrix4(),
    shadowCentre = new THREE.Vector3(),
    forwards = new THREE.Vector3();
  const museumPitch = 0.426;
  const facadePitch = 0.546;
  function viewPitch(d: RoamDrop) {
    if (garages.some((bay) => Math.hypot(d.x - bay.x, d.z - bay.z) < 1.8)) return -0.18;
    if (Math.hypot(d.x - churchArrival.x, d.z - churchArrival.z) < 1.9) return motion.reduced ? 0.045 : facadePitch;
    if (byGate(d)) return 0.179;
    if (Math.hypot(d.x - libraryArrival.x, d.z - libraryArrival.z) < 1.9) return 0.248;
    if (Math.hypot(d.x - 401, d.z - 104) < 0.38) return 0.269;
    if (Math.hypot(d.x - innoView.x, d.z - innoView.z) < 1.9) return 0.244;
    if (Math.hypot(d.x - tafelrondView.x, d.z - tafelrondView.z) < 1.9) return 0.322;
    if (Math.hypot(d.x - fountainView.x, d.z - fountainView.z) < 1.2) return -0.086;
    if (Math.hypot(d.x - hotelApproach.x, d.z - hotelApproach.z) < 0.64) return -0.183;
    if (Math.hypot(d.x - vismarktView.x, d.z - vismarktView.z) < 1.9) return 0.149;
    if (Math.hypot(d.x - terraceView.x, d.z - terraceView.z) < 1.9) return 0.173;
    if (Math.hypot(d.x - stageView.x, d.z - stageView.z) < 1.9) return 0.136;
    if (Math.hypot(d.x - parkView.x, d.z - parkView.z) < 1.9) return 0.102;
    if (Math.hypot(d.x - pondView.x, d.z - pondView.z) < 1.9) return -0.087;
    if (Math.hypot(d.x - castleArrival.x, d.z - castleArrival.z) < 1.9) return 0.209;
    if (Math.hypot(d.x - boardingLawn.x, d.z - boardingLawn.z) < 1.9) return 0.405;
    if (Math.hypot(d.x - millBank.x, d.z - millBank.z) < 1.9) return 0.18;
    if (Math.hypot(d.x - court.x, d.z - court.z) < 1.9) return 0.345;
    if (Math.hypot(d.x - gateway.x, d.z - gateway.z) < 1.9) return 0.17;
    if (Math.hypot(d.x - museumArrival.x, d.z - museumArrival.z) < 0.1) return motion.reduced ? 0.106 : museumPitch;
    if (Math.hypot(d.x - landing.x, d.z - landing.z) < 0.1) return -0.12;
    if (Math.hypot(d.x - theatreArrival.x, d.z - theatreArrival.z) < 0.1) return 0.319;
    if (Math.hypot(d.x - orangerie.x, d.z - orangerie.z) < 0.1) return 0.103;
    if (winter.active && Math.hypot(d.x - marketArrival.x, d.z - marketArrival.z) < 0.2) return marketPitch;
    if (winter.active && Math.hypot(d.x - boarding.x, d.z - boarding.z) < 0.2) return 0.28;
    if (d.x === 95 && d.z === 73) return 0.225;
    if (d.x === 979 && d.z === -127) return 0.212;
    if (d.x === 1013 && d.z === -142) return 0.137;
    return 0.035;
  }
  const person: Explorer = { ...start, pitch: initialView.pitch ?? viewPitch(start), velocity: 0, riding: false };
  let strideYaw = person.yaw;
  let toss: { time: number; yaw: number; pitch: number; x: number; z: number; ground: number } | undefined;
  let coinOffer = false;
  const throwing = () => (toss && toss.time < COIN_GESTURE ? toss : undefined);
  let framingMuseum = person.pitch === museumPitch;
  let framingChurch = person.pitch === facadePitch;
  let shoulder = initialView.shoulder,
    torch = initialView.torch,
    placed = false;
  const bookLink = !resuming && bookArrival(start);
  const lunchLink = !resuming && lunchArrival(start);
  const tapLink = !resuming && domusArrival(start);
  const pizzaLink = !resuming && pizzaArrival(start);
  const raffatLink = !resuming && raffatArrival(start);
  const comicLink = !resuming && comicArrival(start);
  const coffeeLink = !resuming && coffeeArrival(start);
  const mokLink = !resuming && mokArrival(start);
  const guzziLink = !resuming && guzziArrival(start);
  const steelLink = !resuming && steelArrival(start);
  const noshLink = !resuming && noshArrival(start);
  const otomatLink = !resuming && otomatArrival(start);
  const tasteLink = !resuming && tasteArrival(start);
  const trenteLink = !resuming && trenteArrival(start);
  const valckLink = !resuming && valckArrival(start);
  const zarzaLink = !resuming && zarzaArrival(start);
  const stanLink = !resuming && stanArrival(start);
  const viaLink = !resuming && viaArrival(start);
  const katerLink = !resuming && katerArrival(start);
  const spoedLink = !resuming && spoedArrival(start);
  const aisle = spoedLink || katerLink || viaLink || stanLink || zarzaLink || valckLink || trenteLink || tasteLink || otomatLink || noshLink || steelLink || guzziLink || mokLink || coffeeLink || comicLink || raffatLink || pizzaLink || lunchLink || tapLink || bookLink || (!resuming && cafeArrival(start));
  const entryFile = spoedLink ? spoed.file : katerLink ? kater.file : viaLink ? via.file : stanLink ? stan.file : zarzaLink ? zarza.file : valckLink ? valck.file : trenteLink ? trente.file : tasteLink ? taste.file : otomatLink ? otomat.file : noshLink ? nosh.file : steelLink ? staal.file : guzziLink ? guzzi.file : mokLink ? mok.file : coffeeLink ? madmum.file : comicLink ? besloten.file : raffatLink ? raffat.file : pizzaLink ? baracca.file : lunchLink ? lukemieke.file : tapLink ? domus.file : bookLink ? barboek.file : werf.file;
  let entranceWait = 0;
  let coffee: THREE.Object3D | undefined;
  let currentJump: ReturnType<typeof jumpFrom> | undefined,
    stride = 0,
    left = true;
  const keys = new Set<string>();
  const controller = gamepad();
  let usingPad = false;
  const heldBeforeDialog = new Set<string>();
  const root = h('div', { class: 'street-ui' });
  // A long touch can clear :active before the finger lifts. Keep feedback
  // per pointer without taking capture away from the stick or held actions.
  const pressedControls = new Map<number, Element>();
  root.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !(event.target instanceof Element)) return;
    const control = event.target.closest('button:enabled, summary');
    if (!control) return;
    pressedControls.set(event.pointerId, control);
    control.classList.add('touch-pressed');
  });
  const releaseControl = (event: PointerEvent) => {
    const control = pressedControls.get(event.pointerId);
    if (!control) return;
    pressedControls.delete(event.pointerId);
    if (![...pressedControls.values()].includes(control)) control.classList.remove('touch-pressed');
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    window.addEventListener(type, releaseControl, { capture: true, signal });
  root.addEventListener('contextmenu', event => {
    if (event.target instanceof Element && event.target.closest('button, summary, .street-pad') &&
        matchMedia('(any-pointer: coarse)').matches) event.preventDefault();
  });
  const language = navigationLanguage(root, stop);
  const t = language.text;
  const dashboard = instruments(root);
  const lights = bikeLights();
  const debris = impactEffects(scene, playerFloor);
  function crash(event: Impact) {
    audio.crash(event);
    debris.emit(event, reduced);
  }
  const fall = riderFall(playerFloor, crash);
  const vault = poleVault(scene, floor, root, t);
  let vaultOffer = false;
  const look = h('div', {
    class: 'street-look',
    tabIndex: 0,
    'aria-label': 'Street view. Drag to look around.',
  });
  const players = multiplayer(scene, floor, stop, look, signal);
  const hiddenWindows: HiddenWindow[] = [];
  const shopView: StreetView = {
    hiddenWindows, eye: cam.position, frustum: en.frustum, visitor: person, others: players.others, motionStep: 0,
  };
  const minimap = streetMinimap(traversal, t);
  const directions = guideDirections();
  const modeName = 'Leuven';
  const locationLabel = h('strong', {}, 'Leuven');
  const detail = h('span', {}, 'Loading streets…');
  const speech = streetSpeech(t);
  const transitNotice = h('div', { class: 'street-transit', hidden: true });
  const parkingNotice = h('div', { class: 'street-parking', role: 'status', hidden: true });
  const weatherNotice = h('div', { class: 'street-weather', role: 'status' });
  const transit = streetTransit(
    layouts.tracks ?? {},
    scene,
    (x, z) => en.city.height(x, z),
    audio,
    signal,
    transitNotice,
    leuvenStreetscape.board,
  );
  const back = h('button', { onclick: leave, title: 'Return to map (Esc)' }, 'Map');
  const view = h('button', { title: 'Change camera (V)' }, 'First person');
  const ride = h('button', { title: 'Electric skateboard (B)' }, 'Ride board');
  const air = liftControls();
  const landingPin = h('div', { class: 'landing-pin', hidden: true, 'aria-hidden': 'true' });
  const landingScreen = new THREE.Vector3();
  const riderPin = h('div', { class: 'rider-pin', hidden: true, 'aria-hidden': 'true' });
  const riderHint = h('span', { class: 'rider-hint', hidden: true });
  const riderScreen = new THREE.Vector3();
  const climbInfo = h('span');
  const climbRate = h('strong');
  const limitLabel = h('small', { class: 'glide-limit', hidden: true }, ceiling + ' m limit');
  const gauge = h('div', { class: 'glide-rate', hidden: true }, climbRate, climbInfo, limitLabel);
  const jump = h('button', {}, 'Jump');
  const action = h('button', { class: 'roam-action', hidden: true });
  const zip = h('button', { class: 'roam-action', hidden: true }, 'Zipline');
  const sound = audioControls(audio);
  const sensitivity = lookSettings();
  const lighting = h(
    'select',
    { 'aria-label': 'Street lighting' },
    h('option', { value: 'day' }, 'Summer sun'),
    h('option', { value: 'dusk' }, 'Sunset'),
    h('option', { value: 'night' }, 'Midnight'),
    h('option', { value: 'live' }, 'Leuven time'),
    h('option', { value: 'morning' }, 'Summer morning'),
  );
  const weather = h(
    'select',
    { 'aria-label': 'Weather' },
    h('option', { value: 'clear' }, 'Clear'),
    h('option', { value: 'auto' }, 'Showers'),
    h('option', { value: 'rain' }, 'Rain'),
    h('option', { value: 'live' }, 'Local weather'),
  );
  const quality = h(
    'select',
    { 'aria-label': 'Resolution' },
    h('option', { value: 'auto' }, 'Auto resolution'),
    h('option', { value: 'high' }, 'Up to 4.2 MP'),
    h('option', { value: 'medium' }, 'Up to 2.4 MP'),
    h('option', { value: 'low' }, 'Up to 1.2 MP'),
    h('option', { value: 'mini' }, 'Up to 0.6 MP'),
  );
  quality.value = en.qualitySetting;
  quality.onchange = () => {
    en.setQuality(quality.value as Tier | 'auto');
    try {
      localStorage.setItem('lb.quality', JSON.stringify(quality.value));
    } catch {
      /* session only */
    }
    look.focus();
  };
  const options = h('details', { class: 'roam-options' });
  lighting.value = initialView.light;
  const copy = copyLocation(options, () => ({
    ...person, shoulder, torch, light: lighting.value as StreetLightMode, level: bridgeTravel.level(person),
  }));
  function layoutOption(key: string, style: string, label: string) {
    const box = h('input', { type: 'checkbox' });
    try {
      box.checked = localStorage.getItem(key) === '1';
    } catch { /* Use the original layout. */ }
    root.classList.toggle(style, box.checked);
    box.onchange = () => {
      stop();
      root.classList.toggle(style, box.checked);
      try {
        localStorage.setItem(key, box.checked ? '1' : '0');
      } catch { /* Keep this layout until the player leaves free roam. */ }
    };
    return h('label', { class: 'layout-option' }, box, label);
  }
  const keyboard = keyboardLayout(stop);
  const bindings = actionKeys(stop, keyboard.selector);
  const flyingTips = flightTips(look, options, t);
  const tips = walkTips(look, options, action, () => keyboard.labels.movement, t);
  options.append(
    h('summary', {}, 'Settings'),
    h(
      'div',
      {},
      players.setting,
      players.chat.setting,
      language.selector,
      lighting,
      copy,
      weather,
      quality,
      sound,
      sensitivity.element,
      motion.selector,
      risingAir.setting,
      keyboard.selector,
      bindings.element,
      localProgress(options),
      layoutOption('leuven.largeText', 'large-text', 'Larger text'),
      matchMedia('(any-pointer:coarse)').matches && layoutOption('leuven.leftHanded', 'left-handed', 'Left-handed controls'),
      tips.replay,
      flyingTips.replay,
      h(
        'button',
        {
          onclick: () => {
            torch = !torch;
            look.focus();
          },
        },
        'Toggle torch',
      ),
    ),
  );
  options.ontoggle = () => {
    if (!options.open && options.contains(document.activeElement)) look.focus();
  };
  lighting.onchange = weather.onchange = () => look.focus();
  const unlock = () => void audio.unlock().catch(() => {});
  const listen = () => void audio.unlock(true).catch(() => {});
  const stick = moveStick(listen);
  const pedal = driveBrake(
    jump,
    () => car.driving || !!cycle?.engine,
    () => {
      if (car.driving) car.brake();
      else if (cycle?.engine) motorBrake = true;
    },
    stick.reset,
  );
  function stop() {
    keys.clear();
    glance.reset();
    controller.reset();
    stick.reset();
    pedal.reset();
    air.reset();
    drag = undefined;
  }
  const visitOost = h('button', {
    class: 'roam-bus',
    onclick() {
      card.close();
      stop();
      places.setMarker();
      go(oostStart);
      visitor.start();
    },
  }, 'Lost car at Oost');
  function go(drop: RoamDrop) {
    if (visitor.active) visitor.reset();
    bridgeTravel.reset();
    bridgeTravel.update(drop);
    hunt.cancel();
    spiral.at = undefined;
    if (drop === marketEntrance || drop === openSquare) traversal.remyMarket = drop === marketEntrance;
    const nav = winter.grid ?? traversal.walkGrid;
    if (!nav) return;
    toss = undefined;
    coinOffer = false;
    pendingMatch = undefined;
    fall.cancel();
    vault.leave(person);
    vaultOffer = false;
    football.leave();
    rail.leave();
    reading = undefined;
    nave = undefined;
    churchPending = undefined;
    churchDismissed = false;
    winter.leave();
    car.park();
    carOffer = undefined;
    cycle?.taken?.interrupt();
    parkedOffer = undefined;
    take = undefined;
    boat = undefined;
    launchPending = false;
    cycle = undefined;
    seated = undefined;
    order = undefined;
    people.service.cancel();
    flight.place(person, nav, drop);
    if (car.blocks(person, 'walking') || people.blocksBike(person))
      Object.assign(person, resumeGround(nav, person, occupied));
    person.yaw = drop.yaw;
    person.pitch = viewPitch(drop);
    framingMuseum = person.pitch === museumPitch;
    framingChurch = person.pitch === facadePitch;
    propTick = -Infinity;
    currentJump = undefined;
    link(drop);
    look.focus();
  }
  function setSail(course = false) {
    stop();
    go(landing);
    if (!harbour.ready) {
      launchPending = true;
      return;
    }
    boat = castOff(course, undefined, harbour.marina);
    person.pitch = shoulder ? -0.215 : -0.064;
    person.yaw = boatYaw(boat.heading);
    places.setMarker();
    look.focus();
  }
  function fly(mode: Outing, challenge = false) {
    if (!traversal.walkGrid) return;
    pendingMatch = undefined;
    fall.cancel();
    vault.leave(person);
    vaultOffer = false;
    football.leave();
    rail.leave();
    reading = undefined;
    nave = undefined;
    churchPending = undefined;
    winter.leave();
    car.park();
    carOffer = undefined;
    cycle?.taken?.interrupt();
    parkedOffer = undefined;
    take = undefined;
    boat = undefined;
    launchPending = false;
    cycle = undefined;
    seated = undefined;
    order = undefined;
    people.service.cancel();
    flight.start(person, mode, challenge);
    propTick = -Infinity;
    currentJump = undefined;
    look.focus();
  }
  const bus = people.service;
  const rideLink = new URL(location.href);
  let startBus = rideLink.searchParams.get('bus') === '1' && !rideLink.searchParams.has('kerstmarkt');
  if (startBus) {
    rideLink.searchParams.delete('bus');
    history.replaceState(history.state, '', rideLink);
    // A slow network should never override a subsequent choice.
    const manual = () => {
      startBus = false;
    };
    root.addEventListener('pointerdown', manual, { signal, once: true });
    window.addEventListener('keydown', manual, { signal, once: true, capture: true });
  }
  function alight() {
    go(bus.disembark((p) => traversal.walkGrid!.positionOpen(p)));
  }
  const retryLanding = () => {
    stop();
    flight.aim(person);
    propTick = -Infinity;
    look.focus();
  };
  const landingScore = landingResult(t, retryLanding, () => {
    stop();
    look.focus();
  });
  const practice = h('button', {
    class: 'roam-bus',
    onclick: () => {
      card.close();
      stop();
      fly('precision');
    },
  }, 'Precision landing · Den Dreef');
  const walk = h('button', {
    class: 'roam-action',
    hidden: true,
    onclick: () => {
      if (boat) {
        stop();
        const racing = boat.gate >= 0 && boat.gate < gates.length;
        boat = recoverBoat(boat, person);
        person.pitch = shoulder ? -0.215 : -0.064;
        speech.announce(racing ? 'Boat reset · Run cancelled' : 'Boat reset');
        look.focus();
        return;
      }
      if (flight.precision.target) {
        flight.precision.set(false);
        look.focus();
        return;
      }
      if (flight.course.active) {
        flight.course.reset(false);
        look.focus();
        return;
      }
      if (flight.mode === 'balloon') {
        flight.trip.paused = !flight.trip.paused;
        look.focus();
        return;
      }
      const transfer = busConnection();
      if (transfer) {
        markPlatform(transfer);
        look.focus();
        return;
      }
      const point = walkFromStop(bus.here);
      if (!point) return;
      const [name, x, z] = point;
      alight();
      places.setMarker({ name, x, z, radius: 5 });
      person.yaw = Math.atan2(person.x - x, person.z - z);
    },
  });
  function board(tour: boolean | Boarding = false) {
    if (!traversal.walkGrid) return;
    if (tour ? !bus.ready : !bus.platform) return;
    pendingMatch = undefined;
    fall.cancel();
    vault.leave(person);
    vaultOffer = false;
    football.leave();
    rail.leave();
    reading = undefined;
    nave = undefined;
    churchPending = undefined;
    winter.leave();
    car.park();
    carOffer = undefined;
    cycle?.taken?.interrupt();
    parkedOffer = undefined;
    take = undefined;
    boat = undefined;
    launchPending = false;
    cycle = undefined;
    seated = undefined;
    order = undefined;
    flight.place(person, traversal.walkGrid, entrance);
    bus.board(person, tour);
    if (bus.onboard) speech.call(bus.announcement, true);
    places.setMarker();
    currentJump = undefined;
    propTick = -Infinity;
    look.focus();
  }
  function sit(seat: CafeSeat, direct = false) {
    if (!traversal.walkGrid) return;
    const { x, z, yaw } = seat;
    if (direct && seat.table) go({ ...outside(seat.table, 0, 1.31), yaw: seat.table.yaw });
    else if (direct) go({ x: x - 1.6 * Math.sin(yaw), z: z - 1.6 * Math.cos(yaw), yaw: yaw - Math.PI });
    cycle = undefined;
    order = seat.table ? { table: seat.table, side: seat.side!, served: false } : undefined;
    seated = { x: person.x, z: person.z, yaw: person.yaw };
    seatFacing = yaw - Math.PI;
    Object.assign(person, {
      x,
      z,
      yaw: yaw - Math.PI,
      pitch: order ? -0.34 : -0.155,
      riding: false,
      velocity: 0,
    });
    currentJump = undefined;
    propTick = -Infinity;
    look.focus();
  }
  let seatView: { from: THREE.Vector3; yaw: number; pitch: number; time: number } | undefined;
  function changeSeatView() {
    seatView = { from: cam.position.clone(), yaw: cam.rotation.y, pitch: cam.rotation.x, time: 0 };
  }
  function leaveWindow() {
    if (!seated?.window) return;
    const point = aislePoint(seated, players.others);
    if (!point) {
      speech.announce('Wait for a gap in the aisle');
      return;
    }
    changeSeatView();
    const { pitch } = seated.window;
    seated = undefined;
    Object.assign(person, { x: point.x, z: point.z, yaw: point.yaw, pitch });
    propTick = -Infinity;
    look.focus();
  }
  const bikePaths = {
    positionOpen: (p: Point) =>
      (spiral.at !== undefined ? spiral.contains(p) :
        !!(winter.grid ?? traversal.walkGrid)?.positionOpen(p) && bridgeTravel.permits(p)) && !bus.covers(p) && !car.blocks(p, 'walking'),
  };
  const chalk = chalkCourse(scene, playerFloor, t, () => look.focus());
  const nearbyBike = () =>
    people.pickup(person, bikePaths) ??
    (parkedBike && canRemount(bikePaths, playerFloor, person, parkedBike) ? parkedBike : undefined);
  const remount = h('button', { class: 'roam-action', hidden: true, onclick: () => cycleRide() }, 'Remount bike (C)');
  const findCar = h('button', {
    class: 'roam-bus',
    hidden: true,
    onclick: () => {
      if (!car.finder.ready || car.active) return;
      card.close();
      places.setMarker(car.finder.marker);
      car.finder.locate(reduced, audio.effectsOutput);
      look.focus();
    },
  }, 'Find my car');
  const findBike = h('button', {
    class: 'roam-bus',
    hidden: true,
    onclick: () => {
      const rack = parkedBike?.rack;
      if (!rack) return;
      card.close();
      places.setMarker(rack.marker);
      look.focus();
    },
  }, 'Find my bike');
  function leaveRack() {
    if (!parkedBike?.rack) return;
    if (places.marker === parkedBike.rack.marker) places.setMarker();
    racks.remember();
  }
  const loop = circuitMenu(() => {
    card.close();
    stop();
  }, (circuit) => {
    places.setMarker();
    cycleRide(true, circuit);
  }, () => look.focus());
  function cycleRide(fromStation = false, circuit?: StationCircuit) {
    const nav = winter.grid ?? traversal.walkGrid;
    if (!nav) return;
    if (fromStation) go(circuit?.start ?? bikeStart);
    if (
      !fromStation &&
      (fall.active || vault.active || throwing() || car.active || football.active || rail.active || lastRoom || flight.mode || seated || bus.onboard || boat || winter.aboard)
    )
      return;
    if (cycle?.taken) cycle.taken.dismount();
    else if (cycle) {
      person.velocity = 0;
      if (!cycle.round) {
        const stop = dismount(bikePaths, playerFloor, person, cycle.yaw);
        if (!stop) {
          bikeHint = performance.now() + 2400;
          look.focus();
          return;
        }
        parkedBike = racks.nearest(bikePaths, person, stop, cycle) ?? parkBike(person, cycle);
        Object.assign(person, stop);
        strideYaw = person.yaw = parkedBike.rack?.yaw ?? cycle.yaw;
        if (parkedBike.rack) {
          racks.remember(parkedBike.rack);
          speech.announce('Bike parked · ' + parkedBike.rack.side);
        }
      }
      bikeHint = 0;
      cycle = undefined;
    } else {
      const pickup = fromStation ? undefined : nearbyBike();
      if (pickup?.bike.taken) {
        cycle = pickup.bike;
        pickup.bike.taken.remount(person, strideYaw);
        person.riding = false;
        currentJump = undefined;
        bikeHint = 0;
        tips.close();
        look.focus();
        return;
      }
      const heading = pickup?.bike.yaw ?? mount(spiral.at === undefined ? nav : bikePaths, person, person.yaw);
      if (heading !== undefined) {
        if (pickup) {
          person.x = pickup.x;
          person.z = pickup.z;
        }
        person.riding = false;
        currentJump = undefined;
        bikeHint = 0;
        person.velocity = 0;
        person.yaw = heading;
        cycle = pickup?.bike ?? cycleMotion(heading);
        cycle.fallen = cycle.impact = 0;
        if (circuit) cycle.circuit = circuit;
        tips.close();
        leaveRack();
        parkedBike = undefined;
      } else bikeHint = performance.now() + 2400;
    }
    look.focus();
  }
  const dine = h('button', {
    class: 'roam-bus',
    'aria-label': 'Taste Muntstraat',
    onclick: () => {
      card.close();
      places.setMarker();
      sit(dinner.start(), true);
      refreshDinner();
    },
  });
  const refreshDinner = () => {
    dine.textContent = 'Taste Muntstraat · ' + (dinner.next() ? dinner.progress() : 'Replay');
  };
  refreshDinner();
  const serve = h('button', {
    class: 'roam-action',
    hidden: true,
    onclick: () => {
      if (!order || !lane.ready) return;
      if (order.served) {
        const next = dinner.next();
        if (next) {
          places.setMarker();
          sit(next, true);
        }
        return;
      }
      dinner.taste(order.table.room.course);
      if (!dinner.next()) speech.announce('Tasting complete · ' + dinner.progress());
      order.served = true;
      person.pitch = -0.694;
      person.yaw = order.table.yaw - (order.side * Math.PI) / 2 - Math.PI;
      refreshDinner();
      look.focus();
    },
  });
  function seePrint(index: number) {
    const aspect = en.canvas.clientWidth / en.canvas.clientHeight;
    framingMuseum = false;
    Object.assign(person, viewingSpot(index, aspect), { pitch: 0.077, velocity: 0, riding: false });
    stop();
    look.focus();
  }
  const browse = h('button', {
    hidden: true,
    onclick: () => {
      const here = arts.location(person.x, person.z, person.yaw);
      if (here?.inside) seePrint((here.index + 1) % frames.length);
    },
  });
  const removePrint = h(
    'button',
    {
      hidden: true,
      onclick: () => {
        const here = arts.location(person.x, person.z, person.yaw);
        if (here?.inside) arts.art.takeDown(here.index);
        look.focus();
      },
    },
    'Take down',
  );
  const photos = postcards(
    en.canvas,
    () => {
      if (card.open) card.close();
      if (document.pointerLockElement === look) document.exitPointerLock();
      options.open = false;
      stop();
    },
    () => look.focus(),
    (site) => {
      if (card.open) card.close();
      places.setMarker();
      go(site);
      person.pitch = site.pitch;
      shoulder = false;
      view.textContent = 'Third person';
    },
    (site) => {
      places.setMarker({ ...site, radius: 3 });
      person.yaw = Math.atan2(person.x - site.x, person.z - site.z);
      person.pitch = 0.035;
    },
    arts.art,
    () => {
      places.setMarker();
      go(museumArrival);
      showPrint = true;
    },
    t,
    (person) => framedShop(person, cam, windows.loadedHeight),
  );
  function pauseAtCounter() {
    if (document.pointerLockElement === look) document.exitPointerLock();
    options.open = false;
    stop();
  }
  const hunt = squareClues(t, () => {
    if (card.open) card.close();
    pauseAtCounter();
  }, () => {
    places.setMarker();
    go(squareStart);
  }, pin => places.setMarker(pin), () => look.focus());
  const wafers = waferMenu(t, () => {
    if (card.open) card.close();
    pauseAtCounter();
  }, () => {
    go(waferPickup);
    places.setMarker(wafers.run.pin);
  }, () => look.focus());
  const takeCloseUp = closeUpCamera();
  const shopping = marketBag(t, () => {
    if (card.open) card.close();
    pauseAtCounter();
    places.setMarker();
    go(fruitStand);
    person.pitch = .07;
  }, () => look.focus());
  const diningGame = tableMemory(t, () => {
    if (card.open) card.close();
    pauseAtCounter();
    places.setMarker();
    go(diningSpot);
    person.pitch = -0.07;
  }, () => look.focus());
  const puzzle = windowPuzzle(t, () => {
    if (card.open) card.close();
    pauseAtCounter();
    places.setMarker();
    go(puzzleSpot);
    person.pitch = 0.19;
  }, () => look.focus());
  const chocolates = chocolateCounter(t, pauseAtCounter, () => look.focus());
  const barista = espressoBar(t, pauseAtCounter, () => look.focus(), audio);
  const oven = pizzaOven(t, () => {
    unlock();
    pauseAtCounter();
  }, () => look.focus(), height => audio.pizzaPeel(height));
  const service = musselService(t, scene, pauseAtCounter, () => look.focus());
  const bagel = bagelCounter(t, scene, pauseAtCounter, () => look.focus());
  const lunch = lunchGame(t, pauseAtCounter, () => look.focus());
  const album = comicAlbum(t, pauseAtCounter, () => look.focus(), () => motion.reduced, audio);
  const issues = issueCard(t, pauseAtCounter, () => look.focus());
  const booking = reservationCard(t, pauseAtCounter, () => look.focus());
  const plates = tableCards(t, scene, pauseAtCounter, () => look.focus());
  const bookmark = bookmarkGame(t, scene, pauseAtCounter, () => look.focus());
  const trays = trayService(t, scene, fries.served, () => look.focus());
  const orders = orderCounter(t, pauseAtCounter, () => look.focus(), customers, trays);
  const delivery = friesTicket(t, scene, pauseAtCounter, () => look.focus(),
    () => places.setMarker(delivery.run.pin), () => go(chipShop.approach));
  const programme = theatreProgramme(pauseAtCounter, () => look.focus());
  let inspecting = false;
  const fanlight = h('button', { hidden: true, onclick() {
    if (fanlight.hidden) return;
    stop();
    inspecting = !inspecting;
    const view = inspecting ? fanlightView : { ...entranceHall.entry, pitch: 0.21 };
    Object.assign(person, view, { velocity: 0 });
    look.focus();
  } });
  const sunset = sunsetOuting(t, lighting, () => {
    card.close();
    stop();
  }, photos.request, () => look.focus(), sensitivity);
  const butterflies = butterflyTrail(
    scene,
    garden.flower,
    reduced,
    floor,
    () => look.focus(),
    (site, direction) => {
      stop();
      if (card.open) card.close();
      if (direction) {
        places.setMarker({ ...site.at, name: site.spot, radius: 1.75 });
        person.yaw = Math.atan2(person.x - direction.x, person.z - direction.z);
        person.pitch = -0.18;
        look.focus();
      } else {
        places.setMarker();
        go(site.at);
        person.pitch = -0.163;
        shoulder = false;
        view.textContent = 'Third person';
      }
    },
  );
  butterflies.observe.addEventListener('click', stop);
  const pottery = potteryWorkbench(scene, central.find(s => s.id === 'roodhuys'), floor, t, (drop) => {
    card.close();
    stop();
    places.setMarker();
    go(drop);
    person.pitch = -.38;
    shoulder = false;
    view.textContent = 'Third person';
  }, () => {
    stop();
    options.open = false;
    if (document.pointerLockElement === look) document.exitPointerLock();
  }, () => look.focus(), signal);
  let chimePending = false;
  let priorLight = lighting.value;
  function marketLink(enabled: boolean) {
    const url = new URL(location.href);
    if (enabled) url.searchParams.set('kerstmarkt', '1');
    else url.searchParams.delete('kerstmarkt');
    history.replaceState(history.state, '', url);
  }
  function visitMarket() {
    card.close();
    stop();
    places.setMarker();
    if (!winter.active) {
      priorLight = lighting.value;
      lighting.value = 'night';
      marketLink(true);
    }
    const back = winter.ready;
    winter.open();
    go(back ? boarding : marketArrival);
  }
  const tower = carillon(audio, t, () => {
    stop();
    look.focus();
  });
  const playBells = h('button', {
    class: 'roam-action', hidden: true,
    onclick: () => {
      if (flight.mode !== 'deck') return;
      stop();
      if (document.pointerLockElement === look) document.exitPointerLock();
      options.open = false;
      unlock();
      tower.open();
    },
  }, 'Carillon');
  const piano = parkPiano(audio, musicPark.strike, () => {
    root.classList.remove('playing-piano');
    stop();
    go(steps);
  });
  const organ = organConsole(
    audio,
    sanctuary.notes,
    () => {
      root.classList.remove('playing-organ');
      stop();
      look.focus();
    },
    signal,
  );
  function viewpoint(index: number) {
    stop();
    nave = { view: index };
    const { x, z, yaw, pitch } = churchViews[index];
    Object.assign(person, { x, z, yaw, pitch, riding: false, velocity: 0 });
    propTick = -Infinity;
    look.focus();
  }
  function visitChurch(play: boolean) {
    stop();
    unlock();
    if (!sanctuary.ready) {
      churchDismissed = false;
      churchPending = play;
      sanctuary.request();
      return;
    }
    churchPending = undefined;
    if (document.pointerLockElement === look) document.exitPointerLock();
    places.setMarker();
    if (!nave) {
      viewpoint(play ? 3 : 0);
      link(churchArrival);
    }
    if (play) {
      options.open = false;
      root.classList.add('playing-organ');
      organ.open(keyboard.labels.instrument);
    }
  }
  const nextView = h('button', {
    class: 'roam-action',
    hidden: true,
    onclick: () => {
      if (nave) viewpoint((nave.view + 1) % churchViews.length);
    },
  });
  const concertOrgan = h(
    'button',
    {
      class: 'roam-bus',
      onclick: () => {
        card.close();
        go(churchArrival);
        visitChurch(true);
      },
    },
    'Play organ · Sint-Michielskerk',
  );
  const square = woensdag(
    scene,
    floor,
    () => {
      en.sDirty = true;
      propTick = -Infinity;
    },
    () => {
      root.classList.remove('making-flowers');
      stop();
      look.focus();
    },
  );
  const flowers = square.florist;
  flowers.give.addEventListener('click', () => {
    if (!flowers.carrying) speech.announce('Bouquet delivered · Dank je wel!');
  });
  function startDelivery() {
    const delivery = new BakeryRound();
    cycle = cycleMotion(person.yaw, delivery);
    if (delivery.pin) speech.announce('Destination · ' + delivery.pin.name);
  }
  const wardrobe = fittingRoom(scene, follow.model, () => {
    root.classList.remove('fitting');
    propTick = -Infinity;
    stop();
    look.focus();
  });
  const hallGuide = entranceGuide();
  const book = pictureQuiz(() => {
    root.classList.remove('reading-book');
    stop();
    look.focus();
  }, go);
  const readBook = h(
    'button',
    {
      class: 'roam-action',
      hidden: true,
      onclick: () => {
        if (!reading) return;
        stop();
        if (document.pointerLockElement === look) document.exitPointerLock();
        options.open = false;
        root.classList.add('reading-book');
        book.open();
      },
    },
    'Picture quiz (F)',
  );
  function enterReading() {
    stop();
    go(libraryArrival);
    if (!library.ready) return;
    reading = { upper: false };
    Object.assign(person, hallEntrance, { pitch: 0.061 });
  }
  function footballStart(challenge: boolean) {
    stop();
    if (!stadium.ready) {
      pendingMatch = challenge ? 'penalties' : 'free';
      return;
    }
    places.setMarker();
    football.start(person, challenge);
    link(stadiumGate);
    propTick = -Infinity;
    look.focus();
  }
  const switchPlay = h('button', {
    class: 'roam-action',
    hidden: true,
    onclick: () => {
      if (football.active) footballStart(!football.challenge);
      else {
        stop();
        fly('riverside');
        places.setMarker();
      }
    },
  });
  const visitStadium = h(
    'button',
    {
      class: 'roam-bus',
      onclick: () => {
        card.close();
        go(stadiumGate);
        footballStart(true);
      },
    },
    'Football · Den Dreef',
  );
  const stand = h('button', {
    class: 'roam-action',
    hidden: true,
    onclick: () => {
      stop();
      rail.changeSeat(person);
      look.focus();
    },
  });
  const visitTrain = h(
    'button',
    {
      class: 'roam-bus',
      onclick: () => {
        card.close();
        stop();
        go(stationDoor);
      },
    },
    'Train · Leuven to Heverlee',
  );
  const visitLibrary = h(
    'button',
    {
      class: 'roam-bus',
      onclick: () => {
        card.close();
        stop();
        go(libraryArrival);
      },
    },
    'Reading room · KU Leuven',
  );
  const fromTower = h('button', { class: 'roam-action', hidden: true, onclick: enterReading }, 'Reading room (F)');
  const visitInno = h(
    'button',
    {
      class: 'roam-bus',
      onclick: () => {
        card.close();
        stop();
        go(innoView);
      },
    },
    'Try on jackets · INNO',
  );
  const visitGuitar = h('button', {
    class: 'roam-bus',
    onclick() {
      card.close();
      stop();
      places.setMarker();
      unlock();
      const spot = audience(en.canvas.clientWidth / en.canvas.clientHeight);
      go(spot);
      person.pitch = spot.pitch;
      shoulder = false;
      view.textContent = 'Third person';
    },
  }, 'Street guitarist · Grote Markt');
  visitGuitar.style.setProperty('--guide-sheet', 'url("' + gameAsset('gitaar.webp') + '")');
  visitGuitar.style.setProperty('--shot-size', 'cover');
  const visitFountain = h(
    'button',
    {
      class: 'roam-bus',
      onclick: () => {
        card.close();
        stop();
        go(fountainView);
      },
    },
    'Fonske & Tafelrond',
  );
  const visitFlorist = h(
    'button',
    {
      class: 'roam-bus',
      onclick: () => {
        card.close();
        stop();
        go(marketEntrance);
      },
    },
    'Flower market · Kessel-Lo',
  );
  const visitRemy = h('button', {
    class: 'roam-bus',
    onclick() {
      card.close();
      stop();
      go(openSquare);
    },
  }, 'Ordinary square · Kessel-Lo');
  function visitRoom(name: string, room: Pick<typeof foyer, 'approach'>) {
    return h('button', {
      class: 'roam-bus',
      onclick() {
        card.close();
        stop();
        places.setMarker();
        go(room.approach);
      },
    }, name);
  }
  const breadRide = h(
    'button',
    {
      class: 'roam-bus',
      onclick: () => {
        card.close();
        stop();
        go(vismarktView);
      },
    },
    'Bakery delivery · Vismarkt',
  );
  const concert = h(
    'button',
    {
      class: 'roam-bus',
      onclick: () => {
        card.close();
        stop();
        go(stageView);
      },
    },
    'Play piano · Sint-Donatuspark',
  );
  const balloonTrip = h(
    'button',
    {
      class: 'roam-bus',
      onclick: () => {
        card.close();
        stop();
        go(boardingLawn);
      },
    },
    'Balloon flight · Arenberg',
  );
  const winterWalk = h('button', { class: 'roam-bus', onclick: visitMarket }, 'Leuvense Kerstmarkt · Ferris wheel');
  const endWinter = h(
    'button',
    {
      class: 'roam-bus',
      hidden: true,
      onclick: () => {
        card.close();
        const aboard = winter.aboard;
        winter.close();
        lighting.value = priorLight;
        marketLink(false);
        if (aboard) go(boarding);
        look.focus();
      },
    },
    'Close Kerstmarkt',
  );
  if (new URLSearchParams(location.search).get('kerstmarkt') === '1') {
    winter.open();
    lighting.value = 'night';
    person.pitch = viewPitch(start);
  }
  const places = guide(
    go,
    fly,
    () => board(true),
    cafes.favourite ? () => sit(cafes.favourite!, true) : undefined,
    cycleRide,
    dine,
    [
      ['tafelrond', visitFountain],
      ['tafelrond', visitGuitar, 'mohamed ridouani mayor burgemeester muzikant straatmuzikant gitaar guitar music muziek busker'],
      ['tafelrond', visitRoom('Stadhuis entrance hall', entranceHall),
        'stadhuis antichambre ontvangsthal inkomhal onthaal town hall city hall grote markt bovenlicht fanlight'],
      ['margherita', visitRoom('Lukemieke', lunchRoom), 'lukemieke vegetarian veggie groenten buffet vlamingenstraat 55'],
      ['margherita', visitRoom('Raffat', peacockRoom), 'raffat pakistani food peacock pauw naamsestraat 45'],
      ['margherita', visitRoom('Ristorante Guzzi', trattoria), 'ristorante guzzi frederik lintsstraat 5 italiaans pizza pasta'],
      ['margherita', visitRoom('MOK', mokBar), 'mok koffie espresso coffee diestsestraat 165'],
      ['margherita', visitRoom('Koffie en Staal', steelCafe), 'koffie en staal coffee dirk boutslaan 12'],
      ['margherita', visitRoom('Nosh', bagelBar), 'nosh bagels pancakes ontbijt naamsestraat 14'],
      ['margherita', visitRoom('Bar Stan', stanRoom), 'bar stan coffee koffie ontbijt frans nensstraat 1 constantin meunierstraat'],
      ['margherita', visitRoom('ViaVia', travelCafe), 'viavia via via heverlee reiscafé travels naamsesteenweg 227 229'],
      ['margherita', visitRoom('De Blauwe Kater', jazzRoom), 'de blauwe kater mechelsestraat 51 jazz blues cafe'],
      ['margherita', visitRoom('Zarza', glassRoom), 'zarza restaurant skylight piano lichtstraat bondgenotenlaan 92'],
      ['margherita', visitRoom('De Valck', musselRoom), 'de valck brasserie mosselen mussels tiensestraat 10'],
      ['margherita', visitRoom('Trente', latticeRoom), 'trente grasmushof kapucijnenvoer 48'],
      ['margherita', visitRoom('Taste', salon), 'taste cheese kaas naamsestraat 62'],
      ['margherita', visitRoom('Otomat', pizzaHall), 'otomat pizza tiensestraat 33'],
      ['margherita', visitRoom('Madmum', coffeeHouse), 'madmum mad mum coffee koffie roasters tiensestraat 38 muntstraat'],
      ['margherita', visitRoom('Het Besloten Land', comicShop), 'het besloten land hbl strips stripwinkel comics manga graphic novels parijsstraat 16 parijsstraat 14'],
      ['margherita', visitRoom('Baracca', pizzeria), 'baracca pizzeria italian food fuel marble counter tiensestraat 34'],
      ['margherita', visitRoom('Domus', taproom), 'domus huisbrouwerij brasserie toog taproom tiensestraat 8'],
      ['margherita', visitRoom('Barbóék', bookshop), 'barboek boekhandel lezers koffie books coffee schrijnmakersstraat 17'],
      ['margherita', visitRoom('De Werf', deWerf), 'dewerf knabbel babbelcafé hogeschoolplein 5 café'],
      ['margherita', visitRoom('Pepas Vegan Frituur', chipShop), 'friet frieten vegan fritkot fries snacks naamsestraat 36 collegeberg'],
      ['leeszaal', visitLibrary],
      ['trein', visitTrain],
      ['dreef', visitStadium],
      ['dreef', practice],
      ['diest', visitInno],
      ['woensdag', visitFlorist],
      ['woensdag', visitRemy, 'de becker remyplein kessel lo plein zonder markt ordinary square'],
      ['stadsbus', visitOost, 'lost car spoed guest oost gasthuisberg hospital auto kwijt parking bezoekers sleutel spare key'],
      ['martelarenplein', findCar, 'car green estate parking key auto sleutel parkeerplaats wagen'],
      ['cycling', findBike, 'bicycle bike cycling parking fiets fietsenstalling gasthuisberg uz'],
      ['bakfiets', breadRide],
      ['martelarenplein', loop.visit, 'cycling circuit bicycle loop bike station fietsronde fietsen rondje martelarenplein'],
      ['muziekkiosk', concert],
      ['orgel', concertOrgan],
      ['balloon', balloonTrip],
      ['wensmolen', winterWalk],
      ['lichttunnel', endWinter],
      ['waterlelies', butterflies.start],
      ['salon', visitRoom('Stadsschouwburg foyer', foyer), 'foyer theatre theater 30cc schouwburg programma programme bondgenotenlaan 21'],
      ['diest', pottery.visit, 'parijsstraat pottery pottenbakken keramiek wheel rood huys'],
      ['begijnhof', photos.start],
      ['begijnhof', photos.dijle, 'dijle river rivier wandeling fotos foto postcard banmolen brusselsestraat'],
      ['begijnhof', photos.shopfronts, 'shopfronts shops windows winkels etalages foto postcard acco kaminsky lukemieke la filosofia ice monki'],
      ['martelarenplein', hunt.start, 'martelarenplein station landmarks clues find route herkenningspunten zoek raadsel wandeling'],
      ['bakfiets', wafers.visit, 'wafer delivery wafels bezorgen pakje koekjes ice monki station martelarenlaan'],
      ['woensdag', shopping.start, 'Méditerranée markt boodschappen groenten fruit crates shopping maria-theresiastraat 52 winkel'],
      ['diest', diningGame.start, 'table memory restaurant la filosofia parkstraat missing object tafel geheugen spel verdwenen'],
      ['diest', puzzle.start, 'odd window riddle window puzzle clue lukemieke vlamingenstraat raadsel raam ramen puzzel'],
      ['beiaard', sunset.start, 'sunset zonsondergang uitzicht foto photo postcard dusk'],
      ['salon', photos.anywhere],
    ],
    () => setSail(),
    speech.announce,
    t,
  );
  const { card, visit, tour, nearby: nearbyLandmark } = places;
  function showBindings() {
    view.title = t('Change camera') + ' (' + bindings.label('camera') + ')';
    const key = bindings.label('jump');
    air.liftKey(key);
    language.refresh(air.element);
    card.querySelector('.guide-tip kbd')!.textContent = key;
  }
  showBindings();
  keyboard.selector.addEventListener('change', showBindings);
  bindings.element.addEventListener('change', showBindings);
  bindings.element.querySelector('button')!.addEventListener('click', showBindings);
  let fromMap: Marker | undefined;
  const occupied = (p: { x: number; z: number }) => bus.covers(p) || car.blocks(p, 'walking') || people.blocksBike(p);
  const pavement = pavementTrail(
    (p) => en.city.groundLoaded(p.x, p.z) && traversal.footing(p.x, p.z) !== 'grass' && !occupied(p),
  );
  let returnPoint: RoamDrop | undefined;
  const recover = h('button', {
    onclick: () => {
      if (returnPoint) pavement.rewind(returnPoint);
      card.close();
      go(returnPoint ?? { x: 95, z: 73, yaw: 2.22 });
    },
  });
  let outdoor: RoamDrop | undefined;
  function rememberOutside() {
    if (outdoor && !memory.disabled) memory.remember(outdoor);
  }
  window.addEventListener('pagehide', rememberOutside, { signal });
  en.canvas.addEventListener('webglcontextlost', () => {
    stop();
    // The restart uses the current tab's last walkable ground, even with
    // position saving disabled. Leave the user's saved-position choice alone.
    if (outdoor) link(outdoor);
    rememberOutside();
    cancel.abort();
    audio.dispose();
  }, { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) rememberOutside();
  }, { signal });
  const resume = h('button', {
    'aria-label': 'Resume here',
    onclick: () => {
      const nav = winter.grid ?? traversal.walkGrid;
      if (!nav || !memory.saved) return;
      card.close();
      go(resumeGround(nav, memory.saved, occupied));
    },
  });
  const forget = h('button', {
    onclick: () => {
      if (memory.saved) memory.clear();
      else if (outdoor) memory.remember(outdoor);
      updateReturn();
    },
  });
  const storageNotice = h('small', { role: 'status' });
  function updateReturn() {
    const point = memory.saved;
    resume.hidden = !point;
    const name = point && (places.nearby(point.x, point.z) || traversal.streetName(point.x, point.z));
    resume.textContent = name ? 'Resume here · ' + name : 'Resume here';
    forget.hidden = !point && !outdoor;
    forget.textContent = point ? 'Clear saved position' : 'Remember position';
    storageNotice.hidden = memory.persistent;
    storageNotice.textContent = memory.persistent ? '' : 'Position changes only apply in this tab.';
  }
  const recovery = h('div', { class: 'roam-recovery' }, recover, resume, forget, storageNotice);
  places.results.prepend(recovery);
  let platformMarker: ReturnType<typeof boardingPoint>;
  function busConnection() {
    if (rail.station === 1 && !rail.onboard && (!platformMarker || places.marker !== platformMarker))
      return heverleeTransfer(bus.routes);
  }
  function markPlatform(at: Boarding) {
    const grid = traversal.walkGrid;
    if (!grid) return false;
    const marker = boardingPoint(at, (p) => grid.positionOpen(p));
    if (!marker) return false;
    platformMarker = marker;
    places.setMarker(marker);
    card.close();
    return true;
  }
  const planner = busPlanner(
    (at) => {
      card.close();
      board(at);
    },
    markPlatform,
    language.refresh,
  );
  const cancelWalk = h('button', {
    class: 'bus-cancel',
    hidden: true,
    onclick: () => {
      if (delivery.run.pin && places.marker === delivery.run.pin) places.setMarker();
      else if (wafers.run.pin && places.marker === wafers.run.pin) {
        wafers.run.cancel();
        places.setMarker();
      } else if (places.marker === platformMarker || places.marker === car.finder.marker || places.marker === parkedBike?.rack?.marker) places.setMarker();
      look.focus();
    },
  }, 'Cancel walk');
  tour.after(planner.element);
  const destination = h('div', { class: 'roam-marker', hidden: true });
  const balloonStops = h(
    'select',
    { class: 'balloon-stops', hidden: true, 'aria-label': 'Balloon stops', onfocus: stop },
    h('option', { value: '', disabled: true, selected: true }, 'Choose a view'),
    balloonViews.map((v, index) => h('option', { value: String(index) }, v.name)),
  );
  balloonStops.onchange = () => {
    if (flight.mode !== 'balloon' || balloonStops.value === '') return;
    stop();
    flight.trip.visit(person, Number(balloonStops.value));
    propTick = -Infinity;
    speech.announce('Hovering over ' + flight.trip.title);
    balloonStops.selectedIndex = 0;
    look.focus();
  };
  const explore = h(
    'button',
    {
      class: 'explore',
      disabled: true,
      title: 'Places and activities (M)',
      onclick: () => {
        for (const code of keys) heldBeforeDialog.add(code);
        stop();
        churchPending = undefined;
        concertOrgan.textContent = sanctuary.failed
          ? 'Retry organ · Sint-Michielskerk'
          : 'Play organ · Sint-Michielskerk';
        if (document.pointerLockElement === look) document.exitPointerLock();
        options.open = false;
        places.localBike.hidden = !!(
          car.active ||
          football.active ||
          rail.active ||
          lastRoom ||
          flight.mode ||
          seated ||
          bus.onboard ||
          boat ||
          winter.aboard
        );
        planner.walk.hidden = places.localBike.hidden || !!cycle?.round;
        sunset.start.hidden = places.localBike.hidden || !!cycle || person.riding || !!currentJump;
        findCar.hidden = !car.finder.ready || car.active || !!cycle || person.riding || !!flight.mode ||
          !!bus.onboard || rail.active || !!boat || winter.aboard;
        if (!findCar.hidden) {
          const key = car.finder.marker;
          findCar.textContent = 'Find my car · ' + Math.round(Math.hypot(person.x - key.x, person.z - key.z)) + ' m';
        }
        findBike.hidden = !parkedBike?.rack;
        if (parkedBike?.rack) findBike.textContent = 'Find my bike · ' + parkedBike.rack.side;
        places.localBike.textContent = cycle ? 'Dismount bike' : remount.hidden ? 'Ride a bike here' : 'Remount bike';
        winterWalk.textContent = winter.active ? 'Back to Ferris wheel' : 'Leuvense Kerstmarkt · Ferris wheel';
        endWinter.hidden = !winter.active;
        const nav = winter.grid ?? traversal.walkGrid;
        returnPoint = nav && pavement.previous(nav, person);
        recover.textContent = returnPoint ? 'Return to clear pavement' : 'Stuck? Go to Grote Markt';
        updateReturn();
        places.refreshLabels();
        language.refresh(card);
        places.open();
      },
    },
    'Explore',
  );
  card.oncancel = (e) => {
    e.preventDefault();
    card.close('dismiss');
  };
  card.onclose = () => {
    if (root.querySelector('dialog[open]')) return;
    if (card.returnValue === 'dismiss') explore.focus();
    else look.focus();
  };
  const primaryPress = actionPress(action);
  const secondaryPress = actionPress(zip);
  const transferPress = actionPress(walk);
  const orderPress = actionPress(serve);
  const help = h(
    'div',
    { class: 'street-help' },
    'WASD move   ·   Drag to look   ·   Shift run   ·   Space jump   ·   C bike   ·   B board   ·   V camera   ·   H hide',
  );
  root.append(
    look,
    players.speech.layer,
    speech.element,
    h('div', { class: 'street-head' }, locationLabel, detail, players.badge, players.chat.toggle, hallGuide.button, balloonStops, hunt.card, delivery.badge, destination, visitor.panel, cancelWalk, parkingNotice, chalk.panel, transitNotice, weatherNotice),
    h('div', { class: 'street-actions' }, explore, ride, view, options, back),
    players.chat.panel,
    minimap.element,
    h(
      'div',
      { class: 'roam-interact' },
      riderHint,
      action,
      remount,
      chalk.button,
      zip,
      walk,
      serve,
      browse,
      removePrint,
      readBook,
      nextView,
      stand,
      switchPlay,
      fromTower,
      playBells,
      flowers.give,
      chocolates.start,
      programme.start,
      barista.start,
      oven.start,
      service.start,
      bagel.start,
      lunch.start,
      issues.start,
      album.start,
      booking.start,
      plates.start,
      bookmark.start,
      orders.start,
      trays.give,
      trays.swap,
      delivery.start,
      delivery.wave,
      fanlight,
      butterflies.observe,
      pottery.start,
      photos.quick,
    ),
    stick.element,
    air.element,
    gauge,
    landingPin,
    riderPin,
    jump,
    help,
    tips.element,
    flyingTips.element,
    card,
    butterflies.field,
    pottery.panel,
    sunset.panel,
    chocolates.panel,
    puzzle.panel,
    shopping.panel,
    diningGame.panel,
    wafers.panel,
    hunt.panel,
    programme.panel,
    barista.panel,
    oven.panel,
    service.panel,
    bagel.panel,
    lunch.panel,
    issues.panel,
    album.panel,
    booking.panel,
    plates.panel,
    bookmark.panel,
    orders.panel,
    trays.note,
    delivery.panel,
    loop.panel,
    loop.badge,
    photos.preview,
    piano.panel,
    tower.panel,
    landingScore.panel,
    organ.panel,
    book.panel,
    wardrobe.panel,
    flowers.cue,
    flowers.panel,
  );
  jump.className = 'roam-jump';
  function showLanguage() {
    showBindings();
    trays.refresh();
    chalk.refresh();
    language.refresh(
      look, explore, ride, view, back, options, tips.element, flyingTips.element,
      limitLabel, cancelWalk, balloonStops, remount, readBook, fromTower, playBells, photos.quick, hallGuide.button,
      chocolates.start,
      programme.start, programme.panel, orders.start, delivery.start, delivery.wave,
      loop.panel, chalk.panel,
    );
    propTick = -Infinity;
  }
  language.selector.addEventListener('change', showLanguage);
  showLanguage();
  document.body.append(root);
  document.body.classList.add('street-active');
  look.focus();
  view.onclick = () => {
    if (fall.active) return;
    if (view.hidden) return;
    if (rail.onboard) {
      rail.switchView(person);
      look.focus();
      return;
    }
    if (flight.mode === 'balloon') {
      flight.trip.inside = !flight.trip.inside;
      look.focus();
      return;
    }
    if (bus.onboard) {
      bus.view(person);
      look.focus();
      return;
    }
    if (winter.aboard) {
      person.yaw = winter.aim(!winter.back);
      person.pitch = winter.back ? -0.51 : 0.038;
      look.focus();
      return;
    }
    shoulder = !shoulder;
    if (football.active) person.pitch = shoulder ? -0.128 : -0.68;
    if (boat) person.pitch = shoulder ? -0.215 : -0.064;
    view.textContent = shoulder ? 'First person' : 'Third person';
    look.focus();
  };
  ride.onclick = () => {
    if (fall.active) return;
    if (ride.hidden || throwing()) return;
    launchPending = false;
    if (cycle) return cycleRide();
    person.riding = !person.riding;
    person.velocity = 0;
    look.focus();
  };
  jump.onclick = () => {
    if (fall.active) return;
    if (vault.active) {
      vault.press(person);
      look.focus();
      return;
    }
    if (throwing()) return;
    if (car.active) {
      car.brake();
      look.focus();
      return;
    }
    if (boat) {
      const now = performance.now();
      if (now - lastHorn > 640) {
        unlock();
        audio.horn();
        lastHorn = now;
      }
      look.focus();
      return;
    }
    if (cycle?.engine) {
      motorBrake = true;
      look.focus();
      return;
    }
    if (cycle) {
      const now = performance.now();
      if (now - bellAt > 290) {
        unlock();
        audio.bell();
        bellAt = now;
      }
      look.focus();
      return;
    }
    const now = performance.now();
    if (!jump.hidden && !currentJump?.airborne) currentJump = jumpFrom(now, playerFloor(person.x, person.z));
    look.focus();
  };
  function pierAction() {
    return !boat && !bus.onboard && !flight.mode && !seated && atPier(person);
  }
  function boardable() {
    if (!harbour.ready || boat || bus.onboard || flight.mode || seated || cycle || person.riding || currentJump) return;
    return launchAt(person) ?? harbour.marina.board(person);
  }
  function shopAction() {
    if (bus.onboard || flight.mode || seated) return;
    const at = nearVenue(person);
    if (!at) return;
    const { v, inside, d } = at;
    const collect = inside && d <= -2.26 && !places.stamped(v);
    return {
      ...at,
      collect,
      label: !inside
        ? 'Enter ' + v.name + ' (E)'
        : collect
          ? 'Collect ' + v.item.toLowerCase() + ' (E)'
          : 'Back to street (E)',
    };
  }
  function galleryAction() {
    if (!bus.onboard && !seated && !flight.mode) return arts.location(person.x, person.z, person.yaw);
  }
  function publicVisit() {
    if (bus.onboard || (seated && !seated.window) || flight.mode || boat || car.active || rail.active) return;
    const lunch = lunchRoom.visit(person);
    if (lunch) {
      const height = windows.loadedHeight(lukemieke.file);
      if (height !== undefined) return {
        ...lunch, room: lunchRoom, site: lunchDoor, name: 'Lukemieke',
        height: height + lunchRoom.y, pavement: 1.25, detail: 'Vegetarian dining room',
        action: lunch.inside ? 'Back to Vlamingenstraat (E)' : 'Enter Lukemieke (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const guest = peacockRoom.visit(person);
    if (guest) {
      const height = windows.loadedHeight(raffat.file);
      if (height !== undefined) return {
        ...guest, room: peacockRoom, site: raffat, name: 'Raffat',
        height: height + raffatLevel(guest), pavement: 1.25, detail: 'Peacock mural and upstairs gallery',
        action: guest.inside ? 'Back to Naamsestraat (E)' : 'Enter Raffat (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const italian = trattoria.visit(person);
    if (italian) {
      const height = windows.loadedHeight(guzzi.file);
      if (height !== undefined) return {
        ...italian, room: trattoria, site: guzziDoor, name: 'Ristorante Guzzi',
        height: height + trattoria.y, pavement: 1.25, detail: 'Dining rooms and garden window',
        action: italian.inside ? 'Back to Frederik Lintsstraat (E)' : 'Enter Ristorante Guzzi (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const espresso = mokBar.visit(person);
    if (espresso) {
      const height = windows.loadedHeight(mok.file);
      if (height !== undefined) return {
        ...espresso, room: mokBar, site: mokDoor, name: 'MOK',
        height: height + mokBar.y, pavement: 1.25, detail: 'Espresso bar and window seats',
        action: espresso.inside ? 'Back to Diestsestraat (E)' : 'Enter MOK (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const joinery = steelCafe.visit(person);
    if (joinery) {
      const height = windows.loadedHeight(staal.file);
      if (height !== undefined) return {
        ...joinery, room: steelCafe, site: steelDoor, name: 'Koffie en Staal',
        height: height + steelCafe.y, pavement: 1.25, detail: 'Oak tables and steel shelves',
        action: joinery.inside ? 'Back to Dirk Boutslaan (E)' : 'Enter Koffie en Staal (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const bagels = bagelBar.visit(person);
    if (bagels) {
      const height = windows.loadedHeight(nosh.file);
      if (height !== undefined) return {
        ...bagels, room: bagelBar, site: noshDoor, name: 'Nosh',
        height: height + bagelBar.y, pavement: 1.25, detail: 'Bagels and the glass pay booth',
        action: bagels.inside ? 'Back to Naamsestraat (E)' : 'Enter Nosh (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const lattice = latticeRoom.visit(person);
    if (lattice) {
      const height = windows.loadedHeight(trente.file);
      if (height !== undefined) return {
        ...lattice, room: latticeRoom, site: trenteDoor, name: 'Trente',
        height: height + latticeRoom.y, pavement: 1.25, detail: 'Ash lattice and courtyard view',
        action: lattice.inside ? 'Back to Grasmushof (E)' : 'Enter Trente (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const tables = salon.visit(person);
    if (tables) {
      const height = windows.loadedHeight(taste.file);
      if (height !== undefined) return {
        ...tables, room: salon, site: tasteDoor, name: 'Taste',
        height: height + salon.y, pavement: 1.25, detail: 'Chandelier and cheese trolley',
        action: tables.inside ? 'Back to Naamsestraat (E)' : 'Enter Taste (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const slices = pizzaHall.visit(person);
    if (slices) {
      const height = windows.loadedHeight(otomat.file);
      if (height !== undefined) return {
        ...slices, room: pizzaHall, site: otomatDoor, name: 'Otomat',
        height: height + pizzaHall.y, pavement: 1.25, detail: 'Long table and pizza kitchen',
        action: slices.inside ? 'Back to Tiensestraat (E)' : 'Enter Otomat (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const roastery = coffeeHouse.visit(person);
    if (roastery) {
      const height = windows.loadedHeight(madmum.file);
      if (height !== undefined) return {
        ...roastery, room: coffeeHouse, site: coffeeDoor, name: 'Madmum',
        height: height + coffeeHouse.y, pavement: 1.25, detail: 'Coffee roaster and espresso bar',
        action: roastery.inside ? 'Back to Tiensestraat (E)' : 'Enter Madmum (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const comics = comicShop.visit(person);
    if (comics) {
      const height = windows.loadedHeight(besloten.file);
      if (height !== undefined) return {
        ...comics, room: comicShop, site: comicDoor, name: 'Het Besloten Land',
        height: height + comicShop.y, pavement: 1.25, detail: 'Comics and graphic novels',
        action: comics.inside ? 'Back to Parijsstraat (E)' : 'Enter Het Besloten Land (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const pizza = pizzeria.visit(person);
    if (pizza) {
      const height = windows.loadedHeight(baracca.file);
      if (height !== undefined) return {
        ...pizza, room: pizzeria, site: pizzaDoor, name: 'Baracca',
        height: height + pizzeria.y, pavement: 1.25, detail: 'Open kitchen and marble counter',
        action: pizza.inside ? 'Back to Tiensestraat (E)' : 'Enter Baracca (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const guides = travelCafe.visit(person);
    if (guides) {
      const height = windows.loadedHeight(via.file);
      if (height !== undefined) return {
        ...guides, room: travelCafe, site: viaDoor, name: 'ViaVia',
        height: height + travelCafe.y, pavement: 1.25, detail: 'Travel guides and woven lights',
        action: guides.inside ? 'Back to Naamsesteenweg (E)' : 'Enter ViaVia (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const emergency = emergencyRoom.visit(person);
    if (emergency) {
      const height = windows.loadedHeight(spoed.file);
      if (height !== undefined) return {
        ...emergency, room: emergencyRoom, site: spoed, name: 'Spoed UZ Leuven',
        height: height + emergencyRoom.y, pavement: 1.85, detail: emergency.d < -12.5 ? 'Reception and waiting room' : 'Covered drop-off on level 00',
        action: emergency.inside ? 'Back to Herestraat (E)' : 'Enter Spoed (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const jazz = jazzRoom.visit(person);
    if (jazz) {
      const height = windows.loadedHeight(kater.file);
      if (height !== undefined) return {
        ...jazz, room: jazzRoom, site: katerDoor, name: 'De Blauwe Kater',
        height: height + jazzRoom.y, pavement: 1.25, detail: 'Jazz posters and a wooden gallery',
        action: jazz.inside ? 'Back to Mechelsestraat (E)' : 'Enter De Blauwe Kater (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const cornerBar = stanRoom.visit(person);
    if (cornerBar) {
      const height = windows.loadedHeight(stan.file);
      if (height !== undefined) return {
        ...cornerBar, room: stanRoom, site: stan, name: 'Bar Stan',
        height: height + stanRoom.y, pavement: 1.25, detail: 'Window tables and plywood bar',
        action: cornerBar.inside ? 'Back to Frans Nensstraat (E)' : 'Enter Bar Stan (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const atrium = glassRoom.visit(person);
    if (atrium) {
      const height = windows.loadedHeight(zarza.file);
      if (height !== undefined) return {
        ...atrium, room: glassRoom, site: zarzaDoor, name: 'Zarza',
        height: height + zarzaLevel(atrium.d), pavement: 1.28, detail: 'Piano and glass roof',
        action: atrium.inside ? 'Back to Bondgenotenlaan (E)' : 'Enter Zarza (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const mussels = musselRoom.visit(person);
    if (mussels) {
      const height = windows.loadedHeight(valck.file);
      if (height !== undefined) return {
        ...mussels, room: musselRoom, site: valckDoor, name: 'De Valck',
        height: height + musselRoom.y, pavement: 1.25, detail: 'Fireplace and chequered tiles',
        action: mussels.inside ? 'Back to Tiensestraat (E)' : 'Enter De Valck (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const taps = taproom.visit(person);
    if (taps) {
      const height = windows.loadedHeight(domus.file);
      if (height !== undefined) return {
        ...taps, room: taproom, site: domusDoor, name: 'Domus',
        height: height + taproom.y, pavement: 1.25, detail: 'Brass taps under the gallery',
        action: taps.inside ? 'Back to Tiensestraat (E)' : 'Enter Domus (E)',
        help: 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const books = bookshop.visit(person);
    if (books) {
      const height = windows.loadedHeight(barboek.file);
      const counter = atCoffeeBar(books.u, books.d);
      if (height !== undefined) return {
        ...books, room: bookshop, site: bookDoor, name: 'Barbóék',
        height: height + bookshop.y, pavement: 1.25, detail: counter && coffee ? 'Coffee is ready' : 'Bookshop and coffee bar',
        action: counter && !coffee ? 'Order coffee (E)' : books.inside ? 'Back to Schrijnmakersstraat (E)' : 'Enter Barbóék (E)',
        help: counter && !coffee ? 'WASD move   ·   Drag to look   ·   E order coffee' : 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
      };
    }
    const cafe = deWerf.visit(person);
    if (cafe) {
      const height = windows.loadedHeight(werf.file);
      if (height !== undefined) {
        const chair = cafe.inside && !seated ? windowSeat(person) : undefined;
        const taken = chair && seatTaken(chair, players.others);
        return {
          ...cafe, room: deWerf, site: werf, name: 'De Werf', chair, taken,
          height: height + deWerf.y, pavement: 1.25, detail: seated ? 'Window seat' : 'Tables on Hogeschoolplein',
          action: seated ? 'Stand up (E)' : taken ? 'Seat taken' : chair ? 'Window seat (E)'
            : cafe.inside ? 'Back to Hogeschoolplein (E)' : 'Enter De Werf (E)',
          help: seated ? 'Drag to look around   ·   P postcard   ·   E stand up   ·   H hide'
            : chair ? 'WASD move   ·   Drag to look   ·   P postcard   ·   E window seat'
              : 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
        };
      }
    }
    const snack = fries.ready && chipShop.visit(person);
    if (snack) return {
      ...snack, room: chipShop, site: pepas, name: 'Pepas Vegan Frituur',
      height: fries.height, pavement: 1.38, detail: 'Vegan snack counter',
      action: snack.inside ? 'Back to Naamsestraat (E)' : 'Enter Pepas (E)',
      help: !trays.note.hidden ? 'WASD move   ·   F serve   ·   G switch sides   ·   E exit' : snack.d <= -1.04 && !delivery.run.pin ? 'WASD move   ·   Drag to look   ·   F pack orders   ·   G deliver fries   ·   E exit' : 'WASD move   ·   Drag to look   ·   P postcard   ·   E exit',
    };
    const wing = mainSquare.entrance;
    const reception = wing && entranceHall.visit(person);
    if (wing && reception) return {
      ...reception, room: entranceHall, site: wing, name: 'Stadhuis · Antichambre',
      height: wing.y + entranceHall.y, pavement: hallPlan.pavement,
      detail: inspecting ? 'Oak and brass fanlight' : 'Entrance hall',
      action: reception.inside ? 'Back to Grote Markt (E)' : 'Enter Stadhuis (E)',
      help: 'WASD move   ·   Drag to look   ·   F fanlight   ·   P postcard   ·   E exit',
    };
    const here = arts.ready && foyer.visit(person);
    if (here) return {
      ...here, room: foyer, site: theatre, name: 'Stadsschouwburg · Foyer',
      height: foyer.y, pavement: 1.57, detail: 'Theatre programme',
      action: here.inside ? 'Back to Bondgenotenlaan (E)' : 'Enter foyer (E)',
      help: 'WASD move   ·   Drag to look   ·   F programme   ·   P postcard   ·   E exit',
    };
  }
  function gardenAction() {
    if (flight.mode || boat || seated || bus.onboard || Math.abs(person.x + 721) > 123) return;
    const { u, d } = localGarden(person);
    if (u > 60 && u < 71 && Math.abs(d - 25) < 3.1) return { label: 'Visit Orangerie (E)', target: orangerie };
    if (atGate(u, d)) return { label: 'Enter Kruidtuin (E)', target: fromGate };
    if (!garden.ready) return;
    const visit = glasshouse(u, d);
    if (visit) return { ...visit, label: visit.inside ? 'Back to garden (E)' : 'Enter ' + visit.house.name + ' (E)' };
  }
  function marketAction() {
    if (!winter.active || flight.mode || bus.onboard || boat || seated) return;
    if (winter.aboard) return 'Step off (E)';
    if (!inLane(person) && !nearGate(person)) return;
    if (!winter.ready) return winter.failed ? 'Retry market (E)' : 'Opening market…';
    return nearGate(person) ? 'Ride Ferris wheel (E)' : 'To Ferris wheel (E)';
  }
  function bakeryOffer() {
    if (flight.mode || bus.onboard || boat || seated || cycle || person.riding || winter.aboard) return;
    if (Math.hypot(person.x - pickup.x, person.z - pickup.z) < 11)
      return fishMarket.ready ? 'Start bread run (E)' : 'Opening bakery…';
  }
  function localActions() {
    if (nave)
      return {
        here: 'Sint-Michielskerk',
        action: 'Play organ (E)',
        primary: 'organ' as const,
        zip: 'Exit church (Z)',
        secondary: churchArrival,
      };
    if (football.active)
      return {
        here: 'Den Dreef',
        action: football.label,
        primary: 'kick' as const,
        zip: 'Exit stadium (Z)',
        secondary: stadiumGate,
      };
    if (rail.active) {
      const origin = stations[rail.station],
        target = rail.destination;
      if (rail.onboard)
        return {
          here: rail.arrived ? 'Station ' + target.name : origin.name + ' → ' + target.name,
          action: rail.arrived ? 'Step off (E)' : '',
          primary: 'rail' as const,
          zip: rail.arrived ? target.street + ' (Z)' : 'Next station (Z)',
          secondary: rail.arrived ? target.exit : ('approach' as const),
        };
      return {
        here: 'Station ' + origin.name,
        action: 'Ride to ' + target.name + ' (E)',
        primary: 'rail' as const,
        zip: origin.street + ' (Z)',
        secondary: origin.exit,
      };
    }
    if (reading)
      return {
        here: 'Grote Leeszaal',
        action: 'Back to square (E)',
        primary: libraryArrival,
        zip: 'Library tower (Z)',
        secondary: 'deck' as const,
      };
    if (flight.mode || bus.onboard || boat || seated || cycle || person.riding) return;
    if (atChurch(person)) {
      if (churchPending !== undefined || (sanctuary.failed && !churchDismissed)) {
        return {
          here: 'Sint-Michielskerk',
          action: sanctuary.failed ? 'Retry (E)' : 'Opening church…',
          primary: 'retryChurch' as const,
          zip: 'Return to street (Z)',
          secondary: 'cancelChurch' as const,
        };
      }
      return {
        here: 'Sint-Michielskerk',
        action: sanctuary.ready || churchDismissed ? 'Enter church (E)' : 'Opening church…',
        primary: 'church' as const,
        zip: 'Play organ (Z)',
        secondary: 'organ' as const,
      };
    }
    if (bus.platform) return;
    if (byGate(person) || inGround(person))
      return {
        here: 'Den Dreef',
        action: stadium.ready ? 'Enter stadium (E)' : 'Opening stadium…',
        primary: 'stadium' as const,
        zip: 'Five penalties (Z)',
        secondary: 'penalties' as const,
      };
    const index = atStation(person);
    if (index >= 0) {
      const site = stations[index];
      return {
        here: 'Station ' + site.name,
        action: rail.ready ? 'Platform ' + site.track + ' (E)' : 'Opening platform…',
        primary: 'platform' as const,
        zip: '',
        secondary: site.exit,
      };
    }
    const atLibrary = localLibrary(person);
    if (Math.abs(atLibrary.u) < 6.31 && atLibrary.d > 0 && atLibrary.d < 13.36)
      return {
        here: 'Universiteitsbibliotheek',
        action: library.ready ? 'Enter reading room (E)' : 'Opening library…',
        primary: 'reading' as const,
        zip: 'Library tower (Z)',
        secondary: 'deck' as const,
      };
    if (Math.hypot(person.x - innoView.x, person.z - innoView.z) < 5.4)
      return {
        here: 'INNO · Diestsestraat',
        action: shoppingStreets.fittingRoom ? 'Try on jackets (E)' : 'Opening INNO…',
        primary: 'jacket' as const,
        zip: 'Fonske (Z)',
        secondary: fountainView,
      };
    if (Math.hypot(person.x - fonskeSite.x, person.z - fonskeSite.z) < 5.4)
      return {
        here: 'Fonske',
        action: 'Tafelrond (E)',
        primary: tafelrondView,
        zip: 'Terrace (Z)',
        secondary: hotelApproach,
      };
    if (Math.hypot(person.x - tafelrondView.x, person.z - tafelrondView.z) < 3.42)
      return {
        here: 'Grote Markt',
        action: 'Terrace (E)',
        primary: hotelApproach,
        zip: 'Fonske (Z)',
        secondary: fountainView,
      };
    if (person.x > 1190 && person.z < -500 && !cafes.nearby(person)) {
      if (!traversal.remyMarket && (Math.hypot(person.x - openSquare.x, person.z - openSquare.z) < 12 ||
          Math.hypot(person.x - flowerTable.x, person.z - flowerTable.z) < 10.3))
        return {
          here: 'De Becker Remyplein',
          action: 'Flower market (E)',
          primary: marketEntrance,
          zip: 'Memorijs (Z)',
          secondary: iceView,
        };
      if (Math.hypot(person.x - flowerTable.x, person.z - flowerTable.z) < 10.3)
        return {
          here: 'Kessel-Lo',
          action: square.ready ? 'Make bouquet (E)' : 'Opening market…',
          primary: 'bouquet' as const,
          zip: 'Café Tempo (Z)',
          secondary: tempoView,
        };
      if (Math.hypot(person.x - tempoView.x, person.z - tempoView.z) < 18.5)
        return {
          here: 'Café Tempo',
          action: 'Flower market (E)',
          primary: marketEntrance,
          zip: 'Memorijs (Z)',
          secondary: iceView,
        };
      if (Math.hypot(person.x - iceView.x, person.z - iceView.z) < 14)
        return {
          here: 'Memorijs',
          action: 'Flower market (E)',
          primary: marketEntrance,
          zip: 'Café Tempo (Z)',
          secondary: tempoView,
        };
    }
    if (person.x > 62 && person.x < 191 && person.z > 439 && person.z < 544 && !cafes.nearby(person)) {
      // The park rectangle overlaps the restaurant approach across the street.
      if (lunchRoom.visit(person) && windows.loadedHeight(lukemieke.file) !== undefined) return;
      const { u, d } = localStage(person);
      if (Math.abs(u) < 16 && d > -8.13 && d < 25)
        return {
          here: 'Muziekkiosk',
          action: musicPark.ready ? 'Play piano (E)' : 'Opening stage…',
          primary: 'piano' as const,
          zip: 'Pond (Z)',
          secondary: pondView,
        };
      if (Math.hypot(person.x - 161, person.z - 520) < 26)
        return {
          here: 'Parkvijver',
          action: 'Music kiosk (E)',
          primary: stageView,
          zip: 'Tower (Z)',
          secondary: parkView,
        };
      return {
        here: 'Sint-Donatuspark',
        action: 'Music kiosk (E)',
        primary: stageView,
        zip: 'Pond (Z)',
        secondary: pondView,
      };
    }
    const here = parkStop(person);
    if (!here) return;
    if (here === 'Ballonweide')
      return {
        here,
        action: park.ready ? 'Fly balloon (E)' : 'Opening balloon…',
        primary: undefined,
        zip: 'Castle (Z)',
        secondary: castleArrival,
      };
    if (here === 'Arenbergkasteel')
      return { here, action: 'Castle bridge (E)', primary: gateway, zip: 'Balloon (Z)', secondary: boardingLawn };
    if (here === 'Watermolen')
      return { here, action: 'Castle (E)', primary: castleArrival, zip: 'Balloon (Z)', secondary: boardingLawn };
    return { here, action: 'Balloon (E)', primary: boardingLawn, zip: 'Watermill (Z)', secondary: millBank };
  }
  action.onclick = () => {
    if (fall.active) return;
    if (visitor.ready && !currentJump) {
      stop();
      visitor.open();
      look.focus();
      return;
    }
    if (vault.active || vaultOffer) {
      stop();
      vault.press(person);
      vaultOffer = false;
      look.focus();
      return;
    }
    if (throwing()) return;
    if (coinOffer) {
      const aim = coinAim(person, musician.casePosition);
      if (!aim || currentJump || person.riding || cycle) return;
      stop();
      unlock();
      const { x, z } = person;
      toss = { x, z, time: 0, ground: floor(x, z), ...aim };
      person.velocity = 0;
      action.hidden = true;
      coinOffer = false;
      look.focus();
      return;
    }
    if (inBrewery(person) && factory.exhibit?.action) {
      factory.exhibit.press();
      look.focus();
      return;
    }
    if (cycle?.circuit) {
      stop();
      person.velocity = 0;
      cycle.circuit = undefined;
      look.focus();
      return;
    }
    if (cycle?.taken?.busy) {
      cycle.taken.cancel();
      look.focus();
      return;
    }
    if (parkedOffer && !cycle && !person.riding) {
      // The rider takes time to mount. Connect the audio device during
      // that motion, including when a tap is the first input on the page.
      if (parkedOffer.motor) listen();
      const nav = winter.grid ?? traversal.walkGrid;
      if (nav) cycle = people.collect(parkedOffer, parking, person, nav, strideYaw);
      parkedOffer = undefined;
      propTick = -Infinity;
      look.focus();
      return;
    }
    if (carOffer || car.active) {
      if (carOffer && !action.disabled && !cycle && !person.riding) car.action(person);
      carOffer = undefined;
      look.focus();
      return;
    }
    if (take && !cycle && !person.riding) {
      cycle = take(strideYaw);
      take = undefined;
      look.focus();
      return;
    }
    const round = cycle?.round;
    if (round) {
      if (round.finished) {
        stop();
        go(vismarktView);
        return;
      }
      if (round.handOver(person)) {
        if (round.finished) speech.announce(round.status);
        else if (round.pin) speech.announce('Destination · ' + round.pin.name);
        stop();
        person.velocity = 0;
        audio.bell();
        look.focus();
      }
      return;
    }
    if (bakeryOffer()) {
      if (!fishMarket.ready) return;
      stop();
      go(departure);
      unlock();
      startDelivery();
      person.pitch = -0.112;
      audio.bell();
      look.focus();
      return;
    }
    if (flight.mode === 'balloon') {
      stop();
      if (flight.trip.canGlide) fly('glide');
      else go(boardingLawn);
      return;
    }
    const excursion = localActions();
    if (excursion) {
      stop();
      if (excursion.primary === 'church' || excursion.primary === 'organ') visitChurch(excursion.primary === 'organ');
      else if (excursion.primary === 'retryChurch') visitChurch(churchPending ?? false);
      else if (excursion.primary === 'stadium') footballStart(false);
      else if (excursion.primary === 'kick') {
        football.kick(person);
        look.focus();
      } else if (excursion.primary === 'platform') {
        if (!rail.ready) return;
        const i = atStation(person);
        go(stations[i].exit);
        rail.wait(person, i);
      } else if (excursion.primary === 'rail') {
        rail.board(person);
        if (rail.onboard) places.setMarker();
        else link(stations[rail.station].exit);
        look.focus();
      } else if (excursion.primary === 'reading') enterReading();
      else if (excursion.primary === 'jacket') {
        if (!shoppingStreets.fittingRoom) return;
        if (document.pointerLockElement === look) document.exitPointerLock();
        options.open = false;
        go(innoView);
        root.classList.add('fitting');
        wardrobe.open(shoppingStreets.fittingRoom);
      } else if (excursion.primary === 'bouquet') {
        if (!square.ready) return;
        if (document.pointerLockElement === look) document.exitPointerLock();
        options.open = false;
        go(remy(-7.65, -2.667, -0.412));
        person.pitch = -0.139;
        root.classList.add('making-flowers');
        flowers.open();
      } else if (excursion.primary === 'piano') {
        if (!musicPark.ready) return;
        if (document.pointerLockElement === look) document.exitPointerLock();
        options.open = false;
        go(steps);
        unlock();
        root.classList.add('playing-piano');
        piano.open(keyboard.labels.instrument);
      } else if (excursion.primary) go(excursion.primary);
      else if (park.ready) fly('balloon');
      return;
    }
    if (marketAction()) {
      stop();
      if (!winter.ready) {
        winter.open();
        return;
      }
      const enter = !winter.aboard && nearGate(person);
      go(boarding);
      if (enter) {
        winter.enter();
        chimePending = true;
        unlock();
        person.yaw = winter.aim();
        person.pitch = 0.038;
        audio.bell();
      }
      return;
    }
    const visit = gardenAction();
    if (visit) {
      stop();
      if (visit.target) go(visit.target);
      else {
        const path = gardenPoint(visit.door ?? visit.house.u, visit.door ? 4 : 11.38, visit.inside ? Math.PI : 0);
        if (visit.inside) go(path);
        else {
          cycle = undefined;
          currentJump = undefined;
          const entry = visit.door
            ? gardenPoint(visit.door, -4, Math.sign(visit.door) * Math.PI / 2)
            : gardenPoint(visit.house.u, 7.44);
          Object.assign(person, entry, { pitch: -0.161, velocity: 0, riding: false });
          link(path);
        }
      }
      look.focus();
      return;
    }
    if (boat) {
      stop();
      if (lessonAction(boat)) changeHands(boat);
      else if (!boat.vessel) go(landing);
      else if (!boat.transfer && inReach(boat)) crossDeck(boat);
      return;
    }
    const ship = boardable();
    if (ship) {
      stop();
      boat = castOff(false, ship, harbour.marina);
      if (boat.lesson && harbour.landed) boat.lesson = lesson(true);
      crossDeck(boat, person);
      person.pitch = shoulder ? -0.215 : -0.064;
      places.setMarker();
      look.focus();
      return;
    }
    if (pierAction()) {
      setSail();
      return;
    }
    const destination = publicVisit();
    if (destination) {
      stop();
      if (seated?.window) return leaveWindow();
      if ('chair' in destination && destination.chair) {
        if (destination.taken) return;
        const { chair } = destination;
        const pitch = person.pitch;
        changeSeatView();
        sit({ ...chair, yaw: chair.yaw + Math.PI, occupied: false });
        if (seated) seated.window = { chair, pitch };
        person.yaw = chair.look;
        person.pitch = -0.084;
        return;
      }
      if (destination.room === bookshop && !coffee && atCoffeeBar(destination.u, destination.d)) {
        coffee = scene.getObjectByName('Barboek_Order');
        if (coffee) serveCoffee(coffee, () => reduced);
        speech.announce('Coffee is ready');
        look.focus();
        return;
      }
      if (destination.inside) go(destination.room.exit);
      else {
        cycle = undefined;
        currentJump = undefined;
        Object.assign(person, destination.room.entry, { pitch: 0.145, riding: false, velocity: 0 });
        link(destination.room.approach);
      }
      look.focus();
      return;
    }
    const gallery = galleryAction();
    if (gallery) {
      stop();
      if (gallery.inside) go(galleryPoint(0, 3.21, Math.PI));
      else {
        cycle = undefined;
        currentJump = undefined;
        Object.assign(person, galleryPoint(0, -1.47), { pitch: 0.106, riding: false, velocity: 0 });
        link(museumArrival);
      }
      look.focus();
      return;
    }
    const shop = shopAction();
    if (shop) {
      stop();
      const { v, inside, collect } = shop;
      if (!inside) {
        cycle = undefined;
        Object.assign(person, doorstep(v, -1.11), { pitch: -0.11, riding: false, velocity: 0 });
        currentJump = undefined;
        link(doorstep(v));
      } else if (collect) places.collect(v);
      else go({ ...doorstep(v, 2.52), yaw: v.yaw + Math.PI });
      look.focus();
      return;
    }
    const seat = lastRoom === grandCafe ? cafeSeat(person) : cafes.nearby(person);
    if (seated && lastRoom === grandCafe) {
      // Restore the standing point beside the bench. Outdoor placement
      // would move the player out through the nearest building wall.
      Object.assign(person, seated, { pitch: -0.084 });
      seated = undefined;
      propTick = -Infinity;
      look.focus();
    } else if (seated) {
      const next = order?.served && !places.marker ? dinner.next() : undefined;
      if (next) places.setMarker({ name: next.table.room.name, x: next.x, z: next.z, radius: 2 });
      go(next ? { ...seated, yaw: towardNextTable(seated, next) } : seated);
    } else if (bus.onboard) alight();
    else if (!flight.mode && bus.platform) board();
    else if (flight.mode === 'deck' || flight.mode === 'terrace') fly('glide');
    else if (flight.overBasin) go(landing);
    else if (flight.mode) go(flight.fromRiverside ? stadiumGate : { ...entrance, yaw: -2.38 });
    else if (seat) sit(seat);
    else fly('deck');
  };
  function canOpenWinter() {
    return (
      !winter.active && !flight.mode && !seated && !boat && !bus.onboard && !cycle && !person.riding && onSquare(person)
    );
  }
  zip.onclick = () => {
    if (fall.active) return;
    if (vault.active) {
      stop();
      vault.leave(person);
      look.focus();
      return;
    }
    if (cycle?.circuit) {
      stop();
      cycle.circuit.assist = !cycle.circuit.assist;
      if (!cycle.circuit.assist) person.velocity = 0;
      look.focus();
      return;
    }
    if (flight.precision.target) return retryLanding();
    if (flight.course.retry) {
      stop();
      fly('glide', true);
      return;
    }
    const round = cycle?.round;
    if (round) {
      stop();
      if (round.finished) {
        go(departure);
        startDelivery();
        person.pitch = -0.112;
      } else {
        round.assist = !round.assist;
        if (!round.assist) person.velocity = 0;
      }
      look.focus();
      return;
    }
    if (flight.mode === 'balloon') {
      flight.trip.skip(person);
      propTick = -Infinity;
      look.focus();
      return;
    }
    const excursion = localActions();
    if (excursion) {
      stop();
      if (excursion.secondary === 'organ') visitChurch(true);
      else if (excursion.secondary === 'cancelChurch') {
        churchPending = undefined;
        churchDismissed = true;
        look.focus();
      } else if (excursion.secondary === 'penalties') footballStart(true);
      else if (excursion.secondary === 'approach') rail.skip();
      else if (excursion.secondary === 'deck') fly('deck');
      else go(excursion.secondary);
      return;
    }
    if (bus.onboard) {
      bus.skip(person);
      propTick = -Infinity;
      look.focus();
      return;
    }
    if (canOpenWinter()) {
      visitMarket();
      return;
    }
    if (winter.aboard) {
      winter.pause();
      look.focus();
      return;
    }
    if (boat) {
      if (boat.gate >= 0 && boat.gate < gates.length) boat.gate = -1;
      else setSail(true);
      look.focus();
      return;
    }
    if (flight.mode === 'deck') fly('zip');
    else if (flight.mode === 'terrace') go(museumArrival);
    else if (galleryAction()) {
      stop();
      fly('terrace');
      link(museumArrival);
    }
  };
  let drag: { id: number; x: number; y: number } | undefined;
  function turn(dx: number, dy: number) {
    if (dx || dy) tileBudget.turn();
    if (boat) boat.look = 2.1;
    framingMuseum = false;
    framingChurch = false;
    const scale = reduced && flight.mode === 'zip' ? 0.67 : 1;
    if (car.driving && !shoulder) {
      glance.turn(dx * sensitivity.horizontal, dy * sensitivity.vertical, document.pointerLockElement === look);
      return;
    }
    person.yaw -= dx * sensitivity.horizontal * scale;
    person.pitch = THREE.MathUtils.clamp(person.pitch - dy * sensitivity.vertical * scale, -1.29, 1.34);
  }
  look.oncontextmenu = (e) => e.preventDefault();
  look.onpointerdown = (e) => {
    usingPad = false;
    if (drag) return;
    options.open = false;
    listen();
    look.focus();
    if (document.pointerLockElement === look) return;
    look.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  look.onpointermove = (e) => {
    if (document.pointerLockElement === look) turn(e.movementX, e.movementY);
    else if (drag?.id === e.pointerId) {
      turn(e.clientX - drag.x, e.clientY - drag.y);
      drag.x = e.clientX;
      drag.y = e.clientY;
    }
  };
  look.onlostpointercapture =
    look.onpointerup =
    look.onpointercancel =
      (e) => {
        if (drag?.id === e.pointerId) drag = undefined;
      };
  look.ondblclick = () => {
    if (!matchMedia('(pointer:coarse)').matches) void look.requestPointerLock?.();
  };
  window.addEventListener(
    'keydown',
    (e) => {
      e.stopImmediatePropagation();
      usingPad = false;
      if (e.target === balloonStops) return;
      // Holding a movement key through Explore must not type in the
      // search box, or start walking again after the dialog closes.
      if (!e.repeat) heldBeforeDialog.delete(e.code);
      if (heldBeforeDialog.has(e.code)) {
        e.preventDefault();
        return;
      }
      if (album.panel.open) {
        album.key(e);
        return;
      }
      if (issues.panel.open) {
        issues.key(e);
        return;
      }
      if (landingScore.panel.open || pottery.panel.open || loop.panel.open || booking.panel.open || plates.panel.open || bookmark.panel.open || orders.panel.open || delivery.panel.open || programme.panel.open) return;
      if (barista.panel.open) {
        barista.key(e);
        return;
      }
      if (oven.panel.open) {
        oven.key(e);
        return;
      }
      if (service.panel.open) {
        service.key(e);
        return;
      }
      if (bagel.panel.open) {
        bagel.key(e);
        return;
      }
      if (lunch.panel.open) {
        lunch.key(e);
        return;
      }
      if (tower.panel.open) {
        tower.key(e);
        return;
      }
      if (organ.panel.open) {
        organ.key(e);
        return;
      }
      if (book.panel.open) {
        book.key(e);
        return;
      }
      if (wardrobe.panel.open) {
        wardrobe.key(e);
        return;
      }
      if (flowers.panel.open) {
        flowers.key(e);
        return;
      }
      if (wafers.panel.open || hunt.panel.open) return;
      if (shopping.panel.open) {
        shopping.keyDown(e);
        return;
      }
      if (diningGame.panel.open) {
        diningGame.keyDown(e);
        return;
      }
      if (puzzle.panel.open) {
        puzzle.keyDown(e);
        return;
      }
      if (chocolates.panel.open) {
        chocolates.key(e);
        return;
      }
      if (piano.panel.open) {
        piano.key(e);
        return;
      }
      if (card.open) {
        planner.key(e);
        places.key(e);
        return;
      }
      if (butterflies.field.open || photos.preview.open || e.metaKey || e.ctrlKey || e.altKey) return;
      if (sunset.panel.open) {
        sunset.key(e);
        return;
      }
      if (!root.classList.contains('clean-view') && players.chat.key(e)) return;
      if (e.code === 'Escape') {
        if (options.open) options.open = false;
        else if (vault.active) zip.click();
        else if (document.pointerLockElement !== look) leave();
        return;
      }
      if (options.open && e.target instanceof Node && options.contains(e.target)) return;
      if (
        e.code === 'Space' &&
        e.target instanceof HTMLButtonElement &&
        flight.mode !== 'glide' &&
        flight.mode !== 'balloon'
      )
        return;
      if (!e.repeat) {
        const cameraKey = bindings.matches('camera', e.code);
        const interactKey = bindings.matches('interact', e.code) && !action.hidden;
        const clueKey = e.code === 'KeyF' && (!barista.start.hidden || !issues.start.hidden || !booking.start.hidden || !bookmark.start.hidden);
        if (cameraKey || clueKey || (e.code === 'KeyG' && !album.start.hidden) || /^(Key[WASD]|Arrow|Shift)/.test(e.code)) listen();
        else if (!(interactKey && parkedOffer?.motor)) unlock();
        if (cameraKey) view.click();
        if (keyboard.explore(e.code)) {
          // The dialog focuses Search immediately. Don't type the shortcut
          // into it and hide activities such as the balloon on opening.
          e.preventDefault();
          heldBeforeDialog.add(e.code);
          explore.click();
        }
        if (visitor.active && !cameraKey && !interactKey) visitor.shortcut(e.code);
        if (e.code === 'KeyP' && placed) photos.request();
        if (e.code === 'KeyH') root.classList.toggle('clean-view');
        if (e.code === 'KeyB') ride.click();
        if (e.code === 'KeyC') cycleRide();
        if (interactKey) action.click();
        if (e.code === 'KeyF' && !switchPlay.hidden) switchPlay.click();
        if (e.code === 'KeyF' && !stand.hidden) stand.click();
        if (e.code === 'KeyF' && !readBook.hidden) readBook.click();
        if (e.code === 'KeyF' && !nextView.hidden) nextView.click();
        if (e.code === 'KeyF' && !fromTower.hidden) fromTower.click();
        if (e.code === 'KeyF' && !flowers.give.hidden) flowers.give.click();
        if (e.code === 'KeyF' && !chocolates.start.hidden) chocolates.start.click();
        if (e.code === 'KeyF' && !barista.start.hidden) barista.start.click();
        if (e.code === 'KeyF' && !oven.start.hidden) oven.start.click();
        if (e.code === 'KeyF' && !service.start.hidden) service.start.click();
        if (e.code === 'KeyF' && !bagel.start.hidden) bagel.start.click();
        if (e.code === 'KeyF' && !lunch.start.hidden) lunch.start.click();
        if (e.code === 'KeyF' && !issues.start.hidden) issues.start.click();
        if (e.code === 'KeyF' && !booking.start.hidden) booking.start.click();
        if (e.code === 'KeyF' && !plates.start.hidden) plates.start.click();
        if (e.code === 'KeyF' && !bookmark.start.hidden) bookmark.start.click();
        if (e.code === 'KeyF' && !orders.start.hidden) orders.start.click();
        if (e.code === 'KeyF' && !trays.give.hidden) trays.give.click();
        if (e.code === 'KeyG' && !trays.swap.hidden) trays.swap.click();
        if (e.code === 'KeyG' && !chalk.button.hidden) chalk.button.click();
        else if (e.code === 'KeyG' && !album.start.hidden) album.start.click();
        else if (e.code === 'KeyG' && !delivery.start.hidden) delivery.start.click();
        else if (e.code === 'KeyG' && !delivery.wave.hidden) delivery.wave.click();
        if (e.code === 'KeyF' && !programme.start.hidden) programme.start.click();
        if (e.code === 'KeyF' && !fanlight.hidden) fanlight.click();
        if (e.code === 'KeyF' && !walk.hidden) walk.click();
        if (e.code === 'KeyF' && !butterflies.observe.hidden) butterflies.observe.click();
        if (e.code === 'KeyF' && !pottery.start.hidden) pottery.start.click();
        if (e.code === 'KeyF' && !serve.hidden) serve.click();
        if (e.code === 'KeyF' && galleryAction()?.inside) browse.click();
        if (bindings.matches('secondary', e.code) && !zip.hidden) zip.click();
        if (e.code === 'KeyT') torch = !torch;
        if (e.code === 'KeyR') weather.selectedIndex = (weather.selectedIndex + 1) % weather.length;
        if (e.code === 'KeyL') lighting.selectedIndex = (lighting.selectedIndex + 1) % lighting.length;
        if (bindings.matches('jump', e.code)) jump.click();
      }
      if (e.code === 'Space') e.preventDefault();
      const glanceKey = car.driving && !shoulder && /^Digit[123]$/.test(e.code);
      if (glanceKey || /^(Key[WASD]|Arrow|Shift)/.test(e.code) || bindings.matches('jump', e.code)) {
        e.preventDefault();
        if (!e.repeat) keys.add(e.code);
      }
    },
    { capture: true, signal },
  );
  window.addEventListener(
    'keyup',
    (e) => {
      if (organ.panel.open) organ.up(e);
      heldBeforeDialog.delete(e.code);
      keys.delete(e.code);
    },
    { capture: true, signal },
  );
  window.addEventListener('blur', stop, { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stop();
    },
    { signal },
  );
  const down = (a: string, b?: string) => Number(keys.has(a) || (!!b && keys.has(b)));
  const setText = (node: HTMLElement, value: string) => {
    if (node === help && usingPad) value =
      'Left stick move   ·   Right stick look   ·   A interact   ·   B secondary   ·   X jump   ·   Y camera   ·   Menu explore   ·   View map';
    value = t(value);
    if (node === help && !usingPad) value = bindings.labels.help(value);
    if (node === zip || node === action) value = usingPad
      ? value.replace(/\([EZ]\)$/, node === action ? '(A)' : '(B)')
      : bindings.labels.prompt(value);
    if (node.textContent !== value) node.textContent = value;
  };
  en.streetFrame = (dt, now) => {
    reduced = motion.reduced;
    if (reduced) framingMuseum = framingChurch = false;
    const grid = traversal.walkGrid;
    if (!grid) {
      if (traversal.failed) setText(detail, 'Could not load the streets. Return to the map to retry.');
      return;
    }
    let pad = controller.poll();
    if (!controller.connected) usingPad = false;
    if (pad && (!placed || document.hidden || !document.hasFocus())) {
      controller.reset();
      pad = undefined;
    }
    if (pad && (pad.forward || pad.strafe || pad.x || pad.y || pad.interact || pad.secondary || pad.jump || pad.camera || pad.menu))
      usingPad = true;
    if (pad && card.open) {
      if (pad.secondary || pad.menu) {
        card.close('dismiss');
        controller.reset();
      }
      else if (pad.next || pad.previous) navigateGuide(card, pad.next ? 1 : -1);
      else if (pad.interact && card.contains(document.activeElement) && document.activeElement instanceof HTMLElement)
        document.activeElement.click();
      pad = undefined;
    } else if (pad && (options.open || !players.chat.panel.hidden || root.querySelector('dialog[open]'))) {
      pad = undefined;
    }
    if (pad) {
      if (pad.map) {
        leave();
        return;
      }
      if (pad.menu) {
        explore.click();
        pad = undefined;
      } else if (pad.interact && !action.hidden) {
        action.click();
        pad = undefined;
      } else if (pad.secondary && !zip.hidden) {
        zip.click();
        pad = undefined;
      } else {
        if (pad.jump) jump.click();
        if (pad.camera) view.click();
        if (pad.x || pad.y) {
          const speed = (reduced ? 255 : 420) * dt;
          turn(pad.x * speed, pad.y * speed);
        }
      }
    }
    const counterDt = orders.panel.open && !document.hidden ? dt : 0;
    const lidStep = service.panel.open && !document.hidden ? dt : 0;
    const bagelStep = bagel.panel.open && !document.hidden ? dt : 0;
    const brewStep = barista.panel.open && !document.hidden ? dt : 0;
    const ovenStep = oven.panel.open && !document.hidden ? dt : 0;
    // Keep a passing shower in sync with open clue photos while walks,
    // timers and other activities remain paused behind the dialog.
    if (album.panel.open) album.step(dt);
    const clueStep = booking.panel.open || bookmark.panel.open ? dt : 0;
    if (barista.panel.open || oven.panel.open || butterflies.field.open || card.open || photos.preview.open || sunset.panel.open ||
        chocolates.panel.open || shopping.panel.open || puzzle.panel.open || diningGame.panel.open || wafers.panel.open || hunt.panel.open || pottery.panel.open || loop.panel.open || lunch.panel.open || service.panel.open || bagel.panel.open || issues.panel.open || album.panel.open || booking.panel.open || plates.panel.open || bookmark.panel.open || orders.panel.open || delivery.panel.open || programme.panel.open) dt = 0;
    const nav = winter.update(grid, person, dt, traversal.heightRevision);
    if (winter.aboard && chimePending && winter.elevation() - floor(person.x, person.z) > 21.6 && audio.audible) {
      chimePending = false;
      audio.streetSound('carillon', 493.5, floor(493.5, 189) + 46.5, 189, false, true);
    }
    if (!placed) {
      // The city grid is solid beneath the shops. Only use an indoor link
      // once its replacement has loaded. Fall back outdoors on failure.
      if (aisle && windows.loadedHeight(entryFile) === undefined && (entranceWait += dt) < 4) {
        windows.update(start.x, start.z, traversal.heightRevision);
        return;
      }
      const drop = resuming || car.blocks(start, 'walking') ? resumeGround(nav, start, occupied) : start;
      flight.place(person, nav, drop);
      if (aisle && windows.loadedHeight(entryFile) !== undefined) Object.assign(person, aisle);
      else if (drop !== start) {
        person.yaw = drop.yaw;
        link(drop);
      }
      placed = true;
      if (mapPin) places.setMarker((fromMap = mapMarker(nav, mapPin)));
      explore.disabled = false;
    }
    if (startBus && bus.ready) {
      startBus = false;
      board(true);
    }
    const mode = sunset.light ?? lighting.value as StreetLightMode;
    const localWeather = weather.value === 'live' ? en.streetWeather?.() : undefined;
    const { conditions, missing } = streetConditions(weather.value, localWeather);
    setText(weatherNotice, missing ? 'Local weather unavailable · Clear skies' : '');
    const rainTarget = rain.update(clueStep || dt, weather.value, rainLevel(conditions), reduced);
    if (sky.update(mode, Date.now(), conditions)) {
      en.sDirty = true;
      propTick = -Infinity;
    }
    sky.drift(dt, reduced);
    sampleStreetWind(now, reduced);
    if (clueChanged(mode, U.uShower.value, rainTarget, conditions.cloud ?? 0, U.uLamps.value, U.uSunDir.value.y)) {
      booking.lightChanged();
      bookmark.lightChanged();
    }
    const balloon = flight.mode === 'balloon';
    const { trip } = flight;
    const { climb, descend } = air.read(
      flight.mode === 'glide' || balloon,
      bindings.jumpHeld(keys) || !!pad?.lift,
      !!down('ShiftLeft', 'ShiftRight') || !!pad?.sprint,
    );
    const input = {
      surface: cycle || car.active || person.riding ? traversal.footing(person.x, person.z) : undefined,
      rain: U.uShower.value,
      brake: !!(car.driving || cycle?.engine) && (bindings.jumpHeld(keys) || !!pad?.lift || pedal.held),
      forward: THREE.MathUtils.clamp(
        stick.state.forward + (pad?.forward ?? 0) + down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
        -1,
        1,
      ),
      strafe: THREE.MathUtils.clamp(stick.state.strafe + (pad?.strafe ?? 0) + down('KeyD') - down('KeyA'), -1, 1),
      sprint: flight.mode === 'glide' || balloon ? descend : stick.state.sprint || !!pad?.sprint || !!down('ShiftLeft', 'ShiftRight'),
      yaw: person.yaw,
      pitch: person.pitch,
    };
    if (!atChurch(person)) churchDismissed = false;
    if (churchPending !== undefined) {
      if (!atChurch(person) || cycle || person.riding || input.forward || input.strafe) churchPending = undefined;
      else if (sanctuary.ready) {
        visitChurch(churchPending);
        input.yaw = person.yaw;
        input.pitch = person.pitch;
      }
    }
    if (pendingMatch) {
      if (person.riding || cycle || (!byGate(person) && !inGround(person))) pendingMatch = undefined;
      else if (stadium.ready) {
        footballStart(pendingMatch === 'penalties');
        pendingMatch = undefined;
        input.yaw = person.yaw;
        input.pitch = person.pitch;
      }
    }
    if (launchPending) {
      if (!pierAction() || cycle || input.forward || input.strafe) launchPending = false;
      else if (harbour.ready) setSail();
    }
    if (showPrint) {
      if (
        flight.mode ||
        bus.onboard ||
        cycle ||
        person.riding ||
        input.forward ||
        input.strafe ||
        Math.hypot(person.x - museumArrival.x, person.z - museumArrival.z) > 0.1
      )
        showPrint = false;
      else if (arts.ready) {
        seePrint(0);
        input.pitch = person.pitch;
        showPrint = false;
      }
    }
    const wasAirborne = flight.mode;
    if (down('ArrowLeft', 'ArrowRight')) {
      if (boat) boat.look = 2.1;
      tileBudget.turn();
    }
    input.yaw = person.yaw +=
      dt *
      (down('ArrowLeft') -
        down('ArrowRight') -
        (flight.mode && flight.mode !== 'deck' && flight.mode !== 'terrace' ? input.strafe : 0)) *
      (reduced && (!flight.mode || flight.mode === 'zip') && !car.active ? 1.05 : 1.57);
    // Keep the hand anchored while throwing. Travelling elsewhere through
    // Explore cancels the gesture without carrying the coin across town.
    if (toss) {
      toss.time += dt;
      const moved = Math.hypot(toss.x - person.x, toss.z - person.z);
      // The arm relaxes before the last hop. Keep the trajectory running
      // while walking resumes and hold the next toss until the coin rests.
      if (toss.time >= 2 || moved > 6 || (toss.time < COIN_GESTURE && moved > 0.01)) toss = undefined;
    }
    const gesture = throwing();
    if (gesture && gesture.time <= COIN_RELEASE && !reduced) {
      // The coin leaves the right hand, just outside a narrow phone's frame.
      const offset = shoulder ? 0 : THREE.MathUtils.clamp((0.82 - cam.aspect) * 0.37, 0, 0.16);
      const delta = gesture.yaw - offset - person.yaw;
      input.yaw = person.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 9));
      input.pitch = person.pitch = THREE.MathUtils.damp(person.pitch, Math.max(-0.6, gesture.pitch), 9, dt);
    } else if (gesture && gesture.time > 0.84 && gesture.pitch < -0.6 && !shoulder && !reduced) {
      // At the lip of the case, wait until the coin descends to look down.
      input.pitch = person.pitch = THREE.MathUtils.damp(person.pitch, gesture.pitch, 9, dt);
    }
    const ox = person.x,
      oz = person.z;
    bridgeTravel.update(person);
    const playerGrid = bridgeTravel.grid(nav);
    const onRamp = spiral.at !== undefined;
    // The map's ground mask represents the buildings below the bridge.
    // Constrain the actual step against the railings after steering.
    const ridingSpace = onRamp ? { positionOpen: () => true } : cycle ? people.motorPath(bikePaths, person) : nav;
    if (spiral.at !== undefined && input.forward > 0 && !input.strafe)
      input.yaw = spiralHeading(person, spiral.at, input.yaw, dt);
    // A competing local reach can only be cancelled before it has
    // become a ride. Never take control from an established driver.
    const attempt = car.exchanging ? car.root : cycle?.taken?.exchanging ? cycle.taken.bike.root : undefined;
    if (attempt && Array.from(players.others.values()).some((p) => p.vehicle?.key === attempt.userData.trafficId)) {
      if (car.exchanging) car.park();
      else if (cycle?.taken) {
        cycle.taken.interrupt();
        cycle = undefined;
      }
      person.velocity = 0;
    }
    if (cycle?.engine)
      input.strafe = THREE.MathUtils.clamp(input.strafe + down('ArrowRight') - down('ArrowLeft'), -1, 1);
    if (person.riding && !cycle && !flight.mode) {
      // Carve with the trucks instead of sliding sideways at speed.
      const speed = Math.abs(person.velocity);
      const carve = THREE.MathUtils.smoothstep(speed, 0.25, 2.8);
      input.yaw -= input.strafe * carve * dt * (2.18 - 0.062 * speed) * Math.sign(person.velocity);
      input.strafe *= 1 - carve;
      if (input.surface === 'grass') input.forward *= 0.68;
    }
    if (!cycle?.engine) motorBrake = false;
    debris.update(dt);
    if (fall.active) fall.step(person, dt);
    else if (vault.active) vault.step(person, dt);
    else if (car.active) {
      input.strafe = THREE.MathUtils.clamp(input.strafe + down('ArrowRight') - down('ArrowLeft'), -1, 1);
      car.step(person, input, playerGrid, people, dt);
      const bump = car.takePedestrianHit();
      if (bump) people.bump(bump.motion, nav, crash, bump.root);
      const event = car.takeImpact();
      if (event) crash(event);
    } else if (boat && (advanceLesson(boat, person, dt) || boat.transfer)) {
      const quay = boat.transfer && transferBoat(boat, person, dt);
      if (quay) {
        if (boat.lesson) harbour.disembark();
        stop();
        boat = undefined;
        strideYaw = quay.yaw;
        person.pitch = -0.16;
        person.velocity = 0;
        look.focus();
      }
    } else if (boat) {
      const prior = boat.gate;
      steer(boat, person, input, dt);
      if (boat.gate !== prior) {
        audio.bell();
        if (boat.gate === gates.length) speech.announce('Boat course complete · ' + boat.time.toFixed(1) + ' seconds');
        if (boat.gate === gates.length && (!bestRun || boat.time < bestRun)) {
          bestRun = boat.time;
          try {
            localStorage.setItem('leuven.vaartkom', String(bestRun));
          } catch {
            /* Keep the best run for this session. */
          }
        }
      }
    } else if (football.active) {
      const wasComplete = football.complete;
      football.step(person, input, dt);
      if (!wasComplete && football.complete) speech.announce('Penalties complete · ' + football.status);
    } else if (rail.active) rail.follow(person, input, dt);
    else if (bus.onboard) bus.follow(person, dt);
    else if (cycle?.taken) {
      if (cycle.engine) {
        const held = input.brake;
        input.brake ||= motorBrake;
        chalk.limit(input);
        if (held || !person.velocity) motorBrake = false;
      }
      cycle.taken.step(ridingSpace, person, input, dt, reduced);
      if (cycle.taken.parked) {
        if (!cycle.taken.exchanging) lastRide = cycle.taken;
        cycle = undefined;
      }
    } else if (cycle) {
      const lap = cycle.circuit;
      lap?.guide(nav, person, input, cycle.yaw, dt);
      cycleStep(cycle, ridingSpace, playerFloor, person, input, dt);
      if (lap?.advance(nav, person, dt)) {
        audio.bell();
        speech.announce(t(lap.finished ? lap.status : 'Next stop ' + t(lap.pin.name)));
      }
    } else if (onRamp && !gesture && !seated && !flight.mode && !winter.aboard) {
      moveRunner({ move(p, dx, dz) { p.x += dx; p.z += dz; } }, person, input, dt);
    } else if (nave) moveRunner({ move: naveWalk }, person, input, dt);
    else if (reading) {
      const visit = reading;
      moveRunner({ move: (p, dx, dz) => readingWalk(visit, p, dx, dz) }, person, input, dt);
    } else if (!gesture && !seated && !flight.mode && !winter.aboard)
      moveRunner(
        person.riding
          ? playerGrid
          : {
              move: (p, dx, dz) => {
                if (nearWestBridge(p.x, p.z)) return playerGrid.move(p, dx, dz);
                if (musicPark.ready && nearStage(p)) return stageWalk(nav, p, dx, dz);
                if (park.ready && nearCastleGate(p)) return castleWalk(nav, p, dx, dz);
                if (sanctuary.ready && atChurch(p) && !currentJump) {
                  const pace = stepPace(p, input.sprint);
                  return nav.move(p, dx * pace, dz * pace);
                }
                if (garden.ready && Math.abs(p.x + 721.5) < 42 && Math.abs(p.z - 169.6) < 22)
                  return gardenWalk(nav, p, dx, dz);
                if (hoorn.ready && nearHoorn(p)) return hoornWalk(nav, p, dx, dz, hoorn.opening, hoorn.hallDoor);
                if (factory.ready && byBrewery(p)) return visitorWalk(nav, p, dx, dz);
                if (arts.nearby(p.x, p.z)) return galleryWalk(nav, p, dx, dz);
                if (arts.ready && foyer.nearby(p)) return foyer.walk(nav, p, dx, dz);
                if (mainSquare.entrance && entranceHall.nearby(p)) return entranceHall.walk(nav, p, dx, dz);
                if (lunchRoom.nearby(p) && windows.loadedHeight(lukemieke.file) !== undefined)
                  return lunchRoom.walk(nav, p, dx, dz);
                if (peacockRoom.nearby(p) && windows.loadedHeight(raffat.file) !== undefined) {
                  const pace = raffatPace(peacockRoom.local(p), input.sprint);
                  return peacockRoom.walk(nav, p, dx * pace, dz * pace);
                }
                if (trattoria.nearby(p) && windows.loadedHeight(guzzi.file) !== undefined)
                  return trattoria.walk(nav, p, dx, dz);
                if (mokBar.nearby(p) && windows.loadedHeight(mok.file) !== undefined)
                  return mokBar.walk(nav, p, dx, dz);
                if (steelCafe.nearby(p) && windows.loadedHeight(staal.file) !== undefined)
                  return steelCafe.walk(nav, p, dx, dz);
                if (bagelBar.nearby(p) && windows.loadedHeight(nosh.file) !== undefined)
                  return bagelBar.walk(nav, p, dx, dz);
                if (latticeRoom.nearby(p) && windows.loadedHeight(trente.file) !== undefined) {
                  const pace = currentJump ? 1 : trenteSteps.pace(p, input.sprint);
                  return latticeRoom.walk(nav, p, dx * pace, dz * pace);
                }
                if (salon.nearby(p) && windows.loadedHeight(taste.file) !== undefined) {
                  const pace = currentJump ? 1 : tasteSteps.pace(p, input.sprint);
                  return salon.walk(nav, p, dx * pace, dz * pace);
                }
                if (pizzaHall.handles(p) && windows.loadedHeight(otomat.file) !== undefined) {
                  const pace = currentJump ? 1 : otomatSteps.pace(p, input.sprint);
                  return pizzaHall.walk(nav, p, dx * pace, dz * pace);
                }
                if (coffeeHouse.handles(p) && windows.loadedHeight(madmum.file) !== undefined)
                  return coffeeHouse.walk(nav, p, dx, dz);
                if (comicShop.nearby(p) && windows.loadedHeight(besloten.file) !== undefined)
                  return comicShop.walk(nav, p, dx, dz);
                if (pizzeria.nearby(p) && windows.loadedHeight(baracca.file) !== undefined)
                  return pizzeria.walk(nav, p, dx, dz);
                if (travelCafe.nearby(p) && windows.loadedHeight(via.file) !== undefined) {
                  const pace = currentJump ? 1 : viaSteps.pace(p, input.sprint);
                  return travelCafe.walk(nav, p, dx * pace, dz * pace);
                }
                if (emergencyRoom.nearby(p) && windows.loadedHeight(spoed.file) !== undefined)
                  return emergencyRoom.walk(nav, p, dx, dz);
                if (jazzRoom.nearby(p) && windows.loadedHeight(kater.file) !== undefined) {
                  const pace = currentJump ? 1 : katerSteps.pace(p, input.sprint);
                  return jazzRoom.walk(nav, p, dx * pace, dz * pace);
                }
                if (stanRoom.nearby(p) && windows.loadedHeight(stan.file) !== undefined) {
                  const pace = currentJump ? 1 : stanSteps.pace(p, input.sprint);
                  return stanRoom.walk(nav, p, dx * pace, dz * pace);
                }
                if (glassRoom.nearby(p) && windows.loadedHeight(zarza.file) !== undefined) {
                  const pace = currentJump ? 1 : zarzaSteps.pace(p, input.sprint);
                  return glassRoom.walk(nav, p, dx * pace, dz * pace);
                }
                if (musselRoom.handles(p) && windows.loadedHeight(valck.file) !== undefined) {
                  const pace = currentJump ? 1 : valckSteps.pace(p, input.sprint);
                  return musselRoom.walk(nav, p, dx * pace, dz * pace);
                }
                if (taproom.nearby(p) && windows.loadedHeight(domus.file) !== undefined) {
                  const pace = currentJump ? 1 : tapSteps.pace(p, input.sprint);
                  return taproom.walk(nav, p, dx * pace, dz * pace);
                }
                if (bookshop.nearby(p) && windows.loadedHeight(barboek.file) !== undefined)
                  return bookshop.walk(nav, p, dx, dz);
                if (deWerf.nearby(p) && windows.loadedHeight(werf.file) !== undefined) {
                  const pace = currentJump ? 1 : cafePace(p, input.sprint);
                  return deWerf.walk(nav, p, dx * pace, dz * pace);
                }
                if (fries.ready && chipShop.nearby(p)) return chipShop.walk(nav, p, dx, dz);
                return shopWalk(nav, p, dx, dz);
              },
            },
        person,
        input,
        dt,
      );
    // Use actual movement, including board strafing and reverse. A mount,
    // a travel jump or a rider above the street is never a collision.
    if (dt > 0 && (cycle || person.riding) && !cycle?.taken?.busy && !onRamp && !currentJump) {
      const dx = person.x - ox, dz = person.z - oz;
      const pace = Math.min(Math.hypot(dx, dz) / dt, Math.abs(person.velocity) || cycle?.impact || 0);
      if (pace >= 3.15 && people.bump({
        kind: cycle?.engine ? 'motor' : cycle?.round || cycle?.taken?.bike.cargo ? 'cargo' : cycle ? 'bike' : 'board',
        from: {x:ox, z:oz}, to: person, height: playerFloor(ox, oz), speed: pace, yaw: Math.atan2(-dx, -dz),
      }, nav, crash)) {
        person.velocity *= 0.17;
      }
    }
    if (cycle?.impact && !onRamp && fall.start(cycle, person, ridingSpace)) {
      if (cycle.taken) lastRide = cycle.taken;
      else {
        leaveRack();
        parkedBike = { x: person.x, z: person.z, bike: cycle };
      }
      cycle = undefined;
      stop();
    }
    if (
      !fall.active && !car.active && !rail.active && !person.riding && !bus.onboard && !boat && !flight.mode && !seated &&
      (input.forward || input.strafe)
    )
      rail.joinRamp(person);
    // Enter by walking through the middle door, even without the action button.
    if (
      sanctuary.ready &&
      !fall.active &&
      !car.active &&
      !flight.mode &&
      !bus.onboard &&
      !cycle &&
      !person.riding &&
      (input.forward || input.strafe) &&
      Math.hypot(person.x - church.x, person.z - church.z) < 3
    ) {
      const { u, d } = churchLocal(person);
      const before = churchLocal({ x: ox, z: oz }).d;
      if (Math.abs(u) < 1.17) {
        if (!nave && d > 0 && d < 1.78 && d < before) visitChurch(false);
        else if (nave && d > -1.86 && d > before) {
          stop();
          go(churchPoint(u, 2.52, Math.PI));
          person.pitch = -0.12;
        }
      }
    }
    // A passing bus is a temporary obstacle, never a permanent trap if
    // someone lands or spawns within its footprint.
    if (
      !flight.mode &&
      !bus.onboard &&
      !boat &&
      !winter.aboard &&
      !rail.active &&
      !car.active &&
      !fall.active &&
      !vault.active &&
      ((bus.covers(person) && !bus.covers({ x: ox, z: oz })) ||
        (people.blocksBike(person) && !people.blocksBike({ x: ox, z: oz })) ||
        (visitor.blocks(person) && !visitor.blocks({ x: ox, z: oz })) ||
        (car.blocks(person, 'walking') && !car.blocks({ x: ox, z: oz }, 'walking')))
    ) {
      person.x = ox;
      person.z = oz;
      person.velocity = 0;
    }
    if (flight.mode || car.active || bus.onboard || boat || winter.aboard || rail.active) spiral.at = undefined;
    else spiral.update(person);
    const completed = flight.course.finished;
    const aiming = flight.precision.target;
    const viewpoint = sunset.view ?? person;
    const flightLift = flight.update(viewpoint, nav, input, dt, climb, reduced);
    if (aiming && wasAirborne === 'glide' && !flight.mode) {
      stop();
      landingScore.show(person);
    }
    const target = flight.precision.target;
    if (!completed && flight.course.finished) speech.announce('Glider rings · ' + flight.course.status);
    if (seated?.window && seatTaken(seated.window.chair, players.others, players.id)) leaveWindow();
    const { x, z, yaw } = person;
    harbour.update(viewpoint.x, viewpoint.z, boat, dt, reduced);
    car.refresh(traversal.heightRevision, dt);
    rooms.update(x, z, dt, traversal.heightRevision);
    fries.update(x, z, traversal.heightRevision, dt, reduced);
    factory.update(x, z, dt);
    stadium.update(person, dt);
    tracks.update(x, z);
    playFountain.update(x, z, dt, traversal.heightRevision, winter.active);
    const shop = shopAction();
    arts.update(viewpoint.x, viewpoint.z, dt);
    garden.update(x, z, dt, traversal.heightRevision);
    hoorn.update(x, z, traversal.heightRevision, dt, reduced);
    musicPark.update(x, z, dt, traversal.heightRevision);
    park.update(x, z, dt, traversal.heightRevision, balloon, balloon && flight.vertical > 0.6);
    if (balloon) {
      park.balloon.position.set(x, trip.y, z);
      const { pitch, roll } = trip.motion.balance;
      park.balloon.rotation.set(reduced ? 0 : pitch, trip.heading, reduced ? 0 : roll, 'YXZ');
      park.balloon.updateMatrixWorld(true);
    }
    const stageHeight = musicPark.ready && nearStage(person) && !flight.mode ? stageLift(person, floor(x, z)) : 0;
    const churchLift = sanctuary.ready && !flight.mode && atChurch(person) ? churchSteps(person, floor(x, z)) : 0;
    const entranceLift = stadium.ready && !flight.mode && byGate(person) ? stairsLift(person, floor(x, z)) : 0;
    const passage = park.ready && nearCastleGate(person) && !flight.mode ? gateLift(person, floor(x, z)) : 0;
    const gardenHere = localGarden(person);
    const inPark = inGarden(gardenHere.u, gardenHere.d);
    const visitGarden = gardenAction();
    const publicRoom = publicVisit();
    const indoors = publicRoom?.inside ? publicRoom : undefined;
    if (coffee && indoors?.room !== bookshop) {
      coffee.visible = false;
      coffee = undefined;
    }
    setHidden(programme.start, indoors?.room !== foyer);
    barista.update(indoors?.room === coffeeHouse ? indoors : undefined);
    oven.update(indoors?.room === pizzeria ? indoors : undefined);
    service.update(indoors?.room === musselRoom ? indoors : undefined, dt);
    bagel.update(indoors?.room === bagelBar ? indoors : undefined);
    lunch.update(indoors?.room === lunchRoom ? indoors : undefined);
    const atComics = indoors?.room === comicShop ? indoors : undefined;
    issues.update(atComics);
    album.update(atComics);
    booking.update(indoors?.room === peacockRoom ? indoors : undefined);
    plates.update(indoors?.room === taproom ? indoors : undefined);
    bookmark.update(indoors?.room === bookshop ? indoors : undefined, dt);
    const servingTray = trays.update(person, indoors?.room === chipShop ? fries.height : undefined, reduced ? 0 : dt);
    setHidden(orders.start, servingTray || indoors?.room !== chipShop || indoors.d > -1.04 || !!delivery.run.pin);
    setHidden(delivery.start, orders.start.hidden);
    setHidden(fanlight, indoors?.room !== entranceHall);
    if (inspecting && (fanlight.hidden || !inspectingFanlight(person))) inspecting = false;
    if (!fanlight.hidden) setText(fanlight, inspecting ? 'See whole hall (F)' : 'Inspect fanlight (F)');
    const greenhouse = visitGarden && 'house' in visitGarden ? visitGarden : undefined;
    const gallery = galleryAction();
    const onRoof = flight.mode === 'terrace';
    const onDeck = flight.mode === 'deck' || onRoof;
    const shopRoom = shop?.inside ? shop.v : undefined;
    setHidden(chocolates.start, shopRoom?.trade !== 'chocolate');
    if (shopRoom && places.marker?.entrance?.venue === shopRoom) places.arrive();
    const breweryPosition = factory.ready && !flight.mode && !car.active && !bus.onboard && !cycle && !person.riding &&
      byBrewery(person) ? localBrewery(person) : undefined;
    const visiting = !!breweryPosition && inBrewery(person);
    const breweryCaption = factory.exhibit?.visit(dt, visiting ? breweryPosition : undefined, yaw, audio.ambienceOutput);
    const hoornPosition = hoorn.ready && nearHoorn(person) && !flight.mode && !car.active && !bus.onboard &&
      !cycle && !person.riding ? breweryLocal(person) : undefined;
    const cafe = hoornPosition && inCafe(hoornPosition.u, hoornPosition.d);
    const brouwzaal = hoornPosition && inHall(hoornPosition.u, hoornPosition.d);
    const room = brouwzaal ? brewingHall : cafe ? grandCafe : visiting ? stella : nave
      ? church
      : (reading ?? indoors?.site ?? (greenhouse?.inside ? greenhouse.house : gallery?.inside ? museum : shopRoom));
    if (
      dt > 0 && !fall.active && !vault.active && !room && !flight.mode && !seated && !boat && !rail.active && !bus.onboard &&
      !football.active && !winter.aboard && !currentJump && !cycle && !person.riding && !car.active
    ) {
      pavement.record(nav, person, dt);
      if (outdoor?.x === x && outdoor.z === z) outdoor.yaw = yaw;
      else if (en.city.groundLoaded(x, z) && !occupied(person) && canResume(nav, person)) outdoor = { x, z, yaw };
    }
    butterflies.update(
      x,
      z,
      dt,
      !room && !seated && !bus.onboard && !boat && !flight.mode && !cycle && !person.riding,
      garden.ready && inPark,
      places.marker?.name,
    );
    if (lastRoom !== room) {
      lastRoom = room;
      propTick = -Infinity;
      if (room) {
        cycle = undefined;
        currentJump = undefined;
        person.riding = false;
        person.velocity = 0;
      }
    }
    const step =
      shop && (shop.inside || Math.abs(shop.u - shop.v.door) < 0.79)
        ? 1 - THREE.MathUtils.smoothstep(shop.d, 0.42, 1.52)
        : 0;
    const shopLift = shop && step ? (rooms.elevation(shop.v) - floor(x, z)) * step : 0;
    const atWerf = publicRoom?.room === deWerf ? publicRoom : undefined;
    const atDomus = publicRoom?.room === taproom ? publicRoom : undefined;
    const atOtomat = publicRoom?.room === pizzaHall ? publicRoom : undefined;
    const atTaste = publicRoom?.room === salon ? publicRoom : undefined;
    const atTrente = publicRoom?.room === latticeRoom ? publicRoom : undefined;
    const atValck = publicRoom?.room === musselRoom ? publicRoom : undefined;
    const atZarza = publicRoom?.room === glassRoom ? publicRoom : undefined;
    const atStan = publicRoom?.room === stanRoom ? publicRoom : undefined;
    const atVia = publicRoom?.room === travelCafe ? publicRoom : undefined;
    const atKater = publicRoom?.room === jazzRoom ? publicRoom : undefined;
    const stepped = atKater ?? atVia ?? atStan ?? atZarza ?? atValck ?? atWerf ?? atDomus ?? atOtomat ?? atTaste ?? atTrente;
    const climbSteps = stepped
      ? cafeLevel(stepped.d, floor(x, z), stepped.height, atKater ? katerSteps : atVia ? viaSteps : atStan ? stanSteps : atZarza ? zarzaSteps : atValck ? valckSteps : atDomus ? tapSteps : atOtomat ? otomatSteps : atTaste ? tasteSteps : atTrente ? trenteSteps : undefined) - floor(x, z)
      : publicRoom
        ? (publicRoom.height - floor(x, z)) * (1 - THREE.MathUtils.smoothstep(publicRoom.d, 0.46, publicRoom.pavement))
        : gallery && (gallery.inside || Math.abs(gallery.u) < 1.132)
          ? (museum.y - floor(x, z)) * (1 - THREE.MathUtils.smoothstep(gallery.d, 0.32, 2.638))
          : 0;
    const visitorLift = breweryPosition && (visiting || (Math.abs(breweryPosition.u) < 1.17 && breweryPosition.depth < 0))
      ? (stella.y - floor(x, z)) * THREE.MathUtils.smoothstep(breweryPosition.depth, -1.34, 0)
      : 0;
    const greenhouseLift = greenhouse?.door
      ? (greenhouse.house.y - floor(x, z)) * (1 - THREE.MathUtils.smoothstep(gardenHere.d, 0.72, 2.45))
      : greenhouse && (greenhouse.inside || Math.abs(gardenHere.u - greenhouse.house.u) < 1.55)
        ? (greenhouse.house.y - floor(x, z)) * (1 - THREE.MathUtils.smoothstep(gardenHere.d, 9.3, 10.36))
        : 0;
    const airborne = currentJump?.sample(now, playerFloor(x, z));
    if (airborne?.phase === undefined) currentJump = undefined;
    const lift = football.active
      ? field.y - floor(x, z)
      : rail.active
        ? rail.height - floor(x, z)
        : winter.aboard
          ? winter.elevation() - floor(x, z) - STREET_EYE_HEIGHT
          : reading
            ? readingHeight(person, reading) - floor(x, z)
            : nave
              ? church.y - floor(x, z)
              : churchLift +
                entranceLift +
                stageHeight +
                passage +
                visitorLift +
                (hoornPosition ? hallLift(hoornPosition.u, hoornPosition.d, floor(x, z)) : 0) +
                (hoornPosition ? cafeLift(hoornPosition.u, hoornPosition.d, floor(x, z)) : 0) +
                greenhouseLift +
                flightLift +
                (airborne?.lift ?? 0) +
                shopLift +
                climbSteps -
                (seated ? 0.49 : 0);
    // In the air the subject is down on the ground, well beyond
    // the walking view's twenty-metre focal distance.
    U.uFocusDist.value = 20 + Math.min(295, Math.max(0, flightLift)) * 1.28;
    rain.shelter(bus.position, wardrobe.panel.open || !!reading || !!nave || rail.seated, car.driven);
    const onTransit = (bus.inside && bus.onboard) || rail.seated;
    const enclosed = (car.driving && !shoulder) || onTransit;
    const seal = shoulder ? 0 : car.cabinClosure;
    audio.stationHall(enclosed || flight.mode || room || rail.active ? 0 : ticketHallCover(x, z));
    const atCounter = publicRoom?.room === chipShop;
    const cover = atCounter ? 1 - THREE.MathUtils.smoothstep(publicRoom.d, -1.7, .59) : 0;
    audio.chipShop(cover);
    audio.kitchen(publicRoom?.room === pizzeria ? publicRoom : undefined);
    const rainLevelHere = onTransit || wardrobe.panel.open || (room && !atCounter) ? .19 : (1 - .81 * cover) * (1 - .62 * seal);
    audio.rain(U.uShower.value * rainLevelHere);
    const distance = Math.hypot(x - ox, z - oz),
      speed = distance / Math.max(0.001, dt);
    // Let the feet follow the actual displacement after collision resolution,
    // independent of where the player is looking. Backpedalling reverses the gait.
    const reverse = car.active ? car.backwards : input.forward < 0;
    const moving = !fall.active && !car.active && speed > .18 && speed < 9 && !person.riding && !cycle && !flight.mode && !boat;
    const direction = moving ? Math.atan2(ox - x, oz - z) + (reverse ? Math.PI : 0) : yaw;
    const angle = direction - strideYaw;
    strideYaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 17));
    const facing = gesture?.yaw ?? (flight.mode ? flight.facing : cycle?.yaw ?? (person.riding ? yaw : strideYaw));
    const aspect = en.canvas.clientWidth / en.canvas.clientHeight;
    if (framingChurch) {
      if (!atChurch(person) || Math.cos(yaw - church.yaw) < 0.86 || bus.onboard || flight.mode) framingChurch = false;
      else person.pitch = 0.045 + (facadePitch - 0.045) * THREE.MathUtils.smoothstep(churchLocal(person).d, 2.2, 13.35);
    }
    const goalFov = inspecting
      ? THREE.MathUtils.clamp(2 * THREE.MathUtils.radToDeg(Math.atan(0.315 / aspect)), 26, 83)
      : framingChurch
        ? aspect < 0.82
          ? 86
          : 78
        : football.challenge
          ? aspect < 0.86
            ? 59
            : 54
          : wardrobe.panel.open
            ? 46
            : winter.aboard
              ? 79
              : reduced
                ? 68
                : car.driving || cycle?.engine
                  ? 68 +
                    THREE.MathUtils.smoothstep(Math.abs(person.velocity), 2, 33) * 13 +
                    ((cycle?.engine ?? car.engine).boosting ? 4 : 0)
                  : 68 + Math.min(11, Math.abs(person.velocity) * 0.65 + (speed > 5 ? 3 : 0));
    if (cam.aspect !== aspect || Math.abs(cam.fov - goalFov) > 0.02) {
      cam.fov = THREE.MathUtils.damp(cam.fov, goalFov, 5, dt);
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
    }
    // Lower the preset view from the pediment to the sculpture on approach.
    // Once the player tilts the camera, leave it entirely under their control.
    if (framingMuseum && arts.ready) {
      if (!gallery || Math.cos(yaw - museum.yaw) < 0.86) framingMuseum = false;
      else {
        person.pitch = 0.106 + (museumPitch - 0.106) * THREE.MathUtils.smoothstep(gallery.d, 1.8, 9.41);
        if (gallery.inside) framingMuseum = false;
      }
    }
    cam.rotation.set(person.pitch, yaw, 0, 'YXZ');
    const ground = playerFloor(x, z);
    const churchStairs = stepMotion(
      person, facing,
      sanctuary.ready && atChurch(person) && !car.active && !cycle && !person.riding && !bus.onboard &&
        !room && !flight.mode && !currentJump && !seated,
      dt, speed, ground, ground + lift,
    );
    const cafeStairs = werfMotion(
      person, facing, !!atWerf && !cycle && !person.riding && !currentJump,
      dt, speed, ground, ground + lift, atWerf?.height,
    );
    const tapStairs = tapMotion(
      person, facing, !!atDomus && !cycle && !person.riding && !currentJump,
      dt, speed, ground, ground + lift, atDomus?.height,
    );
    const hallStairs = hallMotion(
      person, facing, !!atOtomat && !cycle && !person.riding && !currentJump,
      dt, speed, ground, ground + lift, atOtomat?.height,
    );
    const salonStairs = salonMotion(
      person, facing, !!atTaste && !cycle && !person.riding && !currentJump,
      dt, speed, ground, ground + lift, atTaste?.height,
    );
    const viaStairs = viaMotion(
      person, facing, !!atVia && !cycle && !person.riding && !currentJump,
      dt, speed, ground, ground + lift, atVia?.height,
    );
    const katerStairs = katerMotion(
      person, facing, !!atKater && !cycle && !person.riding && !currentJump,
      dt, speed, ground, ground + lift, atKater?.height,
    );
    const stanStairs = stanMotion(
      person, facing, !!atStan && !cycle && !person.riding && !currentJump,
      dt, speed, ground, ground + lift, atStan?.height,
    );
    const zarzaStairs = zarzaMotion(
      person, facing, !!atZarza && !cycle && !person.riding && !currentJump,
      dt, speed, ground, ground + lift, atZarza?.height,
    );
    const valckStairs = valckMotion(
      person, facing, !!atValck && !cycle && !person.riding && !currentJump,
      dt, speed, ground, ground + lift, atValck?.height,
    );
    const latticeStairs = latticeMotion(
      person, facing, !!atTrente && !cycle && !person.riding && !currentJump,
      dt, speed, ground, ground + lift, atTrente?.height,
    );
    const stairs = cafeStairs ?? tapStairs ?? hallStairs ?? salonStairs ?? latticeStairs ?? valckStairs ?? zarzaStairs ?? stanStairs ?? viaStairs ?? katerStairs ?? churchStairs;
    const galleryOffset = galleryEye(
      indoors?.room === peacockRoom && indoors.d < -1.5 && !reduced && !currentJump ? indoors.height : undefined,
      dt,
    );
    cam.position.set(x, ground + STREET_EYE_HEIGHT + lift + (stairs?.camera ?? galleryOffset), z);
    if (seatView) {
      seatView.time += dt;
      if (reduced || !atWerf?.inside || seatView.time >= .4) seatView = undefined;
      else {
        const t = THREE.MathUtils.smoothstep(seatView.time, 0, .4);
        const turn = yaw - seatView.yaw;
        cam.position.lerp(seatView.from, 1 - t);
        cam.rotation.y = seatView.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * t;
        cam.rotation.x = THREE.MathUtils.lerp(seatView.pitch, person.pitch, t);
      }
    }
    const atVault = vault.update(person);
    if (vault.active) vault.render(cam, follow.model, dt, reduced);
    else follow.update(
      cam,
      nav,
      dt,
      lift,
      speed,
      reverse,
      shoulder &&
        !football.active &&
        !rail.active &&
        !wardrobe.panel.open &&
        !balloon &&
        (!room || visiting) &&
        !seated &&
        !bus.onboard &&
        !onDeck &&
        !boat &&
        !winter.aboard,
      person.riding,
      (ox - x) * Math.sin(yaw) + (oz - z) * Math.cos(yaw),
      flight.mode,
      facing,
      cycle,
      (p) => bus.covers(p) || underpassCeiling(p) || stationCeiling(p) || engelsCeiling(p) || (!bridgeTravel.upper && westBridgeCeiling(p)),
      airborne?.phase,
      flight.wing,
      car.posed || fall.active,
      stairs,
      publicRoom?.room === bookshop || publicRoom?.room === lunchRoom || publicRoom?.room === trattoria || publicRoom?.room === mokBar || publicRoom?.room === steelCafe || publicRoom?.room === bagelBar || publicRoom?.room === travelCafe || publicRoom?.room === emergencyRoom || publicRoom?.room === jazzRoom || publicRoom?.room === stanRoom || publicRoom?.room === glassRoom || publicRoom?.room === musselRoom || publicRoom?.room === latticeRoom || publicRoom?.room === salon || publicRoom?.room === pizzaHall || publicRoom?.room === coffeeHouse || publicRoom?.room === comicShop || publicRoom?.room === pizzeria || publicRoom?.room === peacockRoom ? cafeCamera({ u: 0, d: publicRoom.d }) :
      atWerf ? cafeCamera(atWerf) :
      taproom.nearby(person) ? taproomCamera(person, windows.loadedHeight(domus.file)) :
      spiral.at !== undefined ? { length: 0.79, open: p => p.y < ground + 2.92 } :
      breweryPosition ? visitorCamera(person) : park.ready ? gateCamera(person) : undefined,
      reduced,
      gesture?.time,
      service.hand() ?? trays.hand() ?? delivery.hand(!cycle && !person.riding),
    );
    if (cycle?.engine && !reduced && !cycle.taken?.busy) cam.rotateZ(0.088 * cycle.bank);
    if (fall.active) fall.render(cam, follow.model, dt, bikePaths, reduced, shoulder);
    if (car.posed) car.camera(cam, follow.model, shoulder, dt, nav, people, reduced);
    if (car.driving && !shoulder) {
      const held = !!drag || !!(pad?.x || pad?.y);
      glance.apply(cam, dt, held, reduced, down('Digit1') - down('Digit3'), !!down('Digit2'));
    } else glance.reset();
    if (balloon) {
      trip.camera(cam, person);
      follow.model.root.visible = !trip.inside;
      standInBasket(follow.model.root, park.balloon);
      if (!trip.inside) follow.model.update(dt, 0, false, { kind: 'balloon', motion: trip.motion.balance });
    }
    if (parkedBike && (!cycle || cycle.taken) && Math.hypot(parkedBike.x - x, parkedBike.z - z) < 100) {
      const { bike, rack } = parkedBike;
      const { x: bx, z: bz } = rack?.frame ?? parkedBike;
      follow.bike.update(bike, bx, (rack?.surface ?? playerFloor)(bx, bz), bz, reduced, rack);
    }
    // A fallen delivery bike stays at the crash site until the round resumes.
    fishMarket.update(x, z, traversal.heightRevision, dt, cycle ?? parkedBike?.bike, follow.bike.root);
    square.update(person, traversal.heightRevision, dt, traversal.remyMarket);
    if (flowers.panel.open) {
      follow.model.root.visible = false;
      flowers.camera(cam, square.tableY);
    }
    if (wardrobe.panel.open) {
      wardrobe.camera(cam, floor(innoView.x, innoView.z), dt);
      U.uFocusDist.value = 3;
    }
    if (organ.panel.open) {
      const point = churchViews[3];
      cam.position.set(point.x, church.y + 2.271, point.z);
      cam.rotation.set(cam.aspect < 0.82 ? 0.143 : cam.aspect > 1.91 ? 0.121 : 0.172, point.yaw, 0, 'YXZ');
    }
    if (piano.panel.open) {
      const seat = stagePoint(0.027, -0.842);
      follow.model.root.visible = false;
      cam.position.set(seat.x, deckHeight + 1.236, seat.z);
      cam.rotation.set(-0.549, bandstand.yaw, 0, 'YXZ');
    }
    if (boat) harbour.helm(cam, follow.model, shoulder, dt, boat);
    bus.camera(cam, nav, dt);
    rail.update(person, dt);
    rail.camera(cam, person);
    stadium.camera(cam, person, follow.model, shoulder, dt, speed);
    if (barista.panel.open) {
      U.uFocusDist.value = barista.frame(cam, brewStep, reduced) ?? .5;
      follow.model.root.visible = false;
    }
    if (oven.panel.open) {
      U.uFocusDist.value = oven.frame(cam, ovenStep, reduced) ?? .6;
      follow.model.root.visible = false;
    }
    if (pottery.panel.open) {
      pottery.frame(cam, now, reduced);
      follow.model.root.visible = false;
      U.uFocusDist.value = .4;
    }
    if (sunset.view) {
      const { x, y, z, pitch, yaw } = sunset.view;
      cam.position.set(x, y, z);
      cam.rotation.set(pitch, yaw, 0, 'YXZ');
      follow.model.root.visible = false;
      U.uFocusDist.value = 80;
    }
    if (shopping.panel.open || diningGame.panel.open || puzzle.panel.open) follow.model.root.visible = false;
    cam.updateMatrixWorld(true);
    // The projected dot remains visible above the action buttons if the
    // ground ring drops below the bottom of the view during a steep flare.
    const spot = flight.landingPoint;
    setHidden(landingPin, !spot);
    if (spot) {
      landingScreen.copy(spot).project(cam);
      const x = THREE.MathUtils.clamp((1 + landingScreen.x) * innerWidth / 2, 20, innerWidth - 20);
      const y = THREE.MathUtils.clamp((1 - landingScreen.y) * innerHeight / 2, 70, Math.min(innerHeight * 0.76, innerHeight - 118));
      landingPin.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    }
    cam.getWorldDirection(forwards);
    audio.updateListener(cam.position, forwards);
    const engine = car.driving ? car.engine : cycle?.taken?.busy ? undefined : cycle?.engine;
    const kind =
      engine?.kind ??
      (boat
        ? boat.vessel?.style
          ? 'yacht'
          : 'boat'
        : bus.onboard
          ? 'bus'
          : rail.onboard
            ? 'rail'
            : person.riding
              ? 'board'
              : cycle && !cycle.taken?.busy
                ? 'bike'
                : undefined);
    const pace = boat?.speed ?? (bus.onboard ? bus.speed : rail.onboard ? rail.speed : person.velocity);
    dashboard(engine, pace);
    lights.update(cycle?.taken?.bike, engine, pace, !shoulder);
    audio.riding(
      kind
        ? {
            kind,
            engine,
            speed: pace,
            inside: enclosed,
            throttle: boat?.throttle ?? (bus.onboard ? Math.min(1, bus.speed / 10) : Math.max(0, input.forward)),
            surface: input.surface ?? 'street',
            rain: input.rain,
          }
        : undefined,
    );
    const feetY = ground + lift;
    U.uTorch.value.set(
      x,
      feetY + 1.43,
      z,
      !wardrobe.panel.open && !room && !order && !winter.aboard && !bus.onboard && torch
        ? (sky.state.night * 57 + U.uLamps.value * 32) * (winter.here(person) ? 0.09 : 1)
        : 0,
    );
    U.uTorchDir.value.copy(forwards);
    U.uTorchDir.value.y -= 0.105;
    U.uTorchDir.value.normalize();
    // Cast the beam along the chassis even when the chase camera banks
    // or the player looks over the shoulder. Reuse the street light pass.
    U.uDipped.value = engine?.kind === 'street' && !wardrobe.panel.open ? 1 : 0;
    if (engine && !wardrobe.panel.open) {
      const onBike = !!cycle?.engine;
      const aim = (cycle?.yaw ?? person.yaw) + engine.turn * 0.23;
      const reach = onBike ? 0.66 : engine.kind === 'van' ? 2.44 : 2.08;
      U.uTorchDir.value.set(-Math.sin(aim), Math.sin(cycle?.grade ?? 0) - 0.083, -Math.cos(aim)).normalize();
      U.uTorch.value.set(
        x - reach * Math.sin(aim),
        feetY + (onBike ? 0.94 : 0.72),
        z - reach * Math.cos(aim),
        (onBike ? 132 : 205) * Math.max(sky.state.night, U.uLamps.value, torch ? 0.5 : 0),
      );
    }
    const near = Math.hypot(x - entrance.x, z - entrance.z) < 15;
    tour.disabled = !bus.ready;
    if (planner.element.hidden && bus.routes.length) planner.load(bus.routes);
    const ship = boardable();
    const atDock = ship || pierAction();
    const gate = boat && gates[boat.gate];
    const seat: CafeSeat | false | undefined = !boat && !flight.mode && !bus.onboard && (cafe ? cafeSeat(person) : cafes.nearby(person));
    let actionDisabled = football.busy || !!(publicRoom && 'taken' in publicRoom && publicRoom.taken);

    setHidden(stand, !rail.seated);
    if (!stand.hidden) setText(stand, rail.walking ? 'Window seat (F)' : 'Walk aisle (F)');
    setHidden(readBook, !reading);
    hallGuide.update(person, reading);
    setHidden(nextView, !nave);
    if (nave) setText(nextView, churchViews[(nave.view + 1) % churchViews.length].title + ' (F)');
    setHidden(playBells, flight.mode !== 'deck');
    setHidden(fromTower, flight.mode !== 'deck' || !library.ready);
    setHidden(browse, !gallery?.inside);
    setHidden(removePrint, !gallery?.inside || gallery.index < 0 || gallery.index >= arts.art.count);
    if (gallery?.inside) setText(browse, gallery.index < 0 ? 'View prints (F)' : 'Next print (F)');
    const excursion = localActions();
    setHidden(switchPlay, !football.active && (excursion?.primary !== 'stadium' || !stadium.ready));
    if (!switchPlay.hidden)
      setText(
        switchPlay,
        !football.active ? 'Riverside glide (F)' : football.challenge ? 'Free play (F)' : 'Five penalties (F)',
      );
    const winterOffer = marketAction();
    const round = cycle?.round;
    const lap = cycle?.circuit;
    const onFoot =
      !fall.active &&
      !vault.active &&
      !car.active &&
      !rail.active &&
      !seated &&
      !cycle &&
      !person.riding &&
      !bus.onboard &&
      !flight.mode &&
      !winter.aboard &&
      !boat &&
      !room &&
      !gallery?.inside &&
      !wardrobe.panel.open &&
      !piano.panel.open;
    const bread = bakeryOffer();
    const handoff = round?.finished
      ? 'Park bike (E)'
      : round?.near(person)
        ? round.bags
          ? 'Deliver bread (E)'
          : 'Return bike (E)'
        : undefined;
    const standing = onFoot && !football.active && !currentJump && !gesture && lift < 0.04;
    coinOffer = standing && !toss && musician.caseReady && !!coinAim(person, musician.casePosition);
    pottery.update(x, z, standing);
    const pickup = standing ? nearbyBike() : undefined;
    let remountHidden = !pickup;
    if (pickup) setText(remount, pickup.bike.engine ? 'Remount motorcycle (C)' : 'Remount bike (C)');
    const prior = take?.target;
    vaultOffer = standing && atVault;
    // Resolve the target before offering a ride, so a hidden offer
    // can't slow a bicycle or intercept a click on the entrance.
    const entering = facesDoor(person, standing ? publicRoom?.site : undefined);
    const canTake = standing && !coinOffer && !vaultOffer && !entering;
    parkedOffer = undefined;
    take = canTake && prior ? people.offer(person, nav, prior) : undefined;
    carOffer = (canTake && !take) || car.active ? car.prompt(person, nav, people) : undefined;
    const chalkHint = chalk.update(
      cycle?.engine && !cycle.taken?.busy ? cycle.taken?.bike : undefined, person.velocity,
      bikePaths, people.traffic(), players.others, traversal.heightRevision,
    );
    const bayHint = chalkHint || car.parkingHint(people, carOffer, traversal.heightRevision);
    if (bayHint) setText(parkingNotice, bayHint);
    setHidden(parkingNotice, !bayHint);
    if (canTake && !carOffer && !take && spiral.at === undefined && remountHidden) {
      for (const { bay } of parking.nearby(person)) {
        if (bay.bike) {
          if (bay.motor && !people.motorReady(bay)) continue;
          if (bay.prop !== undefined && !visibleProps.get(bay.prop)?.visible) continue;
          const path = parkedApproach(bay, person, nav, playerFloor);
          if (
            !path ||
            bus.covers(path.stop) ||
            car.blocks(path.stop, 'cycling', bay.yaw) ||
            people.blocksBike(path.stop, 'cycling', bay.yaw)
          )
            continue;
          parkedOffer = bay;
          break;
        }
        carOffer = car.fromBay(bay, parking, person, nav, people);
        if (carOffer) break;
      }
    }
    if (!take && canTake && !carOffer && !parkedOffer) take = people.offer(person, nav);
    // A cyclist and a driver can share the same button. Project the
    // selected vehicle only. The mirror stays with the sprung body.
    let pinVisible = false;
    const marker = carOffer?.marker;
    if (take || marker) {
      if (marker) {
        if (marker.slot === 3) riderScreen.set(1.11, 1.84, -1.08);
        else riderScreen.set(.74, 1.51, -.997);
        marker.body.localToWorld(riderScreen);
      } else if (take) {
        take.target.head.getWorldPosition(riderScreen);
        riderScreen.y += 0.34;
      }
      // A mirror just behind the shoulder is still beside the player.
      // Use the vehicle centre and a 90 degree rear sector. Projected
      // X reverses sign when the point passes behind the camera.
      const centre = marker?.root.position ?? riderScreen;
      const dx = centre.x - person.x, dz = centre.z - person.z;
      const right = dz * forwards.x - dx * forwards.z;
      const behind = dx * forwards.x + dz * forwards.z < -Math.abs(right);
      riderScreen.project(cam);
      const { x, y, z } = riderScreen;
      if (Math.abs(z) < 1 && Math.abs(x) < 1 - 18 / innerWidth && Math.abs(y) < 1 - 24 / innerHeight) {
        pinVisible = true;
        riderPin.style.transform = `translate(${(1 + x) * innerWidth / 2}px,${(1 - y) * innerHeight / 2}px)`;
      } else {
        const vehicle = marker ? (marker.slot === 3 ? 'Van' : 'Car') : 'Bicycle';
        setText(riderHint, vehicle + (behind ? ' behind you' : right < 0 ? ' on your left' : ' on your right'));
      }
    }
    setHidden(riderPin, !pinVisible);
    setHidden(riderHint, pinVisible || (!take && !marker));
    let actionHidden = rail.onboard
      ? !rail.arrived
      : round
        ? !handoff
        : !coinOffer &&
          !take &&
          !parkedOffer &&
          !bread &&
          !excursion &&
          !winterOffer &&
          !boat &&
          !visitGarden &&
          !publicRoom &&
          !atDock &&
          !gallery &&
          !shop &&
          !seated &&
          !seat &&
          !flight.mode &&
          !near &&
          !bus.onboard &&
          !bus.platform;
    setHidden(serve, !order || (order.served && !dinner.next()));
    if (order) {
      serve.disabled = !lane.ready;
      setText(serve, order.served ? 'Next table (F)' : 'Order ' + courses[order.table.room.course] + ' (F)');
    }
    const stroll = walkFromStop(bus.here);
    const transfer = busConnection();
    let walkHidden = !stroll && !balloon && !transfer && !flight.course.active && !target && !boat;
    if (boat) setText(walk, 'Reset boat (F)');
    if (flight.course.active || target) setText(walk, 'Free flight (F)');
    if (transfer) setText(walk, 'Walk to bus 2 · Campus Arenberg (F)');
    if (balloon) setText(walk, trip.paused ? 'Resume (F)' : 'Hover (F)');
    if (stroll) setText(walk, 'Walk to ' + stroll[0] + ' (F)');
    const winterInvite = canOpenWinter();
    let zipHidden =
      excursion?.primary === 'platform'
        ? true
        : round
          ? round.near(person) && !round.assist
          : excursion || balloon || target || flight.course.retry
            ? false
            : bus.onboard
              ? !bus.next
              : !winterInvite && !winter.aboard && !boat && !onDeck && (!gallery || gallery.inside);
    setText(
      zip,
      target ? 'Retry landing (Z)' : flight.course.retry ? 'Retry rings (Z)' : round
        ? round.finished
          ? 'Ride again (Z)'
          : round.assist
            ? 'Pause ride (Z)'
            : 'Follow route (Z)'
        : balloon
          ? 'Next view (Z)'
          : excursion
            ? excursion.zip
            : bus.onboard
              ? 'Next stop (Z)'
              : winterInvite
                ? 'Visit Kerstmarkt (Z)'
                : winter.aboard
                  ? winter.stopped
                    ? 'Resume (Z)'
                    : 'Pause ride (Z)'
                  : boat
                    ? gate
                      ? 'End run (Z)'
                      : boat.gate === gates.length
                        ? 'Race again (Z)'
                        : 'Buoy run (Z)'
                    : onRoof
                      ? 'Back to M (Z)'
                      : gallery
                        ? 'Rooftop (Z)'
                        : 'Zipline',
    );
    if (!car.driving && !cycle?.engine && pedal.held) pedal.reset();
    root.classList.toggle('driving-car', car.driving);
    root.classList.toggle('on-wheel', winter.aboard);
    // Announce the name once, without the changing distance counter.
    speech.call(rail.onboard
      ? (rail.arrived ? 'Arrived at ' : 'Boarded train to ') + rail.destination.name
      : bus.announcement);
    detail.classList.toggle('bus-stop', bus.onboard);
    root.classList.toggle('on-bus', bus.onboard || (rail.onboard && !rail.walking));
    root.classList.toggle('on-balloon', balloon);
    setHidden(balloonStops, !balloon);
    root.classList.toggle('on-rings', flight.course.active || !!target);
    root.classList.toggle('on-boat', !!boat);
    setHidden(stick.element, fall.active || vault.active || (rail.onboard && !rail.walking) || balloon || !!seated || winter.aboard || bus.onboard);
    setText(
      view,
      rail.onboard
        ? rail.label
        : balloon
          ? trip.inside
            ? 'Outside view'
            : 'Basket view'
          : bus.onboard
            ? bus.inside
              ? 'Outside view'
              : 'Window seat'
            : winter.aboard
              ? winter.back
                ? 'Face library'
                : 'Look back'
              : shoulder
                ? 'First person'
                : 'Third person',
    );
    const waitingForChurch = excursion?.primary === 'retryChurch';
    if (waitingForChurch) actionDisabled = !sanctuary.failed;
    root.classList.toggle(
      'compact-actions',
      servingTray || !barista.start.hidden || !oven.start.hidden || !lunch.start.hidden || !service.start.hidden || !bagel.start.hidden || !issues.start.hidden || !booking.start.hidden || !plates.start.hidden || !bookmark.start.hidden || !orders.start.hidden || !playBells.hidden || !switchPlay.hidden || !!nave || excursion?.primary === 'church' || waitingForChurch,
    );
    setHidden(view, fall.active || vault.active || football.challenge || (rail.active && !rail.onboard) || (!!room && !visiting) || onDeck || !!seated);
    let jumpHidden = football.active || rail.active || winter.aboard || !!room || !!flight.mode || bus.onboard || !!seated;
    let rideHidden =
      jumpHidden || !!boat || churchLift > 0.01 || entranceLift > 0.01 || stageHeight > 0.01 || passage > 0.01;
    setText(
      action,
      carOffer?.label ??
        (coinOffer ? 'Toss a coin (E)' : undefined) ??
        (parkedOffer
          ? parkedOffer.motor === 'mx'
            ? 'Ride MX (E)'
            : parkedOffer.motor
              ? 'Ride motorcycle (E)'
              : 'Steal bicycle (E)'
          : undefined) ??
        (take ? 'Take bicycle (E)' : undefined) ??
        handoff ??
        bread ??
        (balloon ? (trip.canGlide ? 'Paraglide (E)' : 'Step off (E)') : excursion?.action) ??
        winterOffer ??
        publicRoom?.action ??
        (visitGarden
          ? visitGarden.label
          : boat
            ? dockLabel(boat)
            : atDock
              ? launchPending
                ? harbour.loading
                  ? 'Preparing boat…'
                  : 'Retry boat (E)'
                : ship
                  ? 'Board ' + ship.name + ' (E)'
                  : 'Pilot boat (E)'
              : gallery
                ? gallery.inside
                  ? 'Exit M (E)'
                  : 'Enter M Leuven (E)'
                : shop
                  ? shop.label
                  : seated
                    ? 'Stand up (E)'
                    : bus.onboard
                      ? 'Get off (E)'
                      : !flight.mode && bus.platform
                        ? 'Board bus ' + bus.platform + ' (E)'
                        : onDeck
                          ? 'Paraglide (E)'
                          : flight.mode
                            ? flight.overBasin
                              ? 'Back to quay (E)'
                              : flight.fromRiverside
                                ? 'Back to stadium (E)'
                                : 'Back to square (E)'
                            : seat
                              ? seat.table
                                ? 'Dine at ' + seat.table.room.name + ' (E)'
                                : 'Take a seat (E)'
                              : 'Library tower (E)'),
    );
    if (carOffer || car.active) {
      actionHidden = !carOffer;
      actionDisabled = !!carOffer?.blocked;
      if (car.active) {
        jumpHidden = !car.driving;
        zipHidden = rideHidden = true;
      }
    }
    if (cycle?.taken?.busy) {
      zipHidden = jumpHidden = rideHidden = true;
      actionHidden = !cycle.taken.canCancel;
      if (!actionHidden) setText(action, 'Cancel (E)');
    }
    if (boat?.vessel) {
      zipHidden = true;
      actionHidden = !!boat.transfer;
      actionDisabled = !inReach(boat);
      if (boat.transfer) walkHidden = true;
      if (boat.lesson && boat.lesson.elapsed < handover) {
        walkHidden = true;
        const offer = lessonAction(boat);
        actionHidden = !offer;
        actionDisabled = !offer;
        if (offer) setText(action, offer);
      }
    }
    if (lap) {
      actionHidden = false;
      zipHidden = lap.finished;
      setText(action, lap.finished ? 'Continue cycling (E)' : 'End circuit (E)');
      setText(zip, lap.assist ? 'Pause ride (Z)' : 'Follow route (Z)');
    }
    if (visiting && factory.exhibit?.action) {
      actionHidden = actionDisabled = false;
      setText(action, factory.exhibit.action);
    }
    if (visitor.active) {
      if (places.marker || car.active || cycle || person.riding || flight.mode || bus.onboard || boat || rail.active || winter.aboard)
        visitor.reset();
      else {
        visitor.update(person, dt, reduced, traversal.heightRevision);
        if (visitor.ready && onFoot && !currentJump) {
          actionHidden = actionDisabled = false;
          setText(action, 'Open passenger door (E)');
        }
      }
    }
    if (gesture) actionHidden = jumpHidden = rideHidden = true;
    if (vaultOffer || vault.active) {
      const offer = vaultOffer ? 'Pole vault (E)' : vault.action;
      actionHidden = !offer;
      actionDisabled = false;
      if (offer) setText(action, offer);
      if (vault.active) {
        jumpHidden = rideHidden = true;
        zipHidden = false;
        setText(zip, 'Leave runway (Z)');
      }
    }
    if (fall.active) actionHidden = jumpHidden = rideHidden = zipHidden = remountHidden = true;
    // Resolve activity overrides before touching the DOM. Hiding a focused
    // action even briefly can drop focus during the next frame.
    setHidden(action, actionHidden);
    setHidden(jump, jumpHidden);
    setHidden(ride, rideHidden);
    setHidden(walk, walkHidden);
    setHidden(zip, zipHidden);
    setHidden(remount, remountHidden);
    if (action.disabled !== actionDisabled) action.disabled = actionDisabled;
    const subject =
      (vault.active || vaultOffer ? vault : undefined) ??
      (visiting ? factory.exhibit : undefined) ??
      boat ??
      ship ??
      carOffer?.target ??
      parkedOffer ??
      take?.target ??
      cycle?.taken?.bike ??
      shop?.v ??
      bus.actionBus ??
      seated ??
      seat;
    primaryPress(coinOffer ? musician : subject, bus.here);
    secondaryPress(subject, bus.next);
    transferPress(boat ?? bus.actionBus, bus.here);
    orderPress(order);
    flyingTips.update(flight.mode === 'glide' && !flight.course.status, bindings.label('jump'), usingPad);
    tips.update(onFoot && !hunt.walk.clue && !delivery.run.pin && !wafers.run.pin && !football.active && !card.open && !photos.preview.open, distance, yaw);
    setHidden(copy, !onFoot || football.active || !!currentJump || winter.active);
    setText(ride, person.riding || cycle ? 'Dismount' : 'Ride board');
    setText(jump, car.active || cycle?.engine ? 'Brake' : boat ? 'Horn' : cycle ? 'Bell' : 'Jump');
    if (!flight.mode && wasAirborne) {
      speech.announce(wasAirborne === 'zip' ? 'Zipline complete' : 'Landed');
      propTick = -Infinity;
      link({ x: +x.toFixed(2), z: +z.toFixed(2), yaw: +yaw.toFixed(4) });
    }
    const altitude = Math.round(lift) + ' m above ground';
    const thermal = flight.thermal;
    risingAir.update(dt, reduced, thermal);
    setHidden(gauge, flight.mode !== 'glide' && !balloon);
    if (!gauge.hidden) {
      const rate = Math.round(flight.vertical * 10) / 10;
      setText(climbRate, (rate > 0 ? '+' : '') + rate.toFixed(1) + ' m/s');
      gauge.classList.toggle('rising', rate > 0.05);
      gauge.classList.toggle('limited', flight.limited);
      setHidden(limitLabel, !flight.limited);
      const note = flight.landingLabel ?? (balloon
        ? trip.grounded
          ? 'On the lawn'
          : trip.atTop && climb
            ? 'Ceiling'
            : trip.atFloor && descend
              ? 'Cruise floor'
              : trip.paused
                ? 'Hover'
                : 'Balloon'
        : descend
          ? 'Descending'
          : flight.limited
            ? flightLift >= ceiling - 0.5 ? 'Ceiling' : 'Lift easing'
            : climb
              ? 'Lift'
              : thermal && thermal.rise > 1
                ? 'Thermal'
                : thermal && thermal.distance < 180
                  ? 'Thermal · ' + Math.round(thermal.distance) + ' m'
                  : 'Glide');
      setText(climbInfo, Math.round(lift) + ' m  ·  ' + (flight.waitingForRoofs ? 'Loading rooftops…' : note));
    }
    setText(
      detail,
      (fall.active ? 'Recovering' : undefined) ??
      (vault.active ? 'Pole vault' : undefined) ??
      car.status ??
        (waitingForChurch && sanctuary.failed ? 'Church download failed' : undefined) ??
        (football.active ? football.status : undefined) ??
        (rail.active ? rail.status : undefined) ??
        (reading ? (reading.upper ? 'Upper gallery' : 'Reading room') : undefined) ??
        (nave ? churchViews[nave.view].title : undefined) ??
        indoors?.detail ??
        (brouwzaal ? 'Brouwzaal · De Hoorn' : undefined) ??
        (hoornPosition && hallOpening(hoornPosition.u, hoornPosition.d) ? 'De Hoorn · Walk upstairs to the brewing hall' : undefined) ??
        (cafe ? (seated ? 'Grand Café · At the table' : 'Grand Café De Hoorn') : undefined) ??
        (hoornPosition && cafeOpening(hoornPosition.u, hoornPosition.d) ? 'Grand Café · Walk through the door' : undefined) ??
        breweryCaption ??
        (breweryPosition && breweryPosition.depth < 0 && Math.abs(breweryPosition.u) < 2.85 ? 'Brewery tour · Walk through the door' : undefined) ??
        round?.status ??
        lap?.status ??
        (onFoot ? flowers.label : undefined) ??
        (balloon
          ? 'Balloon flight · ' + altitude
          : winter.aboard
            ? 'Wensmolen · ' +
              Math.round(winter.elevation() - floor(x, z)) +
              ' m' +
              (winter.braking ? ' · Braking' : winter.stopped ? ' · Paused' : '')
            : greenhouse?.inside
              ? 'Orangerie'
              : inPark && seated
                ? 'Garden bench'
                : boat
                  ? cruiseStatus(boat, bestRun)
                  : gallery?.inside
                    ? gallery.index < 0
                      ? 'Omloop · ' + arts.art.count + ' / 5 postcards'
                      : arts.art.title(gallery.index) + ' · ' + (gallery.index + 1) + ' / 5'
                    : shopRoom
                      ? places.stamped(shopRoom)
                        ? '✓ ' + shopRoom.item + ' · ' + places.progress()
                        : (shopRoom.trade === 'chocolate' && shop?.collect ? 'Chocolate counter' : 'Walk to the counter') +
                          ' · ' + places.progress()
                      : seated
                        ? order
                          ? (order.served ? (!dinner.next() ? 'Tasting complete' : 'Served') : 'Muntstraat') +
                            ' · ' +
                            dinner.progress()
                          : 'Café terrace'
                        : bus.onboard
                          ? bus.label
                          : onDeck
                            ? onRoof
                              ? 'Rooftop · ' + altitude
                              : 'Library tower · Choose a ride'
                            : flight.mode === 'glide'
                              ? target
                                ? 'Precision landing · ' + Math.round(distanceToCentre(person)) + ' m to go'
                                : flight.course.status || 'Paraglide · ' + altitude
                              : flight.mode === 'zip'
                                ? 'Zipline · ' + altitude
                                : person.riding
                                  ? Math.round(speed * 3.6) + ' km/h'
                                  : cycle
                                    ? now < bikeHint
                                      ? 'Move to clear space to dismount'
                                      : (cycle.taken?.label ??
                                        (cycle.engine
                                          ? cycle.engine.kind === 'mx'
                                            ? 'MX · '
                                            : 'Motorcycle · '
                                          : 'Cycling · ') +
                                          Math.round(person.velocity * 3.6) +
                                          ' km/h')
                                    : now < bikeHint
                                      ? 'Move into an open space to cycle'
                                      : 'Free roam'),
    );
    setText(
      help,
      fall.active ? 'Walk back to your bike and press C to remount' :
      cycle?.engine ? 'W throttle   ·   A / D steer   ·   Shift boost   ·   Space brake   ·   C dismount' :
      vault.active ? 'E or Space plant   ·   Z leave runway' :
      brouwzaal ? 'WASD walk   ·   Drag to look   ·   Main stairs to Sluisstraat   ·   P postcard' :
      cafe ? 'WASD walk   ·   Drag to look   ·   E sit or stand   ·   Leave through the glass doors' :
      indoors ? indoors.help : car.active
        ? shoulder
          ? 'W / S drive or reverse   ·   A / D steer   ·   Shift boost   ·   Space brake   ·   E exit at rest'
          : 'W / S drive or reverse   ·   A / D steer   ·   1 / 2 / 3 look   ·   Shift boost   ·   Space brake   ·   E exit at rest'
        : nave
        ? 'WASD walk   ·   Drag to look   ·   F next view   ·   E play organ   ·   P postcard   ·   Z exit'
        : football.active
          ? football.challenge
            ? 'WASD or drag to aim   ·   E kick   ·   F free play   ·   Z leave'
            : 'WASD dribble   ·   Drag to aim   ·   E kick or call   ·   Shift run'
          : rail.walking
            ? 'W / S walk the aisle   ·   Drag to look   ·   F window seat'
            : rail.onboard
              ? 'Drag to look   ·   V camera   ·   P postcard   ·   H hide'
              : rail.active
                ? 'WASD walk   ·   E board train   ·   Z leave platform'
                : reading
                  ? 'WASD move   ·   F picture quiz   ·   P postcard   ·   E exit'
                  : balloon
                    ? 'Drag to look   ·   V camera   ·   Space lift   ·   Shift descend   ·   P postcard   ·   H hide'
                    : winter.aboard
                      ? 'Drag to look around   ·   V reverse view   ·   P postcard   ·   Z pause   ·   E step off'
                      : greenhouse?.inside
                        ? 'WASD move   ·   Drag to look   ·   E garden   ·   P postcard'
                        : boat
                          ? 'W / S throttle   ·   A / D steer   ·   Shift boost   ·   Space horn   ·   V camera   ·   P postcard'
                          : gallery?.inside
                            ? 'WASD move   ·   Drag to look   ·   F view prints   ·   P postcard   ·   E exit'
                            : visiting
                              ? 'WASD walk   ·   Drag to look   ·   V camera   ·   P postcard'
                            : room
                              ? 'WASD move   ·   Drag to look   ·   M shop trail   ·   H hide'
                              : seated
                                ? order
                                  ? courses[order.table.room.course] +
                                    '   ·   Drag to look around   ·   E stand up   ·   H hide'
                                  : 'Drag to look around   ·   E stand up   ·   H hide'
                                : bus.onboard
                                  ? 'Drag to look around   ·   V camera   ·   P postcard   ·   H hide'
                                  : flight.mode === 'glide'
                                    ? 'A / D steer   ·   W / S speed   ·   Hold Space for lift   ·   Shift descend   ·   H hide'
                                    : onDeck
                                      ? onRoof
                                        ? 'WASD move   ·   Drag to look   ·   E paraglide   ·   Z return   ·   P postcard'
                                        : 'WASD walk   ·   Drag to look   ·   E paraglide   ·   Z zipline'
                                      : flight.mode
                                        ? 'Drag to look around   ·   V camera   ·   H hide'
                                        : cycle
                                          ? round && !round.finished
                                            ? 'W pedal   ·   A / D steer   ·   S brake   ·   Z follow route   ·   E hand over   ·   C dismount'
                                            : 'W pedal   ·   A / D steer   ·   S brake   ·   Shift sprint   ·   Space bell   ·   C dismount'
                                          : person.riding
                                            ? 'W accelerate   ·   S brake or reverse   ·   A / D steer   ·   Shift boost   ·   Space jump   ·   B dismount'
                                            : 'WASD move   ·   Drag to look   ·   Shift run   ·   Space jump   ·   C bike   ·   B board   ·   V camera   ·   P postcard   ·   H hide',
    );
    hunt.update(nav, person, onFoot, places.marker);
    const cone = delivery.run.pin;
    if (cone) {
      const walking = !cycle && !person.riding && !car.active && !bus.onboard &&
        !rail.active && !winter.aboard && !flight.mode && !boat && !seated && (!room || indoors?.room === chipShop);
      const result = delivery.run.advance(nav, person, walking, places.marker, dt, U.uShower.value);
      if (result === 'cancelled') {
        if (places.marker === cone) places.setMarker();
        delivery.clear();
      } else if (result) {
        places.arrive();
        delivery.receive(result, person);
      } else delivery.update(reduced, nav, person, dt);
    }
    const parcel = wafers.run.pin;
    if (parcel) {
      const canDeliver = !cycle && !person.riding && !car.active && !bus.onboard &&
        !rail.active && !winter.aboard && !flight.mode && !boat && !room;
      const progress = wafers.run.advance(nav, person, canDeliver, places.marker, distance);
      if (progress === 'delivered') places.setMarker(wafers.run.pin);
      else if (progress === 'complete') {
        places.arrive();
        wafers.finish();
      } else if (progress === 'cancelled' && places.marker === parcel) places.setMarker();
    }
    if (!car.finder.ready && places.marker === car.finder.marker) places.setMarker();
    const oostPin = visitor.pin;
    const pin = boat ? undefined : (round?.pin ?? lap?.pin ?? oostPin ?? places.marker);
    const walking = !flight.mode && !bus.onboard && !rail.active && !winter.aboard && !room && (pin === places.marker || pin === oostPin);
    const route = lap?.pin ? lap.route(nav, person) : rail.station === 1 && !rail.onboard && pin && pin === platformMarker
      ? fromPlatform(person, directions(nav, rampJoin, pin))
      : directions(nav, person, walking ? pin : undefined);
    if (oostPin) visitor.hint(person, route);
    const bearingOnly = oostPin && !visitor.line;
    let gateVisible = false;
    if (lap?.pin && route) {
      const { x, z } = lap.pin;
      const screen = landingScreen.set(x, floor(x, z) + .1, z).project(cam);
      if (screen.z < 1 && screen.z > -1 && Math.abs(screen.x) < 1 && Math.abs(screen.y) < 1) {
        gateVisible = true;
        loop.badge.style.left = (1 + screen.x) * 50 + '%';
        loop.badge.style.top = (1 - screen.y) * 50 + '%';
        const n = lap.path.indexOf(lap.pin) + 1;
        setText(loop.badge, n === lap.path.length ? '↩' : String(n));
      }
    }
    setHidden(loop.badge, !gateVisible);
    setHidden(destination, !!flight.mode || !pin || !!bearingOnly);
    const markedWalk = pin === platformMarker || pin === car.finder.marker || pin === parkedBike?.rack?.marker;
    setHidden(cancelWalk, destination.hidden || (!markedWalk && pin !== wafers.run.pin && pin !== delivery.run.pin));
    if (!cancelWalk.hidden) setText(cancelWalk, markedWalk ? 'Cancel walk' : 'End delivery');
    if (pin && !flight.mode) {
      const metres = Math.round(route?.metres ?? Math.hypot(pin.x - x, pin.z - z));
      const distance = metres < 1000 ? metres + ' m' : (metres / 1000).toFixed(1) + ' km';
      const name = round?.pausedDestination ?? pin.name;
      setText(destination, name + ' · ' + distance + (route ? lap?.pin ? '' : ' on foot' : ' straight line'));
    }
    minimap.draw(
      person,
      yaw,
      boat
        ? (gate ?? (boat.vessel ? boatBerth(boat).approach : landing))
        : flight.mode === 'glide'
          ? (target ?? flight.course.target ?? pin)
          : flight.mode
            ? undefined
            : bearingOnly ? undefined : (pin ?? entrance),
      thermal?.centre,
      players.others,
      bearingOnly ? undefined : route,
      !!round?.pin,
      lap?.pin ? lap.path : undefined,
      onFoot,
    );
    const rhythm = climate?.update(sky.state.time, U.uHour.value, dt, U.uShower.value);
    living?.prepare(x, z);
    living?.sound.update(audio, x, z, now / 1000, U.uHour.value, rhythm?.rain ?? 0, (a, b) =>
      traversal.soundOccluded(x, z, a, b),
    );
    en.frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    en.city.update(cam, en.frustum, cam.position, traversal.groundReady ? tileBudget.next(dt) : 2);
    if (traversal.groundReady && rhythm) living?.activity.update(x, z, Date.now() / 1000, rhythm, nav);
    if (traversal.groundReady) {
      const racks = living?.update(x, z, traversal.heightRevision, rhythm?.day);
      if (racks && bicycleShadows.updateBatches(racks)) en.sDirty = true;
    }
    if (traversal.groundReady) transit?.update(x, z, Date.now(), rail.active, bus.onboard);
    setText(speech.service, bus.onboard ? '' : transitNotice.textContent ?? '');
    streetDetails.update(x, z, traversal.heightRevision);
    centralStorefronts.update(x, z, traversal.heightRevision);
    leuvenStreetscape.update(x, z, traversal.heightRevision);
    mechelsestraat.update(x, z, traversal.heightRevision, U.uLamps.value);
    mechelsestraatShops.update(x, z, traversal.heightRevision);
    hiddenWindows.length = 0;
    shopView.returnView = undefined;
    shopView.wetting = undefined;
    shopView.reading = issues.list;
    shopView.pizza = oven.panel.open ? oven.game : undefined;
    shopView.espresso = barista.panel.open ? barista.game : undefined;
    shopView.reduced = reduced;
    shopView.motionStep = reduced ? 0 : barista.panel.open ? brewStep : oven.panel.open ? ovenStep : dt;
    shopView.bay = undefined;
    windows.update(x, z, traversal.heightRevision, shopView);
    audio.ambulanceBay(shopView.bay, shopView.motionStep);
    fries.reveal(shopView);
    canopy.update(dt, x, z, windows.loadedHeight, reduced);
    runoff.update(x, z, windows.loadedHeight, en.frustum, reduced);
    platformDrips.update(dt, cam.position, reduced, en.quality === 'mini', bus.covers);
    areas.update(x, z);
    flock.visible = sky.state.night < 0.5 && Math.hypot(x - 424, z - 144) < 81;
    townHall.update(x, z);
    hospital.update(x, z);
    southPortal.update(x, z);
    mainSquare.update(x, z, traversal.heightRevision);
    musician.update(cam.position, traversal.heightRevision, nave || reading ? undefined : audio.ambienceOutput);
    const impact = musician.updateCoin(
      toss?.time,
      toss && coinInHand(toss.time, toss.x, toss.ground, toss.z, toss.yaw),
    );
    if (impact > 0.2) audio.coinClink(impact);
    shoppingStreets.update(x, z, traversal.heightRevision);
    library.update(viewpoint.x, viewpoint.z, dt, !!reading);
    sanctuary.update(x, z, !!nave);
    cam.layers.set(nave ? naveLayer : reading ? hallLayer : 0);
    forecourt.update(x, z, traversal.heightRevision);
    hof.update(x, z);
    lane.update(x, z, traversal.heightRevision, order?.served ? order : undefined, dt, reduced);
    // From above, place the sun shadow map over the neighbourhood in
    // view. Keep the same texture budget and full precision near ground.
    const above = Math.max(0, flightLift - 5);
    shadowCentre.copy(cam.position);
    if (above) {
      shadowCentre.addScaledVector(forwards, (above * 0.76) / Math.max(0.56, -forwards.y));
      shadowCentre.y = cam.position.y - above;
    }
    // The nave has its own lighting and camera layer. Defer exterior
    // shadow uploads until the street is visible again.
    if (!nave) en.streetShadow(
      shadowCentre,
      [
        ...bicycleShadows.batches,
        ...bicycleShadows.props,
        ...areas.casters,
        ...townHall.casters,
        ...hospital.casters,
        ...southPortal.casters,
        ...mainSquare.casters,
        ...musician.casters,
        ...shoppingStreets.casters,
        ...library.casters,
        ...sanctuary.casters,
        ...rail.casters,
        ...stadium.casters,
        ...tracks.casters,
        ...forecourt.casters,
        ...lane.casters,
        ...park.casters,
        ...musicPark.casters,
        ...hoorn.casters,
        ...fishMarket.casters,
        ...square.casters,
        ...hof.casters,
        ...arts.casters,
        ...factory.casters,
        ...harbour.casters,
        ...garden.casters,
        ...terraces.casters,
        ...streetDetails.casters,
        ...leuvenStreetscape.casters,
      ],
      90 + above * 1.73,
    );
    en.streetReflection(
      cam,
      now,
      harbour.reflections.length
        ? harbour.reflections
        : garden.reflections.length
          ? garden.reflections
          : musicPark.reflections.length
            ? musicPark.reflections
            : park.reflections.length
              ? park.reflections
              : hof.reflections.length
                ? hof.reflections
                : tracks.pondReflections,
      [ambient, sun],
    );
    turf.update(x, z, traversal.groundReady && U.uTurfReady.value > 0.5);
    U.uPx.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(1, en.post.h);
    if (now - propTick > 600) {
      propTick = now;
      if ((x - 48.2) ** 2 + (z - 97.5) ** 2 < 150 ** 2) loadTownHallRelief(en.r);
      audio.environment(traversal.footing(x, z));
      let nearestName = '',
        nearestDistance = 90;
      for (const [name, px, pz] of streets) {
        const d = Math.hypot(x - px, z - pz);
        if (d < nearestDistance) {
          nearestName = name;
          nearestDistance = d;
        }
      }
      if (!flight.mode && !bus.onboard && !sunset.view) visit(x, z, nav);
      const here =
        (balloon && t(trip.title)) ||
        excursion?.here ||
        (flight.mode === 'glide' && Math.hypot(x - field.x, z - field.z) < 123 && 'Den Dreef') ||
        (winter.here(person) && !flight.mode && !bus.onboard && 'Leuvense Kerstmarkt') ||
        (brouwzaal && 'De Hoorn · Brouwzaal') ||
        (cafe && 'Grand Café De Hoorn') ||
        (visiting && 'Stella Artois') ||
        (greenhouse?.inside && 'Kruidtuin · ' + greenhouse.house.name) ||
        (inPark && 'Kruidtuin') ||
        ((boat || atDock) && 'Vaartkom') ||
        order?.table.room.name ||
        (gallery?.inside && 'M Leuven') ||
        indoors?.name ||
        (onRoof && 'M Leuven · Dakterras') ||
        shopRoom?.name ||
        (flight.mode === 'deck' ? 'Universiteitsbibliotheek' : !flight.mode && !bus.onboard && nearbyLandmark(x, z)) ||
        traversal.streetName(x, z) ||
        nearestName ||
        modeName;
      if (locationLabel.textContent !== here) locationLabel.textContent = here;
      nearby.clear();
      const lamps: {
        x: number;
        y: number;
        z: number;
        distance: number;
        strength: number;
        steady?: boolean;
      }[] = [];
      if (U.uLamps.value > 0.005)
        for (const [px, pz] of squareLights) {
          const distance = (x - px) ** 2 + (z - pz) ** 2;
          if (distance < 52 ** 2) lamps.push({ x: px, y: floor(px, pz) + 7.72, z: pz, distance, strength: 1.55 });
        }
      if (U.uLamps.value > 0.005)
        for (const p of [
          ...hof.lights,
          ...garden.lights,
          ...park.lights,
          ...musicPark.lights,
          ...fishMarket.lights,
          ...square.lights,
          ...mainSquare.lights,
        ]) {
          const distance = (x - p.x) ** 2 + (z - p.z) ** 2;
          if (distance < 24 ** 2) lamps.push({ x: p.x, y: p.y, z: p.z, distance, strength: 1.04 });
        }
      for (const p of winter.lights) {
        const distance = (x - p.x) ** 2 + (z - p.z) ** 2;
        if (distance < 24 ** 2) lamps.push({ x: p.x, y: p.y, z: p.z, distance, strength: 0.94 });
      }
      for (const p of streetDetails.clinicLights) {
        const distance = (x - p.x) ** 2 + (z - p.z) ** 2;
        if (distance < 21 ** 2)
          lamps.push({ ...p, y: floor(p.x, p.z) + 2.86, distance, strength: .15 + .72 * U.uLamps.value, steady: true });
      }
      // Lamps under the canopies are also on during the day.
      if (Math.abs(x - 121) < 121 && Math.abs(z - 178) < 62)
        for (const t of diningTables) {
          const distance = (x - t.x) ** 2 + (z - t.z) ** 2;
          if (distance < 64)
            lamps.push({
              x: t.x,
              y: floor(t.x, t.z) + 2.57,
              z: t.z,
              distance,
              strength: 0.126 + U.uLamps.value * 0.18,
              steady: true,
            });
        }
      if (U.uLamps.value > 0.005)
        for (const p of pendants) {
          const distance = (x - p.x) ** 2 + (z - p.z) ** 2;
          if (distance < 35 ** 2) lamps.push({ x: p.x, y: floor(p.x, p.z) + 5.04, z: p.z, distance, strength: 2.5 });
        }
      const ids = propsAt(x, z, parking.missingProps);
      for (let j = 0; j < ids.length; j++) {
        const i = ids[j], p = props[i];
        const kind = p[0], px = p[1], pz = p[2], angle = p[3], fittedLamp = p[4];
        if (kind === 'lamp' && (replacesPost(px, pz) || mechelsestraat.replacesLamp(px, pz) ||
          leuvenStreetscape.replacesLamp(px, pz))) continue;
        nearby.add(i);
        const distance = (px - x) ** 2 + (pz - z) ** 2;
        if (
          (kind === 'lamp' || kind === 'wall-lamp' || kind === 'column') &&
          U.uLamps.value > 0.005 &&
          distance < 45 ** 2
        ) {
          const heading = (angle * Math.PI) / 180;
          const reach = kind === 'column' || fittedLamp ? 0 : kind === 'lamp' ? 0.46 : 0.65;
          lamps.push({
            x: px + reach * Math.cos(heading),
            y: floor(px, pz) + (fittedLamp === 'waversebaan' ? 6.84 : kind === 'lamp' ? 3.58 : 4.07),
            z: pz - reach * Math.sin(heading),
            distance,
            strength: 1.65,
          });
        }
        if (fittedLamp || visibleProps.has(i)) continue;
        let base = propTemplates.get(kind);
        if (!base) {
          base = createStreetProp(kind);
          propTemplates.set(kind, base);
        }
        const model = base.clone();
        model.position.set(px, floor(px, pz), pz);
        model.rotation.y = (angle * Math.PI) / 180;
        visibleProps.set(i, model);
        scene.add(model);
      }
      if (U.uLamps.value > 0.005) {
        for (const { x: px, y: py, z: pz } of [...mechelsestraat.lights, ...leuvenStreetscape.lamps]) {
          const distance = (px - x) ** 2 + (pz - z) ** 2;
          if (distance < 45 ** 2) lamps.push({ x: px, y: py, z: pz, distance, strength: 1.65 });
        }
        for (const { x: px, y: py, z: pz } of shopfronts.lights) {
          const distance = (px - x) ** 2 + (pz - z) ** 2;
          if (distance < 35 ** 2) lamps.push({ x: px, y: py, z: pz, distance, strength: 0.54 });
        }
        for (const light of windows.lights) {
          const distance = (light.x - x) ** 2 + (light.z - z) ** 2;
          if (distance < 24 ** 2) lamps.push({ ...light, distance });
        }
        for (const { x: px, y: py, z: pz } of centralStorefronts.lights) {
          const distance = (px - x) ** 2 + (pz - z) ** 2;
          if (distance < 35 ** 2) lamps.push({ x: px, y: py, z: pz, distance, strength: 0.7 });
        }
      }
      const keyLight = wardrobe.light;
      if (keyLight) lamps.push(keyLight);
      lamps.sort((a, b) => a.distance - b.distance);
      U.uStreetLampCount.value = Math.min(lamps.length, STREET_LAMP_LIGHTS);
      for (let i = 0; i < U.uStreetLampCount.value; i++) {
        const lamp = lamps[i];
        U.uStreetLampLights.value[i].set(
          lamp.x,
          lamp.y,
          lamp.z,
          lamp.steady ? lamp.strength : lamp.strength * U.uLamps.value,
        );
      }
      visibleProps.forEach((model, i) => {
        if (!nearby.has(i)) {
          scene.remove(model);
          visibleProps.delete(i);
        }
      });
      if (bicycleShadows.updateProps(visibleProps, props, x, z)) en.sDirty = true;
    }
    contacts.start();
    musician.shade(contacts);

    shadowCasters.length = 0;
    if (musician.performer) shadowCasters.push(musician.performer);
    if (car.active) lastRide = undefined;
    const riding = cycle?.taken ?? (!cycle ? lastRide : undefined);
    const vehicle = players.id
      ? riding
        ? people.describe(riding.bike.root, riding.snapshot())
        : people.describe(car.root, car.snapshot())
      : undefined;
    const nearbyVehicles = players.update(
      {
        vehicle,
        x,
        // The seated camera is already lowered. Send the floor to other players.
        y: seated ? (atWerf?.height ?? floor(x, z)) : feetY,
        z,
        yaw: seated ? seatFacing : fall.facing ?? facing,
        fall: fall.snapshot,
        speed: Math.min(70, speed) * (reverse ? -1 : 1),
        jacket: follow.model.jacket,
        jump: airborne?.phase,
        wing: flight.wing,
        bike: cycle ? [cycle.crank, cycle.turn, cycle.bank, cycle.grade] : undefined,
        mode: car.active || bus.onboard || rail.active || balloon || winter.aboard || boat || nave || reading
          ? 'ride'
          : cycle ? 'cycle'
          : person.riding ? 'board'
          : flight.mode === 'glide' || flight.mode === 'zip' ? flight.mode
          : seated ? 'seated' : 'walk',
      },
      follow.model.root, nav, dt, cam, !root.classList.contains('clean-view'), shadowCasters, contacts,
    );
    people.observe(nearbyVehicles);
    const parkingRevision = parking.revision;
    parking.observe(nearbyVehicles);
    if (parking.revision !== parkingRevision) propTick = -Infinity;
    flight.showCable(players.onZip);
    if (fishMarket.bike.visible) shadowCasters.push(fishMarket.bike);
    function parkedShadow(root: THREE.Group) {
      const p = root.position;
      if (Math.hypot(p.x - x, p.z - z) >= 45) return;
      shadowCasters.push(root);
      contacts.add(p.x, p.y, p.z, root.rotation.y + Math.PI / 2, false, 2, 2.45, 5.5);
    }
    for (const { root } of car.parked) parkedShadow(root);
    if (visitor.parked) parkedShadow(visitor.parked);
    for (const { root } of car.drivers) {
      const p = root.position;
      if (Math.hypot(p.x - x, p.z - z) >= 45) continue;
      shadowCasters.push(root);
      contacts.add(p.x, floor(p.x, p.z), p.z, root.rotation.y, false);
    }
    if (follow.bike.root.visible) {
      shadowCasters.push(follow.bike.root);
      if (parkedBike) {
        const { x, y, z } = follow.bike.root.position;
        contacts.add(x, y, z, parkedBike.rack?.yaw ?? parkedBike.bike.yaw, false, 1, 0.6, 1.9);
      }
    }
    if (follow.board.root.visible) shadowCasters.push(follow.board.root);
    if (follow.model.root.visible) {
      shadowCasters.push(follow.model.root);
      if (follow.board.root.visible)
        contacts.add(x, ground, z, yaw, false, 1.65 * jumpShadow(airborne?.phase), 0.62, 1.51);
      else if (!car.driving && !flight.mode && !boat && !winter.aboard && !football.active)
        contacts.add(x, ground + entranceLift + (stepped ? climbSteps : 0), z, yaw, false, 1.2 * jumpShadow(airborne?.phase), 1.08, 1.23);
    }
    customers.update(person, dt, fries.ready ? fries.height : undefined, U.uShower.value, contacts, shadowCasters, counterDt, reduced);
    const friend = delivery.friend;
    if (friend) {
      const { root } = friend;
      root.visible = Math.hypot(noor.x - x, noor.z - z) < 50;
      if (root.visible) {
        delivery.greet(person, dt, people.walkerNear, reduced, floor);
        shadowCasters.push(root);
        contacts.add(root.position.x, root.position.y, root.position.z, root.rotation.y, false);
      } else if (!delivery.run.pin) delivery.clear();
    }
    people.update(
      person,
      nav,
      dt,
      sky.state.night,
      contacts,
      shadowCasters,
      cycle,
      now - bellAt < 900 ? bellAt : undefined,
      cam.position,
      flowers.thanking,
      U.uShower.value,
      take?.target,
      crash,
      chalk.crossing(person.velocity),
    );
    car.cabinDetails(dt, cam.position, reduced, en.quality === 'mini');
    glassRain.update(car.root, cam.position, car.driving ? person.velocity : 0, dt, reduced, en.quality === 'mini');
    reversing.update(car.reversing ? car.driven : undefined);
    reflectHeadlights(people.traffic(), cam.position, nav, car.driven);
    spray.update(shadowCasters, car.driven?.root, cam.position, dt, reduced, en.quality === 'mini');
    audio.playRoad(soundWall, !!nave, onTransit, seal);
    square.shadows(person, cam.position, shadowCasters, contacts);
    flowers.update(
      dt,
      follow.model.root,
      cam,
      person,
      nav,
      onFoot,
      walk.hidden && serve.hidden && butterflies.observe.hidden && !room && !bus.platform,
      () => [...square.neighbours(), ...people.walkers()],
    );
    cafes.update(person, dt, shadowCasters);
    audio.terrace(cafes.diners, U.uHour.value, soundWall);
    streetDetails.shadePlants(contacts);
    contacts.finish();
    actorShadows.draw(cam.position, shadowCasters, en.quality, now);
    mirror.draw(cam, diningGame.panel.open ? undefined : windows.loadedHeight(filosofia.file), shadowCasters, U.uLamps.value);
    let footstep: 'left' | 'right' | undefined;
    if (
      ((!room && lift < 0.04) || (!!nave && !organ.panel.open) || indoors?.room === chipShop) &&
      !flight.mode &&
      !boat &&
      !car.active &&
      !bus.onboard &&
      !cycle &&
      !fall.active &&
      !person.riding &&
      speed > 0.45 &&
      distance < 1.2
    ) {
      stride += distance;
      if (stride > 0.65 + speed * 0.08) {
        stride = 0;
        if (!nave && !indoors) rain.footprint(x, z, yaw, left ? -0.14 : 0.14, speed);
        footstep = left ? 'left' : 'right';
        audio.footstep(footstep, speed, atCounter && publicRoom.d < -.16 ? 'tile' : nave ? 'square' : traversal.footing(x, z));
        left = !left;
      }
    }
    prints.update(dt, x, z, facing, U.uShower.value,
      !room && !flight.mode && !boat && !car.active && !bus.onboard && !rail.active && !cycle && !fall.active && !person.riding,
      footstep, moving && lift < 0.04 ? follow.model : undefined);
    const adapting = indoors?.room === chipShop || indoors?.room === jazzRoom ? indoors : undefined;
    const renderOptions = {
      ...sky.state,
      expo: sky.state.expo * exposure(dt, cam, adapting?.height, adapting && -adapting.d,
        sky.state.night, U.uShower.value, adapting?.room === jazzRoom ? jazzRoom : chipShop),
      dist: 20,
      time: now / 1000,
      flash: 0,
      contactAO: en.post.aoOn,
      ride: rideExposure(cam, now / 1000, person.velocity,
        !!cycle?.engine && motion.selector.value === 'motor' && !reduced && !shoulder && !fall.active &&
        !cycle.impact && !currentJump && !cycle.taken?.busy && dt > 0),
      // Fade the outdoor shafts as the camera crosses a shop threshold.
      mistGain: indoors ? 1 - THREE.MathUtils.smoothstep(Math.min(-indoors.d, -indoors.room.local(cam.position).d), 0, 1.2) : 1,
    };
    const closeUp = shopping.panel.open ? shopping.frame(windows.loadedHeight(mediterranee.file))
      : diningGame.panel.open ? diningGame.frame(windows.loadedHeight(filosofia.file))
      : service.panel.open ? service.frame(lidStep, reduced)
      : bagel.panel.open ? bagel.frame(bagelStep, reduced)
      : lunch.panel.open ? lunch.frame()
      : issues.panel.open ? issues.frame()
      : booking.panel.open ? booking.frame()
      : plates.panel.open ? plates.frame()
      : bookmark.panel.open ? bookmark.frame()
      : puzzle.panel.open ? puzzle.frame(windows.loadedHeight(lukemieke.file)) : undefined;
    if (closeUp) takeCloseUp(cam, en.canvas, closeUp, (lens) => en.post.render(scene, lens, renderOptions));
    // These clues can refresh while the player reads them. Always put
    // the street view back before the browser presents the frame, even
    // if the player cancels between two shelf photographs.
    const drawStreet = !closeUp || service.panel.open || bagel.panel.open || issues.panel.open || booking.panel.open || bookmark.panel.open;
    pavingDoor(U.uPavingDoor.value, cam.position, indoors);
    const guestView = customers.portrait(cam, orders.panel);
    const driver = drawStreet && !guestView && !shoulder && car.driving && car.kind === 'car';
    rear.draw(cam, driver ? car.driven?.body : undefined, en.quality === 'mini', now);
    if (guestView) {
      // The counter camera looks back across the player's normal position.
      const body = follow.model.root, visible = body.visible;
      body.visible = false;
      try {
        en.post.render(scene, guestView, renderOptions);
      } finally {
        body.visible = visible;
      }
    } else if (drawStreet && indoors && en.city.group.visible && streetHidden(indoors.room, cam.position, en.frustum, indoors.height)) {
      // Only the main view is occluded. Keep loading, shadow and reflection
      // passes intact and restore the tiles before any second camera runs.
      en.city.group.visible = false;
      try {
        en.post.render(scene, cam, renderOptions);
      } finally {
        en.city.group.visible = true;
      }
    } else if (drawStreet) en.post.render(scene, cam, renderOptions, driver ? car.driven?.screen?.lens.draw : undefined);
    if (drawStreet && streetDraws < 2) {
      streetDraws++;
      if (streetDraws === 1) {
        // A narrow turn at K1 still exposes a crossing, the Spoed sign
        // and the first pedestrian. Other street batches need a wider arc.
        const campus = streetDetails.campusTurn();
        const meshes = cam.aspect >= 1 ? streetDetails.turnMeshes() : [];
        const portraits = () => follow.model.root.children.length ? turnTextures(cam, people.traffic()) : undefined;
        prepareSpare([rain.mesh, spray.mesh, ...campus, ...meshes, glassRain.mesh], campus.length ? portraits : undefined);
      } else if (cam.aspect >= 1) {
        // The first draw already queues the street trees and ground.
        prepareCivicTurn(leuvenStreetscape.civic, terraces.casters, prepareMesh);
      }
    }
    // On the first wide turn after mounting at Grote Markt these three
    // programs first drew together on two frames. The shops stream in
    // separately. Stop looking after one second at 60 Hz and let a late
    // arrival use its normal first draw.
    if (marketFrames && drawStreet && cycle?.engine && cam.aspect >= 1 &&
        Math.hypot(person.x - marketMotor.x, person.z - marketMotor.z) < 9) {
      marketFrames--;
      const windowPane = windows.turnWindow();
      const displays = shoppingStreets.turnDisplays();
      if (windowPane && displays) {
        marketFrames = 0;
        prepareSpare([windowPane, ...displays]);
      }
    }
    const doorway = publicRoom && publicRoom.d < 2.1 && (publicRoom.room === bookshop || publicRoom.room === taproom);
    prepareStreet(doorway ? publicRoom.site : undefined, dt, en.post.rt,
      doorway ? publicRoom.room.entry.yaw : undefined, shopView, rainTarget);
    photos.afterFrame(
      person,
      locationLabel.textContent || modeName,
      !rail.active &&
        !winter.aboard &&
        !flight.mode &&
        !boat &&
        !bus.onboard &&
        !seated &&
        !room &&
        !cycle &&
        !car.active &&
        !person.riding,
      hof.ready,
      winter.aboard || !!indoors,
      sunset.view?.name,
      !!seated?.window,
    );
  };
  en.resize();
  function dispose() {
    rememberOutside();
    lights.dispose();
    debris.dispose();
    vault.dispose();
    reversing.dispose();
    glassRain.dispose();
    visitor.reset();
    car.dispose();
    players.dispose();
    rooms.dispose();
    lunch.clear();
    issues.clear();
    barista.dispose();
    album.dispose();
    booking.clear();
    plates.clear();
    bookmark.clear();
    delivery.clear();
    customers.dispose();
    fries.dispose();
    windows.dispose();
    areas.dispose();
    flock.material.dispose();
    flock.geometry.dispose();
    townHall.dispose();
    hospital.dispose();
    southPortal.dispose();
    mainSquare.dispose();
    musician.dispose();
    shoppingStreets.dispose();
    book.panel.close();
    stadium.dispose();
    clearProvince();
    clearLowerSquare();
    clearSpiral();
    tracks.dispose();
    playFountain.dispose();
    rail.dispose();
    library.dispose();
    sanctuary.dispose();
    forecourt.dispose();
    lane.dispose();
    tower.dispose();
    piano.dispose();
    organ.dispose();
    park.dispose();
    musicPark.dispose();
    hoorn.dispose();
    fishMarket.dispose();
    chalk.dispose();
    trays.dispose();
    service.dispose();
    bagel.dispose();
    wardrobe.dispose();
    square.dispose();
    hof.dispose();
    factory.dispose();
    arts.dispose();
    butterflies.dispose();
    garden.dispose();
    winter.dispose();
    harbour.dispose();
    risingAir.dispose();
    flight.dispose();
    people.dispose();
    cancel.abort();
    if (document.pointerLockElement === look) document.exitPointerLock();
    en.streetFrame = null;
    en.scene.add(en.city.group);
    en.post.dof = oldDof;
    en.post.edgeK = oldEdges;
    U.uStreet.value = 0;
    U.uPavingDoor.value.set(0, 0, 0);
    U.uStreetReflOn.value = 0;
    U.uTrafficOn.value = previous.traffic;
    U.uPlain.value = previous.plain;
    U.uXray.value = previous.xray;
    U.uFocusDist.value = previous.focus;
    U.uWetLampCount.value = 0;
    U.uStreetLampCount.value = 0;
    U.uTorch.value.w = 0;
    U.uDipped.value = 0;
    sky.restore();
    contacts.dispose();
    follow?.dispose();
    spray.dispose();
    rain?.dispose();
    prints.dispose();
    canopy.dispose();
    runoff.dispose();
    platformDrips.dispose();
    turf.dispose();
    mirror.dispose();
    rear.dispose();
    actorShadows.dispose();
    bicycleShadows.dispose();
    shopfronts.dispose();
    centralStorefronts.dispose();
    leuvenStreetscape.dispose();
    cafes.dispose();
    terraces.dispose();

    transit?.dispose();
    living?.dispose();
    streetDetails.dispose();
    mechelsestraat.dispose();
    mechelsestraatShops.dispose();
    const bikeMaterials = new Set<THREE.Material>();
    propTemplates.forEach((group, kind) =>
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          if (kind === 'bike') bikeMaterials.add(o.material);
        }
      }),
    );
    bikeMaterials.forEach((material) => material.dispose());
    en.sDirty = true;
    en.resize();
    audio.dispose();
    root.remove();

    document.body.classList.remove('street-active');
  }
  return {
    dispose,
    get playerId() { return players.id; },
    get keptMapPin() { return !placed || (!!fromMap && fromMap === places.marker); },
    get lastOutdoor() { return outdoor; },
  };
}
