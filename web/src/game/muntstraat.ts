import * as T from 'three';
import { courses, outside, pendants, restaurants, type DiningTable } from '../../../shared/muntstraat.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { cornerBar, mykeneFront, restaurantFront, restaurantPrint } from './restaurantFronts.ts';
import { wallFinish, carvedFinish } from './masonry.ts';
import { streetModel } from './streetModel.ts';
import { chairs, type DiningSeat } from './dining.ts';
import { U } from '../engine/env.ts';

type Floor = (x: number, z: number) => number;
type Loaded = Awaited<ReturnType<typeof modelFile>>;
type Dinner = { table: DiningTable; side: number };

function lanterns() {
  const m = streetModel();
  // Hanging wires follow the change in gradient from one fixing to the next.
  for (let n = -8; n < 8; n++) {
    const p = (j: number): [number, number, number] => [0, 0.011 * j * j, 0.55 * j];
    m.rod(p(n), p(n + 1), 0.012, '#393936', 5);
  }
  return m.finish();
}

export function restaurantStreet(
  scene: T.Scene,
  floor: Floor,
  tables: DiningTable[],
  seats: DiningSeat[],
  prepareLantern: (mesh: T.InstancedMesh) => void,
) {
  const root = new T.Group();
  root.name = 'Muntstraat · terraces';
  const facades: ReturnType<typeof restaurantFront>[] = [];
  const batches = new Map<string, T.InstancedMesh>();
  type Item = { x: number; z: number; yaw: number; offset: number; width: number };
  const items = new Map<string, Item[]>();
  const stamp = (name: string, { x, z, yaw }: Pick<Item, 'x' | 'z' | 'yaw'>, offset = 0, width = 1) => {
    if (!items.has(name)) items.set(name, []);
    items.get(name)!.push({ x, z, yaw, offset, width });
  };
  const casters: T.Mesh[] = [];
  const wall = wallFinish(),
    trim = carvedFinish();
  const furniture = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
  const lantern = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.59 });
  lantern.customProgramCacheKey = () => 'hanging lights';
  lantern.onBeforeCompile = (shader) => {
    shader.uniforms.uTwilight = U.uLamps;
    shader.fragmentShader =
      'uniform float uTwilight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(vColor.r>.68)outgoingLight+=vec3(3.21,2.13,1.10)*uTwilight;
      #include <opaque_fragment>`,
      );
  };
  const wires = lanterns();
  const guestDishes = new Map<string, T.InstancedMesh>();
  let trayX = Infinity,
    trayZ = Infinity;
  const meal = new T.Group();
  const servings = new Map<string, T.Mesh>();
  const pose = new T.Object3D();
  let bar: ReturnType<typeof cornerBar> | undefined;
  let labels: ReturnType<typeof restaurantPrint> | undefined;
  let loaded: Loaded | undefined;
  let loading = false,
    disposed = false,
    until = 0,
    revision = -1;
  let time = 0,
    last: Dinner | undefined;
  const geometry = (key: string) => {
    const source = loaded?.scene.getObjectByName(key);
    if (!(source instanceof T.Mesh)) throw Error('Missing Muntstraat model ' + key);
    return source.geometry;
  };
  function regrade() {
    for (const { group } of facades) group.position.y = floor(group.position.x, group.position.z);
    if (bar) bar.group.position.y = floor(144.13, 191.29);
    for (const [key, batch] of batches) {
      const list = items.get(key)!;
      list.forEach(({ x, z, yaw, offset, width }, i) => {
        pose.position.set(x, floor(x, z) + offset, z);
        pose.rotation.y = yaw;
        pose.scale.set(width, 1, 1);
        pose.updateMatrix();
        batch.setMatrixAt(i, pose.matrix);
      });
      batch.instanceMatrix.needsUpdate = true;
      batch.computeBoundingSphere();
    }
    trayX = Infinity;
    root.updateMatrixWorld(true);
  }
  function assemble(file: Loaded, atlas?: HTMLImageElement) {
    loaded = file;
    labels = restaurantPrint();
    restaurants.forEach((room, i) => {
      const front =
        room.name === 'Mykene'
          ? mykeneFront(room, i, wall, labels!.ink, new T.Mesh(geometry('Herckenrode'), trim), atlas)
          : restaurantFront(
              room,
              i,
              wall,
              labels!.ink,
              (u, y, width) => {
                stamp('Verdieping', { ...outside(room, u, 0.196), yaw: room.yaw }, y, width);
              },
              atlas,
            );
      front.group.position.set(room.x, 0, room.z);
      front.group.rotation.y = room.yaw;
      root.add(front.group);
      casters.push(front.shell);
      facades.push(front);
    });
    bar = cornerBar(wall, atlas);
    root.add(bar.group);
    casters.push(bar.shell);
    for (const t of tables) {
      stamp(t.cloth ? 'Tafellaken' : 'Planken', t);
      stamp('Bestek', t);
      for (const seat of chairs(t)) stamp('Rotan', seat);
    }
    for (const p of pendants) {
      stamp('Hanglamp', p, 5.51);
      stamp('Kabel', p, 5.51);
    }
    for (const [key, list] of items) {
      const mesh = new T.InstancedMesh(
        key === 'Kabel' ? wires : geometry(key),
        key === 'Verdieping' ? trim : key === 'Hanglamp' ? lantern : furniture,
        list.length,
      );
      mesh.name = 'Muntstraat · ' + key;
      batches.set(key, mesh);
      root.add(mesh);
      if (!['Bestek', 'Verdieping', 'Kabel'].includes(key)) casters.push(mesh);
    }
    for (const key of Object.keys(courses)) {
      const diners = new T.InstancedMesh(
        geometry(key),
        furniture,
        seats.filter((s) => s.table.room.course === key).length,
      );
      diners.count = 0;
      diners.name = 'Muntstraat · diners · ' + key;
      guestDishes.set(key, diners);
      root.add(diners);
      const mesh = new T.Mesh(geometry(key), furniture);
      mesh.name = 'Muntstraat · ' + key;
      mesh.visible = false;
      servings.set(key, mesh);
      meal.add(mesh);
    }
    meal.visible = false;
    root.add(meal);
    regrade();
    receiveStreetSun(root);
    scene.add(root);
    // The terrace model can arrive after the initial street turn queue.
    const lamps = batches.get('Hanglamp');
    if (lamps && root.visible) prepareLantern(lamps);
  }
  async function load() {
    loading = true;
    const image = new Image();
    image.src = '/game/materials/market-interiors.webp';
    const [file, atlas] = await Promise.all([
      modelFile('Muntstraat'),
      image
        .decode()
        .then(() => image)
        .catch(() => undefined),
    ]);
    if (!disposed) assemble(file, atlas);
  }
  return {
    update(x: number, z: number, next: number, dinner: Dinner | undefined, dt: number, reduced: boolean) {
      root.visible = Math.abs(x - 121) < 187 && Math.abs(z - 178 - 0.31 * (x - 121)) < 87;
      if (!root.visible) return;
      if (!loading && performance.now() > until)
        void load().catch((e) => {
          console.warn('Muntstraat unavailable', e);
          if (!loaded) {
            loading = false;
            until = performance.now() + 8000;
          }
        });
      if (!loaded) return;
      if (revision !== next) {
        regrade();
        revision = next;
      }
      for (const { group } of facades) group.visible = Math.hypot(group.position.x - x, group.position.z - z) < 92;
      if (Math.hypot(trayX - x, trayZ - z) > 1.21) {
        trayX = x;
        trayZ = z;
        pose.scale.setScalar(1);
        for (const m of guestDishes.values()) m.count = 0;
        for (const seat of seats) {
          if (!seat.occupied || Math.hypot(x - seat.x, z - seat.z) > 14) continue;
          const { table, side } = seat;
          const m = guestDishes.get(table.room.course)!;
          const p = outside(table, 0.172 * side, 0);
          pose.position.set(p.x, floor(table.x, table.z) + 0.777, p.z);
          pose.rotation.y = seat.yaw;
          pose.updateMatrix();
          m.setMatrixAt(m.count++, pose.matrix);
        }
        for (const m of guestDishes.values()) {
          m.visible = m.count > 0;
          m.instanceMatrix.needsUpdate = true;
          if (m.count) m.computeBoundingSphere();
        }
      }
      meal.visible = !!dinner;
      if (dinner) {
        const { table, side } = dinner;
        time = last === dinner ? Math.min(1, time + dt * 2.7) : reduced ? 1 : 0;
        const t = 1 - (1 - time) ** 3;
        const pos = outside(table, 0.183 * side, (1 - t) * 0.39);
        meal.position.set(pos.x, floor(table.x, table.z) + 0.777 + (1 - t) * 0.092, pos.z);
        meal.rotation.y = table.yaw - (side * Math.PI) / 2;
        for (const [id, mesh] of servings) mesh.visible = table.room.course === id;
      }
      last = dinner;
    },
    get ready() {
      return !!loaded;
    },
    get casters() {
      return root.visible ? casters : [];
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      for (const { window, print, shell } of facades) {
        window.geometry.dispose();
        window.material.map?.dispose();
        window.material.dispose();
        print.geometry.dispose();
        shell.geometry.dispose();
      }
      if (bar) {
        bar.shop.material.map?.dispose();
        bar.shop.material.dispose();
        bar.shop.geometry.dispose();
        bar.shell.geometry.dispose();
      }
      labels?.ink.dispose();
      labels?.map.dispose();
      for (const mesh of batches.values()) mesh.dispose();
      for (const m of guestDishes.values()) m.dispose();
      wires.dispose();
      wall.dispose();
      trim.dispose();
      furniture.dispose();
      lantern.dispose();
    },
  };
}
