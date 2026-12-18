import * as T from 'three';
import { U } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { filterSlats } from './slats.ts';
import { historicSurface } from './begijnhof.ts';

// Southeast corner to northwest corner of the long wall in the street tiles.
const yaw = Math.atan2(120.3125, -93);
const c = Math.cos(yaw),
  s = Math.sin(yaw);
const corner = new T.Vector3(-1987, 57, 345.625);

function glassPanes() {
  const glass = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.27 });
  glass.customProgramCacheKey = () => 'K1 panes';
  glass.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { kLamps: U.uLamps, kHorizon: U.uHorizon, kZenith: U.uZenith });
    shader.vertexShader =
      'varying vec2 vPane;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPane=vec2(uv.x,1.-uv.y);');
    shader.fragmentShader =
      'varying vec2 vPane; uniform float kLamps; uniform vec3 kHorizon,kZenith;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        // Red identifies each room and green marks continuous glazing.
        float room=sqrt(vColor.r), ribbon=vColor.g;
        diffuseColor.rgb=vec3(.022,.048,.060);
      `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        vec3 sight=normalize(vStreetWorld-cameraPosition);
        vec3 outward=transformDirectionByInverseViewMatrix(normal,viewMatrix);
        vec3 bounce=reflect(sight,outward);
        float rim=pow(1.-clamp(-dot(sight,outward),0.,1.),4.);
        vec3 reflection=mix(kHorizon,kZenith,1.-exp(-3.6*max(bounce.y,0.)));
        // The same deck passes above the street and through each reflection.
        float mass=cloudMass(cloudUV(vStreetWorld,bounce));
        float cover=cloudCover(mass,bounce.y);
        vec3 cloud=mix(kHorizon,kZenith,.6)*mix(1.85,.36,smoothstep(.42,.75,mass)*uCloud);
        reflection=mix(reflection,cloud,cover)*mix(.09,1.,smoothstep(.10,.39,bounce.y));
        vec2 edge=min(vPane,1.-vPane);
        float shade=.55+.45*smoothstep(.0,.13,min(edge.x,edge.y));
        float blind=(1.-ribbon)*smoothstep(.0,.06,vPane.y-.98+.54*fract(room*7.));
        float warm=mix(.2,.82,fract(room*21.));
        vec3 inside=mix(vec3(.63,.82,1.),vec3(1.,.61,.27),warm);
        float lit=mix(step(.58,room),.16,ribbon)*kLamps;
        float beam=1.-smoothstep(.018,.048+fwidth(vPane.y),abs(vPane.y-.84));
        vec3 interior=inside*lit*(.20+.5*vPane.y+.22*ribbon*beam)*(1.-.52*blind)+uSkyCol*.10*blind;
        totalEmissiveRadiance+=shade*(interior+(vec3(.63,.82,.97)*reflection)*(.105+.105*ribbon+.31*rim));
      `,
        );
  };
  return glass;
}

export function kritieke(scene: T.Scene, changed: () => void, prepare: (model: T.Object3D) => Promise<unknown>) {
  const root = new T.Group();
  root.position.copy(corner);
  root.rotation.y = yaw;
  root.name = 'Kritieke diensten 1';
  const casters: T.Mesh[] = [];
  let disposed = false,
    pending = false,
    retry = 0;
  async function load() {
    pending = true;
    try {
      const file = await modelFile('Kritieke');
      if (disposed) return;
      const model = file.scene.clone();
      const brick = historicSurface('dryClay', true);
      const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.64 });
      filterSlats(metal, 'grille');
      const glass = glassPanes();
      model.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        o.material = o.name === 'K1_Glass' ? glass : o.name === 'K1_Brick' ? brick : metal;
        if (o.material !== glass) casters.push(o);
      });
      receiveStreetSun(model);
      root.add(model);
      // Start both facade programs in the street pass before the first
      // view of the wing. The root owns the finishes even on a quick exit.
      await prepare(model);
      if (disposed) return;
      scene.add(root);
      root.updateMatrixWorld(true);
      changed();
    } catch (error) {
      retry = performance.now() + 30000;
      if (!disposed) console.warn('Kritieke diensten unavailable', error);
    } finally {
      pending = false;
    }
  }
  return {
    update(x: number, z: number) {
      root.visible = Math.hypot(x + 2043, z - 277) < 490;
      if (root.visible && !root.parent && !pending && performance.now() >= retry) void load();
    },
    get casters() {
      return root.visible && root.parent ? casters : [];
    },
    height(x: number, z: number) {
      // Only the two rows of roof plant rise appreciably above the baked roof.
      if (!root.visible || !root.parent) return -Infinity;
      const u = c * (x - corner.x) - s * (z - corner.z),
        d = s * (x - corner.x) + c * (z - corner.z);
      if (d < -13.6 || d > -6.4) return -Infinity;
      return (u >= 7.8 && u <= 47.8) || (u >= 74.8 && u <= 147.8) ? corner.y + 19.36 : -Infinity;
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      root.traverse((o) => {
        if (o instanceof T.Mesh) o.material.dispose();
      });
    },
  };
}
