import { ambulanceTransfer, transferContacts } from './spoedTransfer.ts';
import { visitorHead, visitorLight } from './spoedProbes.ts';
import { waitingRoom } from './spoedVisitors.ts';
import { slidingDoors, receptionLight, bayLight, spoedGlass } from './spoedLobby.ts';
import { spoed, spoedPlan, emergencyRoom } from '../../../shared/spoed.ts';
import { kater, jazzRoom, katerPlan } from '../../../shared/kater.ts';
import { via, travelCafe, viaPlan } from '../../../shared/via.ts';
import { stan, stanRoom, stanGlazing } from '../../../shared/stan.ts';
import { zarza, glassRoom, zarzaOpening } from '../../../shared/zarza.ts';
import { valck, musselRoom, valckOpening } from '../../../shared/valck.ts';
import { trente, trentePlan, latticeRoom } from '../../../shared/trente.ts';
import { taste, salon, tasteOpenings } from '../../../shared/taste.ts';
import { otomat, pizzaHall, otomatOpening } from '../../../shared/otomat.ts';
import { nosh, bagelBar, noshOpening } from '../../../shared/nosh.ts';
import { staal, steelCafe, steelPlan } from '../../../shared/staal.ts';
import { trattoria } from '../../../shared/guzzi.ts';
import { guzziLight } from './guzziLight.ts';
import { gardenBreeze, gardenLight } from './guzziGarden.ts';
import { mok, mokBar, mokPlan } from '../../../shared/mok.ts';
import { coffeeHouse, coffeePlan, coffeeWindows, madmum } from '../../../shared/madmum.ts';
import { mokLight } from './mokLight.ts';
import { espressoPour } from './espressoPour.ts';
import { steelLight } from './steelLight.ts';
import { noshLight } from './noshLight.ts';
import { canvasWind } from './canvasWind.ts';
import { trenteLight } from './trenteLight.ts';
import { tasteLight } from './tasteLight.ts';
import { stanLight } from './stanLight.ts';
import { viaLight } from './viaLight.ts';
import { katerLight } from './katerLight.ts';
import { zarzaLight } from './zarzaLight.ts';
import { valckLight } from './valckLight.ts';
import { otomatLight } from './otomatLight.ts';
import { coffeeLight } from './coffeeLight.ts';
import { besloten, comicPlan, comicShop } from '../../../shared/comics.ts';
import { comicLight } from './comicLight.ts';
import { raffat, raffatPlan, peacockRoom } from '../../../shared/raffat.ts';
import { raffatLight } from './raffatLight.ts';
import { musselLayer } from './musselLid.ts';
import { bagelLayer } from './bagelOrder.ts';
import { reservationLayer } from './reservation.ts';
import { baracca, baraccaPlan, pizzeria } from '../../../shared/baracca.ts';
import { counterLight, ovenFire, ovenFlames } from './counterLight.ts';
import * as T from 'three';
import { groeve, vleugelsHerent } from '../../../shared/fittedFronts.ts';
import { abdijmolen, allure, allureWall, alma, antonius, argenta, artBarber, auFlan, barboek, barFit, belBo, belleVue, biotoop, boule, brouwers, brusselsWest, celis, clubMet, clubMetSide, colpaert, coureur, craquele, crelanDD, davidts, deBlick, deBlickSide, deBrug, delendeker, delvaux, demoSpel, deRaaf, designDistrict, deVaart, dewit, docsBar, duigem, ecoWash, estilo, excelsior, fietsenBram, fietslab, flyBikes, fomar, footloose, fremozia, frietverslinder, frisador, frituur, frontPoint, gielis, giraffe, gloria, go4, go4Wall, goedhuys, grensstraat, groenveld, grotteke, guzzi, hairConcept, herbrand, hermans, ilDaino, joker, kastaar, kempeneers, kreatos, kwadraat, lagratcia, lekkerbekske, lembrechts, louis, lucien, maHua, mamaye, martens, moeys, motoutlet, multipharma, naturel, nectar, nieuwRoute, nieuwstraat, nobelberg, nouga, nuu, oliveera, openBakker, parkpoort, paswerkerij, pharmacare, postKruidvat, postSide, printingShop, pureHair, pypen, rawette, rawetteSide, rebost, reynaert, robberechts, rosetta, rudi, ruimtevaart, sar, seinhuis, smederij, sunWash, superClean, tajPassage, tenHalve, terEycken, tMore, tokio, torfs, vertier, vleugels, washoek, waypoint, weldadigheid, wiering, xocolata } from '../../../shared/fittedFronts.ts';
import { domus, domusPlan, taproom } from '../../../shared/domus.ts';
import { hangingGlass, taproomLight } from './taproomLight.ts';
import { werf, lukemieke } from '../../../shared/fittedFronts.ts';
import { lunchRoom, lunchPlan } from '../../../shared/lukemieke.ts';
import { cafeLanterns, lanternFinish } from './cafeLanterns.ts';
import { glassDoor, lunchLight, doorReflection } from './lunchRoom.ts';
import { bookshop } from '../../../shared/barboek.ts';
import { coffeeSurface } from './coffeeSurface.ts';
import { readingLight } from './readingLight.ts';
import { cafeRay, cafeSun } from './cafeSun.ts';
import { roomDisplay, type StreetView, type RevealShop } from './roomVisibility.ts';
import { cafePlan, deWerf } from '../../../shared/werf.ts';
import { CITY } from '../../../shared/city.ts';
import { acco, craenendonck, diestsevestSites, filosofia, galerieLouisPierre, kaminsky, layensSites, loempia, louisPierreSide, medina, meiers, standonckSites, tweebronnen } from '../../../shared/fittedFronts.ts';
import { U, shopUniforms } from '../engine/env.ts';
import { bandagisterie, brusselsesteenwegSites, fakbar, pharmanema } from '../../../shared/fittedFronts.ts';
import { historicSurface } from './begijnhof.ts';
import { bookshopLights } from './bookshopLights.ts';
import { restaurantWindow } from './restaurantWindow.ts';
import { windowRain } from './windowRain.ts';
import { marketWindows } from './marketWindows.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';

