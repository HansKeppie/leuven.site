import { DataTexture, LinearFilter, RedFormat } from 'three';
import { trailSections, trailDistanceSq, trailWidth } from '../../../shared/finse.ts';

// A single filtered 8-bit distance field shared by all ground layers.
// Work only inside each section's bounds. A value of zero is off-trail.
const left = -875,
  top = 1180,
  scale = 3,
  width = 348 * scale,
  height = 300 * scale;
const edge = trailWidth / 2;
let texture: DataTexture | undefined;

export function trailTexture() {
  if (texture) return texture;
  const data = new Uint8Array(width * height);
  for (const part of trailSections) {
    const { x, z, dx, dz } = part;
    const minX = Math.floor((x + Math.min(0, dx) - left - 2 * edge) * scale);
    const maxX = Math.ceil((x + Math.max(0, dx) - left + 2 * edge) * scale);
    const minZ = Math.floor((z + Math.min(0, dz) - top - 2 * edge) * scale);
    const maxZ = Math.ceil((z + Math.max(0, dz) - top + 2 * edge) * scale);
    for (let j = minZ; j <= maxZ; j++)
      for (let i = minX; i <= maxX; i++) {
        const d = Math.sqrt(trailDistanceSq(left + (i + 0.5) / scale, top + (j + 0.5) / scale, part));
        const k = j * width + i;
        data[k] = Math.max(data[k], Math.round(255 * (1 - d / (edge * 2))));
      }
  }
  texture = new DataTexture(data, width, height, RedFormat);
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const finsePaint = /* glsl */ `
uniform sampler2D uFinse;
vec3 woodchips(vec2 p,vec3 base,float rough,float px){
 vec2 uv=(p-vec2(${left}.,${top}.))/vec2(${width / scale}.,${height / scale}.);
 if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return base;
 float trail=texture2D(uFinse,uv).r;
 if(trail<.21)return base;
 float aa=clamp(.015+px*.26,.02,.28);
 float fringe=.5+(noise(p*2.35)-.5)*.084;
 float fill=smoothstep(fringe-aa,fringe+aa,trail);
 vec3 bark=mix(vec3(.135,.068,.033),vec3(.335,.204,.107),smoothstep(.48,.72,trail));
 float flecks=0.;
 if(px<.14){
   // Two overlapping layers of short, randomly turned chips.
   for(int i=0;i<2;i++){
     vec2 grid=p*(i==0?11.:15.)+float(i)*.67;
     vec2 q=fract(grid)-.5;
     float seed=h21(floor(grid));
     vec2 dir=vec2(cos(seed*6.28),sin(seed*6.28));
     float chip=length(vec2(dot(q,dir),dot(q,vec2(-dir.y,dir.x))*3.));
     flecks+=(1.-smoothstep(.24,.48,chip))*(fract(seed*17.)-.42);
   }
 }
 bark*=.56+.56*rough+.26*noise(p*5.)+.895*flecks*(1.-smoothstep(.018,.14,px));
 return mix(base,bark,fill);
}
`;
