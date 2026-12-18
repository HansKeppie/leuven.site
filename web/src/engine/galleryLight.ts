import { CITY } from '../../../shared/city.ts';
import { arcadeDatum, brusselsestraat as gallery } from '../../../shared/marketGallery.ts';

// One local approximation of sky occlusion and light from the brick
// buildings opposite the three bays. Use the same coordinates on the
// moving character, the stone and the ground. No atlas or tile data.
const bay = gallery.piers[2] - gallery.piers[1];
const yaw = (gallery.bearing * Math.PI) / 180;
export const galleryLight =
  CITY.id === 'leuven'
    ? /* glsl */ `
vec3 galleryFill(vec3 world,vec3 n,vec3 sun){
  vec3 p=world-vec3(${gallery.x},${arcadeDatum.toFixed(3)},${gallery.z});
  if(dot(p,p)>81.)return vec3(1.);
  const vec2 opening=vec2(${Math.sin(yaw).toFixed(7)},${(-Math.cos(yaw)).toFixed(7)});
  float along=abs(dot(p.xz,vec2(opening.y,-opening.x)));
  float outwards=dot(p.xz,opening);
  float mask=(1.-smoothstep(3.35,${(gallery.width * 0.5 + 0.52).toFixed(3)},along))
            *smoothstep(-.34,.19,outwards)*(1.-smoothstep(.76,${gallery.depth + 0.62},outwards))
            *smoothstep(-.86,-.36,p.y)*(1.-smoothstep(5.3,6.38,p.y));
  if(mask<=0.)return vec3(1.);
  // Each pier screens some of the brick opposite. Read the cloud cover
  // on that side of the street, where the sunlight first hits the wall.
  const float bay=${bay.toFixed(3)};
  float post=abs(fract(along/bay+.5)-.5);
  float aperture=1.-.39*smoothstep(.15,.5,post);
  float light=cloudLight(world+vec3(opening.x,0.,opening.y)*14.);
  // The roof hides more sky from upward-facing surfaces. The openings
  // admit warm daylight onto the inner wall and underside of each arch.
  float sky=.37+.12*n.y+.09*smoothstep(2.,5.,p.y);
  float facing=clamp(.65+.4*dot(n.xz,opening)-.14*n.y,.12,1.);
  vec3 brick=vec3(.56,.29,.15)*sun/max(1.75,sun.r);
  return vec3(1.)+mask*(brick*(facing*aperture*light)-sky);
}
`
    : 'vec3 galleryFill(vec3 world,vec3 n,vec3 sun){return vec3(1.);}';
