import * as THREE from 'three';
import { COMMON_FRAG, COMMON_VERT, U } from './env.ts';
import type { Engine } from './engine.ts';
import { SETTINGS } from './device.ts';

/** Falling rain/snow around the view, drifting cloud shells, and a radar drape. */
export class Weather {
  private fall: THREE.Mesh; private clouds: THREE.Mesh[] = []; radar: THREE.Mesh; rain = 0; snow = 0; private fm: THREE.ShaderMaterial; lightning = 0; private next = 0; cloudsOn = true;
  constructor(private en: Engine) {
    const N = 9000, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
    g.index = q.index;
    g.setAttribute('position', q.getAttribute('position'));
    const seeds = Float32Array.from({ length: N * 4 }, () => Math.random());
    // Choosing which drops are visible must not depend on their horizontal position.
    const density = Float32Array.from({ length: N }, () => Math.random());
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
    g.setAttribute('density', new THREE.InstancedBufferAttribute(density, 1));
    g.instanceCount = N;
    this.fm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { ...U, uRain: { value: 0 }, uSnowF: { value: 0 }, uC: { value: new THREE.Vector3() }, uR: { value: 1000 }, uDropSize: { value: 1000 }, uUp: { value: new THREE.Vector3() } },
      vertexShader: COMMON_VERT + `
        attribute vec4 seed; attribute float density;
        uniform float uRain,uSnowF,uR,uDropSize; uniform vec2 uWind; uniform vec3 uC,uUp;
        varying vec2 vU; varying float vA,vS;
        void main(){
          float isS=step(seed.w,uSnowF/max(uSnowF+uRain,.001)); vS=isS;
          float t=fract(seed.y-uTime*mix(.55,.11,isS)*(.85+.3*seed.w));
          vec3 p=vec3(seed.x-.5,t,seed.z-.5);
          p.xz+=uWind*(1.-t)*mix(.10,.16,isS);
          p.x+=isS*sin(uTime*.9+seed.w*40.)*.012;
          p.xz=fract(p.xz+.5-uC.xz/(2.*uR))-.5;
          vec3 w=p*vec3(2.*uR,uR*.9,2.*uR)+vec3(uC.x,0.,uC.z);
          vec3 dir=normalize(mix(vec3(uWind.x*.18,-1.,uWind.y*.18),-uUp,isS));
          vec3 side=normalize(cross(dir,normalize(cameraPosition-w)));
          float L=uDropSize*mix(.030,.0034,isS),W=uDropSize*mix(.0007,.0034,isS);
          vec3 v=w+dir*position.y*L+side*position.x*W;
          vU=position.xy*2.;
          vA=step(density*.999+.0005,max(uRain,uSnowF))*smoothstep(0.,.08,t)*(1.-smoothstep(.85,1.,t));
          gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
        }
      `,
      fragmentShader: COMMON_FRAG + `varying vec2 vU; varying float vA,vS; void main(){ float a=mix(1.-abs(vU.x),1.-smoothstep(.1,1.,length(vU)),vS)*vA; vec3 c=mix(vec3(.72,.78,.86),vec3(.96,.97,1.),vS)*(uSkyCol*1.5+uSunCol*.12+vec3(1.,.8,.6)*uLamps*.10); gl_FragColor=vec4(c,a*mix(.34,.85,vS)); }`,
    });
    this.fall = new THREE.Mesh(g, this.fm); this.fall.frustumCulled = false; this.fall.renderOrder = 70; en.scene.add(this.fall);
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(160000, 160000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uK: { value: i / 4 }, uVis: { value: 0 } }, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: COMMON_FRAG + 'varying vec3 vW; uniform float uK,uVis; void main(){ float c=cloudAt(vW.xz); float d=noise(vW.xz*.00042+uCloudOff*5.)*.5+noise(vW.xz*.0011+uCloudOff*8.)*.3; float a=smoothstep(uK*.55+.12,uK*.55+.62,c*.95+d*.42-.22); float l=mix(.62,1.05,uK); vec3 col=(uSunCol*.30*max(uSunDir.y+.12,0.)+uSkyCol*.85+vec3(1.,.7,.45)*uLamps*.015)*l; float ctr=smoothstep(uFocusDist*.12,uFocusDist*.42,distance(vW.xz,cameraPosition.xz+normalize(vW.xz-cameraPosition.xz+1e-3)*0.)); gl_FragColor=vec4(col,a*uVis*.34); }' })); m.position.y = 1500 + i * 130; m.frustumCulled = false; m.renderOrder = 55 + i; en.scene.add(m); this.clouds.push(m); }
    this.radar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec4 c=texture2D(t,vUv); gl_FragColor=vec4(c.rgb*.9,c.a*.5); }' })); this.radar.visible = false; this.radar.renderOrder = 48; this.radar.frustumCulled = false; en.scene.add(this.radar);
  }
  update(dt: number, w: { windMps?: number }) {
    const { pose: p, focus: f, cam } = this.en.rig, u = this.fm.uniforms;
    const k = 1 - Math.min(1, Math.max(0, (p.dist - 14000) / 22000)), ease = 1 - Math.exp(-dt);
    u.uRain.value += (this.rain * k - u.uRain.value) * ease;
    u.uSnowF.value += (this.snow * k - u.uSnowF.value) * ease;
    this.fall.visible = u.uRain.value + u.uSnowF.value > 0.01;
    u.uR.value = Math.max(180, p.dist * Math.max(.3, cam.aspect * .23));
    u.uDropSize.value = Math.min(2600, Math.max(180, p.dist * .3));
    u.uC.value.copy(f);
    u.uUp.value.setFromMatrixColumn(cam.matrixWorld, 1);
    (this.fall.geometry as THREE.InstancedBufferGeometry).instanceCount = SETTINGS[this.en.tier].drops;
    const v = Math.min(18, w.windMps ?? 4) * 0.000055 * 2.2; U.uCloudOff.value.x -= U.uWind.value.x * v * dt; U.uCloudOff.value.y -= U.uWind.value.y * v * dt; const vis = this.cloudsOn ? Math.min(1, Math.max(0, (p.dist - 12000) / 26000)) : 0; for (const c of this.clouds) { c.visible = vis > 0.01 && U.uCloud.value > 0.04; (c.material as THREE.ShaderMaterial).uniforms.uVis.value = vis; }
    if (this.lightning > 0 && performance.now() > this.next) { this.next = performance.now() + (3000 + Math.random() * 14000) / this.lightning; this.en.flash = 1; } this.en.flash *= Math.exp(-dt * 9); U.uFlash.value = this.en.flash * 0.35;
  }
}
