// Feed the same assembled cabins, doors, tyres and static frames to Blender
// as the game. Run with node --import tsx cities/leuven/bake/fleet-review.mjs
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { prepareCourier } from '../../../web/src/game/koerier.ts';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { estate } from '../../../web/src/game/estate.ts';
import { streetObject } from '../../../web/src/game/livingFurniture.ts';
import { vehicle } from '../../../web/src/game/livingVehicles.ts';

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const scene = new T.Scene();
function assembly(name, root) {
  root.updateMatrixWorld(true);
  const group = new T.Group();
  group.name = name;
  root.traverseVisible((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    g.deleteAttribute('finishKind');
    const glass = o.material?.transparent;
    group.add(
      new T.Mesh(
        g,
        new T.MeshStandardMaterial({
          color: glass ? 0x678094 : (o.material?.color ?? 0xffffff),
          vertexColors: !!g.attributes.color,
        }),
      ),
    );
  });
  scene.add(group);
}
const van = readFileSync('cities/leuven/static/game/Koerier.glb');
const labels = ['Station estate', 'Compact', 'Estate', 'Saloon', 'Delivery van', 'Red estate', 'Taxi'];
for (const v of [-1, 0, 1, 2, 3, 4, 5]) {
  if (v === 3) {
    const fallback = estate(() => 0, 3);
    fallback.update(0, 0, 0);
    assembly('Van fallback', fallback.root);
    fallback.dispose();
    prepareCourier((await new GLTFLoader().parseAsync(Uint8Array.from(van).buffer, '')).scene);
  }
  const car = estate(() => 0, v);
  car.update(0, 0, 0);
  assembly(labels[v + 1], car.root);
  car.dispose();
}
for (const kind of ['car', 'taxi', 'van', 'bike', 'cargo', 'rack']) {
  for (let i = 0; i < (kind === 'car' ? 4 : 2); i++) {
    const g = ['bike', 'cargo', 'rack'].includes(kind) ? streetObject(kind, i) : vehicle(kind, i, true);
    assembly(kind[0].toUpperCase() + kind.slice(1) + ' ' + (i + 1), new T.Mesh(g));
  }
}
mkdirSync('shots/garage', { recursive: true });
writeFileSync('shots/garage/fleet.glb', Buffer.from(await new GLTFExporter().parseAsync(scene, { binary: true })));
