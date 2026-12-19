import type { MeshStandardMaterial, Vector2 } from 'three';
import { diners } from './benchOrders.ts';

// The room is modelled with +X along the front window. The meal boxes
// face the diners when they land, with their long edge along that axis.
export const tableU = 1.974;
const cartonRadius = /* glsl */ `
  float cartonShade(vec2 p, float softness) {
    vec2 gap=abs(p)-vec2(.094,.123);
    float d=length(max(gap,vec2(0.)));
    return .44*(1.-smoothstep(.0,.014,d))+.28*(1.-smoothstep(.0,softness,d));
  }
`;

export const tableShade = /* glsl */ `
  uniform vec2 uPepasServed;
  ${cartonRadius}
  float tableContact(vec3 p) {
    if(abs(p.y-.787)>.001 || max(uPepasServed.x,uPepasServed.y)<=0.)return 0.;
    vec2 dist=abs(vec2(p.z)-vec2(${diners.map((v) => v.table).join(',')}));
    float served=dist.x<dist.y?uPepasServed.x:uPepasServed.y;
    return served*cartonShade(vec2(min(dist.x,dist.y),p.x-${tableU}),.071);
  }
`;

export const trayBase = 1,
  trayPaper = 2;

// Only the existing metalwork and the inside floor of each carton receive
// these contacts. Capsule ends soften the space between the fingers.
export function shadeTray(material: MeshStandardMaterial, lifted: Vector2) {
  material.customProgramCacheKey = () => 'Pepas tray 1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPepasLifted = { value: lifted };
    shader.vertexShader =
      'attribute float finishKind; varying vec4 vMeal;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vMeal=vec4(position,finishKind);',
      );
    shader.fragmentShader =
      /* glsl */ `
      varying vec4 vMeal;
      uniform vec2 uPepasLifted;
      ${cartonRadius}
      float mealContact(vec4 p) {
        if(p.w<.5 || p.y<.001)return 0.;
        if(p.w>1.5){
          vec2 cup=p.xz-vec2(-.012,-.076);
          float sauce=1.-smoothstep(.029,.052,length(cup));
          vec2 pile=p.xz-vec2(-.009,.035);
          float food=1.-smoothstep(.053,.102,length(pile*vec2(.96,1.14)));
          return .65*sauce+.36*food;
        }
        float carried=1.-(p.x>0.?uPepasLifted.x:uPepasLifted.y);
        float box=abs(p.y-.008)<.0001?cartonShade(vec2(abs(p.x)-.108,p.z),.036)*carried:0.;
        vec2 grip=abs(p.xz)-vec2(.219,.037);
        float hand=.44*(1.-smoothstep(.0,.045,length(vec2(grip.x,max(0.,grip.y)))));
        return max(box,hand);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      diffuseColor.rgb*=1.-mealContact(vMeal);
    `,
      );
  };
}
