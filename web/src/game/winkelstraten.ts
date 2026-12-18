import { berlinCentre, berlinPassages, berlinUpper } from '../../../shared/brusselsBerlin.ts';
import { hertogenCentre, hertogenPassages, hertogenUpper } from '../../../shared/brusselsHertogen.ts';
import { leiCentre, leiPassages, leiUpper } from '../../../shared/brusselsLei.ts';
import junction from '../../../shared/diestJunction.json';
import { bondPassages, terminusCentre, boutiqueCentre, squareCentre, stationCentre, galleryCentre, arcadesCentre, bondCentre, crossingCentre, theatreCentre } from '../../../shared/bondWest.ts';
import { terminusUpper, boutiqueUpper, squareUpper, stationUpper, galleryUpper, arcadesUpper, bondUpper, crossingUpper, theatreUpper } from './bondWest.ts';
import { gateCentre, gateDisplays, vintageCentre, pianoDisplays, pianoCentre, blauwput, kinepolis, cinemaCentre, sparCentre, coffeeCentre, salonCentre, salonCorners, cornerCentre, cks, gableCentre, sportsCentre, terraceCentre, arcadeCentre, kamina, diestCentre, diestWidth, eastCentre, fashionCentre, junctionCentre } from '../../../shared/diestWest.ts';
import { upperReplaced } from './diestWest.ts';
import survey from '../../../shared/diestWest.json';
import { valduc } from '../../../shared/valduc.ts';
import { alaboneur } from '../../../shared/alaboneur.ts';
import * as T from 'three';
import { U, shopUniforms } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { gameAsset } from './assets.ts';