function finish(kind: string) {
  switch (kind) {
    case 'BrickSide':
    case 'Brick':
      return historicSurface('clay');
    case 'Arcade':
      // Dry arches on Mercatorpad lie below the Begijnhof waterline.
      return historicSurface('dryClay');
    case 'Diagonal':
      return historicSurface('clay', true);
    case 'DiagonalTile':
      return historicSurface('tile', true);
    case 'WestGlass':
    case 'Glass':
      return marketWindows();
    case 'Lime': {
      // A coat of lime softens the mortar joints and covers the variation
      // between individual fired bricks.
      const wall = historicSurface('clay');
      wall.customProgramCacheKey = () => 'Limewash';
      const brick = wall.onBeforeCompile;
      wall.onBeforeCompile = function (shader, renderer) {
        brick.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `diffuseColor.rgb = mix(vColor.rgb, diffuseColor.rgb, .23);
          #include <roughnessmap_fragment>`,
        );
      };
      return wall;
    }
    case 'Led':
      return new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
    case 'NextRoof':
    case 'Tile':
      return historicSurface('tile');
    case 'Drain':
    case 'Footway':
    case 'FineGravel':
    case 'Forecourt': {
      // Match the road overlay bias at shallow viewing angles so the
      // surface below the kerb stays behind the fitted paving.
      const paving = new T.MeshStandardMaterial({
        vertexColors: true, roughness: 0.84, side: T.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -6,
      });
      if (kind === 'Forecourt' || kind === 'FineGravel') {
        paving.customProgramCacheKey = () => kind;
        paving.onBeforeCompile = (shader) => {
          shader.uniforms.aggregate = U.uNoise;
          shader.fragmentShader = 'uniform sampler2D aggregate;\n' + shader.fragmentShader.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
             float gravel=texture2D(aggregate,vStreetWorld.xz*.119).r;
             ${kind === 'FineGravel' ? `gravel=.18*gravel
               +.44*texture2D(aggregate,vStreetWorld.xz*3.93).r
               +.38*texture2D(aggregate,vStreetWorld.zx*5.71).r;` : ''}
             float wear=texture2D(aggregate,vStreetWorld.xz*.008).r;
             diffuseColor.rgb*=.37+.88*gravel+.38*wear;`,
          );
        };
      }
      return paving;
    }
    case 'Perforated': {
      // Expanded metal over the upstairs windows. Blend towards the
      // mean open area before individual slots become subpixel.
      const sheet = new T.MeshStandardMaterial({
        vertexColors: true, roughness: 0.67, transparent: true, depthWrite: false, side: T.DoubleSide,
      });
      sheet.forceSinglePass = true;
      sheet.customProgramCacheKey = () => 'Perforated';
      sheet.onBeforeCompile = (shader) => {
        shader.vertexShader = 'varying vec2 vSheet;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vSheet = position.xy * vec2(29., 48.);`,
        );
        shader.fragmentShader = 'varying vec2 vSheet;\n' + shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float scale = length(fwidth(vSheet));
           vec2 cell = fract(vSheet + vec2(.5*mod(floor(vSheet.y),2.), 0.))-.5;
           float cut = 1.-smoothstep(.41,.59,abs(cell.x) + 1.53 * abs(cell.y));
           diffuseColor.a = mix(1.-cut, .67, smoothstep(.23,.71,scale));`,
        );
      };
      return sheet;
    }
    case 'FineStone':
    case 'Pebble': {
      // Fine grain at Doc's Bar and coarser aggregate on the striped showroom walls.
      const wall = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: T.DoubleSide });
      wall.customProgramCacheKey = () => kind;
      wall.onBeforeCompile = (shader) => {
        shader.uniforms.aggregate = U.uNoise;
        shader.fragmentShader = 'uniform sampler2D aggregate;\n' + shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           vec2 wallUV = vStreetWorld.xy + vec2(vStreetWorld.z, 0.);
           float grains = texture2D(aggregate, wallUV * 4.71).r;
           float tones = texture2D(aggregate, wallUV * 1.83).r;
           diffuseColor.rgb *= ${kind === 'FineStone' ? '.72 + .41 * grains + .15 * tones' : '.12 + 1.39 * grains + .37 * tones'};`,
        );
      };
      return wall;
    }
    case 'Topiary':
    case 'Privet': {
      // Reuse the city's leaf grain on the clipped sides of low hedges.
      const hedge = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide });
      hedge.customProgramCacheKey = () => kind;
      hedge.onBeforeCompile = (shader) => {
        shader.uniforms.leafNoise = U.uNoise;
        shader.fragmentShader = 'uniform sampler2D leafNoise;\n' + shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           vec2 leaves=vStreetWorld.xz+vStreetWorld.y*vec2(.6,-.83);
           float uneven=texture2D(leafNoise,leaves*.013).r;
           float grain=texture2D(leafNoise,leaves*.087).r;
           ${kind === 'Topiary' ? `grain=.2*grain
             +.42*texture2D(leafNoise,leaves*1.45).r
             +.38*texture2D(leafNoise,leaves.yx*2.17 + vec2(0.,vStreetWorld.y*3.8)).r;` : ''}
           diffuseColor.rgb*=.41+.51*uneven+.72*grain;`,
        );
      };
      return hedge;
    }
    case 'Stone':
      return historicSurface('stone');
    case 'Pane':
    case 'ShopGlass': {
      // Keep street reflections over the café tables and fryer counter.
      const pane = marketWindows();
      pane.transparent = true;
      pane.opacity = 0.35;
      pane.depthWrite = false;
      pane.forceSinglePass = true;
      return pane;
    }
    case 'Screen':
      return new T.MeshStandardMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.23,
        depthWrite: false,
        side: T.DoubleSide,
      });
    default:
      return new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: T.DoubleSide });
  }
}

// At 01:30 on Friday through Sunday the shop is still open from
// the previous evening. Only live time enters this half-hour.
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: CITY.tz });
function delvauxHours(model: T.Object3D) {
  const shutters = model.getObjectByName('Delvaux_Shutters')!;
  const lamps = model.getObjectByName('Delvaux_Led')!;
  let lastHour = -1, lastMinute = -1;
  return () => {
    const hour = U.uHour.value;
    const minute = Math.floor(Date.now() / 60000);
    if (lastHour === hour && lastMinute === minute) return;
    lastHour = hour;
    lastMinute = minute;
    const late = hour >= 1.5 && hour < 2 && ['Fri', 'Sat', 'Sun'].includes(weekday.format(minute * 60000));
    lamps.visible = hour >= 18 || hour < 1.5 || late;
    shutters.visible = !lamps.visible;
  };
}

// Follow the same approach, terrain resampling and eviction as a
// normal display. modelFile retains the geometry for the return walk.
export function fittedDisplay(
  file: string,
  openings: Set<RevealShop>,
  prepareBay?: (group: T.Object3D) => Promise<unknown>,
) {
  const shop = new T.Group();
  shop.name = file;
  const materials = new Map<string, T.Material>();
  let disposed = false;
  let tradingHours: (() => void) | undefined;
  const detached = file === bandagisterie.file ? bandagisterie :
    file === pharmanema.file ? pharmanema : brusselsesteenwegSites.find((site) => site.file === file);
  const west = brusselsWest.find((site) => site.file === file);
  const vest = diestsevestSites.find((site) => site.file === file);
  const frontage = vest ?? standonckSites.find((site) => site.file === file);
  // Wait for the replacement geometry before clipping a city tile.
  // The kiosk takes the entire shell. The two entrances only open
  // below their lintels. The brick rows only replace the old roof.
  let sunlight: T.Vector3 | undefined;
  const garden = file === guzzi.file ? gardenBreeze() : undefined;
  let cafeContact: T.Texture | undefined;
  const borrowed = file === besloten.file ? new T.Vector2() : undefined;
  const pour = file === madmum.file ? espressoPour() : undefined;
  let liquid: T.Mesh | undefined;
  const fire = file === baracca.file ? ovenFire() : undefined;
  let oven: T.Object3D | undefined;
  const rail = file === lukemieke.file ? new T.Vector2(-1, 0) : undefined;
  const chair = file === spoed.file ? { value: new T.Vector4(0, -100, 1, 0) } : undefined;
  const arrivals = chair ? transferContacts() : undefined;
  let transfer: ReturnType<typeof ambulanceTransfer> | undefined;
  let visitors: ReturnType<typeof waitingRoom> | undefined;
  const requested = chair ? new Set<string>() : undefined;
  const failed = chair ? new Set<string>() : undefined;
  function loadBay(name: string) {
    if (!requested || !chair || !arrivals || requested.has(name)) return;
    requested.add(name);
    void modelFile(name).then(async ({ scene }) => {
      if (disposed) return;
      const group = scene.clone();
      group.traverse(o => {
        if (o instanceof T.Mesh) o.material = material(visitorHead(o) ? 'VisitorFace' : o.name.split('_').at(-1)!);
      });
      receiveStreetSun(group);
      if (prepareBay) await prepareBay(group);
      if (disposed) return;
      if (name === 'SpoedVisitors') visitors = waitingRoom(group, chair.value);
      if (name === 'SpoedTransfer') transfer = ambulanceTransfer(group, arrivals);
      if (name === 'SpoedFleet') arrivals.fleetReady.value = 1;
      shop.add(group);
    }).catch((e) => {
      if (shop.parent) failed?.add(name);
      else requested.delete(name);
      if (!disposed) console.warn(name + ' unavailable', e);
    });
  }
  function approach(view: StreetView) {
    const person = view.visitor ?? view.eye;
    const distance = Math.hypot(person.x - spoed.x, person.z - spoed.z);
    if (distance < 55) loadBay('SpoedFleet');
    if (distance < 36) loadBay('SpoedVisitors');
    if (!view.reduced && emergencyRoom.nearby(person)) loadBay('SpoedTransfer');
    return transfer?.(view);
  }
  let slides: ReturnType<typeof slidingDoors> | undefined;
  let swing: ReturnType<typeof glassDoor> | undefined;
  let diningRoom: ReturnType<typeof roomDisplay> | undefined;
  function opening(view?: StreetView) {
    if (chair && !shop.parent) return;
    tradingHours?.();
    const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
    if (view) {
      diningRoom?.(view, shop.position.y);
      garden?.update(view, shop.position.y);
      if (slides && arrivals) {
        const slide = slides(view, approach(view));
        if (emergencyRoom.nearby(view.eye)) {
          view.bay = { slide, floor: shop.position.y + spoedPlan.floor,
            van: arrivals.transferVan.value, lamps: arrivals.transferLights.value };
        }
      }
    }
    if (file === lukemieke.file) {
      if (view) swing?.(view.visitor ?? view.eye, view.motionStep, view.others);
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      uRooms.value[i].set(lukemieke.x, lukemieke.z, Math.sin(lukemieke.yaw), Math.cos(lukemieke.yaw));
      uRoomSize.value[i].set(lunchPlan.halfWidth, shop.position.y - .38, shop.position.y + 3.64, lunchPlan.depth);
      return;
    }
    if (file === mok.file) {
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      uRooms.value[i].set(mok.x, mok.z, Math.sin(mok.yaw), Math.cos(mok.yaw));
      uRoomSize.value[i].set(mokPlan.halfWidth, shop.position.y - .38, shop.position.y + 3.09, mokPlan.depth);
      return;
    }
    if (file === staal.file) {
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      uRooms.value[i].set(staal.x, staal.z, Math.sin(staal.yaw), Math.cos(staal.yaw));
      uRoomSize.value[i].set(steelPlan.halfWidth, shop.position.y - .38, shop.position.y + 3.53, steelPlan.depth);
      return;
    }
    if (file === nosh.file) {
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      const { x, z, yaw, width, depth } = noshOpening;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(width, shop.position.y - .38, shop.position.y + 3.68, depth);
      return;
    }
    if (file === trente.file) {
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      const { x, z, yaw } = latticeRoom.point(trentePlan.centre, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(trentePlan.halfWidth, shop.position.y - .36, shop.position.y + 3.356, trentePlan.depth);
      return;
    }
    if (file === taste.file) {
      if (uRoomCount.value + tasteOpenings.length > uRooms.value.length) return;
      for (const { x, z, width, depth } of tasteOpenings) {
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(taste.yaw), Math.cos(taste.yaw));
        uRoomSize.value[i].set(width, shop.position.y - .36, shop.position.y + 3.428, depth);
      }
      return;
    }
    if (file === via.file) {
      // The old party wall between 227 and 229 runs through the
      // connecting passage. Leave both gables above the transoms.
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      uRooms.value[i].set(via.x, via.z, Math.sin(via.yaw), Math.cos(via.yaw));
      uRoomSize.value[i].set(viaPlan.halfWidth, shop.position.y - .38, shop.position.y + 3.58, viaPlan.depth);
      return;
    }
    if (file === spoed.file) {
      // The public lane is to the right of the central pier. The
      // level bay cuts into the hill as well as the existing wall.
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      const { x, z } = emergencyRoom.at(spoedPlan.centre, 0);
      uRooms.value[i].set(x, z, Math.sin(spoed.yaw), Math.cos(spoed.yaw));
      uRoomSize.value[i].set(spoedPlan.halfWidth, shop.position.y - .75, shop.position.y + 3.78, spoedPlan.depth);
      U.uSpoedFloor.value.copy(uRooms.value[i]);
      return;
    }
    if (file === kater.file) {
      // Open only the lower floor of the existing tile.
      // The balconies stand in front of the upper wall.
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      uRooms.value[i].set(kater.x, kater.z, Math.sin(kater.yaw), Math.cos(kater.yaw));
      uRoomSize.value[i].set(katerPlan.halfWidth, shop.position.y - .38, shop.position.y + 4.12, katerPlan.depth);
      return;
    }
    if (file === stan.file) {
      // Only remove the three street faces. The houses on both sides
      // run right up to the ends of the windows.
      if (uRoomCount.value + stanGlazing.length > uRooms.value.length) return;
      for (const { x, z, yaw, width, depth } of stanGlazing) {
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set(width + .025, shop.position.y - .38, shop.position.y + 3.56, depth);
      }
      return;
    }
    if (file === otomat.file || file === valck.file || file === zarza.file) {
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      const { x, z, yaw, width, depth } = file === zarza.file ? zarzaOpening : file === valck.file ? valckOpening : otomatOpening;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(width, shop.position.y - .38, shop.position.y + (file === zarza.file ? 5.18 : 3.66), depth);
      return;
    }
    if (file === madmum.file) {
      if (liquid && pour) {
        liquid.visible = pour.update(view?.espresso, view?.motionStep ?? 0, !!view?.reduced);
        if (!liquid.visible && view?.espresso?.stage === 'pour') view.wetting = liquid;
      }
      // Cut through the two glazed walls only. Stop the longer cut
      // short of the house next door on Tiensestraat.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const i = uRoomCount.value++;
      uRooms.value[i].set(madmum.x, madmum.z, Math.sin(madmum.yaw), Math.cos(madmum.yaw));
      uRoomSize.value[i].set(coffeePlan.halfWidth, shop.position.y - .38, shop.position.y + 3.67, coffeePlan.depth);
      const j = uRoomCount.value++;
      const length = coffeePlan.depth * Math.hypot(1, coffeePlan.splay);
      const mid = frontPoint(coffeeWindows, length / 2, 0);
      uRooms.value[j].set(mid.x, mid.z, Math.sin(coffeeWindows.yaw), Math.cos(coffeeWindows.yaw));
      uRoomSize.value[j].set(length / 2, shop.position.y - .56, shop.position.y + 3.07, 3.23);
      return;
    }
    if (borrowed) {
      const reading = view?.reading;
      const gap = reading?.held;
      borrowed.set(gap?.x ?? 0, gap?.z ?? (reading?.wanted ? 1 : 0));
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      uRooms.value[i].set(besloten.x, besloten.z, Math.sin(besloten.yaw), Math.cos(besloten.yaw));
      uRoomSize.value[i].set(comicPlan.halfWidth, shop.position.y - .38, shop.position.y + 3.01, comicPlan.depth);
      return;
    }
    if (file === raffat.file) {
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      const yaw = raffat.yaw - Math.atan(raffatPlan.skew);
      uRooms.value[i].set(raffat.x, raffat.z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(raffatPlan.halfWidth + .08, shop.position.y - .38, shop.position.y + 6.62, raffatPlan.depth + .51);
      return;
    }
    if (fire) {
      if (oven?.visible && view?.motionStep) fire.advance(view.motionStep);
      fire.bake(view?.pizza, view?.motionStep);
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      uRooms.value[i].set(baracca.x, baracca.z, Math.sin(baracca.yaw), Math.cos(baracca.yaw));
      uRoomSize.value[i].set(baraccaPlan.halfWidth, shop.position.y - .38, shop.position.y + 2.99, baraccaPlan.depth);
      return;
    }
    if (file === domus.file) {
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const i = uRoomCount.value++;
      uRooms.value[i].set(domus.x, domus.z, Math.sin(domus.yaw), Math.cos(domus.yaw));
      uRoomSize.value[i].set(domusPlan.halfWidth, shop.position.y - .38, shop.position.y + 3.04, domusPlan.depth);
      // Keep the windows over the street sign. Only the rear stairwell
      // and the gallery rise behind the upper storey.
      const j = uRoomCount.value++;
      const rear = frontPoint(domus, 0, -1.2);
      uRooms.value[j].set(rear.x, rear.z, Math.sin(domus.yaw), Math.cos(domus.yaw));
      uRoomSize.value[j].set(domusPlan.halfWidth, shop.position.y + 3, shop.position.y + 5.79, domusPlan.depth - 1.2);
      return;
    }
    if (file === werf.file) {
      cafeLanterns(shop.position.y, U.uLamps.value);
      if (sunlight) cafeRay(sunlight, U.uSunDir.value, U.uCloud.value, U.uShower.value);
      if (uRoomCount.value >= uRooms.value.length) return;
      const i = uRoomCount.value++;
      const centre = frontPoint(werf, cafePlan.centre, 0);
      uRooms.value[i].set(centre.x, centre.z, Math.sin(werf.yaw), Math.cos(werf.yaw));
      uRoomSize.value[i].set(cafePlan.halfWidth, shop.position.y - .38, shop.position.y + 3.24, cafePlan.depth);
      return;
    }
    if (file === crelanDD.file) {
      // Only open the garage floor after the new ramp has arrived.
      U.uWilseleDrive.value.set(0, 0, 0, 0);
      if (uRoomCount.value >= uRooms.value.length) return;
      const { x, z, yaw } = crelanDD;
      const centre = frontPoint(crelanDD, -4.4, 6.154);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(12.6, shop.position.y - 5, shop.position.y + 11.5, 23.102);
      U.uWilseleDrive.value.set(x, z, Math.sin(yaw), Math.cos(yaw));
      return;
    }
    if (file === grensstraat.file) {
      // Clip both old roof halves together. Reveal the sloping garage
      // only while its floor and both retaining walls are loaded.
      U.uGrensDrive.value.set(0, 0, 0, 0);
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const { x, z, yaw } = grensstraat;
      const s = Math.sin(yaw), c = Math.cos(yaw);
      for (const [a, b, depth] of [[-11.506, -3.69, 15.486], [-3.765, 3.804, 12.067]]) {
        const centre = frontPoint(grensstraat, (a + b) / 2, 0);
        const i = uRoomCount.value++;
        uRooms.value[i].set(centre.x, centre.z, s, c);
        uRoomSize.value[i].set((b - a) / 2, shop.position.y - 2.126, shop.position.y + 8.19, depth);
      }
      U.uGrensDrive.value.set(x, z, s, c);
      return;
    }
    if (uRoomCount.value >= uRooms.value.length) return;
    if (file === medina.file) {
      // One cut for the entire stone elevation. Include the shop on
      // the corner, then stop at the first return on Maria-Theresiastraat.
      const { left, right, yaw, depth } = medina;
      const { x, z } = frontPoint(medina, (left + right) / 2 - 0.048, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.075, shop.position.y - 0.84, shop.position.y + 22.78, depth);
      return;
    }
    if (file === meiers.file) {
      // Clear the two mismatched old eaves together. The wall of
      // De Libertad on the corner stays outside the cut.
      const { left, right, depth, yaw } = meiers;
      const { x, z } = frontPoint(meiers, (left + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.044, shop.position.y - 0.81, shop.position.y + 13.064, depth);
      return;
    }
    if (file === craenendonck.file) {
      // One slot for the whole run beside Vismarkt. Follow the party
      // walls back to the eaves and retain the roofs behind the shops.
      const { left, right, depth } = craenendonck;
      const { x, z } = frontPoint(craenendonck, (left + right) / 2, 0.116);
      const yaw = craenendonck.yaw - 0.049;
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.049, shop.position.y - 0.81, shop.position.y + 16.38, depth);
      return;
    }
    if (west) {
      // The ground floor and pitched roof load together. Stop the
      // cut at the first return behind each covered passage.
      const [left, right, d, back] = file === 'Maes' ? [-11.709, 4.751, 0, 9.487]
        : file === 'FikaLab' ? [-9.561, 7.816, 0, 10.026]
        : [-15.581, 6.598, 0.296, 6.142];
      const { x, z } = frontPoint(west, (left + right) / 2, d);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(west.yaw), Math.cos(west.yaw));
      uRoomSize.value[i].set((right - left) / 2, shop.position.y - 0.97, shop.position.y + 13.79, back + d);
      return;
    }
    if (file === nuu.file || file === frietverslinder.file) {
      // The three old tile roofs share a skewed party wall. Keep the
      // cut at the boundary, even if only one model has loaded.
      if (uRoomCount.value === uRooms.value.length) return;
      const [left, right, depth] = file === nuu.file ? [-7.453, 4.347, 15.18] : [4.298, 13.643, 9.491];
      const yaw = nuu.yaw + 0.2475;
      const { x, z } = frontPoint({ ...nuu, yaw }, (left + right) / 2, 1.09);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2, shop.position.y - 0.891, shop.position.y + 8.847, depth);
      return;
    }
    if (file === printingShop.file) {
      // Cut against the party wall on the west. The second mask
      // reaches forward across the brick block on the old terrace.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const yaw = printingShop.yaw - Math.atan2(3.94, 2.36);
      const west = frontPoint(printingShop, -10.26, -8.35);
      const a = frontPoint({ ...west, yaw }, 5.46, 0.11);
      const b = frontPoint(printingShop, 5.71, 4.51);
      const i = uRoomCount.value++;
      uRooms.value[i].set(a.x, a.z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(5.497, shop.position.y - 0.89, shop.position.y + 10.1, 6.46);
      const j = uRoomCount.value++;
      uRooms.value[j].set(b.x, b.z, Math.sin(printingShop.yaw), Math.cos(printingShop.yaw));
      uRoomSize.value[j].set(9.567, shop.position.y - 0.89, shop.position.y + 10.1, 10.79);
      return;
    }
    if (file === joker.file || file === pureHair.file) {
      // The Cera wall turns at the right edge of the second mask.
      // Keep the separately modelled corner at number 1 intact.
      const [left, right] = file === joker.file ? [-4.195, 4.159] : [4.064, 18.107];
      const { x, z } = frontPoint(joker, (left + right) / 2, 0.116);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(joker.yaw), Math.cos(joker.yaw));
      uRoomSize.value[i].set((right - left) / 2, shop.position.y - 0.98, shop.position.y + 19.185, 8.231);
      return;
    }
    if (file === terEycken.file || file === maHua.file) {
      // Two independent masks in the common survey frame. The west
      // end turns 3.27 m towards the opposite side of the lane.
      const [left, right, d] = file === terEycken.file ? [-11.716, 9.187, 0.076] : [9.074, 39.454, 3.292];
      const { x, z } = frontPoint(terEycken, (left + right) / 2, d);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(terEycken.yaw), Math.cos(terEycken.yaw));
      uRoomSize.value[i].set((right - left) / 2, shop.position.y - 0.959, shop.position.y + 19.816, d + 8.071);
      return;
    }
    if (file === demoSpel.file || file === auFlan.file) {
      // Stop behind the street-facing roofs. The buildings along
      // Tervuursestraat start immediately after the hipped roof at 11.
      const [left, right, back] = file === demoSpel.file ? [-3.254, 14.56, 8.135] : [14.49, 29.73, 10.722];
      const { x, z } = frontPoint(demoSpel, (left + right) / 2, 0);
      if (file === demoSpel.file) {
        if (uRoomCount.value + 2 > uRooms.value.length) return;
        // Only trim the set-back front at 1, behind its iron fence.
        const p = frontPoint(demoSpel, -8.737, -2.586);
        const j = uRoomCount.value++;
        uRooms.value[j].set(p.x, p.z, Math.sin(demoSpel.yaw), Math.cos(demoSpel.yaw));
        uRoomSize.value[j].set(5.562, shop.position.y - 0.874, shop.position.y + 14.218, 1.268);
      }
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(demoSpel.yaw), Math.cos(demoSpel.yaw));
      uRoomSize.value[i].set((right - left) / 2, shop.position.y - 1.187, shop.position.y + 17.684, back);
      return;
    }
    if (file === fremozia.file || file === barFit.file) {
      // The old roof crossed the upper ribbon halfway up the glazing.
      // Clip each part of the shared tile only when its mesh has loaded.
      const { left, right, yaw } = file === fremozia.file ? fremozia : barFit;
      const { x, z } = frontPoint(fremozia, (left + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.053, shop.position.y - 2.67, shop.position.y + 4.12, 30.073);
      return;
    }
    if (file === tokio.file || file === deRaaf.file) {
      // Follow the bend at 25. Each cut stops past the ridge of
      // its own front wing and leaves the rear extensions intact.
      const site = file === tokio.file ? tokio : deRaaf;
      const right = site === tokio ? 16.23 : 3.28;
      const { x, z } = frontPoint(site, (site.left + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(site.yaw), Math.cos(site.yaw));
      uRoomSize.value[i].set((right - site.left) / 2 + 0.021, shop.position.y - 0.801, shop.position.y + 16.1, 7.763);
      return;
    }
    if (file === frisador.file) {
      // Clip the two offset tile roofs without cutting through
      // the corner house uphill or across the road.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      for (const [left, right, d, back] of [[-4.537, 5.802, 0, 8.645], [6.9, 14.67, -8.196, 14.218]]) {
        const { x, z } = frontPoint(frisador, (left + right) / 2, d);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(frisador.yaw), Math.cos(frisador.yaw));
        uRoomSize.value[i].set((right - left) / 2, shop.position.y - 1.026, shop.position.y + 8.198, back + d);
      }
      return;
    }
    if (file === xocolata.file) {
      // One pitched row replaces both mismatched gables at 21–23
      // and the low garage neighbour. Stop behind its rear extension.
      const { x, z } = frontPoint(xocolata, 11.714, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(xocolata.yaw), Math.cos(xocolata.yaw));
      uRoomSize.value[i].set(15.883, shop.position.y - 0.987, shop.position.y + 9.84, 10.434);
      return;
    }
    if (file === docsBar.file) {
      // Remove all three old roof peaks. Keep the rear wing and
      // the next doorway downhill beyond the grey house at 244.
      const { x, z } = frontPoint(docsBar, -1.16, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(docsBar.yaw), Math.cos(docsBar.yaw));
      uRoomSize.value[i].set(10.937, shop.position.y - 1.011, shop.position.y + 10.321, 10.795);
      return;
    }
    if (file === brouwers.file) {
      // The old two-storey shop lay between two much taller blocks.
      // End at the first dressed garage bay and the party wall with 9.
      const { x, z } = frontPoint(brouwers, -0.809, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(brouwers.yaw), Math.cos(brouwers.yaw));
      uRoomSize.value[i].set(15.85, shop.position.y - 0.877, shop.position.y + 16.693, 11.642);
      return;
    }
    if (file === fakbar.file) {
      // Only replace the street wall and lip of the roof. Keep the
      // original ridge, rear extension and both party walls.
      const { left, right, yaw } = fakbar;
      const { x, z } = frontPoint(fakbar, (left + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2, shop.position.y - 0.837, shop.position.y + 16.442, 0.706);
      return;
    }
    if (detached) {
      // Cut the entire detached house, including its original roof.
      // Stay inside the gap to the adjacent buildings.
      const { left, right, yaw, depth } = detached;
      const { x, z } = frontPoint(detached, (left + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.33, shop.position.y - 2.16, shop.position.y + 8.91, depth + 0.31);
      return;
    }
    if (file === duigem.file) {
      // Both old blocks intersect the new pitched roofs. Stop short
      // of the separate outbuilding behind the western end of the farm.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const s = Math.sin(duigem.yaw), c = Math.cos(duigem.yaw);
      for (const [a, b, d, back] of [[-40.75, 5.42, 3.853, -17.125], [-16.646, 4.184, -18.184, -40.579]]) {
        const { x, z } = frontPoint(duigem, (a + b) / 2, d);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, s, c);
        uRoomSize.value[i].set((b - a) / 2, shop.position.y - 1.262, shop.position.y + 7.952, d - back);
      }
      return;
    }
    if (file === oliveera.file) {
      // The old four separate gables sit forward of the party walls.
      // End at the shared edge with 21, retaining the fifth roof.
      const { x, z } = frontPoint(oliveera, 3.613, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(oliveera.yaw), Math.cos(oliveera.yaw));
      uRoomSize.value[i].set(14.554, shop.position.y - 1.461, shop.position.y + 7.89, 14.607);
      return;
    }
    if (file === davidts.file) {
      // The old roof halves have their ridges facing the road. Cut
      // both together under the single hipped roof in the photographs.
      const { adjoining, right, yaw } = davidts;
      const { x, z } = frontPoint(davidts, (adjoining + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - adjoining) / 2 + 0.16, shop.position.y - 1.21, shop.position.y + 8.591, 14.15);
      return;
    }
    if (file === martens.file) {
      // The wings reach the back boundary on either side of a second
      // court. Their party walls are slightly off square to the street.
      if (uRoomCount.value + 3 > uRooms.value.length) return;
      const yaw = martens.yaw + 0.00431;
      for (const [left, right, back] of [[-13.693, -5.69, 30.49], [-5.7, 5.635, 17.535], [5.625, 13.714, 30.32]]) {
        const { x, z } = frontPoint(martens, (left + right) / 2, 0);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set((right - left) / 2, shop.position.y - 0.96, shop.position.y + 9.573, back);
      }
      return;
    }
    if (file === paswerkerij.file) {
      // Two facing rows, with the opening into Ketelmakerij between them.
      // Keep the roofs on the far side of the junction.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      for (const [left, right, d, back, angle] of [
        [-16.349, 7.649, 0, 12.592, 0],
        [-22.831, -4.345, 5.42, 12.624, Math.PI],
      ]) {
        const { x, z } = frontPoint(paswerkerij, (left + right) / 2, d);
        const yaw = paswerkerij.yaw + angle;
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set((right - left) / 2, shop.position.y - 0.82, shop.position.y + 9.325, back);
      }
      return;
    }
    if (file === kwadraat.file) {
      // The old roof spans both the courtyard and the shop windows.
      // Cut the adjoining house separately to keep the back of each roof.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const { yaw } = kwadraat;
      for (const [left, right, back, top] of [[-12.965, 5.29, 14.049, 3.732], [10.735, 19.938, 11.71, 8.129]]) {
        const { x, z } = frontPoint(kwadraat, (left + right) / 2, 0);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set((right - left) / 2, shop.position.y - 0.97, shop.position.y + top, back);
      }
      return;
    }
    if (file === belBo.file || file === torfs.file) {
      // Both shops are freestanding. Follow each complete footprint,
      // including the service side which formerly had a shoe display.
      const site = file === belBo.file ? belBo : torfs;
      const p = site === belBo ? frontPoint(site, -2.626, 0.425) : site;
      const i = uRoomCount.value++;
      uRooms.value[i].set(p.x, p.z, Math.sin(site.yaw), Math.cos(site.yaw));
      uRoomSize.value[i].set(site === belBo ? 24.483 : 21.668, shop.position.y - 5.418,
        shop.position.y + 8.623, site === belBo ? 25.758 : 29.597);
      return;
    }
    if (file === barboek.file || file === tMore.file) {
      // One cut per shop. Keep the rear roofs and the next houses
      // beyond the arch and the Vaartstraat galleries intact.
      const site = file === barboek.file ? barboek : tMore;
      const { left, right, yaw, depth } = site;
      const { x, z } = frontPoint(site, (left + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.035, shop.position.y - 0.713, shop.position.y + 14.19, depth);
      return;
    }
    if (file === loempia.file) {
      // Rake one cut across the two outer corners. Keep the rear roofs.
      const { x, z } = frontPoint(loempia, 0.421, 1.628);
      const yaw = loempia.yaw - 0.102;
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(6.822, shop.position.y - 0.813, shop.position.y + 13.642, loempia.depth);
      return;
    }
    if (file === guzzi.file) {
      // The party walls lean east of the perpendicular. Stop at the
      // back of the mansard and retain the long roof farther in.
      const { left, right, depth } = guzzi;
      const { x, z } = frontPoint(guzzi, (left + right) / 2, 0);
      const yaw = guzzi.yaw - 0.015;
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.044, shop.position.y - 0.713, shop.position.y + 12.22, depth);
      return;
    }
    if (file === rudi.file) {
      // The generated gable faces the street. Replace it as far as
      // the rear extension and fit the transverse ridge and dormer.
      const i = uRoomCount.value++;
      uRooms.value[i].set(rudi.x, rudi.z, Math.sin(rudi.yaw), Math.cos(rudi.yaw));
      uRoomSize.value[i].set(2.818, shop.position.y - 4.138, shop.position.y + 8.071, 14.463);
      return;
    }
    if (file === nouga.file) {
      // Align the opening with the shared rear wall. The old roof above
      // the garage projects 2.21 m into Jozef Pierrestraat.
      const a = Math.atan2(3.48, 14.81);
      const centre = frontPoint(nouga, -2.675 + 7.214 * Math.sin(a), -6.04 + 7.214 * Math.cos(a));
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(nouga.yaw + a), Math.cos(nouga.yaw + a));
      uRoomSize.value[i].set(7.694, shop.position.y - 4.388, shop.position.y + 8.107, 7.286);
      return;
    }
    if (file === lekkerbekske.file) {
      // The detached house is two tile meshes with overlapping roofs.
      // Keep the neighbouring property across the lane intact.
      const centre = frontPoint(lekkerbekske, -6.913, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(lekkerbekske.yaw), Math.cos(lekkerbekske.yaw));
      uRoomSize.value[i].set(11.174, shop.position.y - 4.28, shop.position.y + 8.016, 20.217);
      return;
    }
    if (file === footloose.file) {
      // The old roof spans the full depth of number 12. Leave the
      // taller flats on the north side and the next gable untouched.
      const centre = frontPoint(footloose, -0.326, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(footloose.yaw), Math.cos(footloose.yaw));
      uRoomSize.value[i].set(8.244, shop.position.y - 4.496, shop.position.y + 3.981, 27.873);
      return;
    }
    if (file === kreatos.file) {
      // The square front gable sits below the curved metal courses.
      // Keep the separate roof and party walls of the adjoining row.
      const centre = frontPoint(kreatos, 0.553, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(kreatos.yaw), Math.cos(kreatos.yaw));
      uRoomSize.value[i].set(7.419, shop.position.y - 4.36, shop.position.y + 7.894, 7.356);
      return;
    }
    if (file === waypoint.file) {
      // The simplified tile extends the adjacent wall across the west
      // window. Follow the party wall under the roof behind that wing.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      for (const [left, right, d, depth, angle] of [
        [-4.96, 20.281, 0, 14.781, 0],
        [-7.436, 10.462, -14.531, 17.059, 0.01754],
      ]) {
        const { x, z } = frontPoint(waypoint, (left + right) / 2, d);
        const yaw = waypoint.yaw + angle;
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set((right - left) / 2, shop.position.y - 4.12, shop.position.y + 11.38, depth);
      }
      return;
    }
    if (file === ilDaino.file) {
      // The old roof spans both the main room and the pizza hatch.
      const { x, z, yaw } = ilDaino;
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(6.327, shop.position.y - 4.472, shop.position.y + 5.117, 12.126);
      return;
    }
    if (file === argenta.file) {
      // The short pitched roofs flank a flat one over the drive. The
      // rear strip is narrower, clear of the houses beyond both gables.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      for (const [a, b, depth] of [[-10.351, 13.261, 15.363], [-4.523, 4.984, 33.631]]) {
        const { x, z } = frontPoint(argenta, (a + b) / 2, 0);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(argenta.yaw), Math.cos(argenta.yaw));
        uRoomSize.value[i].set((b - a) / 2, shop.position.y - 4.26, shop.position.y + 9.472, depth);
      }
      return;
    }
    if (file === go4.file) {
      // The glass corner and both rooms extend into the shared
      // warehouse. Keep the rear tile beyond the angled returns.
      const centre = frontPoint(go4Wall, 7.044, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(go4Wall.yaw), Math.cos(go4Wall.yaw));
      uRoomSize.value[i].set(20.653, shop.position.y - 2.01, shop.position.y + 5.707, 19.414);
      return;
    }
    if (file === deBrug.file) {
      // Remove the old straight wall and the bevel across the round corner.
      const centre = frontPoint(deBrug, -1.97, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(deBrug.yaw), Math.cos(deBrug.yaw));
      uRoomSize.value[i].set(18.16, shop.position.y - 0.98, shop.position.y + 4.18, 3.443);
      return;
    }
    if (file === nieuwstraat.file) {
      // Both tile levels reduce the split address to one hipped box.
      const centre = frontPoint(nieuwstraat, 4.137, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(nieuwstraat.yaw), Math.cos(nieuwstraat.yaw));
      uRoomSize.value[i].set(7.701, shop.position.y - 0.932, shop.position.y + 6.471, 16.665);
      return;
    }
    if (file === pypen.file) {
      // The three-storey box fills the whole farm in both tile levels.
      // No other building shares the outline of the old shed and store.
      const centre = frontPoint(pypen, 5.175, 8.21);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(pypen.yaw), Math.cos(pypen.yaw));
      uRoomSize.value[i].set(21.928, shop.position.y - 1.112, 30.954, 23.611);
      return;
    }
    if (file === gielis.file) {
      // Retain the long production hall behind the pitched roof. The
      // tall generated neighbour would otherwise hide the north gable.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const { yaw } = gielis;
      for (const [left, right, d, back] of [[-9.764, 4.526, 0, -9.679], [4.526, 19.35, -0.636, -21.973]]) {
        const { x, z } = frontPoint(gielis, (left + right) / 2, d);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set((right - left) / 2, shop.position.y - 1.15, shop.position.y + 7.182, d - back);
      }
      return;
    }
    if (file === robberechts.file) {
      // Follow the sloping western party wall through the full depth
      // of the old gable. The east side faces an open alley.
      const centre = frontPoint(robberechts, 1.497, 0.25);
      const angle = robberechts.yaw + Math.atan2(0.64, 16.21);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(angle), Math.cos(angle));
      uRoomSize.value[i].set(6.018, shop.position.y - 5.415, shop.position.y + 6.01, 17.568);
      return;
    }
    if (file === nobelberg.file) {
      // One generated block fills both shop entrances and the return
      // window. Follow the party wall on the office side with the first
      // cut. The second stops at the back wall beside the next building.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      for (const [u, d, turn, half, depth] of [
        [-6.637, 4.08, -0.0195, 6.947, 14.347],
        [5.458, 0.435, 0, 5.799, 13.914],
      ]) {
        const { x, z } = frontPoint(nobelberg, u, d);
        const yaw = nobelberg.yaw + turn;
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set(half, shop.position.y - 1.74, shop.position.y + 8.589, depth);
      }
      return;
    }
    if (file === tenHalve.file) {
      // The generated gable has a different pitch and is wider than
      // the farmhouse. Leave the extension just behind it untouched.
      const i = uRoomCount.value++;
      const { yaw } = tenHalve;
      const { x, z } = frontPoint(tenHalve, -0.771, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(5.278, shop.position.y - 0.543, shop.position.y + 6.121, 16.053);
      return;
    }
    if (file === louis.file) {
      // The window line on the street turns southwest at the red
      // flag. Keep the original roof over the replacement balconies.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const { yaw } = louis;
      const i = uRoomCount.value++;
      const front = frontPoint(louis, 0.735, 0);
      uRooms.value[i].set(front.x, front.z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(7.37, shop.position.y - 0.56, 44.06, 3.713);
      // The short return includes bicycle storage below a third
      // recessed balcony, next to the side delivery door.
      const j = uRoomCount.value++;
      const side = frontPoint(louis, 11.662, 5.164);
      const turn = yaw + 0.288;
      uRooms.value[j].set(side.x, side.z, Math.sin(turn), Math.cos(turn));
      uRoomSize.value[j].set(2.086, shop.position.y - 0.49, 43.38, 2.338);
      return;
    }
    if (file === motoutlet.file) {
      // The shop and the rental desk occupy a single low wing.
      // Preserve the taller warehouse immediately behind them.
      const { boels, right, yaw } = motoutlet;
      const centre = frontPoint(motoutlet, (boels + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(14.98, shop.position.y - 1.28, shop.position.y + 6.02, 10.02);
      // The separate Selekt apron ends 10 m behind the white fascia.
      // Its tiled warehouse projects above the display at street level.
      if (uRoomCount.value < uRooms.value.length) {
        const { selekt } = motoutlet;
        const front = frontPoint(selekt, -3.32, 0);
        const j = uRoomCount.value++;
        uRooms.value[j].set(front.x, front.z, Math.sin(selekt.yaw), Math.cos(selekt.yaw));
        uRoomSize.value[j].set(13.875, shop.position.y + 3.32, shop.position.y + 5.46, 9.979);
      }
      return;
    }
    if (file === kempeneers.file) {
      // The low tile cuts the upper floor at sill height. Keep
      // the original workshop beyond the front gable and garage.
      const { left, yaw } = kempeneers;
      const i = uRoomCount.value++;
      const { x, z } = frontPoint(kempeneers, (left + 10.11) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((10.11 - left) / 2 + 0.018, shop.position.y - 0.51, 73.084, 15.341);
      return;
    }
    if (file === hermans.file) {
      // The party wall turns at 8.46 m. The two cuts follow its
      // bearings to replace the pitched roof without crossing the row.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      for (const [u, d, bearing, half, depth] of [
        [2.117, 0, -0.034, 3.01, 9.636],
        [2.403, -8.46, -0.253, 2.686, 8.234],
      ]) {
        const { x, z } = frontPoint(hermans, u - half * Math.cos(bearing), d + half * Math.sin(bearing));
        const i = uRoomCount.value++;
        const yaw = hermans.yaw + bearing;
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set(half, shop.position.y - 0.44, 33.864, depth);
      }
      return;
    }
    if (frontage) {
      if (uRoomCount.value >= uRooms.value.length) return;
      const { left, right, yaw } = frontage;
      const p = frontPoint(frontage, (left + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(p.x, p.z, Math.sin(yaw), Math.cos(yaw));
      // The old walls bend out along the open sides of Diestsevest.
      if (vest)
        uRoomSize.value[i].set((right - left) / 2 + 0.64, shop.position.y - 0.894,
          shop.position.y + 15.627, vest.depth);
      else
        uRoomSize.value[i].set((right - left) / 2 + 0.025, shop.position.y - 0.894,
          shop.position.y + 14.115, 3.132);
      return;
    }
    if (file === galerieLouisPierre.file || file === tweebronnen.file) {
      const faces = file === tweebronnen.file ? [tweebronnen] : [galerieLouisPierre, louisPierreSide];
      if (uRoomCount.value + faces.length > uRooms.value.length) return;
      for (const face of faces) {
        const { right, yaw } = face;
        // The small return facing the garden projects 1.77 m past
        // the street facade. Keep the third wall behind the ivy clear.
        const left = face === galerieLouisPierre ? -10.96 : face.left;
        const depth = face === galerieLouisPierre ? 6.218 : face === tweebronnen ? 5.634 : 4.231;
        const i = uRoomCount.value++;
        const p = frontPoint(face, (left + right) / 2, 0);
        uRooms.value[i].set(p.x, p.z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set((right - left) / 2 + 0.027, shop.position.y - 1.073,
          shop.position.y + 17.412, depth);
      }
      return;
    }
    const layens = layensSites.find(({ walls }) => file === walls[0].file);
    if (layens) {
      if (uRoomCount.value + layens.walls.length > uRooms.value.length) return;
      // The ground floor and the returns share one shell. Reveal
      // all faces together, including the angled entrance on the avenue.
      for (const { x, z, yaw, half } of layens.walls) {
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set(half + 0.028, shop.position.y - 1.117, shop.position.y + 21.914, 1.925);
      }
      return;
    }
    if (file === fomar.file) {
      // The tile has a gable over each street door. Both ridges run
      // along Waversebaan in the fitted pair, clear of the parking area.
      const centre = frontPoint(fomar, 3.267, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(fomar.yaw), Math.cos(fomar.yaw));
      uRoomSize.value[i].set(7.788, shop.position.y - 1.32, shop.position.y + 9.12, 15.373);
      return;
    }
    if (file === deBlick.file || file === postKruidvat.file) {
      const west = file === deBlick.file;
      const site = west ? deBlick : postKruidvat;
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      // The road turns by less than a right angle at the paired portals.
      // Mask the wall behind each arch only after the whole mesh is ready.
      for (const [face, a, b, depth] of [
        [site, site.left, site.right, west ? 2.769 : 5.23],
        west ? [deBlickSide, -8.531, 0, 1.218] as const : [postSide, 0, postKruidvat.end, 4.518] as const,
      ] as const) {
        const { x, z } = frontPoint(face, (a + b) / 2, 0);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(face.yaw), Math.cos(face.yaw));
        uRoomSize.value[i].set((b - a) / 2 + 0.024, shop.position.y - 1.68, shop.position.y + 21.529, depth);
      }
      return;
    }
    if (file === dewit.file || file === grotteke.file) {
      // Replace the pitched end above the salon all the way round
      // the corner. Across the street only the front gables change.
      const salon = file === dewit.file;
      const site = salon ? dewit : grotteke;
      const left = salon ? -3.618 : grotteke.start;
      const { x, z } = frontPoint(site, (left + site.end) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(site.yaw), Math.cos(site.yaw));
      uRoomSize.value[i].set((site.end - left) / 2 + 0.018, shop.position.y - 1.139,
        shop.position.y + 9.91, salon ? 11.734 : 2.826);
      return;
    }
    if (file === excelsior.file || file === ecoWash.file) {
      // Remove the old straight wall behind the recessed doors and the
      // pitched roof crossing the set-back white floor above the laundry.
      const site = file === excelsior.file ? excelsior : ecoWash;
      if (site === ecoWash && uRoomCount.value + 2 > uRooms.value.length) return;
      const { left, yaw } = site;
      const end = site === excelsior ? excelsior.end : site.right;
      const { x, z } = frontPoint(site, (left + end) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((end - left) / 2 + 0.012, shop.position.y - 1.173,
        shop.position.y + 10.501, site === excelsior ? 2.384 : 41.119);
      if (site === ecoWash) {
        const centre = frontPoint(ecoWash, (ecoWash.start + ecoWash.end) / 2, 0.152);
        const j = uRoomCount.value++;
        uRooms.value[j].set(centre.x, centre.z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[j].set((ecoWash.end - ecoWash.start) / 2 + 0.012, shop.position.y - 1.173,
          shop.position.y + 10.501, 1.624);
      }
      return;
    }
    if (file === reynaert.file) {
      // A second roof runs through the angled wall by the cellar.
      // Cut both original walls together only after the café loads.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      for (const [a, b, c, d, offset] of [
        [reynaert.left, 0, reynaert.turn, 0.018, 0],
        [reynaert.turn, 0.018, 12.578, -6.789, 1.19],
      ]) {
        const centre = frontPoint(reynaert, (a + c) / 2, (b + d) / 2);
        const yaw = reynaert.yaw + Math.atan2(b - d, c - a);
        const { x, z } = frontPoint({ ...centre, yaw }, 0, offset);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set(Math.hypot(c - a, d - b) / 2 + 0.012, shop.position.y - 1.1,
          shop.position.y + 9.02, 0.853 + offset);
      }
      return;
    }
    if (file === clubMet.file) {
      // The second roof of the tile projects 2.645 m into the road.
      // Trim this overlap as well as both walls under the upper floors.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      for (const [site, start, end, extra] of [
        [clubMet, clubMet.left - 0.024, clubMet.right + 0.006, 2.58],
        [clubMetSide, clubMet.returnEnd, 0.027, 0],
      ] as const) {
        const { x, z } = frontPoint(site, (start + end) / 2, extra);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(site.yaw), Math.cos(site.yaw));
        uRoomSize.value[i].set((end - start) / 2, shop.position.y - 0.85, shop.position.y + 9.02, 0.812 + extra);
      }
      return;
    }
    if (file === gloria.file) {
      // One flat roof, tapering away from the street on both returns.
      const { rearLeft, right, yaw } = gloria;
      const { x, z } = frontPoint(gloria, (rearLeft + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - rearLeft) / 2 + 0.08, shop.position.y - 1.42, shop.position.y + 9.47, 16.388);
      return;
    }
    if (file === hairConcept.file) {
      // Both gables replace one low roof over a rectangular block.
      const { left, right, yaw, depth } = hairConcept;
      const { x, z } = frontPoint(hairConcept, (left + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.069, shop.position.y - 1.032, shop.position.y + 4.761, depth + 0.066);
      return;
    }
    if (file === naturel.file) {
      // The old roof spans the house and rear wing. Stop just
      // before the separate shed at d = -14.033 m.
      const { x, z } = frontPoint(naturel, 5.11, 0.712);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(naturel.yaw), Math.cos(naturel.yaw));
      uRoomSize.value[i].set(8.463, shop.position.y - 1.051, shop.position.y + 5.013, 14.694);
      return;
    }
    if (file === allure.file) {
      // The former gable projects through the low hipped roof. Stop
      // the mask at the party walls on both sides of the corner.
      const { width, depth, yaw } = allureWall;
      const { x, z } = frontPoint(allureWall, width / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(width / 2 + 0.013, shop.position.y - 0.98, shop.position.y + 8.937, depth + 0.012);
      return;
    }
    if (file === estilo.file) {
      // The old roof overhangs the Mezenlaan wall by 3.65 m (5.15 m
      // in the coarse tile). Keep the party wall on Naamsesteenweg.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const front = 5.15;
      for (const [a, b, depth] of [[-7.863, 3.97, 2.823], [3.937, 11.049, 5.927]]) {
        const { x, z } = frontPoint(estilo, (a + b) / 2, front);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(estilo.yaw), Math.cos(estilo.yaw));
        uRoomSize.value[i].set((b - a) / 2, shop.position.y - 1.235, shop.position.y + 8.86, front + depth);
      }
      return;
    }
    if (file === vertier.file) {
      // The old roof bridges the stable and the high gable. Follow
      // the bend with a separate cut to preserve the yard outbuilding.
      if (uRoomCount.value + 3 > uRooms.value.length) return;
      for (const [u, d, angle, half, depth] of [
        [-9.4115, -1.7505, vertier.north, 5.694, 5.872],
        [-2.167, 0, 0, 2.392, 6.054],
        [4.328, 0, 0, 4.612, 17.628],
      ]) {
        const centre = frontPoint(vertier, u, d), yaw = vertier.yaw + angle;
        const i = uRoomCount.value++;
        uRooms.value[i].set(centre.x, centre.z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set(half, shop.position.y - 1.29, shop.position.y + 8.5, depth);
      }
      return;
    }
    if (file === kastaar.file) {
      // The generic ridge runs over both the café and the low wing.
      // Stop short of the adjoining house behind the garage.
      const { yaw } = kastaar;
      const centre = frontPoint(kastaar, -1.215, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(4.895, shop.position.y - 1.48, shop.position.y + 7, 15.635);
      return;
    }
    if (file === moeys.file) {
      // The four bays, flat roof and striped side elevations replace
      // the complete gabled tile only once the showroom arrives.
      const { door, yaw } = moeys;
      const centre = frontPoint(moeys, door, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(10.382, shop.position.y - 1.42, shop.position.y + 7.97, 12.117);
      return;
    }
    if (file === pharmacare.file) {
      // The old roof fills the overhang, side entrance and high
      // windows. Wait for the stepped replacement before clearing it.
      const { left, right, yaw } = pharmacare;
      const centre = frontPoint(pharmacare, (left + right) / 2, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(6.854, shop.position.y - 1.33, shop.position.y + 7.36, 14.314);
      return;
    }
    if (file === nieuwRoute.file) {
      // The pin follows the two axis-aligned tile roofs. The fitted
      // street elevation crosses their join at a different angle.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      for (const [a, b, d, back] of [[-15.103, -3.684, 1.35, -18.564], [-3.764, 4.512, 0.08, -16.963]]) {
        const i = uRoomCount.value++;
        const { x, z } = frontPoint(nieuwRoute, (a + b) / 2, d);
        uRooms.value[i].set(x, z, Math.sin(nieuwRoute.yaw), Math.cos(nieuwRoute.yaw));
        uRoomSize.value[i].set((b - a) / 2, shop.position.y - 0.85, shop.position.y + 9.17, d - back);
      }
      return;
    }
    if (file === delvaux.file) {
      // Keep the building and both upper walls. The four shuttered
      // openings all look into the same ground-floor room.
      const { x, z } = frontPoint(delvaux, -1.49, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(delvaux.yaw), Math.cos(delvaux.yaw));
      uRoomSize.value[i].set(4.427, shop.position.y - 0.586, shop.position.y + 3.327, 6.288);
      return;
    }
    if (file === multipharma.file) {
      // One roof spans both halves. Clear the two tile gables only
      // after the full replacement and the shuttered half have loaded.
      const { wall } = multipharma;
      const centre = frontPoint(wall, -4.92, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(wall.yaw), Math.cos(wall.yaw));
      uRoomSize.value[i].set(10.137, shop.position.y - 0.52, shop.position.y + 10.77, 14.074);
      return;
    }
    if (file === belleVue.file) {
      // The tile splits one flat-roofed corner block into two pitched
      // roofs. Remove the square corners only once the chamfers load.
      const centre = frontPoint(belleVue, 3.269, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(belleVue.yaw), Math.cos(belleVue.yaw));
      uRoomSize.value[i].set(6.676, shop.position.y - 0.48, shop.position.y + 11.09, 9.216);
      return;
    }
    if (file === sar.file) {
      // Only remove the wall behind the shopfront. The separate
      // entrance on the right and both adjoining houses stay intact.
      const centre = frontPoint(sar, -0.49, 0);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, Math.sin(sar.yaw), Math.cos(sar.yaw));
      uRoomSize.value[i].set(1.714, shop.position.y - 0.18, shop.position.y + 2.398, 3.64);
      return;
    }
    if (file === sunWash.file) {
      // Cut through the east arch and along the laundry passage below
      // the flats. Clear the mapped gable only over the glass gallery.
      if (uRoomCount.value + 3 > uRooms.value.length) return;
      const { arch, yaw } = sunWash;
      for (const [offset, radius, face, back, height] of [
        [0, 4.87, 5.23, -0.29, 15.4],
        // The map includes a wall 1.4 m behind the shop glass.
        // Include the full depth of the machines on the north side.
        [4.3, 6.81, 0, -20.48, 3.58],
        [0, 25.59, -20.54, -32.19, 9.73],
      ]) {
        const i = uRoomCount.value++;
        const { x, z } = frontPoint(sunWash, arch + offset, face);
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set(radius, shop.position.y - 0.61, shop.position.y + height, face - back);
      }
      return;
    }
    if (file === herbrand.file) {
      // One flat block in the map spans both the hip and the low
      // south roof, with two steps back along the driveway.
      const i = uRoomCount.value++;
      const { x, z } = frontPoint(herbrand, 0.27, 0);
      uRooms.value[i].set(x, z, Math.sin(herbrand.yaw), Math.cos(herbrand.yaw));
      uRoomSize.value[i].set(10.27, shop.position.y - 0.4, shop.position.y + 5.73, 13);
      return;
    }
    if (file === groenveld.file) {
      // The meeting hall extends deeper than the café. Follow the
      // skew of each party wall, then trim the overhanging generated
      // ridge above the adjoining roof, clear of the street elevation.
      if (uRoomCount.value + 3 > uRooms.value.length) return;
      const floor = shop.position.y - 0.39;
      for (const [angle, left, right, back, front, bottom] of [
        [-Math.atan2(2.16, 19.63), -9.871, -2.274, -18.708, 0.733, floor],
        [-Math.atan2(0.79, 12.09), -4.69, 7.958, -13.869, 0.113, floor],
        [0, -7.491, 7.866, -18.293, -12.98, 48.108],
      ]) {
        const j = uRoomCount.value++, yaw = groenveld.yaw + angle;
        const { x, z } = frontPoint({ ...groenveld, yaw }, (left + right) / 2, front);
        uRooms.value[j].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[j].set((right - left) / 2, bottom, 50.63, front - back);
      }
      return;
    }
    if (file === abdijmolen.file) {
      // Two generated roofs meet over the mill and block the gate.
      // Stop short of the adjoining blocks at d=-13.40 and d=13.08.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const { yaw } = abdijmolen;
      for (const [u, d, radius, depth] of [[1.576, 0, 11.59, 10.44], [-13.25, 12.64, 4.51, 26.01]]) {
        const { x, z } = frontPoint(abdijmolen, u, d);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set(radius, shop.position.y - 0.82, shop.position.y + 8.04, depth);
      }
      return;
    }
    if (file === giraffe.file) {
      // The deep cut clears the kiosk ridge. Only the street canopy
      // extends farther right, against the neighbouring two-storey wall.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const { left, right, yaw, depth } = giraffe;
      for (const [end, height, distance] of [[4.201, 4.53, depth + 0.052], [right + 0.033, 3.4, 1.606]]) {
        const i = uRoomCount.value++;
        const { x, z } = frontPoint(giraffe, (left - 0.033 + end) / 2, 0);
        uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set((end - left + 0.033) / 2, shop.position.y - 0.37, shop.position.y + height, distance);
      }
      return;
    }
    if (file === rawette.file) {
      // Reveal both glazed walls together. Keep the corner pier and
      // the separate door and garage beyond the sixth side window.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      for (const [wall, u, radius] of [
        [rawette, rawette.door, 7.816],
        [rawetteSide, 6.774, 6.219],
      ] as const) {
        const { x, z } = frontPoint(wall, u, 0);
        const i = uRoomCount.value++;
        uRooms.value[i].set(x, z, Math.sin(wall.yaw), Math.cos(wall.yaw));
        uRoomSize.value[i].set(radius, shop.position.y - 0.182, shop.position.y + 3.121, 1.36);
      }
      return;
    }
    if (file === craquele.file) {
      // Only remove the city mesh behind the transparent panes. Do
      // both faces together so the corner still encloses the workshop.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const { x, z, yaw } = craquele.end;
      const i = uRoomCount.value++;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(2.87, shop.position.y - 0.2, shop.position.y + 2.45, 0.48);
      const side = frontPoint(craquele, -0.93, 0), j = uRoomCount.value++;
      uRooms.value[j].set(side.x, side.z, Math.sin(craquele.yaw), Math.cos(craquele.yaw));
      uRoomSize.value[j].set(4.14, shop.position.y - 0.2, shop.position.y + 2.88, 0.48);
      return;
    }
    if (file === fietslab.file) {
      // The apartment roof abuts a taller block behind it. The lower
      // workshop meets a different party wall at the bend in the road.
      // Align each cut separately so the adjoining roofs stay intact.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const rear = Math.atan2(12.5625, 20.3125), s = Math.sin(rear), c = Math.cos(rear);
      const i = uRoomCount.value++;
      uRooms.value[i].set(209.25 + 13.4 * c + 12.06 * s, -416.625 - 13.4 * s + 12.06 * c, s, c);
      uRoomSize.value[i].set(13.45, shop.position.y + 8.15, 33, 12.055);
      const party = Math.atan2(5.0625, 7.1875), j = uRoomCount.value++;
      uRooms.value[j].set(243.375 - 4.5 * Math.cos(party), -423.3125 + 4.5 * Math.sin(party),
        Math.sin(party), Math.cos(party));
      uRoomSize.value[j].set(4.504, shop.position.y + 5.19, 33, 12.89);
      return;
    }
    if (file === washoek.file) {
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      // Reveal the stacked machines behind the corner glass.
      const i = uRoomCount.value++;
      const { x, z } = frontPoint(washoek, washoek.doorU, washoek.doorD);
      uRooms.value[i].set(x, z, Math.sin(washoek.doorYaw), Math.cos(washoek.doorYaw));
      uRoomSize.value[i].set(1.184, shop.position.y - 0.079, shop.position.y + 2.934, 1.214);
      // The generated gable projects 3.16 m into the pavement. Trim
      // just its overhang, ending at the footprint of the garages.
      const j = uRoomCount.value++;
      const pavement = frontPoint(washoek, 2.58, 2.82);
      uRooms.value[j].set(pavement.x, pavement.z, Math.sin(washoek.yaw), Math.cos(washoek.yaw));
      uRoomSize.value[j].set(6.76, 26.19, 33.88, 2.779);
      return;
    }
    if (file === rosetta.file) {
      // The rectangular tile fills the splayed doorway and the pitched
      // roof shows through the tall windows. Stop at the rear party wall.
      if (uRoomCount.value + 2 > uRooms.value.length) return;
      const i = uRoomCount.value++;
      const { x, z } = frontPoint(rosetta, -0.565, 0);
      uRooms.value[i].set(x, z, Math.sin(rosetta.yaw), Math.cos(rosetta.yaw));
      uRoomSize.value[i].set(5.306, shop.position.y - 0.29, 43.38, 6.759);
      // The next short tile is set back and only needs the street
      // face trimmed behind the separate door and roller shutter.
      const j = uRoomCount.value++;
      const end = frontPoint(rosetta, 6.859, -1.12);
      const yaw = rosetta.yaw + 0.083;
      uRooms.value[j].set(end.x, end.z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[j].set(2.146, shop.position.y - 0.29, 39.38, 0.211);
      return;
    }
    const i = uRoomCount.value++;
    if (file === kaminsky.file) {
      // The base map extends the upper floors across the one-storey wing.
      const centre = frontPoint(kaminsky, 2.72, 0);
      uRooms.value[i].set(centre.x, centre.z, Math.sin(kaminsky.yaw), Math.cos(kaminsky.yaw));
      uRoomSize.value[i].set(1.95, shop.position.y + 4, shop.position.y + 9, 9.13);
      return;
    }
    if (file === flyBikes.file) {
      // The old roof cuts through the window heads. Stay within
      // the party walls of number 46, up to its original ridge.
      const { left, right, yaw } = flyBikes;
      const { x, z } = frontPoint(flyBikes, (left + right) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.026, shop.position.y - 0.46, 39.42, 8.641);
      return;
    }
    if (file === smederij.file) {
      // The city block spans the two buildings with one shallow
      // roof. Stop below the depth of the passage behind the pair.
      const { left, right, yaw } = smederij;
      const { x, z } = frontPoint(smederij, (left + right) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.126, shop.position.y - 0.69, 40.29, 19.36);
      return;
    }
    if (file === fietsenBram.file) {
      // The rectangular tile runs across the diagonal showroom
      // and the apron. Clear the complete pitched roof with it.
      const { x, z } = frontPoint(fietsenBram, 2.412, 0);
      const { yaw } = fietsenBram;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(7.014, shop.position.y - 0.462, 35.812, 17.447);
      return;
    }
    if (file === openBakker.file) {
      // The city tile joins the flats to the bakery with a single
      // sloping wall behind the display. Leave the roof intact.
      const { left, right, yaw } = openBakker;
      const { x, z } = frontPoint(openBakker, (left + right) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 - 0.036, shop.position.y - 0.39, shop.position.y + 5.08, 4.4);
      return;
    }
    if (file === vleugelsHerent.file) {
      // Replace the whole mapped block, from the pavement to the ridge.
      const { left, right, depth, yaw } = vleugelsHerent;
      const { x, z } = frontPoint(vleugelsHerent, (left + right) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.06, shop.position.y - 0.4, 38.2, depth + 0.06);
      return;
    }
    if (file === groeve.file) {
      // Clear the shop and the next block back to the yard, and the
      // low wing behind number 478, below the old ridges.
      const { left, right, depth, yaw } = groeve;
      const front = frontPoint(groeve, (left + right) / 2, 0);
      uRooms.value[i].set(front.x, front.z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.06, shop.position.y - 0.4, 40.5, depth + 0.06);
      if (uRoomCount.value < uRooms.value.length) {
        const j = uRoomCount.value++;
        const back = frontPoint(groeve, 3.08, -depth + 0.4);
        uRooms.value[j].set(back.x, back.z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[j].set(4.05, shop.position.y - 0.4, 40.5, 6.6);
      }
      return;
    }
    if (file === colpaert.file) {
      // The generated gable crosses the two windows. Follow the
      // party wall left of the garage and keep the rear roof in place.
      const yaw = colpaert.yaw - 0.054;
      const { x, z } = frontPoint({ ...colpaert, yaw }, 0.412, 0.342);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(7.053, shop.position.y - 0.38, 37.31, 9.327);
      return;
    }
    if (file === celis.file) {
      // A second generated gable bridges the bike court 4.48 m ahead
      // of the shop. Clear both roofs along the skewed west party wall.
      const yaw = celis.yaw + 0.02;
      const { x, z } = frontPoint({ ...celis, yaw }, 2.55, celis.wing + 0.09);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(8.296, shop.position.y - 0.78, 29.56, 12.61);
      return;
    }
    if (file === lembrechts.file) {
      // Show the curved counter and the second door inside the recess.
      // Keep the baked wall behind the brickwork on both upper floors.
      const { x, z, yaw } = lembrechts;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(2.648, shop.position.y - 0.282, shop.position.y + 3.34, 4.41);
      return;
    }
    if (file === vleugels.file) {
      // The generated short bevel would cut through the display cases.
      // Stop at the party wall by the taller block on Diestsevest.
      const { x, z } = frontPoint(vleugels, 0.413, 0);
      uRooms.value[i].set(x, z, Math.sin(vleugels.yaw), Math.cos(vleugels.yaw));
      uRoomSize.value[i].set(4.788, shop.position.y - 0.51, 36.57, 5.894);
      return;
    }
    if (file === delendeker.file) {
      // Clear only the three openings behind the stone piers.
      // Keep the roof, side returns and rear of the tile intact.
      const { x, z, yaw } = delendeker.wall;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(5.303, shop.position.y - 0.39, shop.position.y + 2.931, 2.48);
      return;
    }
    if (file === coureur.file) {
      // The baked pitched roof runs the full 37 m depth. Replace only
      // its street end and the house over the covered cycle entrance.
      const { left, right, yaw } = coureur;
      const { x, z } = frontPoint(coureur, (left + right) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.059, shop.position.y - 0.29, 36.14, 8.976);
      return;
    }
    if (file === superClean.file) {
      // Keep the original roof and the backing above the sign. Clear
      // the ground floor up to the rear machines and the second door.
      const { left, right, yaw } = superClean;
      const { x, z } = frontPoint(superClean, (left + right) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 - 0.086, shop.position.y - 0.18, shop.position.y + 3.575, 4.323);
      return;
    }
    if (file === nectar.file) {
      // The garage doors and two stair landings sit behind one continuous
      // lintel. Preserve the existing tile above and the returns on each end.
      const { left, east, yaw } = nectar;
      const { x, z } = frontPoint(nectar, (left + east) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((east - left) / 2 - 0.076, shop.position.y - 0.19, shop.position.y + 2.811, 1.009);
      return;
    }
    if (file === artBarber.file) {
      // Only open the shop and lobby below the first balcony. The
      // apartment wall above remains behind the new grey brickwork.
      const { left, right, yaw } = artBarber;
      const { x, z } = frontPoint(artBarber, (left + right) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 - 0.083, shop.position.y - 0.16, shop.position.y + 2.814, 2.51);
      return;
    }
    if (file === rebost.file) {
      // The old two-storey gable rises between the new casements.
      // Reach the old green door on the skewed return, ending just before
      // the recessed neighbour at d=-1.61 m.
      const { yaw } = rebost;
      const { x, z } = frontPoint(rebost, 0.032, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(2.689, shop.position.y - 0.31, shop.position.y + 7.35, 1.595);
      return;
    }
    if (file === boule.file) {
      // The old roof and the low garden wall share a slightly skewed
      // rear edge. Stop below the taller Vaartstraat eaves behind them.
      const yaw = boule.yaw - Math.atan2(0.25, 10.69);
      const { x, z } = frontPoint(boule, -1.58, -0.037);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(7.757, shop.position.y - 0.34, 30.75, 6.61);
      return;
    }
    if (file === mamaye.file) {
      // The old third storey cuts through the slate roof and the bell
      // gable. End the cut at the party wall beside Mechelsestraat 128.
      const { left, right, yaw } = mamaye;
      const { x, z } = frontPoint(mamaye, (left + right) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.04, shop.position.y - 0.27, shop.position.y + 11.59, 7.351);
      return;
    }
    if (file === parkpoort.file) {
      // Only clear the old ground floor between the apartment entrance
      // at 193 and the outer reveal of the glazed pharmacy door at 191.
      const { yaw } = parkpoort;
      const { x, z } = frontPoint(parkpoort, 4.427, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(3.43, shop.position.y - 0.29, shop.position.y + 3.28, 1.93);
      return;
    }
    if (file === weldadigheid.file) {
      // The shutter opens into a tiled vestibule, with the sliding
      // doors several metres behind the face of the city tile.
      const { yaw, door, depth } = weldadigheid;
      const { x, z } = frontPoint(weldadigheid, door, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(2.567, shop.position.y - 0.24, shop.position.y + 3.34, depth + 1.96);
      return;
    }
    if (file === designDistrict.file) {
      // The entrance and three Ravenstraat bays share a double-height room.
      // Keep the outside return and apartment walls behind the new cladding.
      const { left, right, yaw, depth } = designDistrict;
      const { x, z } = frontPoint(designDistrict, (left + right) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 + 0.035, shop.position.y - 0.24, shop.position.y + 5.19, depth - 0.06);
      return;
    }
    if (file === lucien.file) {
      // Reveal the bicycles through both glass walls without touching
      // the flats above the canopy or the rest of the 106 m block.
      const { x, z } = frontPoint(lucien, (lucien.left + lucien.right) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(lucien.yaw), Math.cos(lucien.yaw));
      uRoomSize.value[i].set((lucien.right - lucien.left) / 2 + 0.12, shop.position.y - 0.56,
        shop.position.y + 5.26, 18.06);
      return;
    }
    if (file === wiering.file) {
      // Only the steps behind the gate pass through the generated wall.
      const { x, z } = frontPoint(wiering, wiering.door, 0);
      uRooms.value[i].set(x, z, Math.sin(wiering.yaw), Math.cos(wiering.yaw));
      uRoomSize.value[i].set(0.741, shop.position.y - 0.23, shop.position.y + 3.76, 1.18);
      return;
    }
    if (file === seinhuis.file) {
      // The old roof spans both wings and bridges the entrance.
      // Keep the cut just inside the party wall on the west.
      const { x, z } = frontPoint(seinhuis, -2.53, 0);
      uRooms.value[i].set(x, z, Math.sin(seinhuis.yaw), Math.cos(seinhuis.yaw));
      uRoomSize.value[i].set(4.713, shop.position.y - 0.47, 42.12, 24.073);
      return;
    }
    if (file === tajPassage.file) {
      // Only remove the tile behind the opening, preserving the narrow
      // stone piers and the Wabi Sabi and Casa Mia walls on either side.
      const { x, z, yaw } = tajPassage;
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set(0.781, shop.position.y - 0.083, shop.position.y + 2.64, 4.77);
      return;
    }
    if (file === alma.file) {
      // Only the single-storey lobby projects from the faculty building.
      // Cut through its generated upper floors and cap at the recessed wall.
      uRooms.value[i].set(alma.x, alma.z, Math.sin(alma.yaw), Math.cos(alma.yaw));
      uRoomSize.value[i].set(4.93, shop.position.y - 0.41, 54.2, 4.24);
      return;
    }
    if (file === lagratcia.file) {
      // The angled salon glazing sits behind the brick arcade. Keep
      // the original pitched roof above the third balcony slab.
      const { left, right, yaw } = lagratcia;
      const { x, z } = frontPoint(lagratcia, (left + right) / 2, 0);
      uRooms.value[i].set(x, z, Math.sin(yaw), Math.cos(yaw));
      uRoomSize.value[i].set((right - left) / 2 - 0.05, shop.position.y - 0.26, shop.position.y + 13.09, 4.375);
      return;
    }
    if (file === antonius.file) {
      // The generated hip continues above the low entrance wing. Align
      // the cut with its sloping party line to spare the next house.
      const angle = Math.atan2(3, 10.6875), s = Math.sin(angle), c = Math.cos(angle);
      uRooms.value[i].set(-230.1875 - 6 * c, 509.125 + 6 * s, s, c);
      uRoomSize.value[i].set(6.004, shop.position.y + 3.81, 34.3, 11.96);
      return;
    }
    if (file === biotoop.file) {
      const { x, z } = frontPoint(biotoop, biotoop.passage, 0);
      uRooms.value[i].set(x, z, Math.sin(biotoop.yaw), Math.cos(biotoop.yaw));
      uRoomSize.value[i].set(3.98, shop.position.y - 0.13, shop.position.y + 3.68, 0.55);
      return;
    }
    if (file === goedhuys.file) {
      uRooms.value[i].set(goedhuys.x, goedhuys.z, Math.sin(goedhuys.yaw), Math.cos(goedhuys.yaw));
      uRoomSize.value[i].set(2.708, shop.position.y - 0.13, shop.position.y + 3.65, 1.071);
      return;
    }
    if (file === deVaart.file || file === ruimtevaart.file) {
      const site = file === deVaart.file ? deVaart : ruimtevaart;
      const { left, right, yaw } = site;
      const centre = frontPoint(site, (left + right) / 2, 0);
      uRooms.value[i].set(centre.x, centre.z, Math.sin(yaw), Math.cos(yaw));
      const [eaves, ridge, depth] = file === deVaart.file ? [11.84, 36.3, 5.12] : [7.23, 31.7, 2.32];
      uRoomSize.value[i].set((right - left) / 2 + 0.03, shop.position.y + eaves, ridge, depth);
      return;
    }
    uRooms.value[i].set(frituur.x, frituur.z, Math.sin(frituur.yaw), Math.cos(frituur.yaw));
    uRoomSize.value[i].set(frituur.right + 0.06, shop.position.y - 0.68, 45.1, frituur.depth + 0.09);
  }
  function material(kind: string) {
    const cached = materials.get(kind);
    if (cached) return cached;
    const surface = file === domus.file && kind === 'Goblets' ? hangingGlass() : finish(kind);
    if (rail) {
      if (kind === 'Room' && surface instanceof T.MeshStandardMaterial) lunchLight(surface, rail);
      if (kind === 'Pane') doorReflection(surface, rail);
      if (kind === 'Pane' || kind === 'ShopGlass') surface.opacity = .19;
    }
    if (garden && kind === 'Garden' && surface instanceof T.MeshStandardMaterial) gardenLight(surface, garden.wind);
    if (file === guzzi.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      guzziLight(surface);
    if (file === guzzi.file && kind === 'ShopGlass') surface.opacity = .14;
    if (file === mok.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      mokLight(surface);
    if (file === staal.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      steelLight(surface);
    if (file === nosh.file && kind === 'ShopGlass') surface.opacity = .125;
    if (file === nosh.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      noshLight(surface);
    if (surface instanceof T.MeshStandardMaterial) {
      if (file === otomat.file && (kind === 'Front' || kind === 'ShopGlass'))
        canvasWind(surface, 'Otomat', kind === 'ShopGlass');
      if (file === madmum.file && (kind === 'Awning' || kind === 'ShopGlass'))
        canvasWind(surface, 'Madmum', kind === 'ShopGlass');
    }
    if (file === trente.file && kind === 'ShopGlass') surface.opacity = .12;
    if (file === trente.file && kind === 'Led' && surface instanceof T.MeshBasicMaterial) surface.color.multiplyScalar(2.4);
    if (file === trente.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      trenteLight(surface);
    if (file === taste.file && kind === 'Led' && surface instanceof T.MeshBasicMaterial) surface.color.multiplyScalar(2.8);
    if (file === taste.file && kind === 'ShopGlass') surface.opacity = .14;
    if (file === taste.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      tasteLight(surface);
    if (file === stan.file && kind === 'ShopGlass') surface.opacity = .12;
    if (file === stan.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      stanLight(surface);
    if (file === via.file && kind === 'ShopGlass') surface.opacity = .124;
    if (file === via.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      viaLight(surface);
    if (file === spoed.file && kind === 'Led' && surface instanceof T.MeshBasicMaterial) surface.color.multiplyScalar(2.35);
    if (chair && arrivals && surface instanceof T.MeshStandardMaterial) {
      if (kind === 'Lobby') receptionLight(surface, chair, arrivals);
      if (kind === 'Fleet' || kind === 'Room' || kind === 'Entry') bayLight(surface, kind, U, chair, arrivals);
      if (kind === 'Screen') spoedGlass(surface);
      if (kind === 'Visitor' || kind === 'VisitorFace') visitorLight(surface, U, kind === 'VisitorFace');
    }
    if (file === kater.file && kind === 'ShopGlass') surface.opacity = .124;
    if (file === kater.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      katerLight(surface);
    if (file === zarza.file && kind === 'ShopGlass') surface.opacity = .14;
    if (file === zarza.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      zarzaLight(surface);
    if (file === valck.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      valckLight(surface);
    if (file === otomat.file && kind === 'ShopGlass') surface.opacity = .125;
    if (file === otomat.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      otomatLight(surface);
    if (file === madmum.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      coffeeLight(surface);
    if (pour && kind === 'Shot' && surface instanceof T.MeshStandardMaterial) pour.shade(surface);
    if (file === staal.file && kind === 'ShopGlass') surface.opacity = .12;
    if (file === madmum.file && kind === 'ShopGlass') surface.opacity = .13;
    if (borrowed && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      comicLight(surface, borrowed);
    if (file === raffat.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      raffatLight(surface);
    if (fire) {
      if (kind === 'Room' && surface instanceof T.MeshStandardMaterial) counterLight(surface, fire);
      if (kind === 'Led') ovenFlames(surface, fire);
    }
    if (file === domus.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      taproomLight(surface);
    if (file === barboek.file && kind === 'Room' && surface instanceof T.MeshStandardMaterial)
      readingLight(surface);
    if (file === werf.file && kind === 'ShopGlass') surface.opacity = .15;
    if (file === werf.file && kind === 'Room') {
      sunlight = new T.Vector3();
      const contact = new T.TextureLoader().load('/game/materials/werf-floor.png');
      cafeContact = contact;
      surface.addEventListener('dispose', () => contact.dispose());
      surface.customProgramCacheKey = () => 'Werf dining room';
      surface.onBeforeCompile = shader => {
        shader.uniforms.uCafeContact = { value: contact };
        shader.uniforms.uCafeRay = { value: sunlight };
        shader.uniforms.uCafeColour = U.uSunCol;
        shader.vertexShader = 'varying vec3 vCafe;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\n vCafe = position;');
        shader.fragmentShader = cafeSun + 'uniform sampler2D uCafeContact;\nvarying vec3 vCafe;\n' + shader.fragmentShader.replace(
          '#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          vec2 pos = vCafe.xz;
          vec2 lamps = vec2(mod(pos.x+.96,1.94)-.97, pos.y+4.64);
          float counter = 1. / (1. + 1.2 * dot(lamps,lamps)) * smoothstep(-1.85,-.83,pos.x);
          float window = smoothstep(-3.,0.,pos.y);
          vec3 cafeLight = vec3(.51,.338,.202) * (1. + counter) + vec3(.27,.295,.33) * window;
          float edge = min(min(pos.x+9.1,5.42-pos.x), min(-pos.y, pos.y+6.85));
          cafeLight *= .6 + .4 * smoothstep(.5, 2.5, edge);
          if (abs(vCafe.y - ${cafePlan.floor}) < .002) {
            // The first row of the baked mask faces the windows. The bar,
            // chair feet and table legs share one floor sample.
            vec2 uvFloor = vec2((pos.x - (${cafePlan.centre})) / ${2 * cafePlan.halfWidth} + .5,
                                1. + pos.y / ${cafePlan.depth});
            float contact = texture2D(uCafeContact, uvFloor).r;
            diffuseColor.rgb *= (1. - .94 * contact) * (.49 + .51 * smoothstep(.0,.48,edge));
          }
          cafeLight += uCafeColour * cafePatch(vCafe) * .68;
          totalEmissiveRadiance += diffuseColor.rgb * cafeLight;`);
      };
    }
    if (file === acco.file) bookshopLights(surface, kind);
    if (file === filosofia.file && kind === 'Glass') restaurantWindow(surface);
    if (file === kaminsky.file && kind === 'Glass') windowRain(surface);
    materials.set(kind, surface);
    return surface;
  }
  void modelFile(file)
    .then(async ({ scene }) => {
      if (disposed) return;
      const model = scene.clone();
      model.traverse((o) => {
        if (o instanceof T.Mesh) o.material = material(o.name.split('_').at(-1)!);
        if (file === nosh.file) {
          if (o.name.startsWith('Nosh_Bagel')) o.visible = false;
          if (o.name.endsWith('_Room') || o.name === 'Nosh_Led') o.layers.enable(bagelLayer);
        }
        if (file === valck.file) o.layers.enable(musselLayer);
        if (file === raffat.file) o.layers.enable(reservationLayer);
      });
      if (chair) slides = slidingDoors(model, view => visitors?.(view) ?? Infinity);
      if (rail) {
        swing = glassDoor(model, rail);
        diningRoom = roomDisplay(model, lunchRoom);
      }
      if (garden) {
        garden.bind(model);
        diningRoom = roomDisplay(model, trattoria);
      }
      if (file === trente.file) diningRoom = roomDisplay(model, latticeRoom);
      if (file === taste.file) diningRoom = roomDisplay(model, salon);
      if (file === stan.file) diningRoom = roomDisplay(model, stanRoom);
      if (file === via.file) diningRoom = roomDisplay(model, travelCafe);
      if (file === kater.file) diningRoom = roomDisplay(model, jazzRoom);
      if (file === zarza.file) diningRoom = roomDisplay(model, glassRoom);
      if (file === valck.file) diningRoom = roomDisplay(model, musselRoom);
      if (file === otomat.file) diningRoom = roomDisplay(model, pizzaHall);
      if (file === nosh.file) diningRoom = roomDisplay(model, bagelBar);
      if (file === staal.file) diningRoom = roomDisplay(model, steelCafe);
      if (file === mok.file) diningRoom = roomDisplay(model, mokBar);
      if (file === madmum.file) {
        diningRoom = roomDisplay(model, coffeeHouse);
        const shot = model.getObjectByName('Madmum_Shot');
        if (shot instanceof T.Mesh) {
          liquid = shot;
          shot.visible = false;
        }
      }
      if (file === besloten.file) diningRoom = roomDisplay(model, comicShop);
      if (file === raffat.file) diningRoom = roomDisplay(model, peacockRoom);
      if (fire) {
        oven = model.getObjectByName('Baracca_Led');
        diningRoom = roomDisplay(model, pizzeria);
      }
      if (file === domus.file) diningRoom = roomDisplay(model, taproom);
      if (file === werf.file) diningRoom = roomDisplay(model, deWerf, cafeContact);
      if (file === barboek.file) {
        diningRoom = roomDisplay(model, bookshop);
        const order = model.getObjectByName('Barboek_Order')!;
        order.visible = false;
        coffeeSurface(order);
      }
      if (file === delvaux.file) tradingHours = delvauxHours(model);
      receiveStreetSun(model);
      if (file === werf.file) {
        for (const kind of ['Brick', 'Canopy', 'Lanterns']) {
          const finish = materials.get(kind);
          if (finish instanceof T.MeshStandardMaterial) lanternFinish(finish, kind === 'Lanterns');
        }
      }
      const roofs = file === xocolata.file ? ['Roof', 'Solar']
        : west || file === guzzi.file || file === docsBar.file || file === frisador.file || file === nuu.file || file === frietverslinder.file || file === tokio.file || file === deRaaf.file || file === demoSpel.file || file === auFlan.file || file === terEycken.file || file === maHua.file || file === joker.file || file === pureHair.file || file === crelanDD.file || file === printingShop.file ? ['Roof']
        : file === duigem.file ? ['Tile', 'Roof']
        : file === loempia.file || file === meiers.file || file === craenendonck.file || file === fomar.file || file === oliveera.file || file === brouwers.file || file === lekkerbekske.file || file === nouga.file || file === rudi.file || file === robberechts.file ? ['Tile']
        : file === medina.file || file === paswerkerij.file || file === argenta.file || file === waypoint.file || file === kreatos.file || file === belBo.file || file === torfs.file || file === fremozia.file || file === barFit.file || file === barboek.file || file === tMore.file ? ['FlatRoof'] : [];
      for (const roofFinish of roofs) {
        // Old gables in the shadow atlas cross these replacement roofs.
        // Leave the walls, doors and paving in shadow.
        const roof = materials.get(roofFinish)!;
        const compile = roof.onBeforeCompile;
        roof.onBeforeCompile = function (shader, renderer) {
          compile.call(this, shader, renderer);
          shader.uniforms.uShadowOn = { value: 0 };
        };
      }
      if (prepareBay) await prepareBay(model);
      if (disposed) return;
      shop.add(model);
      if (detached || frontage || file === lukemieke.file || file === domus.file || file === raffat.file || file === mok.file || file === staal.file || file === trente.file || file === taste.file || file === spoed.file || file === kater.file || file === via.file || file === stan.file || file === zarza.file || file === valck.file || file === otomat.file || file === nosh.file || file === madmum.file || file === besloten.file || file === baracca.file || file === werf.file || file === kaminsky.file || file === loempia.file || file === fakbar.file || file === medina.file || file === craenendonck.file ||
          file === galerieLouisPierre.file || file === tweebronnen.file || file === meiers.file ||
          layensSites.some(({ walls }) => file === walls[0].file)) {
        openings.add(opening);
        return;
      }
      if (west || [guzzi.file, belBo.file, torfs.file, boule.file, abdijmolen.file, frituur.file, deVaart.file, goedhuys.file, ruimtevaart.file, biotoop.file, antonius.file, fietslab.file, alma.file, washoek.file, lagratcia.file, wiering.file, seinhuis.file, tajPassage.file, craquele.file, lucien.file, rawette.file, mamaye.file, designDistrict.file, rosetta.file, weldadigheid.file, parkpoort.file, coureur.file, vleugels.file, delendeker.file, giraffe.file, lembrechts.file, groenveld.file, rebost.file, celis.file, herbrand.file, colpaert.file, artBarber.file, sunWash.file, sar.file, openBakker.file, nectar.file, belleVue.file, multipharma.file, fietsenBram.file, superClean.file, smederij.file, pharmacare.file, delvaux.file, nieuwRoute.file, louis.file, motoutlet.file, flyBikes.file, tenHalve.file, moeys.file, hermans.file, nobelberg.file, fomar.file, kempeneers.file, gielis.file, kastaar.file, kwadraat.file, pypen.file, vertier.file, davidts.file, grensstraat.file, estilo.file, nieuwstraat.file, paswerkerij.file, allure.file, deBrug.file, martens.file, hairConcept.file, naturel.file, go4.file, oliveera.file, argenta.file, ilDaino.file, duigem.file, clubMet.file, gloria.file, brouwers.file, waypoint.file, docsBar.file, kreatos.file, reynaert.file, excelsior.file, ecoWash.file, footloose.file, lekkerbekske.file, dewit.file, grotteke.file, xocolata.file, nouga.file, frisador.file, deBlick.file, postKruidvat.file, rudi.file, nuu.file, frietverslinder.file, robberechts.file, tokio.file, deRaaf.file, fremozia.file, barFit.file, barboek.file, tMore.file, demoSpel.file, auFlan.file, terEycken.file, maHua.file, joker.file, pureHair.file, crelanDD.file, printingShop.file, groeve.file, vleugelsHerent.file].includes(file))
        openings.add(opening);
    })
    .catch((e) => {
      if (!disposed) console.warn(file + ' unavailable', e);
    });
  return {
    shop,
    stock: undefined,
    detachBay() {
      // Retry failed downloads on the next visit, never every frame.
      failed?.forEach(name => requested?.delete(name));
      failed?.clear();
      shop.removeFromParent();
      U.uSpoedFloor.value.set(0, 0, 0, 0);
    },
    dispose() {
      disposed = true;
      if (file === spoed.file) {
        U.uSpoedFloor.value.set(0, 0, 0, 0);
        shop.traverse(o => { if (o instanceof T.InstancedMesh) o.dispose(); });
      }
      if (file === crelanDD.file) U.uWilseleDrive.value.set(0, 0, 0, 0);
      if (file === grensstraat.file) U.uGrensDrive.value.set(0, 0, 0, 0);
      if (file === werf.file) cafeLanterns(-100, 0);
      // Only Madmum owns this mesh. Release its GPU buffers when the
      // shop leaves the street. The model cache retains the CPU arrays.
      liquid?.geometry.dispose();
      openings.delete(opening);
      shop.removeFromParent();
      for (const finish of materials.values()) finish.dispose();
    },
  };
}
