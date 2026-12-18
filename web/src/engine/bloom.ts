// The coarsest level used to arrive all at once as the internal
// resolution crossed a power of two. Crossfade in variance (radius
// squared) and keep the total gain fixed as the number of levels changes.
export function bloomRange(w: number, h: number, levels: number) {
  const ratio = Math.min(w, h) / (8 * 2 ** levels);
  const last = levels === 1 ? 1 : Math.max(0, Math.min(1, (ratio * ratio - 1) / 3));
  return { last, gain: 5.4 / (levels - 1 + last), radius: Math.max(1, ratio * 0.5) };
}

export const bloomDown = /* glsl */ `
  uniform sampler2D t;
  uniform vec2 px;
  uniform float first;
  varying vec2 vUv;
  vec3 hdr(vec2 offset){
    return min(texture2D(t,vUv+offset*px).rgb,vec3(16.));
  }
  vec4 groupWeight(vec3 total){
    vec3 mean=.25*total;
    return vec4(mean,1.)/(1.+dot(mean,vec3(.3)));
  }
  void main(){
    if(first>.5){
      // Give a tiny moving light the same neighbours on both sides of
      // a pixel boundary. Limit outliers after each four-tap average.
      vec3 centre=hdr(vec2(0.));
      vec3 left=hdr(vec2(-2,0)), right=hdr(vec2(2,0));
      vec3 top=hdr(vec2(0,2)), bottom=hdr(vec2(0,-2));
      vec4 sum=groupWeight(centre+left+top+hdr(vec2(-2,2)))
              +groupWeight(centre+right+top+hdr(vec2(2,2)))
              +groupWeight(centre+left+bottom+hdr(vec2(-2,-2)))
              +groupWeight(centre+right+bottom+hdr(vec2(2,-2)));
      // Keep four fifths of the nominal weight on the inner box.
      sum+=16.*groupWeight(hdr(vec2(-1,1))+hdr(vec2(1,1))+hdr(vec2(-1,-1))+hdr(vec2(1,-1)));
      gl_FragColor=vec4(sum.rgb/sum.a,1.);
      return;
    }
    vec3 colour=vec3(0.);
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
      float k=(x==0?2.:1.)*(y==0?2.:1.);
      colour+=texture2D(t,vUv+vec2(x,y)*px).rgb*k;
    }
    gl_FragColor=vec4(colour/16.,1.);
  }`;
