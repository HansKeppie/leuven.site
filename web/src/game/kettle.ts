import * as T from 'three';

export const kettleParts = ['Hopbel', 'Batch'];
export const boilDuration = 9.7;
export const kettleDuration = 17.6;
const pct = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b);

export function kettleFrame(t: number) {
  const arrival = pct(t, 0, 3.8);
  const hops = pct(t, 3.24, 3.85) * (1 - pct(t, 6.17, 6.96));
  const heat = pct(t, 3.38, 4.87) * (1 - pct(t, 9.94, 11.31));
  const flow = pct(t, boilDuration, 17.04);
  const cue = t < 3.41 ? ('inlet' as const) : t <= boilDuration ? ('boil' as const) : ('cool' as const);
  const caption =
    t < 3.41
      ? 'Wort flows into the nearest kettle'
      : t < 6.56
        ? 'Green hops tumble into the kettle'
        : t <= boilDuration
          ? 'Steam rises over the boiling wort'
          : t < 15.07
            ? 'The amber trail winds through the cooler'
            : 'Cooled wort leaves the hall';
  return { arrival, hops, heat, flow, cue, caption };
}

function tube(coords: number[][]) {
  const path = new T.CurvePath<T.Vector3>();
  for (let i = 1; i < coords.length; i++)
    path.add(new T.LineCurve3(new T.Vector3(...coords[i - 1]), new T.Vector3(...coords[i])));
  return path;
}
const inlet = tube([
  [-3.74, 0.584, -12.861],
  [-3.74, 0.584, -13.795],
  [-3.74, 2.369, -13.795],
  [-5.71, 2.369, -13.795],
  [-5.71, 2.369, -14.873],
  [-5.71, 1.263, -14.873],
]);
const cooling = tube([
  [-4.771, 0.629, -17.323],
  [-3.992, 0.629, -17.742],
  [-3.992, 2.465, -17.742],
  [-3.992, 2.465, -18.382],
  [-3.992, 2.465, -19.42],
  [-3.992, 1.969, -19.42],
  [-3.992, 1.969, -18.382],
  [-3.992, 1.473, -18.382],
  [-3.992, 1.473, -19.42],
  [-3.992, 0.977, -19.42],
  [-3.992, 0.977, -18.382],
  [-3.992, 0.481, -18.382],
  [-3.992, 0.481, -20.061],
  [-3.127, 0.481, -20.061],
  [-3.127, 0.481, -24.883],
]);

function steamMap() {
  const raw = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    const r = Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32;
    raw.set([252, 246, 236, 255 * (1 - pct(r, 0, 1))], i * 4);
  }
  const map = new T.DataTexture(raw, 64, 64);
  map.needsUpdate = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearFilter;
  return map;
}

export function kettleRig(source: Map<string, T.BufferGeometry>, parent: T.Group, surface: T.Material) {
  const root = new T.Group();
  root.name = 'Kookketel';
  parent.add(root);
  const item = new T.Object3D();
  const cones = new T.InstancedMesh(source.get('Hopbel')!, surface, 6);
  const drops = new T.InstancedMesh(source.get('Batch')!, new T.MeshBasicMaterial(), 54);
  cones.name = 'Hop';
  drops.name = 'Stroom';
  cones.frustumCulled = drops.frustumCulled = false;
  root.add(cones, drops);
  const steam = steamMap();
  const clouds = Array.from({ length: 11 }, (_, i) => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: steam, transparent: true, depthWrite: false, opacity: 0 }));
    sprite.name = 'Damp ' + i;
    root.add(sprite);
    return sprite;
  });
  const hot = new T.Color('#ff9c18'),
    cold = new T.Color('#ffde72'),
    froth = new T.Color('#ffe296');
  const at = new T.Vector3();
  const tint = new T.Color();
  function render(t: number) {
    const frame = kettleFrame(t);
    const { arrival, hops, heat, flow } = frame;
    root.visible = t > 0 && t < kettleDuration;
    let n = 0;
    function put(p: T.Vector3, s: number, c: T.Color) {
      item.position.copy(p);
      item.scale.setScalar(s);
      item.updateMatrix();
      drops.setMatrixAt(n, item.matrix);
      drops.setColorAt(n++, c);
    }
    const route = t <= boilDuration ? inlet : cooling;
    const front = t <= boilDuration ? arrival : flow;
    for (let i = 0; i < 18; i++) {
      const progress = front * 1.14 - i * 0.0081;
      if (progress <= 0 || progress >= 1) continue;
      route.getPoint(progress, at);
      put(at, 1.25 - i * 0.026, tint.copy(hot).lerp(cold, t <= boilDuration ? 0 : pct(progress, 0.226, 0.59)));
    }
    for (let i = 0; i < 23 && heat; i++) {
      const a = (i * 0.722 + t * (1.17 + 0.098 * (i % 4))) % 1;
      put(
        at.set(-4.301 + 0.122 * Math.sin(14.43 * i), 1.518 + 0.303 * a, -15.719 + 0.166 * Math.sin(4.09 * i)),
        0.443 * heat * (1 - a),
        froth,
      );
    }
    drops.count = n;
    drops.instanceMatrix.needsUpdate = true;
    if (drops.instanceColor) drops.instanceColor.needsUpdate = true;
    cones.count = hops > 0 ? 6 : 0;
    for (let i = 0; i < cones.count; i++) {
      const a = (i / 6 + t * 1.303) % 1;
      item.position.set(-4.567 + 0.081 * Math.sin(i * 9) + 0.232 * a, 2.602 - a * a * 1.082, -15.584 - 0.125 * a);
      item.rotation.set(i * 1.76 + a * 3.4, a * 2.7, i * 1.75);
      item.scale.setScalar(hops);
      item.updateMatrix();
      cones.setMatrixAt(i, item.matrix);
    }
    cones.instanceMatrix.needsUpdate = true;
    for (const [i, puff] of clouds.entries()) {
      const a = (i / 11 + t * 0.39) % 1;
      puff.position.set(
        -4.752 + 0.324 * a * Math.sin(18 * a + t),
        1.81 + 2.326 * a,
        -16.443 - 0.385 * a + 0.137 * Math.sin(t + 9 * a),
      );
      puff.scale.setScalar(0.32 + a * 1.42);
      puff.material.opacity = heat * (1 - a) * 0.49;
    }
    return frame;
  }
  render(0);
  return {
    render,
    dispose() {
      cones.dispose();
      drops.dispose();
      drops.material.dispose();
      for (const s of clouds) s.material.dispose();
      steam.dispose();
    },
  };
}
