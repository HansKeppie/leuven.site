import { counterFloor } from './skinWrap.ts';
import * as T from 'three';
import { chipShop, pepas, shopPoint } from '../../../shared/pepas.ts';
import { shopUniforms } from '../engine/env.ts';
import { roomDisplay, type StreetView } from './roomVisibility.ts';
import { tableShade } from './trayShade.ts';
import { chipSteam } from './chipSteam.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';

// Local light on the brick, bench and display. No point lights or extra
// shadow passes on the street. The falloff stays attached to the fittings.
function shopFinish(served: T.Vector2) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.79 });
  mat.customProgramCacheKey = () => 'Pepas interior 2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPepasServed = { value: served };
    shader.vertexShader =
      'varying vec3 vShop;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vShop = position;');
    shader.fragmentShader =
      tableShade +
      'varying vec3 vShop;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      diffuseColor.rgb *= 1. - tableContact(vShop);
      vec3 neon = (vShop - vec3(3.0,1.66,-1.67)) * vec3(1.7,2.1,1.02);
      vec3 shelf = (vShop - vec3(1.97,1.1,-4.41)) * vec3(0.9,1.18,2.0);
      float lamp = min(abs(vShop.z+1.19),abs(vShop.z+3.32));
      float pool = 1.0 / (1.0 + 1.7 * lamp * lamp + .28 * abs(2.4 - vShop.y));
      vec3 glow = vec3(.19,.131,.094) + vec3(.68,.46,.31)*pool
        + vec3(1.42,.09,.08)/(1.0+dot(neon,neon)*3.2)
        + vec3(.94,1.13,1.29)/(1.0+dot(shelf,shelf)*1.5);
      if (vShop.y < .015) {
        float leg = length(vec2(vShop.x-2.054,min(abs(vShop.z+.95),abs(vShop.z+2.39))));
        glow *= mix(.28,1.,smoothstep(.15,.83,leg)) * smoothstep(-4.37,-3.45,vShop.z);
      }
      totalEmissiveRadiance += diffuseColor.rgb * glow;`,
      );
  };
  return mat;
}

export function frituur(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  prepare: (mesh: T.Mesh) => Promise<unknown>,
) {
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const steam = chipSteam(prepare);
  const root = new T.Group();
  root.name = 'Pepas Vegan Frituur';
  root.rotation.y = Math.PI / 2;
  const corner = shopPoint(0, 0);
  const served = new T.Vector2();
  const materials = {
    Front: new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
    Room: shopFinish(served),
    Glass: new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.18,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    Light: new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(1.42, 1.39, 1.33), side: T.DoubleSide }),
    Neon: new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(4.5, 3.2, 3.1), side: T.DoubleSide }),
  };
  let kitchen: ReturnType<typeof roomDisplay> | undefined;
  let loading = false,
    disposed = false,
    active = false,
    retry = 0;
  async function load() {
    loading = true;
    try {
      const file = await modelFile('Pepas');
      if (disposed) return;
      const model = file.scene.clone();
      model.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        const key = o.name.slice('Pepas_'.length);
        o.material =
          key === 'Counter'
            ? materials.Room
            : key === 'Blade'
              ? materials.Light
              : (materials[key as keyof typeof materials] ?? materials.Front);
      });
      kitchen = roomDisplay(model, chipShop);
      receiveStreetSun(model);
      root.add(model, steam.mesh);
    } catch (error) {
      retry = performance.now() + 30000;
      console.warn('Pepas unavailable', error);
    } finally {
      loading = false;
    }
  }
  const sill = chipShop.point(0, 0.2);
  const inside = shopPoint(2.46, -3.78);
  const centre = shopPoint(0.96875, 0);
  let revision = -1;
  return {
    served,
    reveal(view: StreetView) {
      if (active) kitchen?.(view, root.position.y);
    },
    get ready() {
      return active;
    },
    get height() {
      return root.position.y;
    },
    update(x: number, z: number, heightRevision: number, dt: number, reduced: boolean) {
      counterFloor.value = -1e4;
      const distance = Math.hypot(x - pepas.x, z - pepas.z);
      if (distance > 98) {
        if (active) root.removeFromParent();
        active = false;
        return;
      }
      if (!active && distance > 85) return;
      if (uRoomCount.value >= uRooms.value.length) {
        root.removeFromParent();
        active = false;
        return;
      }
      if (!root.children.length) {
        if (!loading && performance.now() >= retry) void load();
        return;
      }
      // Add the opening only once the entire counter and exterior are ready.
      if (!active || heightRevision !== revision) {
        const height = Math.max(floor(sill.x, sill.z), floor(inside.x, inside.z)) + 0.045;
        root.position.set(corner.x, height, corner.z);
        root.updateMatrixWorld(true);
        revision = heightRevision;
      }
      if (!active) scene.add(root);
      active = true;
      counterFloor.value = root.position.y;
      steam.update(x, z, dt, reduced);
      const i = uRoomCount.value++;
      uRooms.value[i].set(centre.x, centre.z, 1, 0);
      uRoomSize.value[i].set(2.319, root.position.y - 0.38, root.position.y + 2.66, 6.1);
    },
    dispose() {
      disposed = true;
      counterFloor.value = -1e4;
      steam.dispose();
      root.removeFromParent();
      for (const mat of Object.values(materials)) mat.dispose();
    },
  };
}
