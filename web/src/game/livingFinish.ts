import * as T from 'three';
import { U } from '../engine/env.ts';
import { carPaint } from './carPaint.ts';
import { streetModel } from './streetModel.ts';

export const finish = {
  wood: 1,
  stone: 2,
  cloth: 3,
  enamel: 4,
  glass: 5,
  rubber: 6,
  chrome: 7,
  rust: 8,
  paintwork: 9,
  headlamp: 10,
  tailLight: 11,
  // Vertex finishes written by bake/characters/cyclists.py.
  skin: 12,
  hair: 13,
  helmet: 14,
  outerwear: 15,
  cycleFront: 16,
  cycleRear: 17,
  ankleTape: 18,
} as const;

// Wrap the corners of a box without adding triangles to the large flat faces.
export function bevel(w: number, h: number, d: number, r: number) {
  const g = new T.BoxGeometry(w, h, d, 3, 3, 3);
  const p = g.getAttribute('position'),
    n = g.getAttribute('normal');
  const inner = new T.Vector3(w, h, d).multiplyScalar(0.5).addScalar(-r);
  const a = new T.Vector3(),
    b = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i);
    b.set(Math.sign(a.x) * inner.x, Math.sign(a.y) * inner.y, Math.sign(a.z) * inner.z);
    a.set(
      Math.abs(a.x) > w * 0.4 ? Math.sign(a.x) : 0,
      Math.abs(a.y) > h * 0.4 ? Math.sign(a.y) : 0,
      Math.abs(a.z) > d * 0.4 ? Math.sign(a.z) : 0,
    ).normalize();
    b.addScaledVector(a, r);
    p.setXYZ(i, b.x, b.y, b.z);
    n.setXYZ(i, a.x, a.y, a.z);
  }
  return g;
}

export function propModel(close = true) {
  const m = streetModel();
  function box(x: number, y: number, z: number, w: number, h: number, d: number, c: string, surface = 0) {
    const shortest = Math.min(w, h, d);
    if (close && shortest >= 0.03 && Math.max(w, h, d) > 0.16) {
      m.paint(bevel(w, h, d, Math.min(0.018, shortest * 0.19)).translate(x, y, z), c, surface);
    } else m.box(x, y, z, w, h, d, c, surface);
  }
  return { ...m, box };
}

// One repeatable, mip-filtered noise tile. Each channel has a different scale,
// from sand-sized pits to broad stains. All props share it within a street session.
function weathering() {
  const size = 256,
    data = new Uint8Array(size * size * 4);
  let state = 31337;
  for (let c = 0; c < 4; c++) {
    const n = size >> (c * 2),
      field = new Float32Array(n * n);
    for (let i = 0; i < field.length; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      field[i] = state / 4294967296;
    }
    const at = (x: number, y: number) => field[(x % n) + (y % n) * n];
    for (let i = 0; i < size * size; i++) {
      const x = ((i % size) * n) / size,
        y = (Math.floor(i / size) * n) / size,
        u = Math.floor(x),
        v = Math.floor(y);
      const a = T.MathUtils.smootherstep(x - u, 0, 1),
        b = T.MathUtils.smootherstep(y - v, 0, 1);
      data[i * 4 + c] =
        255 *
        T.MathUtils.lerp(
          T.MathUtils.lerp(at(u, v), at(u + 1, v), a),
          T.MathUtils.lerp(at(u, v + 1), at(u + 1, v + 1), a),
          b,
        );
    }
  }
  const tex = new T.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}
let tile: T.DataTexture | undefined,
  users = 0;
