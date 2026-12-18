import { Vector2, Vector4, type Material, type MeshStandardMaterial } from 'three';
import { hearth, type Pizza } from './pizza.ts';
import { baraccaPlan } from '../../../shared/baracca.ts';
import { U } from '../engine/env.ts';

// One phase for the real flame geometry and its light on the hearth.
// Each harmonic completes a whole number of turns before the wrap.
export function ovenFire() {
  const phase = { value: 0 };
  const heat = { value: 1 };
  const pizza = { value: new Vector4(0, 0, -1, -1) };
  const rise = { value: new Vector2(1, 1) };
  function puff(heat: number) {
    const t = Math.min(1, heat / 3);
    return t * t * (3 - 2 * t);
  }
  return {
    phase,
    heat,
    pizza,
    rise,
    bake(pie?: Pizza, dt = 0) {
      if (!pie) {
        pizza.value.set(0, 0, -1, -1);
        rise.value.set(1, 1);
        return;
      }
      const [a, b] = pie.heat;
      pizza.value.set(pie.slide, pie.angle, a, b);
      // Practice heat arrives in discrete steps. Let each edge expand
      // gradually, except on reset or with motion disabled.
      const k = dt > 0 && (a || b) ? -Math.expm1(-12 * dt) : 1;
      rise.value.x += (puff(a) - rise.value.x) * k;
      rise.value.y += (puff(b) - rise.value.y) * k;
    },
    advance(dt: number) {
      if (dt <= 0) return;
      const t = (phase.value + (dt * Math.PI) / 8) % (2 * Math.PI);
      phase.value = t;
      heat.value = 1 + 0.16 * Math.sin(t * 13) + 0.09 * Math.sin(t * 27) + 0.05 * Math.sin(t * 41);
    },
  };
}

type Fire = ReturnType<typeof ovenFire>;

// The oven shares a mesh with the pendants. All flame vertices are
// behind the mouth of the arch, to the left of the first bulb.
export function ovenFlames(surface: Material, fire: Fire) {
  surface.customProgramCacheKey = () => 'Baracca oven';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uFlicker = fire.phase;
    shader.uniforms.uHeat = fire.heat;
    shader.vertexShader =
      'uniform float uFlicker, uHeat; varying vec2 vFlame;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vFlame = vec2(0.);
      if(position.x < -3.8) {
        float h = max(0.,position.y-${(1.305 + baraccaPlan.floor).toFixed(3)});
        float x = position.x + 4.284;
        float draft = sin(17.*uFlicker+8.*x-24.*h);
        float curl = sin(31.*uFlicker-23.*x+2.*h);
        float rise = .95+.22*curl+.09*draft+.41*(uHeat-1.);
        transformed.x += h*(.17*draft+.057*curl+.11*sin(9.*uFlicker));
        transformed.y += h*(rise-1.);
        transformed.z += h*.067*draft;
        vFlame = vec2(1.,h*rise);
      }`,
      );
    shader.fragmentShader =
      'uniform float uHeat; varying vec2 vFlame;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(vFlame.x>.5){
        float core = smoothstep(.16,.54,diffuseColor.g);
        float tip = smoothstep(.01,.33,vFlame.y);
        vec3 base = mix(vec3(2.4,.51,.044),vec3(3.12,1.66,.35),core);
        outgoingLight = mix(base,vec3(1.62,.091,.012),tip)*uHeat;
      }
      #include <opaque_fragment>`,
      );
  };
}

const dough = /* glsl */ `
uniform vec2 uRise;
varying float vBlister;
// The uneven spacing follows the original dough, even mid-turn.
// Sample the same ridge for the silhouette and the light it blocks.
float blister(vec2 edge) {
  float a = atan(edge.y, edge.x);
  float wave = .5 + .5*cos(13.*a+1.6*sin(3.*a)-.81*cos(5.*a));
  float lift = mix(uRise.x,uRise.y,smoothstep(-.072,.072,edge.y));
  float size = .81 + .19*sin(7.*a+1.);
  return lift*size*smoothstep(.15,1.,wave);
}
`;

