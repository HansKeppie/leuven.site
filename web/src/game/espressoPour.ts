import { Vector4, type MeshStandardMaterial } from 'three';
import { coffeePlan as p } from '../../../shared/madmum.ts';
import { type Espresso, yieldGrams } from './espresso.ts';

// Invert the volume of the tapered bowl in madmum.py, allowing for
// aeration. The visible foam is part of the level, never an extra score.
export function coffeeRadius(grams: number) {
  return Math.cbrt(p.radius ** 3 + (3 * p.slope * 1.35e-6 * grams) / Math.PI);
}

const releaseDelay = 0.125;
export function espressoLevel(radius: number) {
  return p.bowl + (radius - p.radius) / p.slope;
}
export function lastDropTime(level: number) {
  return releaseDelay + Math.sqrt((p.outlet - level) / 4.905);
}

export function espressoPour() {
  const cup = new Vector4(); // height, radius, colour change, foam coverage
  const flow = new Vector4(); // start and end of the stream, thickness, final drop height
  const swirl = new Vector4(); // phase, movement, time since impact, final ripple
  let cutoff = 0;
  function update(game: Espresso | undefined, dt: number, reduced: boolean) {
    const mass = game?.grams;
    if (!game || !mass) {
      cutoff = 0;
      return false;
    }
    const pouring = game.stage === 'pour';
    cutoff = pouring ? 0 : Math.min(3, cutoff + dt);
    const r = coffeeRadius(mass);
    const level = espressoLevel(r);
    const gap = p.outlet - level;
    const time = (game.seconds - 4) / 4;
    // The threads fall from the two outlets. After the pump closes,
    // a last bead breaks loose and falls under gravity.
    const tip = reduced ? gap : Math.min(gap, 0.42 * (time + cutoff) + 4.905 * (time + cutoff) ** 2);
    const tail = reduced && !pouring ? gap : Math.min(gap, 0.42 * cutoff + 4.905 * cutoff * cutoff);
    const dropTime = cutoff - releaseDelay;
    const landed = cutoff - lastDropTime(level);
    const drop = !reduced && dropTime >= 0 && landed < 0 ? p.outlet - 4.905 * dropTime * dropTime : 0;
    const width = Math.min(1, time * 6) * Math.sqrt(yieldGrams(game.grind, 6) / yieldGrams(4, 6));
    flow.set(p.outlet - tail, p.outlet - tip, tail < tip ? width : 0, drop);
    cup.set(level, r, Math.min(mass / 39, 1), tip < gap ? 0 : Math.min(1, mass / 18));
    const energy = reduced ? 0 : Math.max(0, 1 - cutoff / 1.6) ** 2;
    const wave = !reduced && landed >= 0 ? Math.max(0, 1 - landed / 0.55) ** 2 : 0;
    swirl.set(reduced ? 0 : time + Math.min(1.6, cutoff), energy, Math.max(0, landed), wave);
    return true;
  }
  function shade(surface: MeshStandardMaterial) {
    surface.customProgramCacheKey = () => 'Madmum espresso';
    surface.onBeforeCompile = (shader) => {
      shader.uniforms.uBowl = { value: cup };
      shader.uniforms.uStream = { value: flow };
      shader.uniforms.uEddy = { value: swirl };
      const common = `
        uniform vec4 uBowl, uStream, uEddy;
        varying vec3 vPour;
        const float splitAt = ${p.split};
      `;
      shader.vertexShader =
        common +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        const vec3 base = vec3(${p.machine + p.group},${p.floor + p.worktop},${p.counter - p.tray});
        vec3 q = position-base;
        vec3 transformed = vec3(0.);
        float axis = sign(q.x)*splitAt;
        if(color.g>.5){
          q.xz *= (uBowl.y+.00035)/.043;
          q.y = uBowl.w>0. ? uBowl.x : ${p.bowl}-.001;
        }else if(color.r>.5){
          float t = clamp((${p.outlet}-q.y)/${p.outlet - p.bowl},0.,1.);
          q.y = mix(uStream.x,uStream.y,t);
          float angle = 29.*uEddy.x - 8.*t + axis*103.;
          q.xz -= vec2(axis,0.);
          q.xz *= .77*uStream.z*(1.-.27*t+uEddy.y*.07*sin(angle));
          q.xz += vec2(axis,0.)+.00064*uEddy.y*t*vec2(cos(angle),sin(angle));
        }else{
          q.y += uStream.w-${p.outlet};
          if(uStream.w==0.) q=vec3(0.);
        }
        vPour=q;
        transformed=base+q;
      `,
        );
      shader.fragmentShader =
        common +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        vec3 dark=vec3(.026,.005,.0015), honey=vec3(.551,.176,.025);
        vec3 brew=mix(vec3(.102,.025,.004),honey,uBowl.z);
        vec2 point=vPour.xz;
        vec2 d=vec2(abs(point.x)-splitAt,point.y);
        if(vColor.g>.5){
          // Counter-rotating streaks radiate out of the two impact wells.
          float r=length(d);
          float edge=length(point)/uBowl.y;
          float spin=atan(d.y,d.x) + 360.*r - uEddy.x*4.;
          float pulse=sin(760.*r-uEddy.x*11.+sin(spin)*1.6);
          float ripple=sin(693.*r-36.*uEddy.z)*uEddy.w;
          float rings=sin(spin*2.+pulse)*.162 + pulse*.092;
          vec2 uv=point*1170.;
          vec2 cell=floor(uv);
          vec3 hash=fract(cell.xyx*vec3(.1031,.11369,.13787));
          hash+=dot(hash,hash.yzx+19.19);
          float seed=fract((hash.x+hash.y)*hash.z);
          float fleck=smoothstep(.72,.96,seed)*(1.-smoothstep(.15,.43,length(fract(uv)-.5)));
          float reach=smoothstep(r,r+.009,uBowl.w*.057);
          float rim=smoothstep(.62,.95,edge);
          float marble=sin(530.*r+2.*sin(214.*point.y)+sin(597.*point.x));
          float foam=reach*(.27+.38*rim+.12*uBowl.z + .135*seed + .06*marble + rings*uEddy.y+.19*ripple);
          foam*=1.-.8*uEddy.y*(1.-smoothstep(.002,.006,r));
          brew=mix(dark,vec3(.76,.313,.073),clamp(foam*foam,0.,1.));
          brew*=1.-.53*fleck-.5*smoothstep(.96,1.,edge);
          brew+=vec3(.166,.072,.02)*(fleck+.5*ripple*ripple);
        }else{
          float side=d.x/.0021;
          float gloss=1.-smoothstep(.03,.31,abs(side-.32));
          brew=brew*(.94-.32*abs(side))+vec3(.34,.18,.072)*gloss;
        }
        diffuseColor.rgb=brew*.46;
        totalEmissiveRadiance+=brew*.78;
      `,
        );
    };
  }
  return { cup, flow, swirl, update, shade };
}
