import { streetImage } from './streetImage.ts';
import { CITY } from '../../../shared/city.ts';
import * as THREE from 'three';
import { COMMON_FRAG, COMMON_VERT, U } from './env.ts';
import { STREET_GUST, streetWind } from './streetWind.ts';

const V_BODY = /* glsl */ `
attribute vec4 inst; varying vec3 vW; varying vec3 vN; varying float vR; varying float vY; varying vec3 vLp; uniform float uKeep,uLeaf; uniform vec3 uStreetTreeRange;
float hh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){
  vec4 I=inst*32767.; float r=hh(I.xyz*.01); float H=I.w*.1; vec3 p=position; float rad=min(H*(.30+.14*r),6.4); bool con=r>.86; if(!con) rad*=mix(.84,1.,uLeaf); vR=r; vY=position.y;
  if(con){ float t=clamp((p.y-.12)/.88,0.,1.); p.xz*=mix(1.25,.18,t)*.62; rad*=.85; H*=1.08; }
  else { float w=.82+.36*hh(position*3.1+I.xyz*.01); p.xz*=w; p.y*=.92+.16*hh(position+I.zxy*.013); }
  float a=r*40.; p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz; vec3 q=vec3(p.x*rad,p.y*H,p.z*rad); q.x+=sin(uTime*1.3+I.x*.02+I.z*.013)*.02*H*p.y*p.y; vLp=position;
  vec2 loc=(modelMatrix*vec4(I.xyz*.0625,1.)).xz-uStreetTreeRange.xy;
  if(hh(I.zyx*.017)>uKeep || dot(loc,loc)<uStreetTreeRange.z) q*=0.;
  vec4 w=modelMatrix*vec4(I.xyz*.0625+q,1.); vW=w.xyz; vN=normalize(vec3(p.x/max(rad*.4,.1),(position.y-.55)*1.6,p.z/max(rad*.4,.1)));
  gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = COMMON_FRAG + /* glsl */ `
