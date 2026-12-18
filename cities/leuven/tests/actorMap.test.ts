import { afterEach, expect, it, vi } from 'vitest';
import { Texture, TextureLoader } from 'three';
import { streetBitmap, streetImage } from '../../../web/src/engine/streetImage.ts';

const atlas = new Blob(['actor']);
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('decodes the shared glTF portrait bytes in their original orientation with straight alpha', async () => {
  const bitmap = { width: 1024, height: 512 } as ImageBitmap;
  const convert = vi.fn().mockResolvedValue(bitmap);
  vi.stubGlobal('createImageBitmap', convert);
  const texture = await streetBitmap(atlas, false);
  expect(convert).toHaveBeenCalledWith(atlas, {
    imageOrientation: 'from-image',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  expect(texture.version).toBe(1);
  expect(texture.clone().image).toBe(bitmap);
});

it('flips a street WebP exactly once at decode before upload', async () => {
  const bitmap = { width: 640, height: 640 } as ImageBitmap;
  const convert = vi.fn().mockResolvedValue(bitmap);
  vi.stubGlobal('createImageBitmap', convert);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, blob: async () => atlas }));
  const texture = await streetImage('/tree.webp');
  expect(convert).toHaveBeenCalledWith(atlas, {
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  expect(texture.image).toBe(bitmap);
});

it('retains the regular texture loader if bitmap support is missing or conversion fails', async () => {
  const original = new Texture({ width: 128 } as HTMLImageElement);
  const fallback = vi.spyOn(TextureLoader.prototype, 'loadAsync').mockResolvedValue(original);
  vi.stubGlobal('createImageBitmap', undefined);
  const fetch = vi.fn().mockResolvedValue({ ok: true, blob: async () => atlas });
  vi.stubGlobal('fetch', fetch);
  expect(await streetImage('/tree.webp')).toBe(original);
  expect(fetch).not.toHaveBeenCalled();
  vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('unsupported conversion')));
  expect(await streetImage('/tree.webp')).toBe(original);
  expect(fallback).toHaveBeenCalledTimes(2);
});
