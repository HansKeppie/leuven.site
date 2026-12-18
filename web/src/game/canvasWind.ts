import type { MeshStandardMaterial } from 'three';
import { U } from '../engine/env.ts';
import { streetWind, STREET_GUST } from '../engine/streetWind.ts';
import { otomat } from '../../../shared/otomat.ts';
import { coffeePlan, coffeeWindows, madmum } from '../../../shared/madmum.ts';

const side = Math.hypot(coffeePlan.depth, coffeePlan.depth * coffeePlan.splay);
export const canopies = {
  Madmum: {
    origin: coffeeWindows,
    start: coffeePlan.halfWidth,
    turn: coffeeWindows.yaw - madmum.yaw,
    top: 2.4725,
    height: 0.163,
    reach: 2.042,
    lag: 0.065,
    centre: side / 2,
    span: side - 0.203,
  },
  Otomat: {
    origin: otomat,
    start: 0,
    turn: 0,
    top: 3.265,
    height: 0.268,
    reach: 1.681,
    lag: 0.197,
    centre: -0.21,
    span: 7.602,
  },
};

// Position along the fascia and outward from the wall. Madmum's
// canopy and side panes are on the bevel, at an angle to the model.
export function canvasWind(surface: MeshStandardMaterial, shop: keyof typeof canopies, glass: boolean) {
  const { origin, start, turn, top, height, reach, lag, centre, span } = canopies[shop];
  const fixed = (n: number) => n.toFixed(7);
  const local = `
    const vec2 clothNormal=vec2(${fixed(Math.sin(turn))},${fixed(Math.cos(turn))});
    vec2 clothFrame(vec3 p){
      vec2 q=p.xz-vec2(${fixed(start)},0.);
      return q*mat2(vec2(clothNormal.y,-clothNormal.x),clothNormal);
    }
  `;
  // A circular arc preserves the hanging length. Evaluate the same
  // curve at full length for the moving band of shade on the glass.
  const wind = `
    uniform vec4 uCanvasWind;
    ${STREET_GUST}
    const float fall=${height}, rail=${top}, reach=${reach};
    float bendAt(float u){
      vec2 n=vec2(${fixed(Math.sin(origin.yaw))},${fixed(Math.cos(origin.yaw))});
      vec2 root=vec2(${fixed(origin.x)},${fixed(origin.z)})+u*vec2(n.y,-n.x)+reach*n;
      float time=uCanvasWind.z-${lag};
      float wind=streetGust(root,uCanvasWind.xy,time);
      float lift=dot(n,uCanvasWind.xy);
      float ripple=.16*sin(time*6.71+u*3.13)+.074*sin(time*9.12-u*5.31);
      return uCanvasWind.w*clamp(wind*lift*1.04+ripple,-1.34,1.34);
    }
    vec2 arcOffset(float a,float fraction){
      float theta=a*fraction;
      if(abs(a)<.001) return vec2(.5*fall*theta*fraction,0.);
      return fall*vec2(1.-cos(theta),theta-sin(theta))/a;
    }
  `;
  const previous = surface.onBeforeCompile;
  surface.customProgramCacheKey = () => shop + (glass ? ' canopy shade' : ' canvas');
  surface.onBeforeCompile = function (shader, renderer) {
    previous.call(this, shader, renderer);
    shader.uniforms.uCanvasWind = streetWind;
    if (glass) {
      shader.uniforms.uCanvasNight = U.uLamps;
      const coords = 'varying vec3 vPaneLocal;\n';
      shader.vertexShader =
        coords +
        local +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        vPaneLocal=vec3(clothFrame(position),position.y);
      `,
        );
      shader.fragmentShader =
        coords +
        wind +
        'uniform float uCanvasNight;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        if(abs(vPaneLocal.y)<.2 && abs(vPaneLocal.x-(${centre}))<${span / 2} && vPaneLocal.z<rail){
          // Soft skylight from the street. Fade the canopy shade at dusk.
          float edgeY=rail-fall-.41*(reach-vPaneLocal.y);
          // The 1.34 rad limit bounds the projected displacement
          // below 0.52 lengths. Skip the gust outside this band.
          if(abs(vPaneLocal.z-edgeY)<.052+.53*fall && uCanvasWind.w>0.){
            vec2 offset=arcOffset(bendAt(vPaneLocal.x),1.);
            edgeY+=offset.y-.41*offset.x;
          }
          float shade=smoothstep(edgeY-.049,edgeY+.049,vPaneLocal.z)*(1.-uCanvasNight);
          diffuseColor.a+=.217*shade;
          outgoingLight*=1.-.72*shade;
        }
        #include <opaque_fragment>
      `,
        );
    } else {
      shader.vertexShader =
        local +
        wind +
        shader.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            `
        #include <beginnormal_vertex>
        vec2 panel=clothFrame(position);
        vec2 bend=vec2(0.);
        // Only the subdivided cloth and its lettering project beyond
        // the metal rail. The arms and window frames stay rigid.
        if(panel.y>reach-.0003 && position.y<=rail+.0001 && position.y>=rail-fall-.0001){
          float weight=clamp((rail-position.y)/fall,0.,1.);
          float angle=bendAt(panel.x);
          bend=arcOffset(angle,weight);
          float tilt=angle*weight;
          float depth=panel.y-reach;
          bend+=depth*vec2(cos(tilt)-1.,sin(tilt));
          objectNormal=vec3(clothNormal.x*cos(tilt),sin(tilt),clothNormal.y*cos(tilt));
        }
      `,
          )
          .replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        transformed.xz+=bend.x*clothNormal;
        transformed.y+=bend.y;
      `,
          );
    }
  };
}
