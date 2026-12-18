import { MeshBasicMaterial, Mesh, Vector2, type Scene } from 'three';
import type { MeshStandardMaterial } from 'three';
import { domusPlan } from '../../../shared/domus.ts';
import { U } from '../engine/env.ts';

const emptyPlaces = new WeakMap<MeshStandardMaterial, Vector2>();

export function setEmptyPlace(scene: Scene, setting?: { x: number; plate: number }) {
  const mesh = scene.getObjectByName('Domus_Room');
  if (mesh instanceof Mesh) emptyPlaces.get(mesh.material)?.set(setting?.x ?? 0, setting?.plate ?? 0);
}

// All six tables share the same place settings and chair spacing.
// Fold the floor into one bay to evaluate the contacts below their
// legs, avoiding a texture upload or a light per table.
export function taproomLight(surface: MeshStandardMaterial) {
  const empty = new Vector2();
  emptyPlaces.set(surface, empty);
  surface.customProgramCacheKey = () => 'Domus chandeliers';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uEmptyPlace = { value: empty };
    shader.uniforms.uDusk = U.uLamps;
    shader.uniforms.uOak = U.uNoise;
    shader.vertexShader =
      'varying vec3 vTaproom;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTaproom=position;');
    shader.fragmentShader =
      'varying vec3 vTaproom; uniform vec2 uEmptyPlace; uniform float uDusk; uniform sampler2D uOak;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vTaproom-vec3(0.,${domusPlan.floor},0.);
      // Only a plate lies within 14 cm of its centre, above the placemat.
      if(uEmptyPlace.x!=0. && p.y>.7967 && p.y<.827 && distance(p.xz,uEmptyPlace)<.14) discard;
      float bay=clamp(floor((-p.z-.915)/2.49),0.,p.x>0.?1.:3.);
      vec2 q=abs(vec2(p.x-(p.x>0.?1.59:-1.64),p.z+2.16+bay*2.49));
      float edge=min(2.4-abs(p.x),p.z+12.32);
      float shade=.58+.42*smoothstep(.04,.43,edge);
      float grain=texture2D(uOak,(p.xz+p.y*vec2(.16,1.))*vec2(.23,1.75)).r;
      if(p.y<.008 && p.y>-.005){
        vec2 tile=fract((p.xz+vec2(.16,0.))/.32);
        vec2 cell=min(tile,1.-tile);
        float grout=smoothstep(.0,.022,min(cell.x,cell.y));
        float tileTone=texture2D(uOak,floor(p.xz/.32+vec2(.5,0.))*.117).r;
        diffuseColor.rgb*=(.66+.6*tileTone)*mix(.44,1.,grout);
        float legs=length(q-vec2(.418,.412));
        legs=min(legs,length(vec2(q.x-.194,abs(q.y-.736)-.191)));
        shade*=.42+.58*smoothstep(.0,.128,legs);
        shade*=.53+.47*smoothstep(.27,.89,length(q*vec2(1.,.68)));
        shade*=.31+.69*smoothstep(.05,.58,min(p.z+10.62,length(max(vec2(1.12-p.x,abs(p.z+7.87)-1.87),0.))));
      }
      diffuseColor.rgb*=shade*(.65+.57*grain);
      float bar=length((p-vec3(.52,1.97,-11.33))*vec3(.39,.92,.72));
      float table=length(vec3(q,p.y-2.27));
      float ring=length(p-vec3(-.4,3.41,-7.96));
      float pools=.62*(1.-smoothstep(.2,2.67,min(table,bar)));
      pools+=.73*(1.-smoothstep(.61,3.99,ring));
      float daylight=(1.-uDusk)*(1.-smoothstep(.0,4.7,-p.z));
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.86,.78,.62)*(.23+pools)+vec3(.35,.38,.43)*daylight);`,
      );
  };
}

// A narrow strip of each brass shade shows in the curved glass. Keep
// both light positions in the rack's local frame, as in domus.py.
export function hangingGlass() {
  const glass = new MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true });
  glass.customProgramCacheKey = () => 'Domus stemware';
  glass.onBeforeCompile = (shader) => {
    shader.uniforms.uDusk = U.uLamps;
    const varying = 'varying vec3 vRack, vRackEye, vRackNormal;\n';
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vRack=position-vec3(0.,${domusPlan.floor},0.);
        vRackEye=(cameraPosition-(modelMatrix*vec4(position,1.)).xyz)*mat3(modelMatrix);
        vRackNormal=normal;`,
      );
    shader.fragmentShader =
      varying +
      `
      uniform float uDusk;
      float shadeReflection(vec3 n,vec3 eye,float x){
        vec3 light=vec3(x,2.156,-10.241)-vRack;
        vec3 halfRay=normalize(eye+normalize(light));
        // The tall bulb stretches vertically on the bowl and stem.
        vec3 delta=(n-halfRay)*vec3(1.,.24,1.);
        float d=dot(delta,delta);
        float blur=min(.015,fwidth(d)*.48);
        return (1.-smoothstep(.0004,.006+blur,d))/(1.+.38*dot(light,light));
      }
      ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 n=normalize(vRackNormal), eye=normalize(vRackEye);
        float glint=shadeReflection(n,eye,-.78)+shadeReflection(n,eye,1.82);
        float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
        float rim=1.-smoothstep(.002,.006,abs(vRack.y-2.022));
        float highlight=glint*(.81+.47*uDusk);
        outgoingLight=diffuseColor.rgb*(.28+edge*.51+rim*.36)+vec3(2.4,1.89,1.15)*highlight;
        diffuseColor.a=clamp(.092+.56*edge+.41*rim+highlight,0.,.97);
        #include <opaque_fragment>`,
      );
  };
  return glass;
}
