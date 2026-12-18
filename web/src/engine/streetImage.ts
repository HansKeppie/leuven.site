import { Texture, TextureLoader } from 'three';

const loader = new TextureLoader();

// WebGL ignores flipY and premultiplyAlpha on bitmaps. Apply both when
// decoding. The street and glTF use opposite vertical conventions.
export async function streetBitmap(blob: Blob, flipY: boolean) {
  const bitmap = await createImageBitmap(blob, {
    imageOrientation: flipY ? 'flipY' : 'from-image',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  const texture = new Texture(bitmap);
  texture.needsUpdate = true;
  return texture;
}

export async function streetImage(url: string) {
  if (typeof createImageBitmap === 'function') {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Street image unavailable ' + url);
    try {
      return await streetBitmap(await response.blob(), true);
    } catch {
      // Some image loaders lack the orientation or colour options.
    }
  }
  return loader.loadAsync(url);
}
