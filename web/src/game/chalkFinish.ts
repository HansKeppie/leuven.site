import { CustomBlending, MeshStandardMaterial, OneMinusSrcAlphaFactor, ZeroFactor } from 'three';
import { U } from '../engine/env.ts';
import { pavingScan } from '../engine/pavingScan.ts';

// Deposited chalk catches on the crowns of the stones. The gates share
// their UVs and relief with the ground, even when the ride is reversed.
export function chalkFinish() {
  const mat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    transparent: true,
    // The street HDR alpha channel carries puddle film. Absorbed water
    // reduces that film on the chalk without adding a fresh reflection.
    blending: CustomBlending,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneMinusSrcAlphaFactor,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mat.customProgramCacheKey = () => 'Grote Markt chalk 1';
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uSettsRelief: U.uSettsRelief,
      uStreetMaterials: U.uStreetMaterials,
      uWet: U.uWet,
    });
    shader.vertexShader =
      'attribute vec4 stroke; varying vec4 vStroke;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vStroke = stroke;');
    shader.fragmentShader =
      /* glsl */ `
      varying vec4 vStroke;
      uniform sampler2D uSettsRelief;
      uniform float uStreetMaterials, uWet;
      ${pavingScan}
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
        #include <color_fragment>
        vec2 uv=pavingUV(vStreetWorld.xz);
        Pavement stone=Pavement(vec2(0.),1.,1.);
        if(uStreetMaterials>.5) stone=pavementData(texture2D(uSettsRelief,uv),paverAxes);
        // Pixel footprint along each axis of a stroke. At a grazing
        // angle fade the small grains and keep the count bars legible.
        vec2 px=max(vec2(.001),fwidth(vStroke.xy));
        float closeUp=1.-smoothstep(.004,.033,max(px.x,px.y));
        float grain=texture2D(uNoise,vStreetWorld.xz*.57).r;
        float crown=smoothstep(.15,.94,stone.ao);
        float wet=clamp(uWet,0.,1.);
        float wear=(.003+.006*wet)*closeUp*(1.-grain);
        vec2 radius=vStroke.zw-wear;
        vec2 lo=clamp(.5+(-radius-vStroke.xy)/px,0.,1.);
        vec2 hi=clamp(.5+(radius-vStroke.xy)/px,0.,1.);
        vec2 coverage=hi-lo;
        float gaps=mix(.63,1.,crown);
        diffuseColor.a*=coverage.x*coverage.y*mix(.94,gaps,closeUp);
        diffuseColor.rgb*=(1.-wet*(.19+.14*(1.-crown)))*mix(1.,.84+.25*grain,closeUp);
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          /* glsl */ `
        #include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.49+.18*stone.roughness,wet);
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
        #include <normal_fragment_maps>
        normal=normalize(normal+mat3(viewMatrix)*vec3(stone.slope.x,0.,stone.slope.y)*(.63*closeUp));
      `,
        );
  };
  return mat;
}
