import { Mesh, MeshStandardMaterial, type Object3D } from 'three';
import plan from '../../../shared/barboek.json' with { type: 'json' };
import { U } from '../engine/env.ts';

const settle = 2;
const pours = new WeakMap<Object3D, { age: { value: number }; idle: Object3D['onBeforeRender'] }>();

// The order has its own material. All the cups already standing on the
// tables keep the static room material. No additional pass or texture.
export function coffeeSurface(order: Object3D) {
  if (!(order instanceof Mesh) || !(order.material instanceof MeshStandardMaterial)) return;
  const surface = order.material;
  const age = { value: settle };
  pours.set(order, { age, idle: order.onBeforeRender });
  surface.customProgramCacheKey = () => 'Barboek crema';
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.uPourAge = age;
    const varying = 'varying vec3 vCup, vCupEye, vCupNormal;\n';
    shader.vertexShader =
      varying +
      'uniform float uPourAge;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      const vec4 cup=vec4(${plan.coffee.join(',')});
      vec2 uvCup=(position.xz-cup.xz)/cup.w;
      float r2=dot(uvCup,uvCup);
      vCup=vec3(uvCup,0.);
      vCupNormal=vec3(0.,1.,0.);
      // Only the liquid rings lie at the fill level. Pin the contact
      // line and use the analytic slope for continuous highlights.
      if(abs(position.y-cup.y)<.00001 && r2<1.002){
        vCup.z=1.;
        if(uPourAge<2.){
          float r=sqrt(r2+.016);
          float t=11.*r-16.5*uPourAge;
          float amplitude=.0031*exp(-2.25*uPourAge)*(1.-smoothstep(1.54,2.,uPourAge));
          float edge=max(0.,1.-r2);
          transformed.y+=amplitude*edge*sin(t);
          float slope=amplitude*(edge*11.*cos(t)/r-2.*sin(t))/cup.w;
          vCupNormal=vec3(-uvCup.x*slope,1.,-uvCup.y*slope);
        }
      }
      vCupEye=(cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz)*mat3(modelMatrix);`,
      );
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      if(vCup.z>.5){
        vec2 q=vCup.xy;
        float r=length(q);
        vec2 heart=q*vec2(2.03,-2.36);
        heart.y+=.23-.63*sqrt(abs(heart.x));
        float w=clamp(fwidth(r),.014,.18);
        float foam=1.-smoothstep(.88-w,.88+w,length(heart));
        vec3 coffee=mix(vec3(.48,.204,.068),vec3(.11,.034,.014),smoothstep(.61,.96,r));
        coffee+=.09*(1.-smoothstep(.02,.07,abs(r-.78)));
        diffuseColor.rgb=mix(coffee,vec3(1.,.876,.63),foam);
        vec3 n=normalize(vCupNormal), eye=normalize(vCupEye);
        vec3 ray=reflect(-eye,n);
        // Long, warm light over the backbar, broken up by the wave.
        float strip=exp(-92.*pow(abs(ray.y-.73),2.))*smoothstep(.12,.6,-ray.z);
        float rim=pow(1.-clamp(dot(n,eye),0.,1.),4.);
        totalEmissiveRadiance+=diffuseColor.rgb*.61+vec3(1.,.84,.56)*(.83*strip+.36*rim)*(1.-.77*foam);
      }else totalEmissiveRadiance+=diffuseColor.rgb*vec3(.66,.53,.42);`,
      );
  };
}

export function serveCoffee(order: Object3D, reduced: () => boolean) {
  order.visible = true;
  const cup = pours.get(order);
  if (!cup) return;
  const { age, idle } = cup;
  if (reduced()) {
    age.value = settle;
    order.onBeforeRender = idle;
    return;
  }
  const start = U.uTime.value;
  age.value = 0;
  // This callback runs only when the cup is in view. Measure elapsed
  // game time so looking away never freezes the drink mid-ripple.
  order.onBeforeRender = function (...args) {
    idle.apply(this, args);
    const elapsed = U.uTime.value - start;
    age.value = reduced() ? settle : Math.min(settle, elapsed < 0 ? elapsed + 3600 : elapsed);
    if (age.value >= settle) order.onBeforeRender = idle;
  };
}