// Coordinates of the fitted street wall, metres along the face and the
// absolute height of its lowest eave. Local +Z points into the street.
export type StreetWall = [
  x: number,
  z: number,
  yaw: number,
  width: number,
  eave: number,
  style: string,
  ground: number,
];
// The generic wall fitter skips the low hip behind the Valduc corner.
export const valducWall: StreetWall = [
  valduc.x,
  valduc.z,
  valduc.yaw,
  valduc.width,
  valduc.base + valduc.eave,
  'Valduc',
  0,
];
// Damiaanplein falls outside the generated shopping rows. These are the
// full eave and span between the alley and the narrower house next door.
export const soigneurWall: StreetWall = [
  -205.125, 425.625, Math.atan2(4.25, -11.875), Math.hypot(11.875, 4.25), 32.125, 'Soigneur', 0,
];
export const alaboneurWall: StreetWall = [
  alaboneur.x, alaboneur.z, alaboneur.yaw, alaboneur.width, alaboneur.eave, 'Alaboneur', 0,
];
// This row steps down more than a metre and crosses a tile boundary.
// Its Blender mesh includes all the individual pavement and roof heights.
export const diestWall: StreetWall = [
  diestCentre.x, diestCentre.z, survey.yaw, diestWidth, Math.max(...survey.fronts.map((row) => Number(row[3]))), 'DiestWest', 0,
];
const junctionWall: StreetWall = [
  junctionCentre.x, junctionCentre.z, junction.yaw, 109.45, 43.1875, 'DiestJunction', 0,
];
const fashionWall: StreetWall = [
  fashionCentre.x, fashionCentre.z, junction.yaw, 109.03, 41.56, 'DiestFashion', 0,
];
const eastWall: StreetWall = [
  eastCentre.x, eastCentre.z, junction.yaw, 76.02, 41.31, 'DiestEast', 0,
];
const arcadeWall: StreetWall = [
  arcadeCentre.x, arcadeCentre.z, 0, 103.1, 41.9375, 'DiestArcade', 0,
];
const terraceWall: StreetWall = [
  terraceCentre.x, terraceCentre.z, 0, 58.2, 41.5625, 'DiestTerrace', 0,
];
const sportsWall: StreetWall = [
  sportsCentre.x, sportsCentre.z, 0, 107, 45.3125, 'DiestSports', 0,
];
const gableWall: StreetWall = [
  gableCentre.x, gableCentre.z, 0, 78, 40.902, 'DiestGables', 0,
];
const cornerWall: StreetWall = [
  cornerCentre.x, cornerCentre.z, 0, 94, 40.94, 'DiestCorner', 0,
];
const salonWall: StreetWall = [
  salonCentre.x, salonCentre.z, 0, 100, 41, 'DiestSalon', 0,
];
const coffeeWall: StreetWall = [
  coffeeCentre.x, coffeeCentre.z, 0, 76, 43, 'DiestCoffee', 0,
];
const sparWall: StreetWall = [
  sparCentre.x, sparCentre.z, 0, 83, 44, 'DiestSpar', 0,
];
const cinemaWall: StreetWall = [
  cinemaCentre.x, cinemaCentre.z, 0, 72, 44, 'DiestCinema', 0,
];
const pianoWall: StreetWall = [
  pianoCentre.x, pianoCentre.z, 0, 109, 44, 'DiestPiano', 0,
];
// Nina and MKT share one straight tile edge, as do the projecting faces
// on the opposite side. Reserve a single mask per row for these old walls.
const ninaWall = { ...pianoDisplays[6], x: 827.344, z: -239.594, width: 18.37 };
const southWall = { ...pianoDisplays[13], x: 875.688, z: -239.531, width: 16.51, yaw: -2.905 };
const vintageWall: StreetWall = [
  vintageCentre.x, vintageCentre.z, 0, 17, 40, 'DiestVintage', 0,
];
const adeccoWall = { ...gateDisplays[1], x: 913.563, z: -271.469, width: 10.688, yaw: 0.586 };
const gateWall: StreetWall = [
  gateCentre.x, gateCentre.z, 0, 60, 43, 'DiestGate', 0,
];
const bondWall: StreetWall = [
  bondCentre.x, bondCentre.z, 0, 81, 49, 'BondWest', 0,
];
const theatreWall: StreetWall = [
  theatreCentre.x, theatreCentre.z, 0, 144, 51, 'BondTheatre', 0,
];
const crossingWall: StreetWall = [
  crossingCentre.x, crossingCentre.z, 0, 149, 49, 'BondCrossing', 0,
];
const arcadesWall: StreetWall = [
  arcadesCentre.x, arcadesCentre.z, 0, 94, 51, 'BondArcades', 0,
];
const galleryWall: StreetWall = [
  galleryCentre.x, galleryCentre.z, 0, 122, 49, 'BondGallery', 0,
];
const stationWall: StreetWall = [
  stationCentre.x, stationCentre.z, 0, 112, 49, 'BondStation', 0,
];
const squareWall: StreetWall = [
  squareCentre.x, squareCentre.z, 0, 142, 49, 'BondSquare', 0,
];
const boutiqueWall: StreetWall = [
  boutiqueCentre.x, boutiqueCentre.z, 0, 118, 49, 'BondEast', 0,
];
const terminusWall: StreetWall = [
  terminusCentre.x, terminusCentre.z, 0, 105, 49, 'BondEnd', 0,
];
const berlinWall: StreetWall = [
  berlinCentre.x, berlinCentre.z, 0, 86, 39, 'BrusselsBerlin', 0,
];
const hertogenWall: StreetWall = [
  hertogenCentre.x, hertogenCentre.z, 0, 116, 40, 'BrusselsHertogen', 0,
];
const leiWall: StreetWall = [
  leiCentre.x, leiCentre.z, 0, 90, 36, 'BrusselsLei', 0,
];
const surveyed = new Set([berlinWall, hertogenWall, leiWall, diestWall, junctionWall, fashionWall, eastWall, arcadeWall, terraceWall, sportsWall, gableWall, cornerWall, salonWall, coffeeWall, sparWall, cinemaWall, pianoWall, vintageWall, gateWall, bondWall, theatreWall, crossingWall, arcadesWall, galleryWall, stationWall, squareWall, boutiqueWall, terminusWall]);

