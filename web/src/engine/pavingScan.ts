export const pavingScan = /* glsl */ `
// The two columns of this matrix are the world-XZ directions of increasing U and V.
const mat2 paverAxes=mat2(.8660254,.5,-.5,.8660254);
struct Pavement { vec2 slope; float roughness; float ao; };
Pavement pavementData(vec4 packedMap,mat2 axes){
  vec2 xy=packedMap.rg*2.-1.;
  float nz=sqrt(max(.05,1.-dot(xy,xy)));
  return Pavement(axes*(xy/nz),packedMap.b,clamp((packedMap.a*255.-128.)/127.,0.,1.));
}
vec2 pavingUV(vec2 world){return transpose(paverAxes)*world/2.5;}
`;
