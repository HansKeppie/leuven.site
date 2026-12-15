import * as THREE from 'three';

export function contactShadows(scene: THREE.Object3D, floor?: (x: number, z: number) => number) {
  // Two extra contacts per nearby walker or cyclist in the same draw.
  const capacity = 96 + 2 * (30 + 10);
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
  const point = new THREE.Vector3();
  const pivots = new WeakMap<THREE.Object3D, THREE.Object3D[]>();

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
    detail(root: THREE.Object3D, bike: boolean, distance: number, ground: (x: number, z: number) => number) {
      const fade = 1 - THREE.MathUtils.smoothstep(distance, 12, 18);
      if (!fade) return;
      let pair = pivots.get(root);
      if (!pair) {
        const left = root.getObjectByName(bike ? 'Rear wheel' : 'ikfootL');
        const right = root.getObjectByName(bike ? 'Front wheel' : 'ikfootR');
        if (!left || !right) return;
        pair = [left, right];
        pivots.set(root, pair);
      }
      const yaw = root.rotation.y;
      for (const pivot of pair) {
        if (bike) {
          // Project the axle down the pitched frame, ignoring wheel spin.
          root.localToWorld(point.copy(pivot.position).setY(0));
          this.add(point.x, ground(point.x, point.z), point.z, yaw + Math.PI / 2 + pivot.rotation.y,
            false, 1.4 * fade, .23, .46, .012);
        } else {
          pivot.getWorldPosition(point);
          const weight = 1 - THREE.MathUtils.smoothstep(point.y - root.position.y, .055, .155);
          if (!weight) continue;
          // Centre of the sole, ten centimetres ahead of the ankle.
          point.x += .1 * Math.sin(yaw);
          point.z += .1 * Math.cos(yaw);
          this.add(point.x, ground(point.x, point.z), point.z, yaw, false, 1.2 * fade * weight, .26, .47, .012);
        }
      }
    },
    add(x: number, y: number, z: number, yaw: number, down: boolean, opacity = 1,
      width = down ? 1.25 : .9, length = down ? 1.65 : .8, lift = .022) {
      if (mesh.count === capacity || opacity <= 0 || width <= 0 || length <= 0) return;
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const xx = cos * width, xz = -sin * width;
      const zx = sin * length, zz = cos * length;
      const riseX = fitAxis(x, y, z, xx / 2, xz / 2, 0);
      const riseZ = fitAxis(x, y, z, zx / 2, zz / 2, 2);
      matrix.set(xx, 0, zx, x, riseX, 1, riseZ, y + lift, xz, 0, zz, z, 0, 0, 0, 1);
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
