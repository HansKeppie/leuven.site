import * as T from 'three';
import { stationJunction } from '../../../shared/martelarenplein.ts';
import { firstRaincoat } from './crowd.ts';
import { nextWindow, type StreetView, type HiddenWindow } from './roomVisibility.ts';
import type { Point, RoamDrop } from '../../../shared/game.ts';

// Start the heaviest programs while the grid and the first actors load.
// Keep the lighting and render target of the real street. Never wait for
// a link, force a draw or hold back the first usable pavement.
export function prepareLanding(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  target: () => T.WebGLRenderTarget,
  terrain: T.Material[],
  player: T.Group,
  signal: AbortSignal,
) {
  function link(root: T.Object3D, resolve?: 'uniforms') {
    const previous = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target());
      // The ground can first appear on a movement frame. For one
      // freshly linked mesh, resolve locations in the loading interval
      // even when the initial patch happens to be empty pavement.
      const programs = resolve ? renderer.info.programs : undefined;
      const n = programs?.length ?? 0;
      const ready = renderer.compileAsync(root, camera, scene);
      const fresh = programs?.[n];
      if (fresh) void ready.then(() => {
        if (!signal.aborted && fresh.program) fresh.getUniforms();
      });
      return ready;
    } finally {
      renderer.setRenderTarget(previous);
    }
  }
  const packed = terrain.filter((material) => !renderer.properties.has(material));
  if (packed.length) link(new T.Mesh(new T.BufferGeometry(), packed));

  // The player's rig is constructed before its neighbours. It already
  // contains all four portraits, including the ones hidden on this actor.
  function detach() {
    player.removeEventListener('childadded', ready);
    signal.removeEventListener('abort', detach);
  }
  function ready({ child }: { child: T.Object3D }) {
    detach();
    link(child);
  }
  player.addEventListener('childadded', ready);
  signal.addEventListener('abort', detach, { once: true });
  return link;
}

// A wide turn from the west of town can bring all five finishes into
// the frustum together. Link one representative per finish and vertex
// layout after the first view, without forcing a draw or reading uniforms.
export function prepareCivicTurn(
  civic: readonly T.Mesh[],
  terraces: readonly T.InstancedMesh[],
  link: ReturnType<typeof prepareLanding>,
) {
  const batch = new T.Group();
  for (const meshes of [civic, terraces]) {
    const seen = new Set<T.Mesh['material']>();
    for (const mesh of meshes) {
      if (seen.has(mesh.material)) continue;
      seen.add(mesh.material);
      // Leave the fountain's moving water and inscription out. The
      // terrace batches have no children and need their instancing.
      batch.children.push(mesh.children.length ? new T.Mesh(mesh.geometry, mesh.material) : mesh);
    }
  }
  if (batch.children.length) link(batch);
}

// At the station the second wave can reach the eye before the first
// 24 frames have elapsed. The parked estate already owns all three
// material variants and has the same vertex layout as the passing van.
export function prepareStationTraffic(
  start: Point,
  parked: Iterable<{ streetMeshes(): readonly T.Mesh[] }>,
  link: ReturnType<typeof prepareLanding>,
) {
  if (Math.hypot(start.x - stationJunction.x, start.z - stationJunction.z) > 85) return false;
  for (const car of parked) {
    for (const mesh of car.streetMeshes()) link(mesh, 'uniforms');
    return true;
  }
  return false;
}

