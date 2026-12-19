import * as T from 'three';
import { finish } from './livingFinish.ts';
import { grip, pedalFoot } from './cycleFit.ts';
import { receiveStreetSun } from './streetLighting.ts';

// Blender's bone roll and parent transforms are already accounted for by
// the joint centres in world space. The street solver supplies absolute
// rotations relative to +X forward, +Y up, limbs hanging down.
export function riderSkin(scene: T.Object3D, name: string) {
  const mesh = scene.getObjectByName(name);
  if (!(mesh instanceof T.SkinnedMesh)) throw Error('Missing cycling skin ' + name);
  const names: string[] = [];
  const inverses = mesh.skeleton.bones.map((bone) => {
    names.push(bone.name.replace(/(-?1)$/, ' $1'));
    const pivot = bone.getWorldPosition(new T.Vector3());
    return new T.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z);
  });
  const geometry = mesh.geometry;
  const streetTriangles: number | undefined = mesh.userData.streetTriangles;
  return { names, geometry, inverses, streetTriangles };
}

type Skin = ReturnType<typeof riderSkin>;
let commuters: Skin[] = [], kit: Skin | undefined;
export function prepareCyclists(scene: T.Object3D) {
  if (kit) return;
  commuters = [0, 1, 2, 3].map((style) => riderSkin(scene, 'Commuter' + style));
  kit = riderSkin(scene, 'PlayerKit');
}

export function commuter(style: number, offset: number, parked = false) {
  const skin = commuters[style % 4];
  if (!skin || parked) return skin;
  // The bike builder immediately merges these attributes into its own
  // buffers. Only copy the attributes that need a different format.
  const geometry = new T.BufferGeometry();
  geometry.setIndex(skin.geometry.index);
  Object.assign(geometry.attributes, skin.geometry.attributes);
  const { color, skinIndex } = geometry.attributes;
  const count = color.count;
  const surface = geometry.getAttribute('_finish');

  const rgb = new Float32Array(count * 3);
  const indices = new Uint16Array(count * 4);
  for (let i = 0; i < count; i++) {
    rgb[i * 3] = color.getX(i);
    rgb[i * 3 + 1] = color.getY(i);
    rgb[i * 3 + 2] = color.getZ(i);
    for (let j = 0; j < 4; j++) indices[4 * i + j] = skinIndex.getComponent(i, j) + offset;
  }
  geometry.setAttribute('color', new T.BufferAttribute(rgb, 3));
  geometry.setAttribute('skinIndex', new T.BufferAttribute(indices, 4));
  // Match the bike's attributes so its rider still fits in one skinned draw.
  geometry.deleteAttribute('_finish');
  geometry.setAttribute('finishKind', surface ?? new T.BufferAttribute(new Float32Array(count).fill(finish.cloth), 1));
  return { ...skin, geometry };
}

const down = new T.Vector3(0, -1, 0);
const cyclingFabric = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81 });

// Keep the player's own face, coat, bag and animated joints. Fit the kit
// to the same knee and wrist controls on the local and remote avatars.
export function playerKit(root: T.Group, figure: T.Object3D) {
  if (!kit) return;
  const { names, geometry, inverses } = kit;
  const mesh = new T.SkinnedMesh(geometry, cyclingFabric);
  mesh.name = 'City cycling kit';
  const bones = names.map(() => new T.Bone());
  const joint = (name: string) => bones[names.indexOf(name)];
  mesh.add(...bones);
  mesh.bind(new T.Skeleton(bones, inverses), new T.Matrix4());
  mesh.rotation.y = -Math.PI / 2;
  mesh.frustumCulled = false;
  receiveStreetSun(mesh, true);
  root.add(mesh);
  const replace = ['Hands', 'CanvasCourtShoes', 'manpants'].map((name) => figure.getObjectByName(name)!);
  const inv = new T.Matrix4(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const anchors = new Map<string, T.Object3D>();
  figure.traverse((node) => { if (node instanceof T.Bone) anchors.set(node.name, node); });
  const point = (name: string, out: T.Vector3) =>
    out.setFromMatrixPosition(anchors.get(name)!.matrixWorld).applyMatrix4(inv);
  const link = (bone: T.Bone, start: T.Vector3, end: T.Vector3) => {
    bone.position.copy(start);
    c.subVectors(end, start);
    bone.scale.y = c.length() / 0.423;
    bone.quaternion.setFromUnitVectors(down, c.normalize());
  };
  return {
    show(visible: boolean, phase: number, steering: number) {
      mesh.visible = visible;
      for (const piece of replace) piece.visible = !visible;
      if (!visible) return;
      figure.updateWorldMatrix(true, true);
      mesh.updateWorldMatrix(false, false);
      inv.copy(mesh.matrixWorld).invert();
      point('head', joint('Head').position);
      joint('Head').rotation.y = steering * 0.82; // match the steering clip's neck turn
      point('legupL', a);
      point('legupR', b);
      joint('Torso').position.copy(a).lerp(b, 0.5);
      for (const sign of [-1, 1]) {
        const suffix = sign > 0 ? 'R' : 'L';
        point('legup' + suffix, a);
        point('leglo' + suffix, b);
        link(joint('Thigh ' + sign), a, b);
        const shoe = joint('Shoe ' + sign);
        point('ikfoot' + suffix, shoe.position);
        link(joint('Shin ' + sign), b, shoe.position);
        shoe.rotation.z = -pedalFoot(-sign, phase).pitch;
        const hand = joint('Palm ' + sign);
        const g = grip(-sign, steering);
        hand.position.set(g.z, g.y, -g.x);
        hand.rotation.y = steering;
      }
    },
    dispose() {
      mesh.removeFromParent();
      mesh.skeleton.dispose();
    },
  };
}
