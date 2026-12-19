import { afterEach, expect, it, vi } from 'vitest';
import * as T from 'three';
import { faceDecode, portraitMaps, retiredPortraits } from '../../../web/src/game/portraitMaps.ts';
afterEach(() => vi.unstubAllGlobals());

async function figure(resize = true) {
  const close = vi.fn();
  const decode = vi.fn(async (_blob: Blob, options: ImageBitmapOptions) => {
    return options.resizeWidth && resize ? { width: 344, height: 368, close } : { width: 1376, height: 1472, close };
  });
  vi.stubGlobal('createImageBitmap', decode);
  const map = await faceDecode(new Blob()),
    normalMap = await faceDecode(new Blob());
  map.colorSpace = T.SRGBColorSpace;
  map.flipY = normalMap.flipY = false;
  const skin = new T.MeshStandardMaterial({ map, normalMap });
  skin.name = 'Runner 1 photographed skin';
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(68, 1, 0.1, 100),
    canvas = { isConnected: true };
  const actor = new T.Mesh(new T.BoxGeometry(), skin);
  scene.add(actor, actor.clone());
  const initTexture = vi.fn();
  const render = (z: number) => {
    actor.position.z = z;
    actor.updateMatrixWorld();
    skin.onBeforeRender(
      { domElement: canvas, initTexture } as unknown as T.WebGLRenderer,
      scene,
      camera,
      actor.geometry,
      actor,
      new T.Group(),
    );
  };
  return { skin, scene, map, normalMap, render, decode, close, canvas, initTexture };
}
const finish = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

it('shares two small portrait maps across a crowd and restores both original images together on approach', async () => {
  const { skin, scene, map, normalMap, render, decode, close } = await figure();
  portraitMaps(scene);
  expect(skin.map!.width).toBe(344);
  expect(skin.normalMap!.height).toBe(368);
  const free = vi.fn();
  map.addEventListener('dispose', free);
  render(-12);
  await finish();
  expect(decode).toHaveBeenCalledTimes(2);
  render(-2);
  render(-1);
  expect(skin.map).toBe(map);
  await finish();
  expect(skin.map!.width).toBe(1376);
  expect(skin.normalMap!.height).toBe(1472);
  expect(skin.map!.colorSpace).toBe(T.SRGBColorSpace);
  expect(skin.normalMap!.colorSpace).toBe(T.NoColorSpace);
  expect(skin.map!.flipY).toBe(false);
  expect(skin.map!.source).not.toBe(map.source);
  expect(retiredPortraits.has(normalMap)).toBe(true);
  expect(free).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(2);
  expect(map.image).toBeNull();
  render(-16);
  render(-1);
  expect(decode).toHaveBeenCalledTimes(4);
});
it('releases abandoned work and can use the same material on return', async () => {
  const { skin, scene, map, render, close, canvas } = await figure();
  portraitMaps(scene);
  render(-2);
  canvas.isConnected = false;
  await finish();
  expect(close).toHaveBeenCalledTimes(2);
  expect(skin.map).toBe(map);
  canvas.isConnected = true;
  render(-2);
  await finish();
  expect(skin.map!.width).toBe(1376);
});
it('keeps the working pair if one original fails to decode', async () => {
  const { skin, scene, map, normalMap, render, close, decode } = await figure();
  portraitMaps(scene);
  decode.mockRejectedValueOnce(Error('unavailable'));
  render(-2);
  await finish();
  expect(skin.map).toBe(map);
  expect(skin.normalMap).toBe(normalMap);
  expect(close).toHaveBeenCalledTimes(1);
});
it('keeps the originals on browsers ignoring resize options', async () => {
  const { skin, scene, map, render, decode } = await figure(false);
  portraitMaps(scene);
  render(-2);
  await finish();
  expect(skin.map).toBe(map);
  expect(skin.map!.width).toBe(1376);
  expect(decode).toHaveBeenCalledTimes(2);
});

it('stages the two close textures separately and swaps them together', async () => {
  const idle: (() => void)[] = [];
  vi.stubGlobal('requestIdleCallback', (callback: () => void) => idle.push(callback));
  const { skin, scene, render, map, normalMap, initTexture } = await figure();
  portraitMaps(scene);
  render(-2);
  await finish();
  expect(idle).toHaveLength(1);
  idle.shift()!();
  await finish();
  expect(initTexture).toHaveBeenCalledOnce();
  expect(skin.map).toBe(map);
  expect(skin.normalMap).toBe(normalMap);
  idle.shift()!();
  await finish();
  expect(initTexture.mock.calls.map(([texture]) => texture)).toEqual([skin.map, skin.normalMap]);
  expect(skin.map!.width).toBe(1376);
});

it('retires both originals when the renderer leaves between idle uploads', async () => {
  const idle: (() => void)[] = [];
  vi.stubGlobal('requestIdleCallback', (callback: () => void) => idle.push(callback));
  const { skin, scene, render, map, canvas, close, initTexture } = await figure();
  portraitMaps(scene);
  render(-2);
  await finish();
  idle.shift()!();
  await finish();
  canvas.isConnected = false;
  idle.shift()!();
  await finish();
  expect(initTexture).toHaveBeenCalledOnce();
  expect(skin.map).toBe(map);
  expect(close).toHaveBeenCalledTimes(2);
});

it('keeps the working textures if an idle upload fails', async () => {
  vi.stubGlobal('requestIdleCallback', (callback: () => void) => callback());
  const { skin, scene, render, map, normalMap, close, initTexture } = await figure();
  initTexture.mockImplementationOnce(() => { throw Error('upload failed'); });
  portraitMaps(scene);
  render(-2);
  await finish();
  expect(close).toHaveBeenCalledTimes(2);
  expect(skin.map).toBe(map);
  expect(skin.normalMap).toBe(normalMap);
});