// The block tile comes to a sharp point. Clip only the projecting wedge
// behind the chamfered shop door, and only while its replacement is drawn.
function trimCorner(site: typeof kamina, offset: number, bottom: number, top = 42, depth = 0.15) {
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  if (uRoomCount.value >= uRooms.value.length) return;
  const { x, z, yaw, width } = site;
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const i = uRoomCount.value++;
  uRooms.value[i].set(x + s * offset, z + c * offset, s, c);
  uRoomSize.value[i].set(width / 2 + 0.24, bottom, top, offset + depth);
}
type Piece = (
  name: string,
  u: number,
  height: number,
  sx?: number,
  sy?: number,
  colour?: number,
  depth?: number,
) => void;
const reds = [0xa35439, 0x964633, 0xb35c43, 0x854336, 0xac5946, 0x8c4a36];
const creams = [0xe9e1d1, 0xeee7d7, 0xe3d3bd, 0xecdfd4, 0xd1c4b1];
const modern = [0x9b8270, 0x764d3f, 0xbdb7a9, 0x8e5a44, 0xc0ad95];

export function elevation(row: StreetWall, grade: number, put: Piece) {
  const [x, z, , w, eave, style, ground] = row;
  if (berlinUpper(x, z) || hertogenUpper(x, z) || leiUpper(x, z) || upperReplaced(x, z) || bondUpper(x, z) || theatreUpper(x, z) || crossingUpper(x, z) || arcadesUpper(x, z) || galleryUpper(x, z) || stationUpper(x, z) || squareUpper(x, z) || boutiqueUpper(x, z) || terminusUpper(x, z)) return;
  // FIKA LAB wraps round Riddersstraat and meets the set-back balcony at 200.
  if ((x === -706.21875 && z === -159.5) || (x === -701.03125 && z === -156.8125)
    || (x === -695.21875 && z === -156)) return;
  // Doc's Bar includes the grey house under the cables at number 244.
  if (x === -838.625 && z === -243.71875) return;
  // The fitted salon includes the full upper elevation on Lepelstraat.
  // Its bevel cuts through the old loft's corner lintel and window sill.
  if (x === 583.03125 && z === -113) return;
  // Pepas wraps both faces of the bevel above the Collegeberg door.
  if (x === -2.125 && z === 295.65625) return;
  // Lama's corner bay continues above the shutter on Parijsstraat.
  if (x === -162.0625 && z === 275.875) return;
  const height = eave - grade;
  if (height < 5.68) return;
  if (style.startsWith('Diest') || style === 'Vital24' || style === 'Steeg62') {
    // All six pieces share their origin with the absolute front eave.
    // The bakery room and DiestTerrace meet these walls below the sills.
    if (style !== 'Steeg62') {
      const cafe = style === 'Diest56';
      const base = 3.49;
      const tint = cafe ? 0xb69b72 : style === 'Diest58' ? 0xe6ddca : 0xf0ebdc;
      put(cafe ? 'Baksteen' : 'Pleisterwerk', 0, base, w + 0.011, height - base, tint);
    }
    put(style, 0, height);
    return;
  }
  if (style === 'Valduc') {
    put('Valduc', 0, valduc.base - grade);
    put('ValducSteen', 0, valduc.base - grade);
    put('ValducGlas', 0, valduc.base - grade);
    return;
  }
  if (style.startsWith('Inno')) {
    put(style, 0, 0, 1, (height + 0.06) / 13.2);
    put(style + 'Glas', 0, 0, 1, (height + 0.06) / 13.2);
    return;
  }
  const curve = style === 'curve';
  const seed = curve ? 2 : Math.abs(Math.round(x * 157 + z * 791));
  const top = height - 0.094;
  // Respect the full doorway clearance of mapped stores, including the
  // hand-built interiors that open directly onto these streets.
  const base = 3.494;
  const span = top - base;
  const plain = style === 'plain' || curve,
    loft = style === 'loft',
    chalk = style === 'chalk';
  const atrium = style === 'atrium';
  const pale = chalk || style === 'oriel' || (plain && seed % 5 === 1);
  const palette = pale ? creams : loft ? modern : reds;
  const tone = palette[seed % palette.length];
  const wide = loft || atrium;
  const bays = Math.max(1, Math.round(w / (wide ? 3.43 : 2.564)));
  const bay = w / bays;
  const levels = Math.max(1, Math.round(span / (wide ? 3.681 : 3.415)));
  const step = span / levels;
  const centre = Math.floor(bays / 2);
  put(pale ? 'Pleisterwerk' : 'Baksteen', 0, base, w + 0.034, span, tone);
  put('Kroonlijst', 0, top, w + 0.147);
  put('Dorpel', 0, base + 0.051, w + 0.042);
  if (!wide && !plain && !chalk) {
    for (const s of [-1, 1]) put('Hoeksteen', s * (w * 0.5 - 0.186), base, 0.93, span);
  } else if (!atrium && !curve) put('Afvoer', w * 0.5 - 0.119, base, 1, span);
  for (let storey = 0; storey < levels; storey++) {
    const y = base + step * storey;
    if (storey > 0 || !wide) put(plain || loft ? 'Dorpel' : 'Speklaag', 0, y + 0.031, w + 0.032);
    for (let i = 0; i < bays; i++) {
      const u = (i - (bays - 1) * 0.5) * bay;
      let part = plain
        ? 'Raam'
        : loft
          ? 'Lint'
          : chalk
            ? 'Pleister'
            : style === 'arch'
              ? 'Getoogd'
              : style === 'band'
                ? 'Kruiskozijn'
                : 'Boog';
      if (style === 'oriel' && i === centre && storey < 2) part = 'Erker';
      if (atrium && Math.abs(u) < w * 0.258) part = 'Galerij';
      if (atrium && part !== 'Galerij') part = 'Lint';
      put(part, u, y, bay / 2.5, step / 3.4);
      if (
        storey === 0 &&
        levels >= 2 &&
        !wide &&
        part !== 'Erker' &&
        ((i === centre && seed % 3 === 0) || (style === 'arc' && seed % 2 === 0 && i % 2 === 0))
      )
        put('Balkon', u, y, bay / 2.5, step / 3.4);
    }
    if (style === 'band' || style === 'crown') put('Speklaag', 0, y + step * 0.789, w, 0.618);
  }
  // The next glazed bay retains its upper floor.
  if (ground && !(x === -2.28125 && z === 291.65625)) {
    const count = Math.max(1, Math.round(w / 2.673));
    for (let i = 0; i < count; i++)
      put(!curve && i === seed % count ? 'Huisdeur' : 'Beneden', ((i + 0.5) / count - 0.5) * w, 0, w / count / 2.5);
  }
  if (style === 'crown' || (style === 'band' && seed % 4 === 0 && w > 4.5 && w < 10))
    put(style === 'crown' ? 'Klokgevel' : 'Trapgevel', 0, top + 0.068, Math.min(w * 0.181, 1.291), 1);
  else if ((style === 'arc' || style === 'oriel') && seed % 3 !== 1 && w > 4.3)
    for (let j = 0; j < bays; j += 2)
      put('Dakkapel', (j - (bays - 1) * 0.5) * bay, top + 0.029, Math.min(bay / 2.5, 1.08), 0.94, 0xffffff, -0.143);
}