// A turn from the counter can reveal the other half of the city in
// one frame. Ask the renderer to prepare a few of those materials at
// a time during the approach, using the same HDR target as the street.
export function streetPrograms(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  city?: () => { materials: [T.Material, T.BufferGeometry?][]; images: T.IUniform<T.Texture | null>[] },
  traffic?: () => readonly T.Mesh[] | undefined,
  rainwear?: (view: T.Frustum, part: 'hood' | 'coat') => T.Mesh | undefined,
) {
  const view = new T.PerspectiveCamera(90, 2.2);
  const frustum = new T.Frustum();
  const bufferView = new T.Frustum();
  const projection = new T.Matrix4();
  const batch = new T.Group();
  const queue: T.Mesh[] = [];
  const buffers: T.Mesh[] = [];
  const staged = new WeakSet<T.BufferGeometry>();
  let linked: NonNullable<T.WebGLRenderer['info']['programs']> = [];
  const empty = new T.BufferGeometry();
  const upload = new T.Mesh(empty, []);
  upload.frustumCulled = false;
  let treeImages: T.IUniform<T.Texture | null>[] = [];
  let warmFrames = 0;
  let trafficDelay = 0.4;
  let garment: 'hood' | 'coat' = 'hood';
  let showerDelay = 0;
  const photos: { mesh: T.Mesh; map: T.Texture }[] = [];
  const scheduled = new WeakSet<T.Texture>();
  const prepared = new WeakSet<T.Mesh>();
  function stageGeometry(mesh: T.Mesh) {
    // Three uploads attributes before selecting draw groups. This
    // carrier has no materials, so a single geometry is prepared
    // without drawing, posing a rider, or changing the visible mesh.
    // The street renderer has autoClear and info.autoReset disabled.
    upload.geometry = mesh.geometry;
    try {
      renderer.render(upload, view);
    } finally {
      upload.geometry = empty;
    }
  }
  function compile(target: T.WebGLRenderTarget, readUniforms: boolean) {
    const before = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      const programs = readUniforms ? renderer.info.programs : undefined;
      const size = programs?.length ?? 0;
      const ready = renderer.compileAsync(batch, camera, scene);
      if (programs && programs.length > size) {
        const fresh = programs.slice(size);
        const list = linked;
        void ready.then(() => list.push(...fresh));
      }
    } finally {
      renderer.setRenderTarget(before);
      batch.children.length = 0;
    }
  }
  function collectPhoto(mesh: T.Mesh, map?: T.Texture | null) {
    if (!map || scheduled.has(map) || renderer.properties.has(map)) return;
    const image = map.image as HTMLImageElement | undefined;
    // Leave live canvas maps, render targets and small signs alone.
    if (!image?.src || !image.complete || image.width * image.height < 512 * 512) return;
    // Give the browser the shader preparation frames to decode WebP.
    // If decoding fails the normal draw path can still retry the image.
    void image.decode?.().catch(() => {});
    scheduled.add(map);
    photos.push({ mesh, map });
  }
  function attached(mesh: T.Mesh, panes?: HiddenWindow[]) {
    const hidden = !mesh.visible && panes?.some((pane) => pane.meshes.includes(mesh));
    let node: T.Object3D = hidden && mesh.parent ? mesh.parent : mesh;
    while (node.parent && node.visible) node = node.parent;
    return node === scene;
  }
  const plain = new WeakSet<T.Mesh['material']>(),
    instanced = new WeakSet<T.Mesh['material']>();
  const skinned = new WeakSet<T.Mesh['material']>();
  function variants(mesh: T.Mesh) {
    return mesh instanceof T.SkinnedMesh ? skinned : mesh instanceof T.InstancedMesh ? instanced : plain;
  }
  const visited = new WeakSet<Point>();
  let door: Point | undefined;
  let elapsed = 0,
    pass = 0;

  function collect(site: Point, entrance?: RoamDrop, aisle?: number, panes?: HiddenWindow[], current?: T.Frustum) {
    if (!entrance) {
      // Project from the actual eye through the nearby pane. Keep
      // enough margin for a step to either side during the turn.
      view.aspect = camera.aspect + 0.18;
      view.position.copy(camera.position);
      view.rotation.set(0, Math.atan2(view.position.x - site.x, view.position.z - site.z), 0, 'YXZ');
    } else {
      // Look out from within the room. Include the window edges for
      // someone returning to the street by a different aisle.
      view.aspect = 2.2;
      view.position.set(site.x - 8 * Math.sin(entrance.yaw), camera.position.y, site.z - 8 * Math.cos(entrance.yaw));
      view.rotation.set(-0.04, (aisle ?? entrance.yaw) + Math.PI, 0, 'YXZ');
    }
    view.far = camera.far;
    view.updateProjectionMatrix();
    view.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse));
    // Programs are shared across the street. For the larger per-building
    // uploads stay within the actual field of view, without the margin.
    if (panes)
      bufferView.setFromProjectionMatrix(
        projection.multiplyMatrices(camera.projectionMatrix, view.matrixWorldInverse),
      );
    function consider(obj: T.Object3D, contact?: T.Texture) {
      if (!(obj instanceof T.Mesh) || !obj.layers.test(camera.layers)) return;
      // Use the rider's supplied bounds. Never pose every vertex just
      // to test a moving character against a predicted view.
      if (obj instanceof T.SkinnedMesh && (entrance || !obj.boundingSphere)) return;
      const mat = obj.material;
      if (Array.isArray(mat) || !mat.visible) return;
      // The museum and theatre share one material between their
      // building and their instanced details. They need both variants.
      const seen = variants(obj);
      const map = contact ?? (mat instanceof T.ShaderMaterial ? mat.uniforms.interior?.value : mat.map);
      const ready =
        seen.has(mat) || (seen === plain && !instanced.has(mat) && !skinned.has(mat) && renderer.properties.has(mat));
      // Buildings sharing a material still have separate vertex buffers.
      // Skip small meshes and anything already on screen. City tiles
      // use packed coordinates and release their CPU arrays on upload.
      const g = obj.geometry;
      const points = g.attributes.position ?? g.attributes.pos4;
      const prepare =
        panes &&
        current &&
        !staged.has(g) &&
        points?.array &&
        points.count >= 4096 &&
        points.usage === T.StaticDrawUsage &&
        (!obj.visible || !current.intersectsObject(obj)) &&
        bufferView.intersectsObject(obj);
      if (!prepare && ready && (!map || scheduled.has(map) || renderer.properties.has(map))) return;
      if (!frustum.intersectsObject(obj)) return;
      if (prepare) {
        staged.add(g);
        buffers.push(obj);
      }
      collectPhoto(obj, map);
      if (ready) return;
      seen.add(mat);
      queue.push(obj);
    }
    // A turn at De Werf brings both rooms into the frustum. Check
    // hidden interior meshes without drawing them or changing visibility.
    if (panes)
      for (const pane of panes) {
        for (const mesh of pane.meshes) consider(mesh, pane.contact);
      }
    scene.traverseVisible(consider);
  }

  return (
    entrance: RoamDrop | undefined,
    dt: number,
    target: T.WebGLRenderTarget,
    aisle?: number,
    street?: StreetView,
    rainTarget = 0,
  ) => {
    // A cold road, building or tree program can block the first turn
    // even if all the shops are ready. Start linking while tiles decode.
    // These are plain meshes, including those with instanced geometry.
    if (city) {
      const { materials, images } = city();
      city = undefined;
      treeImages = images;
      for (const [material, geometry] of materials) {
        if (!renderer.properties.has(material)) batch.children.push(new T.Mesh(geometry ?? empty, material));
      }
      if (batch.children.length) {
        const before = renderer.getRenderTarget();
        try {
          renderer.setRenderTarget(target);
          void renderer.compileAsync(batch, camera, scene);
        } finally {
          renderer.setRenderTarget(before);
          batch.children.length = 0;
        }
      }
    }
    // Trunks, normals and leaves otherwise all upload on the first
    // frame with trees. Stop polling if an image failed to load.
    if (treeImages.length && warmFrames++ < 180) {
      for (let i = 0; i < treeImages.length; i++) {
        const map = treeImages[i].value;
        if (!map) continue;
        treeImages.splice(i--, 1);
        if (!renderer.properties.has(map)) {
          renderer.initTexture(map);
          break;
        }
      }
    }
    const site = entrance ?? (street && nextWindow(street)) ?? street?.returnView;
    const panes = entrance ? undefined : street?.hiddenWindows;
    if (site !== door) {
      linked = [];
      for (const mesh of queue) {
        variants(mesh).delete(mesh.material);
      }
      for (const { map } of photos) scheduled.delete(map);
      for (const mesh of buffers) staged.delete(mesh.geometry);
      buffers.length = 0;
      photos.length = 0;
      queue.length = 0;
      door = site;
      elapsed = pass = 0;
    }
    // Rain builds over several frames before a walker puts up a hood.
    // Ask only about the visible crowd. Take one variant per frame and
    // keep no reference to a pedestrian if the shower ends early.
    if (rainwear) {
      if (rainTarget <= firstRaincoat) showerDelay = 0;
      else if ((showerDelay -= dt) <= 0 && street) {
        const part = rainwear(street.frustum, garment);
        if (!part) showerDelay = 0.23;
        else {
          if (garment === 'coat') rainwear = undefined;
          else garment = 'coat';
          if (!Array.isArray(part.material) && !renderer.properties.has(part.material)) {
            batch.children.push(part);
            compile(target, true);
            return;
          }
        }
      }
    }
    // A real pump start gives us a second of wetting before the
    // first drop. Start linking, upload once on a separate frame and
    // resolve uniforms when ready. A passer-by never enters this path.
    const wetting = street?.wetting;
    if (wetting && !wetting.visible && !prepared.has(wetting)) {
      if (!Array.isArray(wetting.material) && !renderer.properties.has(wetting.material)) {
        batch.children.push(wetting);
        compile(target, true);
        return;
      }
      stageGeometry(wetting);
      prepared.add(wetting);
      return;
    }
    // Compilation is asynchronous. Once linked, Three still has to
    // query uniforms and attributes on first use. Resolve one program
    // per frame, even if the final batch linked after the last pass.
    while (linked.length) {
      const program = linked.shift()!;
      if (!program.program) continue;
      program.getUniforms();
      return;
    }
    // Cars join the route before they reach the camera. All variants
    // share the programs for the body, glass and gauges. Borrow one
    // live wheel, window or needle per frame. The actual attributes
    // matter here (normals and vertex colours). Cap the contribution
    // of a single long frame during the initial scene load.
    if (traffic && (trafficDelay -= Math.min(dt, 1 / 60)) <= 0) {
      const car = traffic();
      if (!car) trafficDelay = 0.25;
      else {
        const part = car.find((mesh) => !Array.isArray(mesh.material) && !renderer.properties.has(mesh.material));
        if (part) {
          batch.children.push(part);
          compile(target, true);
          return;
        }
        traffic = undefined;
      }
    }
    if (!site || visited.has(site)) return;
    elapsed += dt;
    // Recheck for models that were still loading at the threshold.
    // Give the camera priority when a drag first exposes the window.
    // If the player keeps going, the speculative return is discarded.
    const delay = site === street?.returnView ? 0.16 : 0;
    if (pass < 3 && elapsed >= delay + pass * 0.85) {
      // At Barbóék the return path turns across the shop before
      // turning again to face the street under the arch.
      collect(site, entrance, pass === 1 ? aisle : undefined, panes, street?.frustum);
      pass++;
    }
    // A linked shader can still stall on the first image upload. Use
    // separate frames for the brick, atelier and market windows.
    if (!queue.length) {
      while (photos.length) {
        const { mesh, map } = photos.shift()!;
        scheduled.delete(map);
        if (!attached(mesh, panes) || renderer.properties.has(map)) continue;
        renderer.initTexture(map);
        return;
      }
      while (buffers.length) {
        const mesh = buffers.shift()!;
        if (!attached(mesh, panes)) {
          staged.delete(mesh.geometry);
          continue;
        }
        stageGeometry(mesh);
        return;
      }
    }
    const items = batch.children;
    while (queue.length && items.length < 3) {
      const mesh = queue.shift()!;
      if (!attached(mesh, panes)) {
        variants(mesh).delete(mesh.material);
        continue;
      }
      // compileAsync traverses children too. Don't reparent the real
      // meshes or compile an entire building for one material.
      if (mesh.children.length) {
        if (mesh instanceof T.SkinnedMesh) items.push(new T.SkinnedMesh(mesh.geometry, mesh.material));
        else if (!(mesh instanceof T.InstancedMesh)) items.push(new T.Mesh(mesh.geometry, mesh.material));
      } else items.push(mesh);
    }
    if (pass === 3 && !queue.length && !photos.length && !buffers.length) visited.add(site);
    if (!items.length) return;
    compile(target, !!panes);
  };
}

// Reserve the first changed view for the camera. Continue processing
// decoded tiles even through a long drag. A positive budget lets the
// city start at least one tile, which can itself exceed this limit.
export function streetTileBudget() {
  let remaining = 0,
    moved = false;
  return {
    turn() {
      moved = true;
    },
    next(dt: number) {
      const first = moved && remaining <= 0;
      remaining = moved ? 0.1 : Math.max(0, remaining - dt);
      moved = false;
      return first ? 0 : remaining > 0 ? 0.4 : 2;
    },
  };
}
