import type { Material } from 'three';
import { U } from '../engine/env.ts';

// Resolve each pane in its own plane, including the chamfer and the alley.
// The highlight moves down a shallow crooked channel. Each trail fades
// behind its leading bead. No screen-space textures or extra draw calls.
export function windowRain(glass: Material) {
  const reflect = glass.onBeforeCompile;
  glass.customProgramCacheKey = () => 'rain-on-cafe-glass';
  glass.onBeforeCompile = function (shader, renderer) {
    reflect.call(this, shader, renderer);
    shader.uniforms.uPaneTime = U.uPaneTime;
    shader.uniforms.uPaneRain = U.uShower;
    shader.vertexShader = 'varying vec2 vPane;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vPane = vec2(position.x * normal.z - position.z * normal.x, position.y);`,
    );
    shader.fragmentShader = `
      varying vec2 vPane;
      uniform float uPaneTime, uPaneRain;
    ` + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float panePixel = max(fwidth(vPane.x), .0005);
      if (uPaneRain > .01 && vPane.y < 3.48 && panePixel < .016) {
        float lane = floor(vPane.x * 5.);
        float seed = fract(sin(lane * 34.733) * 2417.13);
        float speed = (1. + floor(seed * 3.)) / 12.;
        float head = 1.65 * fract(vPane.y / 1.65 + uPaneTime * speed + seed * 8.7);
        float bend = .012 * sin(vPane.y * 11. + lane) + .002 * sin(vPane.y * 53.);
        float x = vPane.x - (lane + .19 + .62 * seed) * .2 - bend;
        float bead = 1. - smoothstep(.001, .011, head);
        float size = .0018 + .0045 * bead;
        float trail = 1. - smoothstep(.01, .16 + seed * .47, head);
        float stripe = 1. - smoothstep(size * .28, size + panePixel, abs(x));
        float wet = stripe * trail * uPaneRain * (1. - smoothstep(.006, .016, panePixel));
        outgoingLight *= 1. - .32 * wet;
        outgoingLight += vec3(.54,.71,.83) * (.13 + .36 * bead) * wet *
                         smoothstep(-size, size, x) * (.48 + .52 * uSkyCol.b);
      }
      #include <opaque_fragment>`,
    );
  };
}