// Use metres in the local wall plane for the mortar joints. A world-space
// sum of X and Z stretches bricks on the diagonals through the city centre.
function masonry(brick: boolean) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.861, vertexColors: true });
  mat.customProgramCacheKey = () => (brick ? 'retail-brick' : 'retail-stucco');
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 wallUv;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      wallUv=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
      #include <project_vertex>`,
      );
    shader.fragmentShader =
      `
      varying vec2 wallUv;
      float wallHash(vec2 xy){
        vec3 p=fract(vec3(xy.xyx)*vec3(.1031,.103,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 uv=wallUv;
      vec2 cell=uv*vec2(4.53,12.75);
      vec2 aa=fwidth(cell);
      float near=1.-smoothstep(.38,1.33,max(aa.x,aa.y));
      float age=wallHash(floor(uv*52.));
      diffuseColor.rgb*=.965+.18*near*(age-.5);
      ${
        brick
          ? `
        cell.x+=.5*mod(floor(cell.y),2.);
        vec2 mortar=smoothstep(vec2(.461,.431)-.47*aa,vec2(.471,.442)+.47*aa,abs(fract(cell)-.5));
        float joint=mix(.15,max(mortar.x,mortar.y),near);
        diffuseColor.rgb*=1.+near*(wallHash(floor(cell))-.5)*.49;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.4,.309),.48*joint);
      `
          : ''
      }
    `,
      );
  };
  return mat;
}

