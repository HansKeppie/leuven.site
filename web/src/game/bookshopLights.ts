import { MathUtils, type Material } from 'three';
import { U } from '../engine/env.ts';

// Display lighting follows the street at dusk, with a low security light
// overnight. These are scene timings, independent of the shop's opening hours.
export function displayLight(hour: number, lamps: number) {
  const awake = MathUtils.smoothstep(hour, 7, 8) * (1 - MathUtils.smoothstep(hour, 22, 23));
  return lamps * (0.055 + 0.945 * awake);
}

// Local coordinates follow the two cases in acco.py. Each has three shades,
// 1.4 m apart. Keep the light in these meshes so the flats and street do not
// need another light source or a shadow map.
export function bookshopLights(surface: Material, kind: string) {
  if (kind !== 'Glass' && kind !== 'Books' && kind !== 'Led') return;
  const light = { value: 0 };
  surface.onBeforeRender = () => {
    light.value = displayLight(U.uHour.value, U.uLamps.value);
  };
  const prepare = surface.onBeforeCompile;
  surface.customProgramCacheKey = () => 'Acco-' + kind;
  surface.onBeforeCompile = function (shader, renderer) {
    prepare.call(this, shader, renderer);
    shader.uniforms.uCaseLight = light;
    shader.uniforms.uCaseDusk = U.uLamps;
    shader.vertexShader = 'varying vec2 vCase;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vCase=position.xy;',
    );
    const glow = kind === 'Glass'
      ? 'outgoingLight += vec3(.38, .153, .038) * beam;'
      : 'outgoingLight += diffuseColor.rgb * vec3(1.42, .96, .56) * beam;';
    const lighting = kind === 'Led'
      ? 'outgoingLight *= 1. - uCaseDusk + 2.4 * uCaseLight;'
      : `
        float bay = abs(abs(vCase.x + 1.72) - 4.04);
        float drop = 2.62 - vCase.y;
        if (bay < 2.15 && drop > 0. && drop < 2.27) {
          float dx = min(bay, abs(bay - 1.4));
          float width = .13 + .36 * drop;
          float beam = uCaseLight * (1. - smoothstep(.08 * width, width, dx))
                     * (1. - smoothstep(1.56, 2.27, drop));
          ${glow}
        }`;
    shader.fragmentShader = 'varying vec2 vCase;\nuniform float uCaseLight, uCaseDusk;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', lighting + '\n#include <opaque_fragment>');
  };
}
