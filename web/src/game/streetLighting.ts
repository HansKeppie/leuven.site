import { portraitDiffuse } from './skinWrap.ts';
import { galleryLight } from '../engine/galleryLight.ts';
import { streetClouds } from '../engine/streetClouds.ts';
import * as THREE from 'three';
import type { Tier } from '../engine/device.ts';
import { ACTOR_SHADOW_FRAG, STREET_LAMP_FRAG, STREET_SOLAR_SHADOW_FRAG, U, actorShadowUniforms, streetLampUniforms } from '../engine/env.ts';

const quality = {
  mini: { size: 512, actors: 16, interval: 0 },
  low: { size: 512, actors: 16, interval: 31 },
  medium: { size: 1024, actors: 16, interval: 24 },
  high: { size: 1024, actors: 16, interval: 0 },
} satisfies Record<Tier, { size: number; actors: number; interval: number }>;

const reach = 20;
const playerSize = 128;
function shadowTexture(size: number) {
  // Ground already uses all 16 WebGL2 texture slots. Keep both projections
  // in one depth texture and use a single channel for the unused colour plane.
  const height = size + playerSize;
  const texture = new THREE.DepthTexture(size, height, THREE.UnsignedIntType);
  texture.compareFunction = THREE.LessEqualCompare;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  const map = new THREE.WebGLRenderTarget(size, height, { depthTexture: texture, format: THREE.RedFormat });
  map.scissorTest = true;
  return map;
}

/** Animated silhouettes have their own near-field depth map. The larger city
 * shadow map can retain its existing, cheaper static update schedule. */
export function streetActorShadows(renderer: THREE.WebGLRenderer, player: THREE.Object3D) {
  // The player's 3.2 m square has a 25 mm sample pitch at every tier.
  // Its grid moves with the body instead of sliding across the walking pose.
  const bodyCamera = new THREE.OrthographicCamera(-1.6, 1.6, 1.6, -1.6, 0.5, 96);
  const centre = new THREE.Vector3();
  const body = [player];
  let target: THREE.WebGLRenderTarget | undefined;
  const camera = new THREE.OrthographicCamera(-reach, reach, reach, -reach, 0.5, 96);
  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false;
  const depth = new THREE.MeshDepthMaterial({ colorWrite: false, side: THREE.DoubleSide });
  scene.overrideMaterial = depth;
  const distanceToView = new Map<THREE.Object3D, number>();
  const roots: THREE.Object3D[] = [];
  let drawnAt = -Infinity;

  function render(objects: THREE.Object3D[], view: THREE.Camera, map: THREE.WebGLRenderTarget) {
    // Borrow the posed objects without reparenting them.
    for (const root of objects) root.updateMatrixWorld(true);
    if (objects === body) map.viewport.set(0, map.width, playerSize, playerSize);
    else map.viewport.set(0, 0, map.width, map.width);
    map.scissor.copy(map.viewport);
    const previous = renderer.getRenderTarget();
    scene.children = objects;
    try {
      renderer.setRenderTarget(map);
      renderer.clear(false, true, false);
      renderer.render(scene, view);
    } finally {
      scene.children = [];
      renderer.setRenderTarget(previous);
    }
  }

  function draw(focus: THREE.Vector3, candidates: Iterable<THREE.Object3D>, tier: Tier, now: number) {
    const { size, actors, interval } = quality[tier];
    roots.length = 0;
    distanceToView.clear();
    let visible = false;
    for (const root of candidates) {
      const distance = root.position.distanceToSquared(focus);
      if (!root.visible || distance > (reach + 5) ** 2) continue;
      if (root === player) {
        visible = true;
        continue;
      }
      distanceToView.set(root, distance);
      roots.push(root);
    }

    if (!visible && !roots.length) {
      U.uActorShadowTexel.value = U.uPlayerShadowTexel.value = 0;
      return;
    }
    if (target?.width !== size) {
      target?.dispose();
      target = shadowTexture(size);
      U.uActorShadowMap.value = target.depthTexture;
      U.uPlayerTile.value.set(playerSize / size, playerSize / target.height);
    }
    // One cast per player pose, including frames where the crowd map is reused.
    U.uPlayerShadowTexel.value = visible ? 1 / playerSize : 0;
    if (visible) {
      centre.copy(player.position);
      centre.y += .85;
      bodyCamera.position.copy(centre).addScaledVector(U.uSunDir.value, 48);
      bodyCamera.lookAt(centre);
      bodyCamera.updateMatrixWorld(true);
      U.uPlayerShadowMat.value.multiplyMatrices(bodyCamera.projectionMatrix, bodyCamera.matrixWorldInverse);
      render(body, bodyCamera, target);
    }
    if (!roots.length) {
      U.uActorShadowTexel.value = 0;
      return;
    }
    if (U.uActorShadowTexel.value === 1 / size && now - drawnAt < interval) return;
    const capacity = actors - Number(visible);
    if (roots.length > capacity) {
      roots.sort((a, b) => distanceToView.get(a)! - distanceToView.get(b)!);
      roots.length = capacity;
    }
    U.uActorShadowTexel.value = 1 / size;
    camera.position.copy(focus).addScaledVector(U.uSunDir.value, 48);
    camera.lookAt(focus);
    camera.updateMatrixWorld(true);
    // Keep the depth grid anchored as the street camera moves.
    const worldTexel = 2 * reach / size;
    const world = camera.matrixWorld.elements;
    for (const axis of [0, 4]) {
      const across = world[axis] * camera.position.x
        + world[axis + 1] * camera.position.y + world[axis + 2] * camera.position.z;
      const offset = Math.round(across / worldTexel) * worldTexel - across;
      camera.position.x += world[axis] * offset;
      camera.position.y += world[axis + 1] * offset;
      camera.position.z += world[axis + 2] * offset;
    }
    camera.updateMatrixWorld(true);
    U.uActorShadowMat.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    render(roots, camera, target);
    drawnAt = now;
  }

  return {
    draw,
    dispose() {
      U.uActorShadowTexel.value = 0;
      U.uActorShadowMap.value = null;
      U.uPlayerShadowTexel.value = 0;
      U.uPlayerTile.value.set(0, 0);
      target?.dispose();
      depth.dispose();
    },
  };
}