export function propMaterial(reach = 0) {
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const grain = (tile ??= weathering());
  users++;
  material.addEventListener('dispose', function release() {
    material.removeEventListener('dispose', release);
    if (--users === 0) {
      grain.dispose();
      tile = undefined;
    }
  });
  material.customProgramCacheKey = () => 'leuven-props-8-' + reach;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCycleLight = U.uLamps;
    shader.uniforms.uPatina = { value: grain };
    shader.vertexShader =
      'attribute float finishKind; varying vec4 vProp;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   vProp=vec4(position,finishKind);
   `,
      );
    shader.fragmentShader =
      carPaint +
      'uniform sampler2D uPatina; uniform float uCycleLight; varying vec4 vProp;\n' +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
   #include <normal_fragment_maps>
   float kind=floor(vProp.w+.5);
   vec3 localPos=vProp.xyz;
   // Object coordinates keep scratches fixed on a tilted or overturned model.
   vec2 st=vec2(localPos.x+.68*localPos.z,localPos.y+.52*localPos.z-.12*localPos.x);
   float closeFade=1.-smoothstep(8.,24.,length(vViewPosition));
   vec4 grit=texture2D(uPatina,st*1.72);
   vec4 stain=texture2D(uPatina,st*.49);
   float pits=dot(grit.rgb-.5,vec3(.39,.21,.17));
   float dust=clamp(.65*stain.a+.35*grit.b-.16*localPos.y,0.,1.);
   float relief=.0008*pits;
   if(kind<9.)diffuseColor.rgb*=max(.42,1.+pits+.27*(stain.a-.5));
   if(kind==1.){
     vec2 board=vec2(localPos.x+.4*localPos.z,localPos.y+localPos.z);
     vec4 fibre=texture2D(uPatina,board*vec2(.55,7.)+stain.b*.12);
     float line=dot(fibre.rgb-.5,vec3(.32,.54,.42));
     diffuseColor.rgb*=1.+line-.21*dust;
     relief+=line*.0019;
   }else if(kind==3.){
     vec2 weave=sin(st*1120.)*(1.-smoothstep(.001,.006,length(fwidth(st))));
     diffuseColor.rgb*=.99+.08*(weave.x+weave.y)-.23*dust;
     relief+=.00024*(weave.x+weave.y);
   }else if(kind==4. || kind==8.){
     float chip=smoothstep(.578,.682,.28*grit.g+.13*grit.r+.32*stain.b+.27*grit.a+(kind==8.?.18:0.));
     float roadDirt=(1.-smoothstep(.15,.64,localPos.y+.21*(grit.b-.52)+.23*(stain.a-.48)))*(.25+.55*grit.g);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.186,.068,.025)*(.36+grit.r),chip);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.131,.091,.062)*(.55+grit.r),roadDirt);
     roughnessFactor=.33+.43*dust+.18*chip;metalnessFactor=.19;
     relief-=.0015*chip;
   }else if(kind>=9. && kind<=11.){
     roughnessFactor=.22+.055*dust;metalnessFactor=kind==9.?.24:.08;
     relief*=.06;
   }else if(kind==12.){
     roughnessFactor=.67;relief=0.;
   }else if(kind==13.){
     roughnessFactor=.86;relief=.0001*pits;
   }else if(kind==14.){
     roughnessFactor=.32;relief=0.;
   }else if(kind==15.){
     diffuseColor.rgb*=1.+.14*pits;
     roughnessFactor=.85;relief=.00014*pits;
   }else if(kind==5.){
     roughnessFactor=.19+.36*dust;
     relief*=.06;
   }else if(kind==7.){
     roughnessFactor=.28+.25*dust;metalnessFactor=.58;
   }else if(kind==6.)roughnessFactor=.94;
   diffuseColor.rgb*=mix(.72,1.,smoothstep(.0,.28,localPos.y));
   vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
   vec3 s=cross(dy,normal),t=cross(normal,dx);
   float det=dot(dx,s);
   vec3 slope=dFdx(relief)*s+dFdy(relief)*t;
   // A shallow crown on the stamped lower panels bends the sky line
   // across doors and wings. The height gradient stays in vehicle space
   // while the chassis leans or a door swings open.
   vec3 panelUp=dFdx(localPos.y)*s+dFdy(localPos.y)*t;
   if(kind==${finish.paintwork}.){
     float crown=(.275*smoothstep(.57,.905,localPos.y)-.06*(1.-smoothstep(.20,.49,localPos.y)))
                 *(1.-smoothstep(.895,1.04,localPos.y));
     slope-=crown*panelUp;
   }
   normal=normalize(normal-closeFade*sign(det)*slope/max(1e-8,abs(det)));
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
   vec3 reflected=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float skySpan=fwidth(reflected.y);
   if(kind==5. || kind==7. || kind==4. || kind==9. || kind==14.){
     float NoV=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     if(kind==${finish.paintwork}.){
       vec3 n=transformDirectionByInverseViewMatrix(normal,viewMatrix);
       outgoingLight=coatResponse(outgoingLight,vStreetWorld,n,reflected,NoV,dust,geometryRoughness,streetVisibility);
     }else{
       float fresnel=pow(1.-NoV,3.);
       float skyline=smoothstep(.03,.24,reflected.y+.065*sin(reflected.x*27.)+.045*sin(reflected.z*53.));
       if(kind==7.){
         // Thin tubes can reflect both ground and sky in one pixel.
         // Only the vertical spread of the reflected ray crosses the horizon.
         float edge=min(.85,.42*skySpan);
         skyline=mix(skyline,smoothstep(.03-edge,.24+edge,reflected.y),smoothstep(.025,.25,edge));
       }
       vec3 env=mix(uGndCol*.33,uSkyCol,skyline);
       if(kind==14.)outgoingLight+=env*(.024+.16*fresnel);
       else outgoingLight+=env*(kind==5.?.24+.39*fresnel:kind==7.?.29:.042+.12*fresnel)*(1.-dust*.7);
     }
   }else if(kind==10. || kind==11.){
     outgoingLight+=diffuseColor.rgb*(kind==10.?1.6:.83);
   }else if(kind==${finish.cycleFront}. || kind==${finish.cycleRear}.){
     vec3 lens=kind==${finish.cycleFront}.?vec3(6.,5.3,3.8):vec3(3.1,.078,.024);
     outgoingLight+=lens*uCycleLight;
   }else if(kind==${finish.ankleTape}. && uTorch.w>0.){
     // Return the beam towards its source as the stitched band follows the shin.
     vec3 ray=vStreetWorld-uTorch.xyz;
     float d2=max(.01,dot(ray,ray));
     vec3 dir=ray*inversesqrt(d2);
     float beam=streetBeam(dir,dot(dir,uTorchDir))*uTorch.w/(16.+d2);
     vec3 n=transformDirectionByInverseViewMatrix(normal,viewMatrix);
     float facing=smoothstep(.05,.46,dot(-dir,n));
     float back=smoothstep(.957,.998,dot(normalize(vStreetWorld-cameraPosition),dir));
     outgoingLight+=vec3(.94,1.,.84)*2.6*facing*back*(1.-smoothstep(1225.,2500.,d2))*beam/(.5+beam);
   }
   ${reach ? `if(length(vViewPosition)>${reach}.0-9.*fract(dot(gl_FragCoord.xy,vec2(.75487766,.56984029)))) discard;` : ''}
   #include <opaque_fragment>
   `,
        );
  };
  return material;
}