function displayGlass() {
  const mat = new T.MeshStandardMaterial({ transparent: true, side: T.FrontSide, depthWrite: false, roughness: 0.14 });
  mat.customProgramCacheKey = () => 'department-glass';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.streetNight = U.uLamps;
    shader.fragmentShader =
      'uniform float streetNight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 ray=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float sx=ray.x*2.7;
      float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
      float sky=smoothstep(.35,.38,ray.y+.093*abs(fract(sx)-.5)+.086*cos(floor(sx)*4.7));
      vec2 pane=abs(fract(vec2(sx*3.,ray.y*7.))-.5);
      float light=(1.-smoothstep(.15,.26,pane.x))*(1.-smoothstep(.2,.37,pane.y));
      outgoingLight=mix(mix(vec3(.13,.105,.092),vec3(.039,.066,.088),light),uSkyCol*.61,sky);
      outgoingLight=mix(outgoingLight,vec3(.073,.095,.146)+light*vec3(.323,.164,.063),streetNight);
      diffuseColor.a=.154+.483*edge+.09*light;
      #include <opaque_fragment>
    `,
      );
  };
  return mat;
}

function joinery() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.656, side: T.DoubleSide });
  mat.customProgramCacheKey = () => 'retail-upper-windows';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.streetNight = U.uLamps;
    shader.fragmentShader =
      'uniform float streetNight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(diffuseColor.b>diffuseColor.r*2.35 && diffuseColor.b>.08){
        vec3 bounce=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        float house=floor(bounce.x*23.+bounce.z*16.);
        float id=fract(sin(house*7.31)*319.);
        float sky=smoothstep(.15,.202,bounce.y-.167*id);
        vec2 cell=abs(fract(vec2(bounce.x*74.+bounce.z*47.,bounce.y*16.))-.5);
        float pane=(1.-smoothstep(.104,.24,cell.x))*(1.-smoothstep(.164,.327,cell.y));
        vec3 across=mix(vec3(.115,.101,.092)*(1.-.7*pane),uSkyCol*.61,sky);
        outgoingLight=mix(outgoingLight*.56,across*(1.-streetNight*.89),.37+.53*edge);
        float room=fract(sin(dot(floor(vStreetWorld/vec3(7.,4.7,7.)),vec3(13.71,23.1,10.75)))*453.);
        outgoingLight+=streetNight*smoothstep(.52,.61,room)*vec3(.826,.472,.202);
      }
      #include <opaque_fragment>
    `,
      );
  };
  return mat;
}

type Batch = {
  geometry: T.BufferGeometry;
  material: T.Material;
  mesh?: T.InstancedMesh;
  matrices: T.Matrix4[];
  colours: number[];
  size: number;
};

// The generator uses the full fitted span of the wall, including the piers
// at both ends. Fit the top to the baked roof as the paving grade resolves.
export function shopElevation([x, z]: StreetWall) {
  if (x === 215.96875 && z === 167.09375) return { file: 'Pureto', width: 5.89, eave: 16.9 };
  if (x === 342.96875 && z === 122.28125) return { file: 'ThinkChocolate', width: 7.45, eave: 8.92 };
  if (x === soigneurWall[0] && z === soigneurWall[1]) return { file: 'Soigneur', width: soigneurWall[3], eave: 8.23 };
  if (x === alaboneur.x && z === alaboneur.z) return { file: 'Alaboneur', width: alaboneur.width, eave: 12.54 };
}

