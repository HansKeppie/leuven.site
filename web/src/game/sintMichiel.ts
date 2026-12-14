import * as T from 'three';
import { U, shopUniforms } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { church, churchPoint } from '../../../shared/sintMichiel.ts';

export const naveLayer = 6;
const texture = `
float fleck(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
`;
function sandstone() {
  const m = new T.MeshStandardMaterial({ roughness: 0.807, vertexColors: true, side: T.DoubleSide });
  m.customProgramCacheKey = () => 'michael-stone';
  m.onBeforeCompile = (shader) => {
    shader.uniforms.evening = U.uLamps;
    shader.vertexShader =
      'varying vec3 churchLocal;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
 #include <project_vertex>
 churchLocal=(instanceMatrix*vec4(position,1.)).xyz;`,
      );
    shader.fragmentShader =
      texture +
      '\nvarying vec3 churchLocal; uniform float evening;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 vec3 p=churchLocal;
 vec2 uv=vec2(p.x+p.z,p.y);
 vec2 grid=uv*vec2(1.47,2.65);
 grid.x+=.51*mod(floor(grid.y),2.);
 vec2 part=abs(fract(grid)-.5);
 vec2 aa=clamp(fwidth(grid),.001,.25);
 vec2 joint=smoothstep(.494-aa,.494+aa,part);
 if(diffuseColor.g>.19 && diffuseColor.r>diffuseColor.b){
    float wear=fleck(floor(grid));
    float crack=max(joint.x,joint.y)*(1.-smoothstep(.021,.162,max(aa.x,aa.y)));
    diffuseColor.rgb*=(.887+.213*wear)*(1.-.54*crack);
    diffuseColor.rgb*=.888+.236*fleck(floor(uv*83.));
 }
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 vec3 q=churchLocal;
 float pool=.18+1.91/(1.+.034*dot(q.xy-vec2(0.,3.),q.xy-vec2(0.,3.)));
 outgoingLight+=diffuseColor.rgb*(.21+evening*pool*vec3(1.31,1.,.67));
 if(vColor.b>vColor.r*1.35&&q.y>2.)outgoingLight+=vec3(.96,.57,.235)*evening;
 #include <opaque_fragment>`,
        );
  };
  return m;
}

