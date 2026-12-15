import { Color, MeshStandardMaterial } from 'three';

export const runnerWear = [
  { sleeve: 0x356696, size: 1 },
  { sleeve: 0xd77a32, size: 1.044 },
  { sleeve: 0xad9d80, size: 0.969 },
  { sleeve: 0x198b8b, size: 1.019 },
  { sleeve: 0x9d3341, size: 0.95 },
  { sleeve: 0xe9c762, size: 1.02 },
  { sleeve: 0x595985, size: 0.94 },
  { sleeve: 0x344354, size: 1.07 },
  { sleeve: 0xc06372, size: 0.98 },
  { sleeve: 0x8caa86, size: 0.91 },
  { sleeve: 0xede0c4, size: 1.035 },
  { sleeve: 0x392c39, size: 1 },
  { sleeve: 0x5889a8, size: 0.971 },
] as const;

const coats = new WeakMap<MeshStandardMaterial, Map<number, MeshStandardMaterial>>();
const hands = new WeakMap<MeshStandardMaterial, Map<number, MeshStandardMaterial>>();
const petrol = new Color(0x435d6d);

export function runnerCoat(source: MeshStandardMaterial, slot: number, rain = false): MeshStandardMaterial {
  const index = Number.isInteger(slot) && runnerWear[slot] ? slot : 0;
  let finishes = coats.get(source);
  if (!finishes) {
    finishes = new Map();
    coats.set(source, finishes);
  }
  const key = rain ? index + runnerWear.length : index;
  const existing = finishes.get(key);
  if (existing) return existing;

  const coat = source.clone();
  if (rain) {
    coat.roughness = 0.39;
    coat.name = 'Raincoat';
  }
  const target = new Color(runnerWear[index].sleeve);
  const gain = new Color(target.r / petrol.r, target.g / petrol.g, target.b / petrol.b);
  coat.onBeforeCompile = function (shader) {
    if (rain) {
      // The waterproof panels and reflective bands follow the underlying
      // sleeves and chest in bind coordinates, including during arm swing.
      shader.vertexShader =
        'varying vec3 vShell;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vShell = position;');
      shader.fragmentShader =
        'varying vec3 vShell;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
        float chest = max(abs(vShell.y - 2.37) - .033, abs(vShell.x) - .49);
        float cuff = abs(abs(vShell.x) - 1.10) - .039;
        float piping = 1.0 - smoothstep(-.006, .006, min(chest, cuff));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.73,.79,.72), piping);`,
        );
    }
    shader.uniforms.uRunnerDye = { value: gain };
    shader.fragmentShader =
      'uniform vec3 uRunnerDye;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      #ifdef USE_MAP
        // Petrol cotton has a blue cast. Flax thread and exposed wool are warmer.
        vec3 cloth = diffuseColor.rgb;
        float cool = (cloth.b - cloth.r) / max(cloth.b, 0.0001);
        float dye = smoothstep(0.10, 0.48, cool);
        // The last atlas panel reserves two strips for the undershirt and snaps.
        float atlasX = vMapUv.x;
        if ((atlasX >= 0.825 && atlasX < 0.895) || atlasX >= 0.955) dye = 0.0;
        diffuseColor.rgb = mix(cloth, cloth * uRunnerDye, dye);
      #endif`,
      );
  };
  // Street lighting wraps onBeforeCompile after the coat is attached to the rig.
  coat.customProgramCacheKey = () => (rain ? 'raincoat/' : 'runner-cotton-v1/') + coat.onBeforeCompile.toString();
  finishes.set(key, coat);
  return coat;
}

export function runnerHands(source: MeshStandardMaterial, slot: number): MeshStandardMaterial {
  const map = source.map;
  if (slot === 0 || !map || map.repeat.x !== 0.5 || map.repeat.y !== 0.5) return source;
  let variants = hands.get(source);
  if (!variants) {
    variants = new Map();
    hands.set(source, variants);
  }
  let material = variants.get(slot);
  if (!material) {
    material = source.clone();
    material.map = map.clone();
    material.map.offset.set((slot % 2) * 0.5, Math.floor(slot / 2) * 0.5);
    variants.set(slot, material);
  }
  return material;
}