export function winkelstraten(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  signal: AbortSignal,
  changed: () => void,
) {
  const root = new T.Group();
  root.name = 'Leuven winkelstraten';
  const brick = masonry(true),
    stucco = masonry(false),
    trim = joinery(),
    glass = displayGlass();
  const batches = new Map<string, Batch>();
  const fitted = new Map<string, string[]>();
  const inside = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const stamp = new T.Object3D();
  const tint = new T.Color();
  const casters: T.InstancedMesh[] = [];
  let walls: StreetWall[] = [];
  let lastX = Infinity,
    lastZ = Infinity,
    revision = -1;
  let loading = false,
    retry = 0;
  async function load() {
    loading = true;
    try {
      const [model, groups] = await Promise.all([
        modelFile('Winkelstraten'),
        fetch(gameAsset('winkelstraten.json'), { signal }).then(async (r) => {
          if (!r.ok) throw Error('Missing shop elevations');
          return (await r.json()) as Record<string, StreetWall[]>;
        }),
      ]);
      if (signal.aborted) return;
      for (const part of model.scene.children) {
        if (!(part instanceof T.Mesh)) continue;
        if (part.name === 'Muur') {
          batches.set('Baksteen', { geometry: part.geometry, material: brick, matrices: [], colours: [], size: 0 });
          batches.set('Pleisterwerk', {
            geometry: part.geometry,
            material: stucco,
            matrices: [],
            colours: [],
            size: 0,
          });
        } else
          batches.set(part.name, {
            geometry: part.geometry,
            material: part.name === 'ValducSteen' ? brick : part.name.endsWith('Glas') ? glass : trim,
            matrices: [],
            colours: [],
            size: 0,
          });
      }
      walls = Object.values(groups).flat();
      walls.push(valducWall, soigneurWall, alaboneurWall, ...surveyed);
      scene.add(root);
    } catch (error) {
      if (!signal.aborted) console.warn('Shopping streets unavailable', error);
      retry = performance.now() + 8000;
    } finally {
      loading = false;
    }
  }
  async function loadFront(file: string) {
    const names: string[] = [];
    fitted.set(file, names);
    try {
      const model = await modelFile(file);
      if (signal.aborted) return;
      for (const part of model.scene.children) {
        if (!(part instanceof T.Mesh)) continue;
        const material = part.name.endsWith('_Brick') ? brick
          : part.name.endsWith('_Glas') ? glass
          : /_(Counter|Letters)$/.test(part.name) ? inside : trim;
        names.push(part.name);
        batches.set(part.name, { geometry: part.geometry, material, matrices: [], colours: [], size: 0 });
      }
      lastX = Infinity;
    } catch (error) {
      if (!signal.aborted) console.warn('Could not load ' + file, error);
    }
  }
  function fit(wall: StreetWall) {
    const [x, z, a] = wall;
    const c = Math.cos(a),
      s = Math.sin(a);
    const y = wall === berlinWall ? berlinCentre.grade : wall === hertogenWall ? hertogenCentre.grade : wall === leiWall ? leiCentre.grade : floor(x + s, z + c);
    stamp.rotation.y = a;
    const put: Piece = (name, u, h, w = 1, v = 1, colour = 0xffffff, d = 0) => {
      const batch = batches.get(name)!;
      const i = batch.size++;
      stamp.position.set(x + u * c + s * d, y + h, z - u * s + c * d);
      stamp.scale.set(w, v, 1);
      stamp.updateMatrix();
      (batch.matrices[i] ??= new T.Matrix4()).copy(stamp.matrix);
      batch.colours[i] = colour;
    };
    if (surveyed.has(wall)) {
      const names = fitted.get(wall[5]);
      if (!names) void loadFront(wall[5]);
      else for (const name of names) put(name, 0, 0);
      return;
    }
    const front = shopElevation(wall);
    if (front) {
      const names = fitted.get(front.file);
      if (!names) void loadFront(front.file);
      if (names?.length) {
        for (const name of names) put(name, 0, 0, wall[3] / front.width, (wall[4] - y) / front.eave);
        return;
      }
    }
    // Keep the two tile rooflines visible until this model loads. A single
    // temporary wall would extend eight metres above the low wing.
    if (wall === alaboneurWall) return;
    elevation(wall, y, put);
  }
  function submit() {
    casters.length = 0;
    for (const [name, b] of batches) {
      if (!b.size) {
        if (b.mesh) b.mesh.visible = false;
        continue;
      }
      if (!b.mesh || b.size > b.mesh.instanceMatrix.count) {
        b.mesh?.removeFromParent();
        b.mesh?.dispose();
        b.mesh = new T.InstancedMesh(b.geometry, b.material, T.MathUtils.ceilPowerOfTwo(b.size));
        b.mesh.name = name;
        root.add(b.mesh);
        receiveStreetSun(b.mesh);
      }
      const mesh = b.mesh;
      mesh.visible = true;
      mesh.count = b.size;
      for (let i = 0; i < b.size; i++) {
        mesh.setMatrixAt(i, b.matrices[i]);
        if (b.material !== trim) mesh.setColorAt(i, tint.setHex(b.colours[i]));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      if (b.material !== glass && b.material !== inside) casters.push(mesh);
    }
    changed();
  }
  return {
    turnDisplays() {
      const counter = batches.get('DiestWest_Counter')?.mesh;
      const window = batches.get('DiestWest_Glas')?.mesh;
      if (counter?.visible && window?.visible) return [counter, window];
    },
    get fittingRoom() {
      return batches.get('Paskamer')?.geometry;
    },
    get casters() {
      return casters;
    },
    update(x: number, z: number, grade: number) {
      if (!root.parent) {
        if (!loading && performance.now() > retry && Math.abs(x) < 1450 && Math.abs(z) < 1400) void load();
        return;
      }
      if (revision !== grade || Math.hypot(x - lastX, z - lastZ) >= 8) {
        lastX = x;
        lastZ = z;
        revision = grade;
        for (const b of batches.values()) b.size = 0;
        // Keep neighbouring blocks ready for corners and overhead travel.
        for (const wall of walls) {
          const dx = x - wall[0],
            dz = z - wall[1];
          if (dx * dx + dz * dz > 116 * 116) continue;
          fit(wall);
        }
        submit();
      }
      if (batches.get('BrusselsBerlin_Frame')?.mesh?.visible) {
        for (const { opening, grade: pavement, depth, height } of berlinPassages)
          trimCorner(opening, 0.28, pavement - 0.48, pavement + height, depth + 0.14);
      }
      if (batches.get('BrusselsHertogen_Frame')?.mesh?.visible) {
        for (const { opening, grade: pavement, depth, height } of hertogenPassages)
          trimCorner(opening, 0.28, pavement - 0.48, pavement + height, depth + 0.14);
      }
      if (batches.get('BrusselsLei_Frame')?.mesh?.visible) {
        for (const { opening, grade: pavement, depth, height } of leiPassages)
          trimCorner(opening, 0.28, pavement - 0.48, pavement + height, depth + 0.14);
      }
      if (batches.get('BondEnd_Frame')?.mesh?.visible) {
        for (const { opening, grade: pavement, depth, height } of bondPassages)
          trimCorner(opening, 0.28, pavement - 0.48, pavement + height, depth + 0.14);
      }
      if (batches.get('DiestPiano_Frame')?.mesh?.visible) {
        // Clip the tile only in front of the fitted walls, except at the covered drive.
        trimCorner(pianoDisplays[2], 0.87, 24.7);
        trimCorner(ninaWall, 2.92, 24.7);
        trimCorner(pianoDisplays[5], 1.65, 24.7);
        trimCorner(pianoDisplays[12], 0.24, 24.4, 28.53, 4.31);
        trimCorner(southWall, 1.82, 24.5, 42, 0.36);
      }
      if (batches.get('DiestCinema_Frame')?.mesh?.visible) {
        // Only cut below the cinema's lowest stripe and the lane's brick lintel.
        trimCorner(kinepolis, 0.36, 24.7, 30.62, 3.86);
        trimCorner(blauwput, 0.28, 24.4, 28.77, 9.48);
      }
      if (batches.get('DiestGate_Frame')?.mesh?.visible) {
        // Remove the old wedge over the staffing office and the sharp
        // corner behind the diagonal coffee-bar doorway.
        trimCorner(adeccoWall, 1.41, 24.79, 41, 0.37);
        trimCorner(gateDisplays[5], 1.43, 24.91);
      }
      if (batches.get('DiestArcade_Frame')?.mesh?.visible) trimCorner(kamina, 0.95, 25);
      if (batches.get('DiestCorner_Frame')?.mesh?.visible) trimCorner(cks, 1.05, 24.7);
      if (batches.get('DiestSalon_Frame')?.mesh?.visible) {
        for (const { door } of salonCorners) trimCorner(door, 1, 24.8);
      }
    },
    dispose() {
      root.removeFromParent();
      for (const b of batches.values()) b.mesh?.dispose();
      brick.dispose();
      stucco.dispose();
      trim.dispose();
      glass.dispose();
      inside.dispose();
    },
  };
}