uniform float uA2C; varying vec3 vW; varying vec3 vN; varying float vR; varying float vY; varying vec3 vLp;
void main(){
  bool con=vR>.86; float r2=fract(vR*13.7), r3=fract(vR*31.3); vec3 N=normalize(vN); float bare=con?0.:1.-uLeaf;
  float alpha=1.;
  if(bare>.02){
    ${'' /* winter: limbs and twigs up close, a faint haze of branches from afar */}
    float px=length(dFdx(vW)), ang=atan(vLp.x,vLp.z), crown=smoothstep(.14,.36,vLp.y);
    float l1=abs(fract(ang*3.5+vR*9.)-.5), reach=.62+.6*h11(floor(ang*3.5+vR*9.)+vR*31.);
    float limb=smoothstep(.17,.06,l1)*step(vLp.y,reach), l2=abs(fract(ang*9.3+vR*3.+vLp.y*1.7)-.5), twig=smoothstep(.22,.08,l2)*.55*smoothstep(.3,.62,vLp.y);
    float a=mix(max(limb,twig)*.9+.05,.2,smoothstep(.05,.28,px)); alpha=mix(1.,a,bare*crown);
    if(alpha<.1||(uA2C<.5&&alpha<fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))) discard;
  }
  vec3 g=mix(vec3(.115,.170,.070),vec3(.185,.225,.095),r2); if(con) g=mix(vec3(.060,.112,.072),vec3(.092,.140,.084),r2);
  if(${CITY.id === 'leuven'} && uStreet<.5 && !con){
    g=mix(vec3(.04,.072,.041),vec3(.152,.195,.068),r2);
    g*=(.73+.39*smoothstep(.22,.96,vY))*(.68+.62*noise(vW.xz*.51));
  }
  if(uStreet>.5){
    // Break up the canopy silhouettes beyond the individual leaf sprays.
    vec2 uv=vW.xz+vW.y*vec2(.61,-.94);
    float clump=noise(uv*.081)*.39+noise(uv*.34)*.38+noise(uv*1.37)*.23;
    float rim=abs(dot(N,normalize(cameraPosition-vW)));
    if(rim<.51 && clump+rim*.78<.603) discard;
    g*=mix(vec3(.097,.184,.078),vec3(.82,1.16,.71),smoothstep(.247,.81,clump));
    g*=.49+.77*smoothstep(.12,.95,vY);
  }
  vec3 fall=r3<.28?vec3(.62,.20,.07):r3<.55?vec3(.70,.40,.08):r3<.78?vec3(.66,.52,.12):vec3(.42,.30,.12); vec3 spr=mix(vec3(.42,.50,.20),vec3(.82,.55,.60),step(.9,r3));
  if(!con){ g=mix(g,fall,uAutumn*smoothstep(0.,.35,uAutumn+.35-r2*.5)); g=mix(g,spr,uSpring*.6); g=mix(g,mix(vec3(.20,.17,.15),vec3(.27,.23,.20),r2),bare); }
  float ao=mix(.42,1.,smoothstep(.05,.85,vY)); vec3 alb=mix(g,vec3(.86,.89,.93),uSnow*smoothstep(.1,.8,N.y)*(con?.75:.5)); alb*=.9+.2*h21(floor(vLp.xy*9.)+vR*77.);
  vec3 c=lit(alb,N,vW,ao); float back=pow(max(dot(normalize(vW-cameraPosition),uSunDir),0.),3.); c+=g*uSunCol*back*.35*(1.-bare);
  c+=vec3(1.,.72,.42)*alb*uLamps*.10*(1.-vY);
  if(uXray>.01) c=mix(c,c*.25,uXray);
  gl_FragColor=vec4(fog(c,vW,cameraPosition),alpha);
}`;
export const treeUniforms = { uKeep: { value: 1 }, uStreetTreeRange: {value:new THREE.Vector3(0,0,-1)}, uA2C: { value: 1 } };
export const treeMaterial = new THREE.ShaderMaterial({ uniforms: { ...U, ...treeUniforms }, vertexShader: COMMON_VERT + V_BODY, fragmentShader: FRAG, alphaToCoverage: true });
export const treeDepth = new THREE.ShaderMaterial({
  uniforms: { ...U, ...treeUniforms }, vertexShader: COMMON_VERT + V_BODY,
  fragmentShader: 'precision highp float; uniform float uLeaf; varying vec3 vLp; varying float vR; void main(){ if(vR<=.86&&vLp.y>.2&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<(1.-uLeaf)*.72) discard; }', colorWrite: false,
});
export function treeGeometry(detail: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(detail ? 0.62 : 0.68, detail), p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * 1.55, 0.58 + y * 0.68, p.getZ(i) * 1.55); }
  const t = new THREE.CylinderGeometry(0.07, 0.11, 0.34, 5, 1, true).toNonIndexed(); t.translate(0, 0.1, 0);
  if (!detail) return new THREE.BufferGeometry().setAttribute('position', p);
  const a = p.array as Float32Array, b = t.getAttribute('position').array as Float32Array, out = new Float32Array(a.length + b.length); out.set(a); out.set(b, a.length);
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(out, 3)); return r;
}

export const lampMaterial = new THREE.ShaderMaterial({
  uniforms: { ...U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: COMMON_VERT + `uniform float uPx; varying float vA; void main(){ vec4 w=modelMatrix*vec4(position.xyz,1.); w.y+=7.5; vec4 mv=viewMatrix*w; gl_Position=projectionMatrix*mv; float s=2.4/(uPx*-mv.z); gl_PointSize=clamp(s,1.6,22.); vA=min(1.,s/1.6); }`,
  fragmentShader: `precision highp float; uniform float uLamps; varying float vA; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.) discard; gl_FragColor=vec4(vec3(1.,.70,.40)*(exp(-d*5.)*1.2+exp(-d*28.)*3.2)*uLamps*vA,1.); }`,
});

/** One shared summer crown for the nearby street trees. Each fork carries
 * several differently oriented leaf sprays. A single cutout pass draws both
 * the trunk and the leaves; the same cutout casts their shadows. */
const STREET_TREE_LIMIT = 80;
const STREET_TREE_RANGE = 142;
// At district scale we still see through the canopy. Retain the same
// trunk, pruning profile, colour and seed, with larger clusters of leaves.
const GROVE_LIMIT = 1024;
const GROVE_RANGE = 535;
const leafAtlas = { value: null as THREE.Texture | null };
const streetTreeVertex =
  COMMON_VERT +
  `
