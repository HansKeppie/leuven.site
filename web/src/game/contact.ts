import * as THREE from 'three';

export function contactShadows(scene: THREE.Object3D, floor?: (x: number, z: number) => number) {
  const capacity = 96;
  const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const strength = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(THREE.DynamicDrawUsage);
  const extent = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('contactStrength', strength);
  geometry.setAttribute('contactExtent', extent);
  const material = new THREE.ShaderMaterial({
    vertexShader: `
      attribute float contactStrength;
      attribute vec4 contactExtent;
      varying vec2 vPoint;
      varying vec4 vExtent;
      varying float vStrength;
      void main(){
        vPoint = 2. * position.xz;
        vExtent = contactExtent;
        vStrength = contactStrength;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 vPoint;
      varying vec4 vExtent;
      varying float vStrength;
      void main(){
        vec2 radius = mix(vExtent.xz, vExtent.yw, step(vec2(0.), vPoint));
        vec2 p = vPoint / radius;
        float r2 = dot(p,p);
        float falloff = exp(-3.2*r2) * (1.-smoothstep(.55, 1., r2));
        gl_FragColor = vec4(vec3(0.), .28 * falloff * vStrength);
      }
    `,
    depthWrite: false,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.name = 'Actor contact shadows';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const matrix = new THREE.Matrix4();

  // An ordinary slope produces equal and opposite rises. Near a step, fit
  // the tangent from the side continuous with the actor's support surface.
  function fitAxis(x: number, y: number, z: number, dx: number, dz: number, slot: number) {
    const low = floor ? floor(x - dx, z - dz) - y : 0;
    const high = floor ? floor(x + dx, z + dz) - y : 0;
    const mismatch = THREE.MathUtils.smoothstep(Math.abs(low + high), .045, .12);
    const lowReject = mismatch * THREE.MathUtils.smoothstep(Math.abs(low), .035, .10);
    const highReject = mismatch * THREE.MathUtils.smoothstep(Math.abs(high), .035, .10);
    extent.setComponent(mesh.count, slot, 1 - .9 * lowReject);
    extent.setComponent(mesh.count, slot + 1, 1 - .9 * highReject);
    const a = 1 - lowReject, b = 1 - highReject;
    return 2 * (high * b - low * a) / Math.max(1, a + b);
  }

  return {
    start() { mesh.count = 0; },
    add(x: number, y: number, z: number, yaw: number, down: boolean, opacity = 1,
      width = down ? 1.25 : .9, length = down ? 1.65 : .8) {
      if (mesh.count === capacity || opacity <= 0 || width <= 0 || length <= 0) return;
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const xx = cos * width, xz = -sin * width;
      const zx = sin * length, zz = cos * length;
      const riseX = fitAxis(x, y, z, xx / 2, xz / 2, 0);
      const riseZ = fitAxis(x, y, z, zx / 2, zz / 2, 2);
      matrix.set(xx, 0, zx, x, riseX, 1, riseZ, y + .022, xz, 0, zz, z, 0, 0, 0, 1);
      strength.setX(mesh.count, opacity);
      mesh.setMatrixAt(mesh.count++, matrix);
    },
    finish() {
      mesh.instanceMatrix.needsUpdate = true;
      extent.needsUpdate = true;
      strength.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
