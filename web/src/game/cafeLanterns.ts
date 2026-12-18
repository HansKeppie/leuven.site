import { MeshStandardMaterial, Vector2, Vector4 } from 'three';
import { werf } from '../../../shared/fittedFronts.ts';

// Match the two staggered strings in hogeschool_fronts.py. Each fragment
// needs only the two surrounding shades on each string. The falloff reaches
// zero before switching to the next pair, even while the wearer is walking.
export const lanterns = Array.from({ length: 32 }, (_, index) => {
  const row = index >> 4,
    i = index % 16;
  return new Vector4(
    -8.766 + i * 1.01 + row * 0.337,
    2.84 - 0.061 * (1 + Math.sin(i * 1.17)) + row * 0.042,
    row ? 0.677 : 1.302,
    (i + 2 * row) % 5,
  );
});
const canopy = { value: new Vector2(-100, 0) };
export function cafeLanterns(height: number, brightness: number) {
  canopy.value.set(height, brightness);
}
const c = Math.cos(werf.yaw).toFixed(8),
  s = Math.sin(werf.yaw).toFixed(8);
const pools = /* glsl */ `
uniform vec4 uShades[32];
vec3 lanternTint(float index) {
  if(index<.5)return vec3(1.,.51,.121);
  if(index<1.5)return vec3(1.,.097,.05);
  if(index<2.5)return vec3(1.,.275,.055);
  if(index<3.5)return vec3(1.,.69,.211);
  return vec3(.91,.065,.097);
}
vec3 lanternSpill(vec3 world,vec3 normal){
  mat2 basis=mat2(${c},${s},-${s},${c});
  vec2 coord=basis*(world.xz-vec2(${werf.x},${werf.z}));
  // Clip at the street face of the piers, the canopy and the kerb.
  if(coord.y<.062 || coord.y>3.74 || coord.x< -9.4 || coord.x>7.44)return vec3(0.);
  vec3 p=vec3(coord.x,world.y-uCafeLanterns.x,coord.y);
  if(p.y>3.17)return vec3(0.);
  vec2 side=basis*normal.xz;
  vec3 n=vec3(side.x,normal.y,side.y);
  vec3 glow=vec3(0.);
  for(int row=0;row<2;row++){
    int first=clamp(int(floor((p.x+8.766-float(row)*.337)/1.01)),0,14)+row*16;
    for(int i=0;i<2;i++){
      vec4 lamp=uShades[first+i];
      vec3 ray=lamp.xyz-p;
      float r2=max(.05,dot(ray,ray));
      float sideLight=1.-smoothstep(.15,1.01,abs(ray.x));
      float face=.21+.79*max(0.,dot(n,ray)*inversesqrt(r2));
      float falloff=(1.-smoothstep(2.1,7.65,r2))/(.69+r2);
      glow+=lanternTint(lamp.w)*face*falloff*sideLight;
    }
  }
  return glow*uCafeLanterns.y*.94;
}
`;

// Wrap the street lighting after its world position and skinning hooks
// have been attached. Do not spend a draw call or a street-lamp slot.
export function lanternFinish(surface: MeshStandardMaterial, shade = false) {
  const key = surface.customProgramCacheKey(),
    previous = surface.onBeforeCompile;
  surface.customProgramCacheKey = () => key + (shade ? '/lantern' : '/canopy');
  surface.onBeforeCompile = function (shader, renderer) {
    previous.call(this, shader, renderer);
    shader.uniforms.uCafeLanterns = canopy;
    if (!shade) shader.uniforms.uShades = { value: lanterns };
    const effect = shade
      ? `float facing=abs(dot(normal,normalize(vViewPosition)));
         float paper=smoothstep(.259,.36,diffuseColor.r);
         outgoingLight+=diffuseColor.rgb*uCafeLanterns.y*paper*(.86+1.12*facing*facing);`
      : 'if(uCafeLanterns.y>.001) outgoingLight+=diffuseColor.rgb*lanternSpill(vStreetWorld,normalize(transformDirectionByInverseViewMatrix(normal,viewMatrix)));';
    shader.fragmentShader =
      'uniform vec2 uCafeLanterns;\n' +
      (shade ? '' : pools) +
      shader.fragmentShader.replace('#include <opaque_fragment>', effect + '\n#include <opaque_fragment>');
  };
}

// Leave shared pedestrian materials intact. Keep the dye and skinning
// hooks on the local copy until the delivery ends.
export function deliverySurface(source: MeshStandardMaterial) {
  const copy = source.clone();
  copy.onBeforeCompile = source.onBeforeCompile;
  copy.customProgramCacheKey = () => source.customProgramCacheKey();
  lanternFinish(copy);
  return copy;
}
