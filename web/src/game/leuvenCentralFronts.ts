import * as THREE from 'three';
import { brusselsestraat, storefrontPoint, type CentralStorefront } from '../../../shared/streetDetails.ts';
import { buildLeuvenMarketCorner, buildLeuvenMarketFront } from './leuvenMarketFronts.ts';
import { buildLeuvenShopfront, type LeuvenShopfrontId } from './leuvenShopfronts.ts';
import { arcadeDatum, coveredGallery } from './marketArcade.ts';
import { receiveStreetSun } from './streetLighting.ts';

function disposeFront(front: THREE.Group) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  front.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) textures.add(value);
      }
    }
  });
  front.removeFromParent();
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const texture of textures) texture.dispose();
}

/** Load the detailed street-level meshes near the viewer, in the baked city's frame. */
export function addCentralStorefronts(
  scene: THREE.Scene,
  floor: (x: number, z: number) => number,
  layouts: readonly CentralStorefront[],
) {
  const group = new THREE.Group();
  group.name = 'Core Leuven storefronts';
  if (layouts.length) scene.add(group);
  const fronts = new Map<CentralStorefront, THREE.Group>();
  const lights: THREE.Vector3[] = [];
  const near = 97;
  const far = near + 18;
  let lastX = Infinity, lastZ = Infinity, revision = -1;

  function build(shop: CentralStorefront, width: number) {
    return buildLeuvenMarketFront(shop.id, width) ?? buildLeuvenShopfront(shop.id as LeuvenShopfrontId, width);
  }

  function place(model: THREE.Group, wall: Parameters<typeof storefrontPoint>[0]) {
    const foot = storefrontPoint(wall, 0, .5);
    model.position.set(wall.x, floor(foot.x, foot.z), wall.z);
    model.rotation.y = (180 - wall.bearing) * Math.PI / 180;
  }

  function update(x: number, z: number, heightRevision: number) {
    if (revision === heightRevision && Math.hypot(x - lastX, z - lastZ) < 6) return;
    revision = heightRevision;
    lastX = x;
    lastZ = z;
    for (const [shop, model] of fronts) {
      if (Math.hypot(shop.x - x, shop.z - z) <= far) continue;
      disposeFront(model);
      fronts.delete(shop);
    }
    lights.length = 0;
    for (const shop of layouts) {
      let model = fronts.get(shop);
      if (!model) {
        if (Math.hypot(shop.x - x, shop.z - z) > near) continue;
        model = new THREE.Group();
        model.name = `${shop.street} ${shop.address} · ${shop.name}`;
        model.add(build(shop, shop.width));
        if (shop.corner) model.add(buildLeuvenMarketCorner(shop.id, shop.corner.width) ?? build(shop, shop.corner.width));
        if (shop.id === 'lottery-shop') model.add(coveredGallery(floor));
        receiveStreetSun(model);
        group.add(model);
        fronts.set(shop, model);
      }
      // The named parent stays at the primary entrance. A corner shop may have
      // a second elevation with its own heading and pavement height.
      place(model, shop);
      if (shop.id === 'lottery-shop') model.position.y = arcadeDatum;
      if (shop.corner) {
        const corner = model.children[1] as THREE.Group;
        place(corner, shop.corner);
        // These returns share the roofline of the main frontage.
        if (shop.id === 'rubens' || shop.id === 'lottery-shop') corner.position.y = model.position.y;
        model.updateMatrixWorld(true);
        model.worldToLocal(corner.position);
        corner.rotation.y -= model.rotation.y;
      }
      if (shop.id === 'lottery-shop') {
        const gallery = model.children[2];
        gallery.position.set(brusselsestraat.x, model.position.y, brusselsestraat.z);
        model.worldToLocal(gallery.position);
        gallery.rotation.y = (shop.bearing - brusselsestraat.bearing) * Math.PI / 180;
      }
      const glow = storefrontPoint(shop, 0, .85);
      lights.push(new THREE.Vector3(glow.x, model.position.y + 2.12, glow.z));
    }
  }

  return {
    group, update,
    lights,
    dispose() {
      for (const model of fronts.values()) disposeFront(model);
      fronts.clear();
      lights.length = 0;
      group.removeFromParent();
    },
  };
}
