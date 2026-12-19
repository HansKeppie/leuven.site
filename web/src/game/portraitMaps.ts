import * as T from 'three';

// A turn can queue a texture in an idle callback just before a close
// view replaces it. A retired bitmap must never reach WebGL again.
export const retiredPortraits = new WeakSet<T.Texture>();

const originals = new WeakMap<object, Blob>();
const options = { imageOrientation: 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' } as const;

export async function faceDecode(bytes: Blob) {
  // The portrait sheets in Survivor are 1376 × 1472. Decode a quarter
  // of each dimension for the crowd. Keep only the JPEG for close views.
  const image = await createImageBitmap(bytes, { ...options, resizeWidth: 344, resizeQuality: 'medium' });
  if (image.width === 344 && image.height === 368) originals.set(image, bytes);
  const texture = new T.Texture(image);
  texture.needsUpdate = true;
  return texture;
}

async function restore(small: T.Texture, blob: Blob) {
  try {
    const bitmap = await createImageBitmap(blob, options);
    const full = small.clone();
    full.source = new T.TextureSource(bitmap);
    full.needsUpdate = true;
    return full;
  } catch {
    return undefined;
  }
}

function release(small?: T.Texture) {
  if (!small) return;
  retiredPortraits.add(small);
  small.dispose();
  (small.image as ImageBitmap).close();
  small.image = null;
}

// Upload the pair in separate idle slices, keeping the small pair visible
// until both originals are resident. Bound the wait on busy displays.
async function stagePortrait(renderer: T.WebGLRenderer, texture: T.Texture) {
  if (typeof requestIdleCallback !== 'function') return;
  await new Promise<void>(resolve => requestIdleCallback(() => resolve(), { timeout: 100 }));
  if (renderer.domElement.isConnected) renderer.initTexture(texture);
}

// Cloned actors share the same four materials. Upgrade a pair once
// for the entire crowd when any of its wearers comes close.
function prepare(skin: T.MeshStandardMaterial) {
  const { map: colour, normalMap: normal } = skin;
  if (!colour?.image || !normal?.image) return;
  const albedo = originals.get(colour.image),
    relief = originals.get(normal.image);
  if (!albedo || !relief) return;
  const old = skin.onBeforeRender;
  const near: typeof old = function (renderer, scene, camera, geometry, object, group) {
    old.call(skin, renderer, scene, camera, geometry, object, group);
    if (!(camera instanceof T.PerspectiveCamera)) return;
    const c = camera.matrixWorld.elements,
      p = object.matrixWorld.elements;
    const dx = c[12] - p[12],
      dy = c[13] - p[13],
      dz = c[14] - p[14];
    // At the normal walking field of view, start the transfer about five
    // metres away. A longer lens needs the full image sooner.
    const reach = 3.15 * camera.projectionMatrix.elements[5];
    if (dx * dx + dy * dy + dz * dz > reach * reach) return;
    skin.onBeforeRender = old;
    void Promise.all([restore(colour, albedo), restore(normal, relief)]).then(async ([map, normalMap]) => {
      if (map && normalMap && renderer.domElement.isConnected) {
        try {
          await stagePortrait(renderer, map);
          if (renderer.domElement.isConnected) await stagePortrait(renderer, normalMap);
        } catch {
          // A failed pre-upload must leave the working material intact.
          release(map);
          release(normalMap);
          return;
        }
      }
      if (!map || !normalMap || !renderer.domElement.isConnected) {
        release(map);
        release(normalMap);
        if (!renderer.domElement.isConnected) skin.onBeforeRender = near;
        return;
      }
      skin.map = map;
      skin.normalMap = normalMap;
      release(colour);
      release(normal);
    });
  };
  skin.onBeforeRender = near;
}

export function portraitMaps(scene: T.Object3D) {
  if (typeof createImageBitmap !== 'function') return;
  const faces = new Set<T.MeshStandardMaterial>();
  scene.traverse((o) => {
    if (
      o instanceof T.Mesh &&
      o.material instanceof T.MeshStandardMaterial &&
      /^Runner [0-3] photographed skin$/.test(o.material.name)
    )
      faces.add(o.material);
  });
  for (const skin of faces) prepare(skin);
}
