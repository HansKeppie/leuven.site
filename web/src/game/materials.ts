import {
  DataTexture,
  NearestFilter,
  RedFormat,
  UnsignedByteType,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  type WebGLRenderer,
  TextureLoader,
} from 'three';
import { U } from '../engine/env.ts';
import { gameAsset } from './assets.ts';

const maps = [
  ['setts', U.uSetts],
  ['setts-relief', U.uSettsRelief],
  ['pavers', U.uPavers],
  ['pavers-relief', U.uPaversRelief],
  ['brick', U.uBrick],
  ['brick-normal', U.uBrickNormal],
  ['plaster', U.uPlaster],
  ['roof', U.uRoofTile],
  ['asphalt', U.uAsphalt],
  ['asphalt-relief', U.uAsphaltRelief],
] as const;
const turfMaps = [
  ['turf', U.uTurf],
  ['turf-relief', U.uTurfRelief],
] as const;

let loading: Promise<void> | undefined;
let loadingTurf: Promise<void> | undefined;
let loadingHall: Promise<void> | undefined;
let loadingStone: Promise<[Texture, Texture]> | undefined;

const loader = new TextureLoader();
const uploads = new WeakMap<WebGLRenderer, Promise<void>>();

// Decode independently, but issue at most one new street image upload per display frame.
export function uploadStreetTexture(renderer: WebGLRenderer, texture: Texture, signal?: AbortSignal) {
  const prior = uploads.get(renderer) ?? Promise.resolve();
  const next = prior.then(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())))
    .then(() => { if (!signal?.aborted) renderer.initTexture(texture); });
  uploads.set(renderer, next.catch(() => {}));
  return next;
}

async function loadMap(renderer: WebGLRenderer, name: string, uniform: { value: Texture | null }) {
  if (uniform.value) return uniform.value;
  const texture = await loader.loadAsync(gameAsset('materials/' + name + '.webp'));
  texture.colorSpace = name.endsWith('-normal') || name.endsWith('-relief') ? NoColorSpace : SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  await uploadStreetTexture(renderer, texture);
  return uniform.value = texture;
}

/** Request the market-front bay only when the street camera reaches central Leuven. */
export function loadTownHallRelief(renderer: WebGLRenderer) {
  loadingHall ??= loadMap(renderer, 'town-hall-relief', U.uTownHallRelief).then(() => {
    U.uTownHallReady.value = 1;
  }).catch(() => { /* Keep the procedural façade if the local texture is unavailable. */ });
}

/** Storefronts and river walls use the same local limestone maps. */
export function loadStreetStone(renderer: WebGLRenderer) {
  loadingStone ??= Promise.all([
    loadMap(renderer, 'gobertange', U.uQuayStone),
    loadMap(renderer, 'gobertange-normal', U.uQuayNormal),
  ]).then(textures => {
    U.uQuayReady.value = 1;
    return textures;
  }).catch((error: unknown) => {
    loadingStone = undefined;
    throw error;
  });
  return loadingStone;
}

/** Game-only assets, shared by every tile and retained for subsequent visits. */
export function loadStreetMaterials(renderer: WebGLRenderer): Promise<void> {
  const load = ([name, uniform]: typeof maps[number] | typeof turfMaps[number]) => loadMap(renderer, name, uniform);
  loadingTurf ??= Promise.all(turfMaps.map(load))
    .then(() => {
      U.uTurfReady.value = 1;
    })
    .catch(() => {
      loadingTurf = undefined;
    });
  loading ??= Promise.all(maps.map(load))
    .then(() => {
      U.uStreetMaterials.value = 1;
    })
    .catch(() => {
      loading = undefined;
    });
  return loading;
}

/** Reuse the mapped footstep surfaces beneath triangulated road overlays. */
export function setStreetSurface(
  cells: Uint8Array,
  x: number,
  z: number,
  width: number,
  height: number,
  step: number,
) {
  if (U.uStreetSurface.value) return;
  const texture = new DataTexture(cells, width, height, RedFormat, UnsignedByteType);
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  U.uStreetSurface.value = texture;
  U.uStreetSurfaceBox.value.set(x, z, width * step, height * step);
}
