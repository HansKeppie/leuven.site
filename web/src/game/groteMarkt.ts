import * as T from 'three';
import { atWall, canopies, marketWalls, planters, terraceDepth } from '../../../shared/groteMarkt.ts';
import { shopUniforms } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { historicSurface } from './begijnhof.ts';
import { marketWindows } from './marketWindows.ts';

type Wall = keyof typeof marketWalls;
export function groteMarkt(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  changed: () => void,
  fallback: T.Mesh[] = [],
) {
  let inscription: T.Mesh | undefined;
  const root = new T.Group();
  root.name = 'Grote Markt';
  const stone = historicSurface('stone'),
    slate = historicSurface('tile'),
    glass = marketWindows();
  const brick = historicSurface('clay');
  const trim = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.771, vertexColors: true });
  const casters: T.Mesh[] = [],
    lamps: T.Vector3[] = [];
  const grades: { node: T.Object3D; x: number; z: number }[] = [];
  let loading = false,
    disposed = false,
    retry = 0,
    revision = -1;

  function place(node: T.Object3D, wall: Wall, u: number, d: number) {
    const pose = atWall(wall, u, d);
    node.position.set(pose.x, 0, pose.z);
    node.rotation.y = pose.yaw;
    root.add(node);
    grades.push({ node, ...atWall(wall, u, d || 0.64) });
  }
  function build(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    for (const wall of Object.keys(marketWalls) as Wall[]) {
      const building = new T.Group();
      building.name = wall;
      // Linked Blender objects share geometry. Batch each set in its
      // building's frame so both sides of the street use the same grade.
      const linked = new Map<T.BufferGeometry, T.Mesh[]>();
      const group = file.scene.getObjectByName(wall)!;
      for (const source of group.children) {
        if (!(source instanceof T.Mesh)) continue;
        let set = linked.get(source.geometry);
        if (!set) linked.set(source.geometry, (set = []));
        set.push(source);
      }
      for (const [geometry, parts] of linked) {
        const name = parts[0].name;
        const material = name.startsWith('Brick')
          ? brick
          : name.startsWith('Glass')
            ? glass
            : name.startsWith('Stone')
              ? stone
              : name.startsWith('Slate')
                ? slate
                : trim;
        const mesh = new T.InstancedMesh(geometry, material, parts.length);
        for (const [i, p] of parts.entries()) {
          p.updateMatrix();
          mesh.setMatrixAt(i, p.matrix);
        }
        mesh.name = name;
        building.add(mesh);
        casters.push(mesh);
      }
      place(building, wall, 0, 0);
    }
    function furniture(name: string, u: number, d: number) {
      const part = file.scene.getObjectByName(name) as T.Mesh;
      const mesh = new T.Mesh(part.geometry, trim);
      mesh.name = name;
      place(mesh, 'Tafelrond', u, d);
      casters.push(mesh);
    }
    for (const u of canopies) furniture('Linnen', u, terraceDepth);
    for (const u of planters) furniture('Buxus', u, 4.59);
    for (const u of [-12, -6.27, 0, 6.27, 12]) {
      const { x, z } = atWall('Tafelrond', u, 1.67);
      lamps.push(new T.Vector3(x, 0, z));
    }
    const statue = scene.getObjectByName('Fonske');
    const plate = file.scene.getObjectByName('Plate') as T.Mesh;
    if (statue) {
      inscription = new T.Mesh(plate.geometry, trim);
      statue.add(inscription);
    }
    receiveStreetSun(root, true);
    scene.add(root);
    for (const part of fallback) part.visible = false;
    changed();
  }
  return {
    get casters() {
      return root.visible ? casters : [];
    },
    get lights() {
      return root.visible ? lamps : [];
    },
    update(x: number, z: number, grade: number) {
      root.visible = Math.hypot(x - 98, z - 75) < 284;
      if (!root.visible) return;
      if (!root.parent) {
        if (!loading && performance.now() > retry) {
          loading = true;
          void modelFile('GroteMarkt')
            .then(build)
            .catch((e) => {
              if (!disposed) console.warn('Grote Markt unavailable', e);
              loading = false;
              retry = performance.now() + 8000;
            });
        }
        return;
      }
      // Hide the baked brick eaves where they cross the slate and the
      // lowest dormers. Keep the original roof until the GLB is ready.
      const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
      if (uRoomCount.value < uRooms.value.length) {
        const i = uRoomCount.value++;
        const wall = marketWalls.Tafelrond;
        uRooms.value[i].set(wall.x, wall.z, Math.sin(wall.yaw), Math.cos(wall.yaw));
        uRoomSize.value[i].set(15.27, 45.68, 55.03, 15.13);
      }
      if (grade === revision) return;
      for (const { node, x, z } of grades) node.position.y = floor(x, z);
      for (const light of lamps) light.y = floor(light.x, light.z) + 4.52;
      revision = grade;
    },
    dispose() {
      disposed = true;
      inscription?.removeFromParent();
      root.removeFromParent();
      for (const mesh of casters) if (mesh instanceof T.InstancedMesh) mesh.dispose();
      for (const material of [stone, slate, glass, trim, brick]) material.dispose();
    },
  };
}