const patched = new WeakSet<THREE.MeshStandardMaterial>();
const directionalLight = /* glsl */ `
  // Normal maps shade the material. The shadow bias follows the underlying surface.
  vec3 streetReceiver=normalize(transformDirectionByInverseViewMatrix(nonPerturbedNormal,viewMatrix));
  float streetVisibility=1.;
` + THREE.ShaderChunk.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  'getDirectionalLightInfo( directionalLight, directLight );\n' +
  'streetVisibility=streetSunVisibility(vStreetWorld,streetReceiver);\n' +
  'directLight.color *= streetVisibility;',
);

const characterLight = /* glsl */ `
  #if defined( RE_IndirectDiffuse )
    if(uStreetActorFill>.5){
      vec3 worldNormal=normalize(transformDirectionByInverseViewMatrix(geometryNormal,viewMatrix));
      float above=.5+.5*worldNormal.y;
      float facing=smoothstep(0.,.78,dot(streetReceiver,uSunDir));
      vec3 bounced=mix(uGndCol*vec3(1.11,1.04,.94),uSkyCol,.34+.43*above);
      irradiance+=bounced*(.37+.39*(1.-facing)+.06*(1.-streetVisibility));
      #if defined( RE_IndirectSpecular )
        vec3 viewDirection=normalize(transformDirectionByInverseViewMatrix(geometryViewDir,viewMatrix));
        float horizon=reflect(-viewDirection,worldNormal).y;
        float sky= mix(smoothstep(-.28,.6,horizon),above,material.roughness);
        radiance+=mix(uGndCol,uSkyCol,sky)*(.055+.10*(1.-material.roughness));
      #endif
    }
    irradiance*=galleryFill(vStreetWorld,streetReceiver,uSunCol);
  #endif
  #include <lights_fragment_end>
`;

/** Give props and skinned characters the same shade as the surrounding city. */
export function receiveStreetSun(root: THREE.Object3D, character = false) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!(material instanceof THREE.MeshStandardMaterial) || patched.has(material)) continue;
      patched.add(material);
      const portrait = character && /^Runner [0-3] photographed skin$/.test(material.name);
      if (portrait) material.defines = { ...material.defines, LEUVEN_PORTRAIT: 1 };
      const compile = material.onBeforeCompile;
      material.onBeforeCompile = function (shader, renderer) {
        compile.call(this, shader, renderer);
        Object.assign(shader.uniforms, actorShadowUniforms, streetLampUniforms, {
          uShadowMap: U.uShadowMap,
          uShadowMat: U.uShadowMat,
          uShadowOn: U.uShadowOn,
          uShadowTexel: U.uShadowTexel,
          uShadowWorld: U.uShadowWorld,
          uCloudDeck: U.uCloudDeck,
          uCloud: U.uCloud,
          uNoise: U.uNoise,
          uSunDir: U.uSunDir,
          uSunCol: U.uSunCol,
          uSkyCol: U.uSkyCol,
          uGndCol: U.uGndCol,
          uStreetActorFill: { value: character ? 1 : 0 },
        });
        shader.vertexShader = 'varying vec3 vStreetWorld;\n' + shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec4 streetPosition=vec4(transformed,1.);
          #ifdef USE_BATCHING
            streetPosition=batchingMatrix*streetPosition;
          #endif
          #ifdef USE_INSTANCING
            streetPosition=instanceMatrix*streetPosition;
          #endif
          vStreetWorld=(modelMatrix*streetPosition).xyz;`,
        );
        shader.fragmentShader = `
          varying vec3 vStreetWorld;
          ${ACTOR_SHADOW_FRAG}
          ${STREET_LAMP_FRAG}
          uniform sampler2DShadow uShadowMap;
          uniform mat4 uShadowMat;
          uniform float uShadowOn,uShadowTexel,uShadowWorld,uStreetActorFill;
          uniform vec3 uSunDir,uSkyCol,uGndCol,uSunCol;
          uniform sampler2D uNoise;
          uniform float uCloud;
          ${streetClouds}
          ${galleryLight}
          ${STREET_SOLAR_SHADOW_FRAG}
          float streetSunVisibility(vec3 world, vec3 normal){
            return cloudLight(world)*min(streetSolarAt(world,normal),actorShadowAt(world,normal));
          }
        ` + shader.fragmentShader
          .replace('#include <lights_fragment_begin>', directionalLight)
          .replace('#include <lights_fragment_end>', characterLight)
          .replace('#include <opaque_fragment>', `
          if(uStreetActorFill>.5){
            float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
            vec3 skyEdge=mix(vec3(.095,.154,.19),vec3(.39,.29,.145),smoothstep(.15,.83,normal.y));
            outgoingLight+=rim*skyEdge*.42 + diffuseColor.rgb*.085;
          }
          if (uStreetLampCount > 0 || uTorch.w > 0. || uReverseLeft.w > 0.) {
            outgoingLight += diffuseColor.rgb * streetLampAt(vStreetWorld, transformDirectionByInverseViewMatrix(normal, viewMatrix));
          }
          #include <opaque_fragment>
        `);
        if (portrait) portraitDiffuse(shader);
      };
      material.needsUpdate = true;
    }
  });
}
