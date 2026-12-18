import type { MeshStandardMaterial } from 'three';

// Integrate the visible fraction of each bar across the pixel. Keep the
// actual faces and gaps up close and blend in coverage as they get thin.
const grille = /* glsl */ `
  float slatCount(float y){
    const float metal=.067/.102;
    y=clamp(y,0.,28.);
    return floor(y)*metal+min(fract(y),metal);
  }
  vec3 slatColour(float lo,float hi){
    float fill=(slatCount(hi)-slatCount(lo))/(hi-lo);
    // Linear colours of the backing sheet and the silver blades.
    return mix(vec3(.036,.054,.072),vec3(.276,.321,.321),fill);
  }
`;
const timber = /* glsl */ `
  vec4 slatCount(float y){
    return clamp(y-vec4(0.,1.,2.,3.),0.,.08/.096);
  }
  vec3 slatColour(float lo,float hi){
    vec4 fill=(slatCount(hi)-slatCount(lo))/(hi-lo);
    return vec3(.314,.087,.034)*(fill.x+fill.w)+vec3(.191,.048,.023)*fill.y+
      vec3(.503,.165,.051)*fill.z+vec3(.042,.019,.012)*(1.-dot(fill,vec4(1.)));
  }
`;
export function filterSlats(m: MeshStandardMaterial, kind: 'grille' | 'timber') {
  const bank = kind === 'grille';
  m.customProgramCacheKey = () => kind + ' slats';
  m.onBeforeCompile = (shader) => {
    const coordinates = bank
      ? 'vec2((position.y-.60)/.102,1.-color.a)'
      : 'vec2((position.y+.045*position.x-2.938)/.096,finishKind)';
    shader.vertexShader =
      (bank ? '' : 'attribute float finishKind;\n') +
      'varying vec2 vSlat;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSlat=' + coordinates + ';');
    shader.fragmentShader =
      'varying vec2 vSlat;\n' +
      (bank ? grille : timber) +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float span=fwidth(vSlat.x);
      if(vSlat.y>.25 && span>.14){
        vec3 filtered=slatColour(vSlat.x-.5*span,vSlat.x+.5*span);
        diffuseColor.rgb=mix(diffuseColor.rgb,filtered,smoothstep(.14,.46,span));
      }
      diffuseColor.a=1.;
    `,
      );
  };
}