${STREET_GUST}
uniform vec4 uStreetWind;
uniform float uShower;
uniform vec3 uStreetTreeRange;
// Both tip vertices of each spray share a canopy normal. Use it for
// branch phase so the two triangles stay together. The range origin
// is the player even when drawing a shadow or the rear-view mirror.
vec3 leafBend(vec2 card,vec3 branch,float seed,float gust,vec2 root){
  if(card.y<.5||uStreetWind.w<=0.) return vec3(0.);
  vec2 offset=root-uStreetTreeRange.xy;
  float d2=dot(offset,offset);
  if(d2>=2304.) return vec3(0.);
  float phase=dot(branch,vec3(3.2,5.1,-3.7))+6.28*seed;
  float beat=sin(7.31*uStreetWind.z+phase)+.42*sin(12.63*uStreetWind.z-1.6*phase);
  float flex=uStreetWind.w*(.16+.84*smoothstep(.04,1.18,abs(gust)));
  flex*=(1.-.26*uShower)*(1.-smoothstep(144.,2304.,d2));
  vec2 along=uStreetWind.xy;
  vec2 side=vec2(-along.y,along.x);
  vec2 drift=.0032*along*beat+.0024*side*sin(8.27*uStreetWind.z-phase);
  return flex*vec3(drift.x,.0042*beat,drift.y);
}
attribute vec4 tree;
attribute float pruning;
varying vec2 vUV;
varying vec3 vW, vN, vLocal;
varying float vShade;
void main(){
  float seed = fract(sin(dot(tree.xz,vec2(.073, .219)))*15683.32);
  float heading = seed*6.28318;
  mat2 rotate = mat2(cos(heading),-sin(heading),sin(heading),cos(heading));
  vec3 p=position;
  float crown=smoothstep(.22,.62,p.y);
  p.y+=crown*(.025*sin(position.x*11.+position.z*9.+seed*19.)-.014);
  p.xz=rotate*p.xz*(.91+.23*seed)+crown*(seed-.5)*vec2(.035,.025);
  if(pruning>2.5){
    p.xz*=1.13+seed*.29;
    p.y*=.94+.08*cos(seed*21.6);
  }else if(pruning>0.){
    float radius=length(p.xz);
    float width=pruning>1.5?.143:.244;
    float shaping=smoothstep(.22,.40,p.y)*(1.-.52*smoothstep(.81,1.,p.y));
    float cap=mix(.13,width,shaping);
    p.xz*=min(1.,cap/max(radius,.001));
    p.y=mix(p.y*.82,.23+(p.y-.27)*1.12,smoothstep(.14,.30,p.y));
  }
  // The crown bends later and further than the trunk. Use the same
  // displacement for the near tree, district model and depth pass.
  float t=uStreetWind.z-.19*position.y;
  float gust=streetGust(tree.xz,uStreetWind.xy,t);
  float sway=gust+.16*sin(1.12*t+seed*6.28+position.y*4.);
  p.xz+=uStreetWind.xy*(uStreetWind.w*.009*sway*position.y*position.y);
  vec3 bend=leafBend(uv,normal,seed,gust,tree.xz);
  vLocal=position; vW=tree.xyz+(p+bend)*tree.w; vN=vec3(0.);
  vN.xz=rotate*normal.xz; vN.y=normal.y;
  // Tilt the tip normal with the moving edge of the spray.
  vec2 tilt=6.*(bend.xz-uStreetWind.xy*bend.y);
  vN+=vec3(tilt.x*vN.y,-dot(tilt,vN.xz),tilt.y*vN.y);
  vShade=seed; vUV=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
}`;
const streetTreeFragment =
  COMMON_FRAG +
  `