function vault(notes: Float32Array) {
  const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  m.customProgramCacheKey = () => 'michael-nave';
  m.onBeforeCompile = (shader) => {
    shader.uniforms.evening = U.uLamps;
    shader.uniforms.notes = { value: notes };
    shader.uniforms.clockTime = U.uTime;
    shader.vertexShader =
      'varying vec3 vBay,vNorm;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
   #include <project_vertex>
   vBay=(instanceMatrix*vec4(position,1.)).xyz;
   mat3 axes=mat3(instanceMatrix);
   vNorm=axes*(normal/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2])));
   `,
      );
    shader.fragmentShader =
      texture +
      '\nvarying vec3 vBay,vNorm; uniform float evening, clockTime, notes[13];\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   vec3 p=vBay;
   vec3 n=normalize(vNorm);
   vec2 uv=abs(n.y)>.75?p.xz:vec2(p.x+p.z,p.y);
   float grain=fleck(floor(uv*109.));
   float bay=abs(mod(p.z+6.46,5.41)-2.705);
   vec3 delta=vec3(sign(p.x)*6.-p.x,16.33-p.y,bay);
   float side=14./(8.+dot(delta,delta))*(.5+.7*max(0.,dot(n,normalize(delta))));
   float day=1.-evening;
   float daylight=day*(.213+.35*max(0.,n.y)+side*1.35+max(0.,n.z)*.23);
   float apse=exp(-abs(p.z+53.)*.121);
   float wash=.481+.53*apse+.277*n.x+.122*n.z+.211*n.y;
   float fade=.462+.538*smoothstep(0.,.86,p.y);
   vec3 shade=vec3(.533,.423,.361)*wash+daylight*vec3(.732,.831,1.02);
   float ray=abs(mod(p.z+.411*p.x+.132*p.y+6.46,5.41)-2.705);
   float strip=1.-smoothstep(.611,1.508,ray);
   float bounce=smoothstep(-4.,5.,p.x)*max(0.,dot(n,normalize(vec3(-.84,.85,.61))));
   shade+=day*vec3(1.,.837,.564)*(strip*bounce*.98+.46*exp(-abs(p.y-14.)*.247));
   float lamp=1./(1.+.179*dot(vec2(abs(p.x)-5.34,p.y-2.56),vec2(abs(p.x)-5.34,p.y-2.56))+.172*bay*bay);
   shade+=evening*vec3(1.,.612,.354)*(.047+lamp*.79+side*.15+.31*apse+.095*smoothstep(-20.,-3.,p.z));
   // Recesses under the string courses, cornices and capitals.
   float ledge=min(abs(p.y-8.72),min(abs(p.y-13.11),abs(p.y-18.44)));
   float shadow=exp(-ledge*2.9)*exp(-abs(abs(p.x)-5.96)*.911);
   float vault=smoothstep(12.1,18.,p.y);
   float aisleEdge=smoothstep(6.6,11.67,abs(p.x));
   shade*=fade*(.897+.206*grain)*(1.-shadow*.594)*(1.-.44*aisleEdge)*(1.+vault*.2);
   if(p.y<1.38 && abs(p.x)<5.2 && abs(p.z+20.75)<10.623) shade*=.64;
   if(p.y>1.3 && abs(abs(p.x)-5.94)<.96 && bay>1.837 && p.y<7.7) {
    float seam=abs(fract(p.y*2.36)-.5);
    shade*=.895+.129*fleck(vec2(floor(p.y*2.36),floor(p.z/5.41)))-.21*smoothstep(.454,.5,seam);
   }
   if(p.y<.006){
    vec2 grid=p.xz*1.72;
    float check=mod(floor(grid.x)+floor(grid.y),2.);
    vec2 aa=clamp(fwidth(grid)*.66,.001,.27);
    vec2 edge=smoothstep(.492-aa,.492+aa,abs(fract(grid)-.5));
    float size=1.-smoothstep(.049,.321,max(aa.x,aa.y));
    float aisle=smoothstep(1.43,1.51,abs(p.x));
    float tile=mix(.85+.42*check,.645+fleck(floor(grid))*.38,aisle);
    tile*=1.-.43*size*max(edge.x,edge.y);
    float seat=(1.-smoothstep(3.55,4.38,abs(abs(p.x)-3.113)*2.))*(1.-smoothstep(10.,11.37,abs(p.z+20.75)));
    float piers=length(vec2(abs(abs(p.x)-5.942),2.705-bay));
    tile*=1.-.747*seat;
    tile*=.42+.58*smoothstep(.77,1.744,piers);
    shade+=vec3(.838,.691,.42)*strip*day*smoothstep(-6.,2.,p.x);
    shade+=vec3(.23,.214,.212)*smoothstep(-42.,-32.,p.z)*(1.-smoothstep(-13.,-5.,p.z))*day;
    outgoingLight=vec3(.386,.352,.312)*tile;
   }
   outgoingLight*=shade;
   if(vColor.b>.976){
     float pane=sin(uv.x*21.+uv.y*8.)*.095+.905;
     outgoingLight=mix(vec3(2.84,2.961,3.051),vec3(.115,.188,.389),evening)*pane;
   }
   if(p.z < -44. && p.y<3. && vColor.r>.99 && vColor.g>.825 && vColor.b<.64){
    outgoingLight=vec3(6.7,3.98,1.26)*(1.+.21*sin(clockTime*9.5+floor(p.x*6.13)*6.8));
   }
   if(p.z< -40. && p.y<4.){
    vec3 candles=vec3(abs(p.x)-8.46,p.y-1.42,p.z+44.97);
    vec3 altar=vec3(abs(p.x)-2.74,p.y-2.67,p.z+49.728);
    float warmth=1.27/(.59+dot(candles,candles))+1.37/(.42+dot(altar,altar));
    outgoingLight+=vec3(1.,.51,.148)*vColor.rgb*warmth;
   }
   if(p.z> -7.3 &&p.y>4. &&p.y<15.5){
     float key=clamp(6.-p.x*1.39,0.,12.);
     float glow=notes[int(floor(key+.5))];
     if(vColor.b>.512&&vColor.g>.542&&vColor.r-vColor.b<.072){
       float stripe=pow(max(0.,dot(n,normalize(vec3(.39,.041,-.95)))),28.);
       float rim=pow(max(0.,dot(n,normalize(vec3(-.7,.023,-.71)))),19.);
       outgoingLight=vec3(.328,.368,.461)*(.094+day*.317+stripe*1.87+rim*.825+.211*abs(n.x));
     }
     outgoingLight+=vColor.rgb*vec3(1.01,.751,.553)*(.128+evening*.09+glow*2.62);
   }
   #include <opaque_fragment>`,
      );
  };
  return m;
}