// Reuse the spacing in the mesh to light all the bays in one pass.
// A matching noise sample veers across the top and edge of the stone.
export function counterLight(surface: MeshStandardMaterial, fire: Fire) {
  surface.customProgramCacheKey = () => 'Baracca counter';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uHeat = fire.heat;
    shader.uniforms.uDusk = U.uLamps;
    shader.uniforms.uPizza = fire.pizza;
    shader.uniforms.uRise = fire.rise;
    shader.uniforms.uGrain = U.uNoise;
    shader.vertexShader =
      dough +
      'uniform vec4 uPizza; varying vec3 vDining, vPie;\n' +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        vec3 local = position - vec3(${hearth.x},${baraccaPlan.floor},${hearth.z});
        bool peel = abs(local.x)<.27 && local.y>1.239 && local.y<1.34 && local.z>-.23 && local.z<.66;
        bool pie = peel && length(local.xz)<.19;
        mat2 spin = mat2(1.);
        vBlister = 0.;
        float lift = 0.;
        if (pie) {
          float r = length(local.xz);
          if (r > .135 && local.y > 1.293) {
            // Anchor both seams. The compressed dough begins 13 mm
            // below its baked height and the crowns rise above it.
            float rim = smoothstep(.136,.151,r)*smoothstep(1.293,1.31,local.y);
            float raised = mix(uRise.x,uRise.y,smoothstep(-.072,.072,local.z));
            vBlister = rim*blister(local.xz);
            lift = .011*vBlister - .013*rim*(1.-raised);
            vec2 along = vec2(-local.z,local.x)/r;
            float slope = blister(local.xz+.004*along)-blister(local.xz-.004*along);
            objectNormal.xz -= along*(1.375*rim*slope*objectNormal.y);
          }
          float s = sin(uPizza.y), c = cos(uPizza.y);
          spin = mat2(c,s,-s,c);
          objectNormal.xz = spin * objectNormal.xz;
        }
      `,
        )
        .replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        vPie = vec3(0.);
        if(peel) {
          transformed.z -= uPizza.x;
          vPie = vec3(local.xz,-1.);
          if(pie) {
            transformed.y += lift;
            transformed.xz += spin * local.xz - local.xz;
            vPie = vec3(local.xz,1.);
          }
        }
        vDining = transformed;
      `,
        );
    shader.fragmentShader =
      dough +
      'varying vec3 vDining, vPie; uniform vec4 uPizza; uniform float uDusk, uHeat; uniform sampler2D uGrain;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 p=vDining-vec3(0.,${baraccaPlan.floor},0.);
      float end=p.z+13.64;
      float booth=p.z+1.76+2.5*clamp(floor((-p.z-.51)/2.5),0.,4.);
      float shelf=p.z+5.16+2.36*clamp(floor((-p.z-3.98)/2.36),0.,3.);
      float bar=p.z+4.768+.996*clamp(floor((-p.z-4.27)/.996),0.,8.);
      float arm=p.x+3.433-.98*clamp(floor((p.x+3.923)/.98),0.,2.);
      float bulb=min(length(vec3(p.xy-vec2(4.05,1.79),booth)),
                     length(vec3(p.xy-vec2(1.6,1.78),shelf)));
      bulb=min(bulb,min(length(vec3(p.xy-vec2(-1.399,1.922),bar)),
                        length(vec3(arm,p.yz-vec2(1.916,-4.491)))));
      vec2 uv=vec2(p.x+p.y*.12,p.z+p.y);
      float noise=texture2D(uGrain,uv*vec2(1.97,.29)).r;
      float shadow=.47+.53*smoothstep(.03,.61,min(5.1-abs(p.x),end));
      if(abs(p.y)<.005) {
        float seat=p.z+5.23+.931*clamp(floor((-p.z-4.765)/.931),0.,8.);
        float base=length(vec2(p.x+.528,seat));
        base=min(base,length(vec2(p.x-${(baraccaPlan.screen - baraccaPlan.stoolInset).toFixed(3)},abs(shelf)-.364)));
        base=min(base,length(vec2(p.x+3.30-.846*clamp(floor((p.x+3.723)/.846),0.,2.),p.z+3.724)));
        shadow*=.53+.47*smoothstep(.17,.48,base);
        shadow*=.28+.72*smoothstep(.02,.74,length(max(vec2(-1.02-p.x,p.z+4.34),0.)));
        shadow*=.46+.54*smoothstep(.14,1.19,length(vec2(p.x-3.9,booth*.79)));
      }
      bool stone=p.y>.903&&p.y<1.064&&((p.x<-.93&&p.x>-3.83&&p.z< -4.15)||abs(p.x-1.74)<.29);
      if (p.x < -3.58 && abs(p.y-1.255)<.002 && vPie.z==0.) {
        vec2 under = p.xz - vec2(${hearth.x},${hearth.z}-uPizza.x);
        shadow *= .35+.65*smoothstep(.198,.264,length(under));
      }
      if(vPie.z>.5) {
        // The heat belongs to the dough. Read the original coordinates
        // even while the pie is in the middle of a half turn.
        float bake = uPizza.z < 0. ? 3.5 : mix(uPizza.z,uPizza.w,smoothstep(-.072,.072,vPie.y));
        float fleck = texture2D(uGrain, vPie.xy*1.6).r;
        float radius = length(vPie.xy);
        float dough = smoothstep(.136,.148,radius);
        float toast = smoothstep(.95,3.55,bake+fleck-.5+.82*vBlister);
        float charred = smoothstep(4.91,6.42,bake+2.7*(fleck-.5));
        vec3 crust = mix(vec3(1.,.86,.59),vec3(.62,.184,.023),toast);
        // Keep the toasted spots and flour fixed to the crust.
        vec2 cell = vPie.xy*63.;
        float hash = fract(sin(dot(floor(cell),vec2(12.98,78.24)))*43758.);
        float spot = 1.-smoothstep(.06,.32,length(fract(cell)-.5));
        crust *= 1.-.84*spot*smoothstep(.55,.93,hash)*toast;
        crust *= .45 + .55*smoothstep(.001,.043,p.y-1.273);
        // The tops see more heat than the folds around them.
        crust *= 1.-.83*smoothstep(.36,.97,vBlister+.72*(fleck-.5))*toast;
        // Brown the edges of the mozzarella and darken the sauce
        // where it meets the raised rim.
        float cheese = smoothstep(.39,.73,diffuseColor.g);
        vec3 topping = diffuseColor.rgb * (.75+.25*smoothstep(1.295,1.305,p.y));
        topping *= 1.-.44*smoothstep(.117,.139,radius);
        if (radius < .142) {
          // Follow the light back to the far rim in oven coordinates.
          // Undo the spin there so the shadow follows the same crown.
          vec2 pos = p.xz - vec2(${hearth.x},${hearth.z}-uPizza.x);
          vec2 rim = vec2(pos.x,-sqrt(max(0.,.0256-pos.x*pos.x)));
          float c = cos(uPizza.y), s = sin(uPizza.y);
          float height = blister(mat2(c,-s,s,c)*rim);
          float reach = .028+.080*height-1.6*max(0.,p.y-1.299);
          float shade = 1.-smoothstep(reach-.012,reach+.014,pos.y-rim.y);
          topping *= 1.-.61*shade*smoothstep(.08,.51,height);
        }
        topping *= mix(vec3(1.),vec3(.99,.69,.34),cheese*toast*smoothstep(.32,.68,fleck));
        diffuseColor.rgb = mix(mix(topping,crust,dough),vec3(.019,.007,.002),charred*(.39+.61*dough))*(.48+.85*fleck);
      } else if(vPie.z<-.5){
        float grain = texture2D(uGrain,vPie.xy*vec2(5.,.66)).r;
        diffuseColor.rgb *= (.38+.72*grain)*(.41+.59*smoothstep(.17,.198,length(vPie.xy)));
      } else if(stone){
        float vein=texture2D(uGrain,uv*.27+noise*.025).r;
        diffuseColor.rgb*=.89+.31*noise-.28*(1.-smoothstep(.0,.032,abs(vein-.42)));
      } else diffuseColor.rgb*=.65+.55*noise;
      diffuseColor.rgb*=shadow;
      if(p.x< -5.04){
        vec2 face=vec2(p.z*3.4,p.y*11.);
        face.x+=.5*mod(floor(face.y),2.);
        vec2 seam=abs(fract(face)-.5);
        float mortar=smoothstep(.4,.49,max(seam.x,seam.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.17,.129),mortar);
      }
      float pools=1.-smoothstep(.13,2.1,bulb);
      float day=(1.-uDusk)*(1.-smoothstep(.0,5.1,-p.z));
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.94,.69,.43)*(.26+1.36*pools)+vec3(.42,.42,.46)*day);
      if (p.x < -3.04 && p.z > -5.69 && p.z < -3.15) {
        vec3 fire=p-vec3(-4.284,1.44,-4.46);
        float oven=1.-smoothstep(.21,1.24,length(fire));
        float spill=oven*smoothstep(-.49,-.14,fire.y);
        float embers=1.-smoothstep(.0,.13,length(vec2(max(0.,abs(fire.x)-.35),fire.y+.134)));
        embers*=1.-smoothstep(.18,.29,abs(fire.z));
        float ash=texture2D(uGrain,fire.xy*vec2(2.4,11.)).r;
        if(vPie.z>.5) spill *= .12 + .73*diffuseColor.r;
        totalEmissiveRadiance+=vec3(1.,.232,.026)*uHeat*
          (spill*(.131+diffuseColor.r*.77)+embers*(.086+1.29*smoothstep(.55,.74,ash)));
      }`,
      );
  };
}
