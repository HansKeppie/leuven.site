import { Vector4, type MeshStandardMaterial, type Object3D } from 'three';
import { guzzi } from '../../../shared/fittedFronts.ts';
import { trattoria } from '../../../shared/guzzi.ts';
import { U } from '../engine/env.ts';
import type { StreetView } from './roomVisibility.ts';

const c = Math.cos(guzzi.yaw),
  s = Math.sin(guzzi.yaw);
export function gardenBreeze() {
  const wind = new Vector4(0, 0, 0, 0);
  // The garden is shallow and stands at an angle to the world grid.
  // Project its oriented half-extents onto each camera plane. A box
  // aligned with north would reach into the middle of the dining room.
  const centre = trattoria.at(-0.975, -9.92);
  function visible(view: StreetView, level: number) {
    for (const plane of view.frustum.planes) {
      const { x, y, z } = plane.normal;
      const reach = 3.495 * Math.abs(x * c - z * s) + 0.89 * Math.abs(x * s + z * c);
      const edge = centre.x * x + centre.z * z + reach + (y > 0 ? level + 3.83 : level) * y;
      if (edge + plane.constant < 0) return false;
    }
    return true;
  }
  let elapsed = 0;
  let garden: Object3D | undefined, room: Object3D | undefined;
  return {
    wind,
    bind(model: Object3D) {
      garden = model.getObjectByName('Guzzi_Garden');
      room = model.getObjectByName('Guzzi_Room');
    },
    update(view: StreetView, level: number) {
      if (!garden) return;
      garden.visible = !!room?.visible && visible(view, level);
      if (!garden.visible) return;
      const speed = view.reduced ? 0 : Math.min(1, Math.sqrt(Math.max(0, U.uWave.value) * 1.8));
      if (!speed) {
        wind.set(0, 0, elapsed, 0);
        return;
      }
      const { x, y } = U.uWind.value;
      elapsed += (view.motionStep ?? 0) * (0.74 + 0.46 * speed);
      wind.set(c * x - s * y, s * x + c * y, elapsed, speed);
    },
  };
}

export function gardenLight(surface: MeshStandardMaterial, wind: Vector4) {
  surface.customProgramCacheKey = () => 'Guzzi garden';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uBreeze = { value: wind };
    shader.uniforms.uDusk = U.uLamps;
    shader.uniforms.uShower = U.uShower;
    shader.vertexShader =
      `
      // The generator stores the stem position, height of the joint
      // and the distance along a leaf or down a fold of the valance.
      attribute float _root, _joint, _weight;
      uniform vec4 uBreeze;
      varying vec2 vGarden;
      float gust(float x,float time){
        float phase=time*2.15-.92*x;
        return .43+.47*sin(phase)+.28*sin(phase*1.74+.9)+.12*sin(5.17*time+.41*x);
      }
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float t=uBreeze.z, speed=uBreeze.w;
      vec2 dir=uBreeze.xy;
      vGarden=vec2(0.);
      if(_joint<0.){
        // Compress the shadow grid slightly along the projection
        // direction. The woodwork and all four edges stay pinned.
        float rim=min(.97-abs(abs(position.x+1.02)-1.737),.1705-abs(position.z+9.2215));
        float bend=speed*gust(_root,t)*smoothstep(0.,.089,rim);
        transformed.xz+=bend*vec2(.047*dir.x,.033*dir.y);
        vGarden=vec2(_weight,1.);
      }else if(_joint==0.){
        // Loose cloth lifts into a shallow arc at the hem. The upper
        // edge remains attached to all twelve canopy panels.
        float strength=speed*gust(position.x,t-.05);
        float flap=strength*.76+speed*.19*sin(6.6*t+position.x*5.);
        float arc=flap*_weight;
        transformed.xz+=dir*(.141*_weight*sin(arc));
        transformed.y+=.141*_weight*(1.-cos(arc));
      }else{
        float h=_joint-.15;
        float g=gust(_root,t-h*.055);
        float bend=.017*h*h*g*speed;
        transformed.xz+=dir*bend;
        transformed.y-=.00018*h*h*h*g*g*speed*speed;
        if(_weight>0.){
          // Leaves lag at the tips. Leave the petiole on its stem.
          float phase=7.8*t+_joint*5.2+_root*1.3;
          float lag=gust(_root,t-h*.055-.16);
          float curl=speed*_weight*_weight;
          transformed.y+=curl*(.038*lag+.017*sin(phase));
          transformed.xz+=dir*curl*(.048*lag+.018*sin(phase*.74));
        }
      }
      `,
      );
    shader.fragmentShader =
      `
      uniform float uDusk,uShower;
      varying vec2 vGarden;
    ` +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      float sun=(1.-uDusk)*(1.-.84*uShower);
      float leaf=1.-vGarden.y;
      diffuseColor.rgb*=1.-vGarden.x*sun*.62;
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.254,.208,.182)+sun*vec3(.593,.671,.681))*(1.+.23*leaf);
      `,
      );
  };
}
