import * as T from 'three';
import { rainCover } from '../engine/rainCover.ts';

// The water film and its close-up view of the street must disappear at
// exactly the same instant, including the first pass after a dry spell.
export const outward = 0.64,
  returning = 0.72;
export const growth = /* glsl */ `
  uniform float clock,previous,wet,mode;
  float dropGrowth(vec4 bead) {
    float f=bead.w;
    if(f<0. || mode==0.)return 1.;
    float first=f*${outward},last=${outward + returning}-f*${returning};
    float elapsed=clock-(clock>=last?last:first);
    if(clock<first)elapsed=previous>0.?clock+previous-last:1000.;
    return mode<0.?0.:smoothstep(.04,.44+bead.z*78.,elapsed*wet);
  }
`;

// Index the larger drops once, keeping the smaller device's subset first.
export function windLens(film: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>) {
  const beads = film.geometry.getAttribute('bead');
  const data = [];
  let mini = 0;
  for (let i = 2; i < beads.count; i++) {
    if (beads.getZ(i) < 0.004) continue;
    data.push(beads.getX(i), beads.getY(i), beads.getZ(i), beads.getW(i));
    if (i < 2 + (beads.count - 2) / 2) mini++;
  }
  const geometry = new T.InstancedBufferGeometry();
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute('position', film.geometry.attributes.position.clone());
  geometry.setAttribute('bead', new T.InstancedBufferAttribute(new Float32Array(data), 4));
  geometry.boundingSphere = film.geometry.boundingSphere!.clone();
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: {
      ...film.material.uniforms,
      city: { value: null },
      depth: { value: null },
      exposure: { value: 1 },
    },
    vertexShader: `
      ${rainCover}
      ${growth}
      attribute vec4 bead;
      varying vec2 uvDrop;
      varying float strength;
      void main(){
        float opacity=dropGrowth(bead);
        strength=smoothstep(.004,.0056,bead.z)*opacity*min(1.,wet*2.);
        uvDrop=position.xy;
        vec4 local=vec4(bead.xy+position.xy*bead.z*sqrt(opacity),.002,1.);
        if(strength<=0.||underCover((modelMatrix*local).xyz)){gl_Position=vec4(2.,2.,2.,1.);return;}
        gl_Position=projectionMatrix*modelViewMatrix*local;
      }`,
    fragmentShader: `
      varying vec2 uvDrop;
      varying float strength;
      uniform sampler2D city;
      uniform highp sampler2D depth;
      uniform float exposure;
      void main(){
        vec2 px=1./vec2(textureSize(depth,0));
        vec2 at=gl_FragCoord.xy*px;
        float radius=length(uvDrop);
        // Screen-space radius and orientation remain correct when looking
        // sideways. Reject differences smaller than a pixel on the glass.
        float size=1./max(.001,length(fwidth(uvDrop)));
        vec2 offset=vec2(dot(uvDrop,dFdx(uvDrop)),dot(uvDrop,dFdy(uvDrop)))*size;
        // A bead inverts a small patch of street around its centre.
        vec2 source=at-offset*px*min(34.,.044/px.y+size);
        float edge=min(min(source.x,source.y),min(1.-source.x,1.-source.y));
        if(radius>=.94||edge<=.0||size<=.72)discard;
        // Never paint over the mirror or borrow its image. Both depth
        // reads refer to the full-size view, before the water overlay.
        if(texture2D(depth,at).x<gl_FragCoord.z||texture2D(depth,source).x<gl_FragCoord.z)discard;
        vec3 street=texture2D(city,source).rgb*exposure;
        float lamp=max(street.r,max(street.g,street.b));
        vec3 colour=sqrt(street/(.42+street));
        float a=(1.-smoothstep(.47,.94,radius))*smoothstep(.72,1.8,size)*smoothstep(0.,.016,edge);
        gl_FragColor=vec4(colour,a*strength*(.26+.54*smoothstep(.15,1.3,lamp)));
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Lights in windscreen drops';
  mesh.matrixAutoUpdate = false;
  return {
    mesh,
    draw(r: T.WebGLRenderer, cam: T.PerspectiveCamera, colour: T.Texture, depth: T.DepthTexture, exposure: number) {
      if (!film.visible || !film.parent?.visible || material.uniforms.mode.value !== 1) return;
      const u = material.uniforms;
      u.city.value = colour;
      u.depth.value = depth;
      u.exposure.value = exposure;
      mesh.matrix.copy(film.matrixWorld);
      mesh.matrixWorldNeedsUpdate = true;
      geometry.instanceCount = film.geometry.instanceCount < beads.count ? mini : data.length / 4;
      r.render(mesh, cam);
    },
    dispose() {
      material.dispose();
      geometry.dispose();
    },
  };
}
