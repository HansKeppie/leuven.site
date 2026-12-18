import { afterEach, expect, it, vi } from 'vitest';
import { Texture } from 'three';
import { prepareActorMap } from '../../../web/src/game/pedestrian.ts';

const image = { width: 1024, height: 512 } as HTMLImageElement;
afterEach(() => {
  vi.unstubAllGlobals();
});

it('prepares the shared portrait map with straight alpha and unconverted colours', async () => {
  const bitmap = { width: 1024, height: 512 } as ImageBitmap;
  const convert = vi.fn().mockResolvedValue(bitmap);
  vi.stubGlobal('createImageBitmap', convert);
  const texture = new Texture(image);
  const copy = texture.clone();
  await prepareActorMap(texture);
  expect(convert).toHaveBeenCalledWith(image, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  expect(texture.image).toBe(bitmap);
  expect(copy.image).toBe(bitmap);
});

it('leaves small images alone and keeps the original atlas when bitmap decoding is unavailable or fails', async () => {
  const texture = new Texture(image);
  vi.stubGlobal('createImageBitmap', undefined);
  await prepareActorMap(texture);
  expect(texture.image).toBe(image);
  const convert = vi.fn().mockRejectedValue(new Error('unsupported conversion'));
  vi.stubGlobal('createImageBitmap', convert);
  await prepareActorMap(new Texture({ width: 128 } as HTMLImageElement));
  expect(convert).not.toHaveBeenCalled();
  await prepareActorMap(texture);
  expect(convert).toHaveBeenCalledTimes(1);
  expect(texture.image).toBe(image);
});
