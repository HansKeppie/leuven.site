import * as T from 'three';
import type { Point } from '../../../shared/game.ts';
import { flowerTable, marketStands, marketTrees, remy, tempoTables } from '../../../shared/beckerRemy.ts';
import { modelFile, pedestrian } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import type { contactShadows } from './contact.ts';
import { marketWindows } from './marketWindows.ts';
import { historicSurface } from './begijnhof.ts';
import { florist } from './florist.ts';

type Drop = ReturnType<typeof remy>;
export function woensdag(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  changed: () => void,
  leave: () => void,
) {
  const floristShop = florist(scene, leave);
  const root = new T.Group();
  root.name = 'De Becker Remyplein';
  const surface = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.72, vertexColors: true });
  const glass = marketWindows(),
    brick = historicSurface('clay');
  const cloth = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.846, vertexColors: true });
  cloth.customProgramCacheKey = () => 'market-canvas';
  cloth.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vStall;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vStall=position;');
    shader.fragmentShader =
      'varying vec3 vStall;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       // Awning and shelf shade inside each trailer, including overcast weather.
       float shelter=(1.-smoothstep(.85,2.52,vStall.z))*(1.-smoothstep(2.07,2.66,vStall.y));
       float hem=.015*sin(vStall.x*12.7)+.008*sin(vStall.y*75.);
       outgoingLight*=.99-shelter*.39+hem;
       #include <opaque_fragment>
     `,
      );
  };
  const batches: { mesh: T.Mesh; point: Drop; wall: boolean; stall: boolean }[] = [];
  const lamps: T.Vector3[] = [];
  const patrons: { actor: ReturnType<typeof pedestrian>; point: Drop; walking: boolean; delay: number }[] = [];
  const origin = remy(0, 0);
  let busy = false,
    market = false,
    disposed = false,
    retry = 0,
    revision = -1,
    clock = 0;
  function build(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    const add = (name: string, point: Drop, wall = false, finish = surface) => {
      const part = file.scene.getObjectByName(name) as T.Mesh;
      const mesh = new T.Mesh(part.geometry, finish);
      mesh.name = name;
      mesh.rotation.y = point.yaw;
      mesh.position.set(point.x, 0, point.z);
      const stall = finish === cloth;
      if (stall) mesh.visible = market;
      batches.push({ mesh, point, wall, stall });
      root.add(mesh);
      return mesh;
    };
    add('Pleinwand', origin, true);
    add('Ramen', origin, true, glass);
    add('Gevelsteen', origin, true, brick);
    for (const [name, u, d] of marketStands) {
      add(name, remy(u, d, d > 0 ? Math.PI : 0), false, cloth);
      const { x, z } = remy(u, d - 2.614 * Math.sign(d));
      lamps.push(new T.Vector3(x, 0, z));
    }
    for (const [u, d] of tempoTables) add('Parasol', remy(u, d, -0.39));
    const [wu, wd] = marketTrees[4];
    add('Wilg', remy(wu, wd));
    receiveStreetSun(root, true);
    floristShop.stock(file.scene);
    scene.add(root);
    busy = false;
    changed();
  }
  function crowd() {
    function add(name: string, point: Drop, walking = false) {
      const actor = pedestrian(601 + patrons.length, 'bystander');
      actor.root.name = name;
      root.add(actor.root);
      patrons.push({ actor, point, walking, delay: 0 });
    }
    for (const [i, [, u, d]] of marketStands.entries()) {
      const face = d < 0 ? 0 : Math.PI;
      add('Marktkramer', remy(u + (i === 0 ? -1.27 : 1.317 * Math.sin(i * 31) - 0.872), d - 0.32 * Math.sign(d), face));
      if (i % 3 !== 1) add('Shopper', remy(u + 1.871 * Math.cos(i * 13.72), d - 3.337 * Math.sign(d), face + Math.PI));
    }
    for (let i = 0; i < 10; i++) add('Market walk', remy(0, 0), true);
  }
  return {
    florist: floristShop,
    get ready() {
      return !!root.parent;
    },
    get casters() {
      return root.visible ? batches.filter(b => b.mesh.visible).map((b) => b.mesh) : [];
    },
    get lights() {
      return root.visible && market ? lamps : [];
    },
    get tableY() {
      return floor(flowerTable.x, flowerTable.z) + 1.053;
    },
    update(p: Point, grade: number, dt: number, trading: boolean) {
      if (trading !== market) {
        market = trading;
        for (const { mesh, stall } of batches) if (stall) mesh.visible = trading;
        if (!trading) for (const { actor } of patrons) actor.root.visible = false;
        changed();
      }
      const distance = Math.hypot(p.x - origin.x, p.z - origin.z);
      root.visible = distance < 245;
      if (!root.visible) return;
      if (!root.parent) {
        if (!busy && performance.now() > retry) {
          busy = true;
          void modelFile('Woensdag')
            .then(build)
            .catch((e) => {
              if (!disposed) console.warn('Market unavailable', e);
              retry = performance.now() + 8000;
              busy = false;
            });
        }
        return;
      }
      if (grade !== revision) {
        for (const {
          mesh,
          point: { x, z },
          wall,
        } of batches)
          if (!wall) mesh.position.y = floor(x, z);
        for (const light of lamps) light.y = floor(light.x, light.z) + 2.32;
        revision = grade;
      }
      if (!market) return;
      if (distance < 107 && !patrons.length) crowd();
      clock += dt;
      for (const [i, guest] of patrons.entries()) {
        const { actor, point, walking } = guest;
        const obj = actor.root;
        const held = floristShop.thanking(obj);
        if (held) guest.delay += dt;
        if (walking && !held) {
          const reverse = i % 2 === 0;
          const u = (6.433 + (i % 10) * 12.167 + (clock - guest.delay) * 1.124) % 120;
          // Walk out and back on opposite sides of the clear strip.
          const leg = u < 60;
          const along = leg ? u - 26 : 94 - u;
          const next = remy(along, reverse ? 1.894 : -0.782, leg ? Math.PI * 0.5 : -Math.PI * 0.5);
          Object.assign(point, next);
        }
        const { x, z, yaw } = point;
        obj.visible = Math.hypot(p.x - x, p.z - z) < 52;
        if (!obj.visible) continue;
        obj.position.set(x, floor(x, z) + (obj.name === 'Marktkramer' ? 0.143 : 0.017), z);
        const angle = held ? Math.atan2(p.x - x, p.z - z) : yaw;
        const turn = angle - obj.rotation.y;
        obj.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 9.74));
        actor.update(dt, walking && !held ? 1.124 : 0);
      }
    },
    neighbours() {
      return root.visible
        ? patrons.filter((g) => g.actor.root.visible && g.actor.root.name !== 'Marktkramer').map((g) => g.actor.root)
        : [];
    },
    shadows(p: Point, cam: T.Vector3, casters: T.Object3D[], contacts: ReturnType<typeof contactShadows>) {
      if (!root.visible) return;
      for (const {
        mesh,
        point: { x, z, yaw },
        wall,
      } of batches) {
        if (!mesh.visible || Math.hypot(x - p.x, z - p.z) > 33 || wall) continue;
        const stall = mesh.name !== 'Parasol' && mesh.name !== 'Wilg';
        contacts.add(x, mesh.position.y, z, yaw, false, 1.52, stall ? 11.2 : 3.64, stall ? 6.7 : 3.7);
      }
      for (const {
        actor: { root: o },
      } of patrons) {
        if (!o.visible) continue;
        const { x, y, z } = o.position;
        if (Math.hypot(x - cam.x, z - cam.z) < 0.43 && cam.y - y < 2.187) {
          o.visible = false;
          continue;
        }
        if (Math.hypot(x - p.x, z - p.z) < 24) casters.push(o);
        contacts.add(x, y, z, o.rotation.y, false, 1, 0.824, 0.94);
      }
    },
    dispose() {
      disposed = true;
      floristShop.dispose();
      for (const { actor } of patrons) actor.dispose();
      root.removeFromParent();
      surface.dispose();
      cloth.dispose();
      brick.dispose();
      glass.dispose();
    },
  };
}
