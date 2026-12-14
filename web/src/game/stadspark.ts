import * as T from 'three';
import { bandstand, benches, duckLoop, lamps, rampart, water, willow, stagePoint } from '../../../shared/stadspark.ts';
import { shopUniforms, U } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { historicSurface } from './begijnhof.ts';
import { roofClearance } from './roofClearance.ts';

// A family of mallards follows the bends of the actual pond. Offset
// each bird along the spline so they turn in succession at the banks.
const swim = new T.CatmullRomCurve3(
  duckLoop.map(([x, z]) => new T.Vector3(x, water, z)),
  true,
);
export function duckPose(t: number, i: number) {
  const progress = T.MathUtils.euclideanModulo(0.416 + t / 104 - i * 0.021 + Math.sin(t * 0.38 + i) * 0.0019, 1);
  const p = swim.getPointAt(progress),
    v = swim.getTangentAt(progress);
  const side = i < 2 ? i * 0.493 : Math.sin(i * 2.7) * 0.345;
  p.x += v.z * side;
  p.z -= v.x * side;
  p.y += 0.013 * Math.sin(t * 3 + i * 1.72);
  return { p, yaw: Math.atan2(v.x, v.z) + Math.sin(t * 2 + i) * 0.059 };
}
export function stadspark(scene: T.Scene, floor: (x: number, z: number) => number, changed: () => void) {
  const root = new T.Group();
  root.name = 'Sint-Donatuspark';
  const site = (name: string, at: typeof rampart) => {
    const g = new T.Group();
    g.name = name;
    g.position.set(at.x, at.y, at.z);
    g.rotation.y = at.yaw;
    root.add(g);
    return g;
  };
  const turret = site('Sint-Donatustoren', rampart);
  const stage = site('Muziekkiosk', bandstand);
  const stone = historicSurface('stone');
  const paint = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.72 });
  const piano = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.31,
    metalness: 0.18,
  });
  const lamp = new T.MeshStandardMaterial({ vertexColors: true, emissive: 0xffc766 });
  const leaf = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.92 });
  const wakeGeo = new T.RingGeometry(0.87, 1, 39);
  const wakeMat = new T.MeshBasicMaterial({
    color: 0xc2ded3,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
  });
  const whiteKey = new T.BoxGeometry(0.025, 0.042, 0.221);
  const blackKey = new T.BoxGeometry(0.017, 0.041, 0.133);
  const ivories = new T.MeshStandardMaterial({ color: 0xfaf0d9 });
  const ebony = new T.MeshStandardMaterial({ color: 0x17191c });
  const sounding = new T.MeshStandardMaterial({ color: 0xffb338, emissive: 0xffa141, emissiveIntensity: 1.55 });
  const keys: { mesh: T.Mesh; rest: number; until: number; material: T.Material }[] = [];
  const ground: { mesh: T.Mesh; x: number; z: number }[] = [];
  const wakes: T.Mesh[] = [];
  const ducks: T.Mesh[] = [];
  const spray: T.Mesh[] = [];
  const casts: T.Mesh[] = [],
    mirrors: T.Mesh[] = [];
  const light = lamps.map(([x, z, a]) => new T.Vector3(x + 0.978 * Math.cos(a), 0, z - 0.978 * Math.sin(a)));
  const lampPositions = [-5.934, -1.437, 1.437, 5.934].map((u) => {
    const p = stagePoint(u, 0.635);
    return new T.Vector3(p.x, bandstand.y + 5.73, p.z);
  });
  const lights = [...light, ...lampPositions];
  let height: ReturnType<ReturnType<typeof roofClearance>['finish']> | undefined;
  let revision = -1,
    time = 0,
    request = false,
    retry = 0,
    disposed = false;
  function build(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    const roof = roofClearance();
    root.updateMatrixWorld(true);
    function piece(name: string, m: T.Material = paint, parent = root) {
      const o = file.scene.getObjectByName(name) as T.Mesh;
      const mesh = new T.Mesh(o.geometry, m);
      mesh.name = 'Stadspark · ' + name;
      parent.add(mesh);
      mirrors.push(mesh);
      if (name !== 'Podiumlicht') casts.push(mesh);
      return mesh;
    }
    const tower = piece('Donatustoren', stone, turret);
    roof.add(tower.geometry, turret.matrixWorld);
    for (const [name, material] of [
      ['Muziekkiosk', paint],
      ['Smeedwerk', paint],
      ['Podiumlicht', lamp],
      ['Vleugel', piano],
    ] as const) {
      const mesh = piece(name, material, stage);
      if (name === 'Muziekkiosk') roof.add(mesh.geometry, stage.matrixWorld);
    }
    let white = 23;
    for (let i = 0; i < 13; i++) {
      const sharp = [1, 3, 6, 8, 10].includes(i),
        material = sharp ? ebony : ivories;
      const key = new T.Mesh(sharp ? blackKey : whiteKey, material);
      key.name = 'Toets ' + i;
      key.position.set((white - 25.5 - (sharp ? 0.5 : 0)) * 0.027, sharp ? 2.142 : 2.109, sharp ? -1.685 : -1.647);
      stage.add(key);
      keys.push({ mesh: key, rest: key.position.y, until: 0, material });
      if (!sharp) white++;
    }
    for (const [list, name] of [
      [benches, 'Parkbank'],
      [lamps, 'Lantaarn'],
    ] as const) {
      for (const [x, z, yaw] of list) {
        const mesh = piece(name);
        mesh.rotation.y = yaw;
        ground.push({ mesh, x, z });
      }
    }
    for (let i = 0; i < 6; i++) {
      const mesh = piece(i === 0 ? 'Woerd' : i === 1 ? 'Eend' : 'Kuiken');
      if (i >= 2) mesh.scale.setScalar(0.43 + 0.024 * i);
      ducks.push(mesh);
      const wake = new T.Mesh(wakeGeo, wakeMat);
      wake.rotation.x = -Math.PI * 0.5;
      root.add(wake);
      wakes.push(wake);
    }
    piece('Oever');
    piece('Voorplein', stone, stage);
    piece('Haag', leaf, stage);
    const trunk = piece('Wilg');
    ground.push({ mesh: trunk, ...willow });
    const make = (name: string, n: number, m: T.Material) => {
      const mesh = new T.InstancedMesh((file.scene.getObjectByName(name) as T.Mesh).geometry, m, n);
      mesh.name = 'Stadspark · ' + name;
      trunk.add(mesh);
      casts.push(mesh);
      mirrors.push(mesh);
      spray.push(mesh);
      return mesh;
    };
    const branch = make('Tak', 12, paint),
      curtain = make('Bladeren', 81, leaf);
    const pose = new T.Object3D();
    for (let i = 0; i < 12; i++) {
      pose.position.set(0, (i % 3) * 0.527, 0);
      pose.rotation.y = i * 2.4;
      pose.scale.setScalar(0.83 + 0.165 * Math.cos(i * 0.63));
      pose.updateMatrix();
      branch.setMatrixAt(i, pose.matrix);
    }
    for (let i = 0; i < 81; i++) {
      const a = i * 2.39996;
      const r = 0.65 + Math.sqrt(i / 81) * 4.52 + 0.5 * Math.cos(a * 4);
      pose.position.set(r * Math.cos(a), 10.861 - r * 0.465 + 1.066 * Math.sin(i), r * Math.sin(a));
      pose.rotation.y = a * 0.841;
      pose.scale.set(1.178, 0.79 + 0.68 * Math.sin(i * 39) ** 2, 1.262);
      pose.updateMatrix();
      curtain.setMatrixAt(i, pose.matrix);
    }
    height = roof.finish();
    receiveStreetSun(root, true);
    scene.add(root);
    changed();
  }
  return {
    strike(note: number) {
      const key = keys[note];
      if (key) key.until = time + 0.234;
    },
    get ready() {
      return !!root.parent;
    },
    get casters() {
      return root.visible ? casts : [];
    },
    get reflections() {
      return root.visible ? mirrors : [];
    },
    get lights() {
      return root.visible && root.parent ? lights : [];
    },
    height(x: number, z: number) {
      return root.visible && height ? height(x, z) : -Infinity;
    },
    update(x: number, z: number, dt: number, grade: number) {
      root.visible = Math.hypot(x - 126, z - 486) < 396;
      if (!root.visible) return;
      if (!request && performance.now() > retry) {
        request = true;
        void modelFile('Stadspark')
          .then(build)
          .catch((e) => {
            if (!disposed) console.warn('Stadspark unavailable', e);
            request = false;
            retry = performance.now() + 8000;
          });
      }
      if (!root.parent) return;
      if (revision !== grade) {
        for (const { mesh, x, z } of ground) mesh.position.set(x, floor(x, z), z);
        for (const p of light) p.y = floor(p.x, p.z) + 3.129;
        revision = grade;
        root.updateMatrixWorld(true);
      }
      lamp.emissiveIntensity = 0.08 + U.uLamps.value * 3.1;
      time += dt;
      for (const key of keys) {
        key.mesh.position.y = key.rest - (key.until > time ? 0.012 : 0);
        key.mesh.material = key.until > time ? sounding : key.material;
      }
      for (const [i, duck] of ducks.entries()) {
        const { p, yaw } = duckPose(time, i);
        duck.position.copy(p);
        duck.rotation.set(0.052 * Math.sin(time * 1.688 + i), yaw, 0.032 * Math.sin(time * 2.4 + i), 'YXZ');
        const wake = wakes[i];
        wake.position.set(p.x - 0.181 * Math.sin(yaw), water + 0.026, p.z - 0.181 * Math.cos(yaw));
        wake.rotation.set(-Math.PI * 0.5, yaw, 0, 'YXZ');
        const r = (0.38 + 0.055 * Math.sin(time * 2 + i)) * duck.scale.x;
        wake.scale.set(r * 0.767, r * 1.312, 1);
        duck.updateMatrixWorld();
      }
      // Hide just the survey shells. The accessible stage uses the
      // same shader openings as the adjoining shops and covered gates.
      const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
      for (const [site, extent, w, depth] of [
        [bandstand, 1.15, 8.15, 9.43],
        [rampart, 4.27, 6.83, 10.64],
      ] as const) {
        if (uRoomCount.value >= uRooms.value.length) break;
        const i = uRoomCount.value++,
          s = Math.sin(site.yaw),
          c = Math.cos(site.yaw);
        uRooms.value[i].set(site.x + s * extent, site.z + c * extent, s, c);
        uRoomSize.value[i].set(w, site.y - 4, site.y + 14, depth);
      }
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      for (const mesh of spray) if (mesh instanceof T.InstancedMesh) mesh.dispose();
      for (const mat of [
        stone,
        paint,
        piano,
        lamp,
        leaf,
        wakeMat,
        wakeGeo,
        whiteKey,
        blackKey,
        ivories,
        ebony,
        sounding,
      ])
        mat.dispose();
    },
  };
}