uniform sampler2D leafAtlas, barkScan, barkNormals;
uniform float barkReady;
varying vec2 vUV; varying vec3 vW, vN, vLocal; varying float vShade;
void main(){
  vec3 n=normalize(vN), albedo;
  vec3 geometryNormal=n;
  float leaf=step(-.5,vUV.x);
  if(leaf>.5){
    vec4 spray=texture2D(leafAtlas,vUV);
    if(spray.a<.36) discard;
    if(vShade>.83 && spray.a<.61) discard;
    float depth=clamp(length(vLocal.xz)*1.6+vLocal.y*.45,0.,1.);
    albedo=spray.rgb*mix(.48,.92,depth)*mix(vec3(.82,.93,.8),vec3(1.05,.98,.79),vShade);
    albedo*=mix(vec3(.84,1.08,.87),vec3(2.12,.62,.44),uAutumn*smoothstep(.31,.91,vShade));
  }else if(barkReady>.5){
    vec2 bark=vec2(vUV.x+2.+vShade,vW.y+vShade*13.);
    albedo=texture2D(barkScan,bark).rgb*vec3(1.05,1.08,1.05);
    vec3 by=cross(vec3(0.,1.,0.),n);
    float tangentLength=dot(by,by);
    if(tangentLength>.03){
      vec3 tangent=by*inversesqrt(tangentLength);
      vec3 relief=texture2D(barkNormals,bark).xyz*2.-1.;
      n=normalize(n+.55*(tangent*relief.x+cross(n,tangent)*relief.y));
    }
    albedo*=mix(.72,1.,smoothstep(0.,.065,vLocal.y));
  }else{
    float angle=atan(n.z,n.x);
    float grain=.5+.5*sin(angle*48.+sin(vW.y*1.4+angle*7.)*1.8);
    float fine=h21(floor(vec2(angle*91.,vW.y*22.)));
    albedo=mix(vec3(.105,.080,.058),vec3(.205,.172,.12),grain*.35+fine*.45);
  }
  vec3 c=litSurface(albedo,n,vW,mix(.68,.97,clamp(vLocal.y+.16,0.,1.)),geometryNormal);
  if(leaf>.5) c+=albedo*uSunCol*.15*max(dot(normalize(vW-cameraPosition),uSunDir),0.);
  gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);
}`;

export function streetTreeGeometry(grove = false) {
  const capacity = grove ? GROVE_LIMIT : STREET_TREE_LIMIT;
  const pos: number[] = [],
    uv: number[] = [],
    normals: number[] = [];
  const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  function vertex(p: THREE.Vector3, n: THREE.Vector3, u = -1, v = 0) {
    pos.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    uv.push(u, v);
  }
  function limb(from: THREE.Vector3, to: THREE.Vector3, r1: number, r2: number, sides: number) {
    const dir = to.clone().sub(from).normalize(),
      side = vec(0, 0, 1).cross(dir).normalize();
    const up = dir.clone().cross(side);
    const section = (i: number) =>
      side
        .clone()
        .multiplyScalar(Math.cos((i * 2 * Math.PI) / sides))
        .addScaledVector(up, Math.sin((i * 2 * Math.PI) / sides));
    for (let i = 0; i < sides; i++) {
      const n = section(i),
        m = section(i + 1);
      const a = from.clone().addScaledVector(n, r1),
        b = from.clone().addScaledVector(m, r1);
      const c = to.clone().addScaledVector(n, r2),
        d = to.clone().addScaledVector(m, r2);
      const u1 = -2 + i / sides,
        u2 = -2 + (i + 1) / sides;
      vertex(a, n, u1);
      vertex(b, m, u2);
      vertex(c, n, u1);
      vertex(b, m, u2);
      vertex(d, m, u2);
      vertex(c, n, u1);
    }
  }
  // Constant seeds keep the geometry stable across devices and tile loads.
  let seed = 41431;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function spray(base: THREE.Vector3, angle: number, width: number, height: number, rise: number) {
    const forward = vec(Math.cos(angle), 0, Math.sin(angle)),
      across = vec(-forward.z, 0, forward.x);
    const roll = (rand() - 0.5) * 0.8;
    across.y = roll;
    across.normalize();
    const top = base.clone().addScaledVector(forward, height * Math.sqrt(1 - rise * rise));
    top.y += height * rise;
    const a = base.clone().addScaledVector(across, -width * 0.5),
      b = base.clone().addScaledVector(across, width * 0.5);
    const c = top.clone().addScaledVector(across, -width * 0.5),
      d = top.clone().addScaledVector(across, width * 0.5);
    const canopyNormal = (p: THREE.Vector3) => vec(p.x * 2, p.y - 0.49, p.z * 2).normalize();
    const n = canopyNormal(base),
      m = canopyNormal(top);
    vertex(a, n, 0, 0);
    vertex(b, n, 1, 0);
    vertex(c, m, 0, 1);
    vertex(b, n, 1, 0);
    vertex(d, m, 1, 1);
    vertex(c, m, 0, 1);
  }
  const foot = vec(0, -0.018, 0),
    flaredBase = vec(-0.002, 0.045, 0.001),
    fork = vec(0.003, 0.32, -0.004),
    leader = vec(-0.009, 0.61, 0.006);
  if (grove) {
    limb(foot, fork, 0.027, 0.016, 5);
    limb(fork, leader, 0.016, 0.006, 4);
    for (let i = 0; i < 21; i++) {
      const layer = i / 21;
      const a = i * 2.39996 + (rand() - 0.5) * 0.45;
      const r = (0.073 + 0.102 * Math.sin(Math.PI * (layer + 0.21))) * (1 - layer * 0.41);
      const y = 0.32 + layer * 0.52;
      const twig = vec(Math.cos(a) * r, y + 0.075, Math.sin(a) * r);
      if (i < 10) limb(vec(0, y - 0.054, 0), twig, 0.011, 0.003, 3);
      spray(twig, a - 0.29, 0.302, 0.211, 0.18 + rand() * 0.41);
      spray(twig, a + 0.67, 0.286, 0.232, 0.67 + rand() * 0.32);
      if (i % 2 === 0) spray(vec(0, y + 0.031, 0), a - 0.84, 0.317, 0.231, 0.22 + rand() * 0.38);
    }
  } else {
    limb(foot, flaredBase, 0.032, 0.023, 12);
    limb(flaredBase, fork, 0.023, 0.016, 12);
    limb(fork, leader, 0.016, 0.009, 7);
    limb(leader, vec(0.013, 0.86, 0.009), 0.009, 0.002, 5);
    for (let i = 0; i < 18; i++) {
      const layer = i / 18,
        y = 0.28 + layer * 0.54,
        angle = i * 2.39996 + (rand() - 0.5) * 0.45;
      const radial = vec(Math.cos(angle), 0, Math.sin(angle));
      const spread = (0.12 + 0.09 * Math.sin(Math.PI * (layer + 0.15))) * (1 - layer * 0.48);
      const base = vec(0, y, 0),
        elbow = base.clone().addScaledVector(radial, spread * 0.51);
      elbow.y += 0.06 + rand() * 0.04;
      const tip = elbow.clone().addScaledVector(radial, spread * 0.45);
      tip.y += 0.045 + rand() * 0.04;
      limb(base, elbow, 0.01 * (1 - layer * 0.58), 0.006, 5);
      limb(elbow, tip, 0.006, 0.003, 4);
      for (let j = 0; j < 4; j++) {
        const a = angle + (j - 1.5) * 0.63 + (rand() - 0.5) * 0.33,
          h = 0.11 + rand() * 0.08;
        const start = j % 2 ? elbow : tip;
        const twig = start.clone().add(vec(Math.cos(a) * h * 0.39, h * 0.33, Math.sin(a) * h * 0.39));
        limb(start, twig, 0.003, 0.0015, 3);
        spray(twig, a, 0.13 + rand() * 0.08, h + 0.025, 0.14 + rand() * 0.65);
        spray(twig, a + (j % 2 ? 1 : -1) * 0.86, 0.09 + rand() * 0.045, h * 0.85, 0.6 + rand() * 0.34);
      }
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute(
    'tree',
    new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage),
  );
  g.setAttribute('pruning', new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1));
  return g;
}

export class StreetTrees {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  readonly grove: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private x = Infinity;
  private z = Infinity;
  private built = -1;
  constructor(private readonly treeProfile: (x: number, z: number) => number = () => 0) {
    const barkScan = { value: null as THREE.Texture | null };
    const barkNormals = { value: null as THREE.Texture | null };
    const barkReady = { value: 0 };
    const uniforms = {
      ...U, uStreetWind: streetWind, uStreetTreeRange: treeUniforms.uStreetTreeRange,
      leafAtlas, barkScan, barkNormals, barkReady,
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: streetTreeVertex,
      fragmentShader: streetTreeFragment,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(streetTreeGeometry(), material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 8;
    this.mesh.userData.depth = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: streetTreeVertex,
      side: THREE.DoubleSide,
      colorWrite: false,
      fragmentShader:
        'precision highp float; uniform sampler2D leafAtlas; varying vec2 vUV; void main(){if(vUV.x>-.5&&texture2D(leafAtlas,vUV).a<.36) discard;}',
    });
    this.mesh.name = 'Street trees';
    this.grove = new THREE.Mesh(streetTreeGeometry(true), material);
    this.grove.name = 'District trees';
    this.grove.frustumCulled = false;
    this.grove.visible = false;
    this.grove.renderOrder = 8;
    this.grove.userData.depth = this.mesh.userData.depth;
    const load = (path: string) => streetImage('/game/materials/' + path + '.webp');
    void load('leaf-spray').then((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      leafAtlas.value = texture;
    }).catch(() => {});
    void Promise.all([
      load('bark'),
      load('bark-normal'),
    ])
      .then(([scan, normals]) => {
        scan.colorSpace = THREE.SRGBColorSpace;
        for (const texture of [scan, normals]) {
          texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
          texture.anisotropy = 4;
        }
        barkScan.value = scan;
        barkNormals.value = normals;
        barkReady.value = 1;
      })
      .catch(() => {
        /* Keep procedural bark if the scans are unavailable. */
      });
  }
  update(x: number, z: number, built: number, tiles: Iterable<{ cx: number; cz: number; trees?: Int16Array }>) {
    if (!leafAtlas.value) return;
    if (Math.hypot(x - this.x, z - this.z) > 2 || this.built !== built) {
      const candidates: { x: number; y: number; z: number; h: number; d: number }[] = [];
      for (const tile of tiles) {
        if (!tile.trees || Math.abs(x - tile.cx) > 500 + GROVE_RANGE || Math.abs(z - tile.cz) > 500 + GROVE_RANGE)
          continue;
        const data = tile.trees;
        for (let i = 0; i < data.length; i += 4) {
          const tx = tile.cx + data[i] / 16,
            tz = tile.cz + data[i + 2] / 16,
            d = (tx - x) ** 2 + (tz - z) ** 2;
          if (d < GROVE_RANGE ** 2) candidates.push({ x: tx, y: data[i + 1] / 16, z: tz, h: data[i + 3] / 10, d });
        }
      }
      candidates.sort((a, b) => a.d - b.d);
      let near = 0;
      while (near < STREET_TREE_LIMIT && near < candidates.length && candidates[near].d < STREET_TREE_RANGE ** 2)
        near++;
      const count = Math.min(near + GROVE_LIMIT, candidates.length);
      for (const [g, start, end] of [
        [this.mesh.geometry, 0, near],
        [this.grove.geometry, near, count],
      ] as const) {
        const attr = g.getAttribute('tree') as THREE.InstancedBufferAttribute;
        const pruning = g.getAttribute('pruning') as THREE.InstancedBufferAttribute;
        for (let i = start; i < end; i++) {
          const t = candidates[i];
          const profile = this.treeProfile(t.x, t.z);
          attr.setXYZW(
            i - start,
            t.x,
            t.y,
            t.z,
            profile === 1
              ? THREE.MathUtils.clamp(t.h, 3.7, 5.2)
              : profile === 2
                ? THREE.MathUtils.clamp(t.h, 4.9, 6.1)
                : t.h,
          );
          pruning.setX(i - start, profile);
        }
        attr.needsUpdate = pruning.needsUpdate = true;
        g.instanceCount = end - start;
      }
      this.x = x;
      this.z = z;
      this.built = built;
      treeUniforms.uStreetTreeRange.value.set(
        x,
        z,
        count < candidates.length ? (candidates[count - 1].d + candidates[count].d) * 0.5 : GROVE_RANGE ** 2,
      );
    }
    this.mesh.visible = this.mesh.geometry.instanceCount > 0;
    this.grove.visible = this.grove.geometry.instanceCount > 0;
  }
  hide() {
    this.mesh.visible = this.grove.visible = false;
    this.built = -1;
    treeUniforms.uStreetTreeRange.value.z = -1;
  }
}