export function sintMichiel(scene: T.Scene, changed: () => void) {
  const root = new T.Group();
  root.name = 'Sint-Michielskerk';
  root.position.set(church.x, church.y, church.z);
  root.rotation.y = church.yaw;
  const nave = new T.Group();
  nave.name = 'Vredeskerk';
  const notes = new Float32Array(13);
  const outside = sandstone(),
    interior = vault(notes);
  const casters: T.InstancedMesh[] = [],
    all: T.InstancedMesh[] = [];
  let loading = false,
    disposed = false,
    failed = false;
  function build(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    const facade = file.scene.getObjectByName('Westgevel');
    const chapel = file.scene.getObjectByName('Kerk');
    if (!facade || !chapel) throw new Error('Missing church geometry');
    for (const [group, parent, material] of [
      [facade, root, outside],
      [chapel, nave, interior],
    ] as const) {
      const sets = new Map<T.BufferGeometry, T.Mesh[]>();
      for (const m of group.children) {
        if (!(m instanceof T.Mesh)) continue;
        const set = sets.get(m.geometry) ?? [];
        set.push(m);
        sets.set(m.geometry, set);
      }
      for (const [geo, parts] of sets) {
        const mesh = new T.InstancedMesh(geo, material, parts.length);
        mesh.name = parts[0].name.replace(/_\d+$/, '');
        for (const [i, p] of parts.entries()) {
          p.updateMatrix();
          mesh.setMatrixAt(i, p.matrix);
        }
        parent.add(mesh);
        if (parent === root) casters.push(mesh);
        else mesh.layers.set(naveLayer);
        all.push(mesh);
      }
    }
    receiveStreetSun(root);
    nave.visible = false;
    root.add(nave);
    scene.add(root);
    changed();
  }
  // Loading only installs scenery. Street mode owns the player's choice
  // to enter, which can expire while this download is still in flight.
  function request() {
    if (disposed || loading || root.parent) return;
    loading = true;
    failed = false;
    void modelFile('SintMichiel')
      .then(build)
      .catch((e) => {
        if (disposed) return;
        failed = true;
        console.warn('Sint-Michielskerk unavailable', e);
      })
      .finally(() => {
        loading = false;
      });
  }
  function mask(d: number, w: number, y: number, length: number) {
    const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
    if (uRoomCount.value >= uRooms.value.length) return;
    const i = uRoomCount.value++,
      p = churchPoint(0, d);
    uRooms.value[i].set(p.x, p.z, Math.sin(church.yaw), Math.cos(church.yaw));
    uRoomSize.value[i].set(w, church.y + y, church.y + 29.7, length);
  }
  return {
    notes,
    request,
    get failed() {
      return failed;
    },
    get ready() {
      return !!root.parent;
    },
    get casters() {
      return root.parent && root.visible ? casters : [];
    },
    update(x: number, z: number, inside: boolean) {
      const distance = Math.hypot(x - church.x, z - church.z);
      if (!root.parent) {
        if (distance < 316 && !failed) request();
        return;
      }
      root.visible = distance < 403;
      if (!root.visible) return;
      nave.visible = inside;
      mask(1.655, 13.835, -2.49, 60.87);
      mask(-31.516, 18.963, 7.19, 14.586);
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      outside.dispose();
      interior.dispose();
      for (const m of all) m.dispose();
    },
  };
}
