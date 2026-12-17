import { MathUtils, type Material } from 'three';
import { paneBounds, reflectedPeople, reflectionStrength } from './shopMirror.ts';
import { U } from '../engine/env.ts';

// Only the two stills used by the memory game override the restaurant.
export const tableStudy = { value: 0 };

// Scene timing only. Use the same dusk transition as the street lamps,
// but leave the dining room dark after the last sitting.
export function restaurantLight(hour: number, lamps: number) {
  return lamps * MathUtils.smoothstep(hour, 10, 11) * (1 - MathUtils.smoothstep(hour, 22.5, 23.5));
}

// Interior mapping on the three restaurant windows in filosofia.py. All
// panes share a room in local metres. Intersect the eye ray with each
// furnishing, from the rear panelling to the tables beside the glass.
export function restaurantWindow(glass: Material) {
  const reflect = glass.onBeforeCompile;
  const evening = { value: 0 };
  glass.customProgramCacheKey = () => 'filosofia-tables';
  glass.onBeforeRender = () => {
    evening.value = restaurantLight(U.uHour.value, U.uLamps.value);
  };
  glass.onBeforeCompile = function (shader, renderer) {
    reflect.call(this, shader, renderer);
    shader.uniforms.uDiningLight = evening;
    shader.uniforms.uTableStudy = tableStudy;
    shader.uniforms.uMirrorBounds = { value: paneBounds };
    shader.uniforms.uMirrorPeople = reflectedPeople;
    shader.uniforms.uMirrorStrength = reflectionStrength;
    shader.vertexShader = 'varying vec3 vDiningRay, vDiningWindow;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
       vDiningRay = transpose(mat3(modelViewMatrix)) * mvPosition.xyz;
       vDiningWindow = position;`,
    );
    shader.fragmentShader = `
      varying vec3 vDiningRay, vDiningWindow;
      uniform float uDiningLight, uTableStudy, uMirrorStrength;
      uniform sampler2D uMirrorPeople;
      uniform vec4 uMirrorBounds;
      // The centre bay is a solid door. Leave a double space for it.
      float tableX(float x) {
        float centre = clamp(floor((x + .97) / 1.62), -1., 2.);
        return centre == 0. ? 2. : x + .16 - 1.62 * centre;
      }
      vec3 runner(float x) {
        return x < 0. ? vec3(.24,.41,.26) : x > 2.26 ? vec3(.13,.21,.46) : vec3(.65,.12,.08);
      }
      vec3 diningRoom(vec2 pane, vec2 ray, float px, float lamps) {
        float dusk = uTableStudy == 0. ? uDiningLight : 1.;
        float warmth = .18 * (1. - lamps) + dusk;
        vec3 amber = vec3(1., .48, .16);
        vec2 wall = pane + ray * 2.8;
        float panel = abs(fract(wall.x * 1.7) - .5);
        vec3 room = wall.y < 1.35 ? vec3(.09,.025,.009) : vec3(.27,.165,.082);
        if (wall.y < 1.35 && panel > .445) room *= .35;
        if (abs(wall.y - 1.35) < .035) room = vec3(.27,.083,.013);
        vec2 offset = vec2(2. * tableX(wall.x), 1.41 * (wall.y - 2.));
        float wash = 1. / (1. + dot(offset, offset));
        room *= (.04 + warmth * (.24 + 1.6 * wash));
        // Bentwood chair rails beyond the tabletop.
        vec2 chair = pane + ray * 1.52;
        float rail = abs(abs(tableX(chair.x)) - .33);
        if (rail < .19 && chair.y < 1.33 && (rail > .15 || chair.y > 1.18))
          room = vec3(.106,.037,.014) * warmth;
        // A hanging shade, dark cord and a warm pool at each setting.
        vec2 lamp = pane + ray * .87;
        float dx = abs(tableX(lamp.x));
        if (lamp.y > 1.975 && dx < max(px,.008)) room = vec3(.013);
        float shade = lamp.y - 1.72;
        if (shade > 0. && shade < .255 && dx < .225 - shade * .61)
          room = vec3(.37,.125,.043) * warmth + amber * dusk * (1.35 - 4.2 * shade) * (1. - dx);
        if (dx < .221 && abs(shade) < .013) room = vec3(2.,1.4,.61) * warmth;
        room += amber * dusk * .19 * exp(-6. * length(vec2(dx, shade)));
        // The near cloth and crockery lie on a horizontal plane. Plates
        // narrow naturally as the camera approaches their height.
        float depth = (1.01 - pane.y) / min(ray.y, -.001);
        if (ray.y < 0. && depth > .36 && depth < 1.39) {
          float x = tableX(pane.x + ray.x * depth);
          if (abs(x) < .595) {
            room = vec3(.59,.435,.242) * warmth;
            if (abs(x) < .115) room *= runner(pane.x + ray.x * depth);
            vec2 plate = vec2(abs(x) - .325, depth - .728);
            float r = uTableStudy == 1. && x < 0. ? 1. : length(plate);
            if (r < .153) room = vec3(.103,.051,.023) * warmth;
            if (r < .143) room = vec3(.91,.813,.617) * warmth * (r > .108 ? 1.12 : .86);
            if (abs(abs(plate.x) - .182) < .011 && abs(plate.y) < .135) room = vec3(.84) * warmth;
          }
        }
        vec2 front = pane + ray * .36;
        float fold = tableX(front.x);
        if (abs(fold) < .595 && front.y < 1.01 && front.y > .72) {
          room = vec3(.39,.256,.127) * warmth * (.75 + .23 * cos(fold * 43.));
          if (abs(fold) < .115) room *= runner(front.x);
        }
        // A green bottle and two glasses between the diners.
        vec2 setting = pane + ray * .93;
        float bottle = abs(tableX(setting.x));
        float h = setting.y - 1.01;
        if (uTableStudy != 2. && h > 0. && h < .32 && bottle < .02 + .03 * (1. - smoothstep(.16,.225,h)))
          room = vec3(.027,.073,.021) * warmth + vec3(.14,.073,.02) * warmth * step(.04,h) * step(h,.145);
        float stem = abs(bottle - .237);
        if (!(uTableStudy == 3. && tableX(setting.x) > 0.) && h > 0. && h < .184) {
          float bowl = .044 * smoothstep(.063,.113,h) - .009 * smoothstep(.141,.184,h);
          float width = max(max(px,.004), max(bowl, .032 * (1.-smoothstep(.006,.013,h))));
          if (stem < width) {
            float shine = step(width - max(px,.005),stem) + step(.175,h);
            room = room * .65 + vec3(.26,.205,.135) * warmth * (1. + 2. * shine);
          }
        }
        return room;
      }
    ` + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float diningPixel = max(fwidth(vDiningWindow.x), .001);
      float bay = abs(vDiningWindow.x + .16);
      if (vDiningWindow.y > .82 && vDiningWindow.y < 3.08 && vDiningWindow.z < .15 &&
          bay > .88 && vDiningWindow.x > -2.42 && vDiningRay.z < -.1 && diningPixel < .035) {
        vec2 ray = vDiningRay.xy / -vDiningRay.z;
        float view = (1. - smoothstep(1., 3., abs(ray.x))) * (1. - smoothstep(.02, .035, diningPixel));
        vec3 room = diningRoom(vDiningWindow.xy, ray, diningPixel, uLitWindows);
        outgoingLight = mix(outgoingLight, room + outgoingLight * (.34 - .23 * uLitWindows), view);
        if (uTableStudy == 0. && uMirrorStrength > 0.) {
          vec2 uv = (vDiningWindow.xy - uMirrorBounds.xy) / (uMirrorBounds.zw - uMirrorBounds.xy);
          vec4 person = texture2D(uMirrorPeople, vec2(1. - uv.x, uv.y));
          vec3 street = vec3(.022, .035, .063) * (.4 + person.g * 1.5);
          outgoingLight = mix(outgoingLight, street, person.a * uMirrorStrength * view);
        }
      }
      #include <opaque_fragment>`,
    );
  };
}
