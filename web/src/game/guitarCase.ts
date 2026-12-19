import {
  CircleGeometry,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector3,
  type Scene,
} from 'three';
import { besideGuitar } from '../../../shared/groteMarkt.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { COIN_RELEASE } from './coinPose.ts';
import type { contactShadows } from './contact.ts';

const origin = besideGuitar(-0.08, 0.96);
const lining = 0.046,
  radius = 0.023,
  relief = 0.004;
const landing = besideGuitar(-0.28, 0.96);
const shade = [
  [-0.39, 0.95, 0.89, 0.75],
  [-0.05, 0.96, 0.68, 0.57],
  [0.26, 0.96, 0.71, 0.39],
].map(([u, d, w, h]) => ({ ...besideGuitar(u, d), w, h }));
const spots = [
  [0, 0],
  [-1, 1],
  [1, -1],
  [0, 1],
  [-1, -1],
  [1, 0],
  [0, -1],
  [-1, 0],
  [1, 1],
].map(([u, d]) => besideGuitar(-0.28 + u * 0.058, 0.96 + d * 0.058));

// Sample ballistic segments from the frozen release pose. Crossing a seam
// on a slow frame produces a single impact, even if the frame skips a hop.
export function coinFlight(start: Vector3, rest: Vector3) {
  const gravity = 9.81,
    up = 2.45;
  const edge = rest.y + radius - relief;
  const flight = (up + Math.sqrt(up * up + 2 * gravity * Math.max(0, start.y - edge))) / gravity;
  const bounce = flight + 0.21,
    end = bounce + 0.145;
  const yaw = Math.atan2(rest.x - start.x, rest.z - start.z);
  const strike = rest.clone().setY(edge);
  strike.x -= 0.034 * Math.sin(yaw);
  strike.z -= 0.034 * Math.cos(yaw);
  const tilt = 1.18;
  let previous = -1;
  return (time: number, coin: Mesh) => {
    const t = Math.min(end, Math.max(time, 0));
    const hit =
      t >= flight && previous < flight
        ? 1
        : t >= bounce && previous < bounce
          ? 0.4
          : t >= end && previous < end
            ? 0.14
            : 0;
    previous = t;
    let spin;
    if (t < flight) {
      coin.position.lerpVectors(start, strike, t / flight);
      coin.position.y = start.y + up * t - 0.5 * gravity * t * t;
      spin = tilt + ((6.5 * Math.PI - tilt) * t) / flight;
    } else {
      const first = t < bounce;
      const duration = first ? bounce - flight : end - bounce;
      const s = t - (first ? flight : bounce);
      const f = s / duration;
      coin.position.lerpVectors(strike, rest, first ? 0.78 * f : 0.78 + 0.22 * f);
      coin.position.y = edge + (first ? 0 : (rest.y - edge) * f) + 0.5 * gravity * s * (duration - s);
      spin = Math.PI * (first ? 6.5 + f : 7.5 + 0.5 * f);
    }
    coin.rotation.set(spin, yaw, 0, 'YXZ');
    return hit;
  };
}

export function guitarCase(scene: Scene, floor: (x: number, z: number) => number) {
  const casePosition = new Vector3(landing.x, 0, landing.z);
  const plush = new MeshStandardMaterial({ vertexColors: true, roughness: 0.87, side: DoubleSide });
  const alloy = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.29,
    metalness: 0.24,
    side: DoubleSide,
    emissive: 0x492c0d,
  });
  const shadow = new Mesh(
    new CircleGeometry(0.03, 16).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ transparent: true, opacity: 0.39, depthWrite: false, color: 0x240511 }),
  );
  shadow.visible = false;
  const furniture: Mesh[] = [];
  let coin: Mesh | undefined, previous: InstancedMesh | undefined;
  let disposed = false,
    retry = 0,
    revision = -1,
    slot = 0;
  let flight: ReturnType<typeof coinFlight> | undefined;
  let lastTime: number | undefined;

  async function load() {
    retry = Infinity;
    try {
      const { scene: file } = await modelFile('GitaarKoffer');
      if (disposed) return;
      const part = (source: string, name: string, metal: boolean) => {
        const mesh = new Mesh((file.getObjectByName(source) as Mesh).geometry, metal ? alloy : plush);
        mesh.name = name;
        mesh.visible = false;
        receiveStreetSun(mesh, true);
        return mesh;
      };
      coin = part('Munt', 'Thrown coin', true);
      previous = new InstancedMesh(coin.geometry, alloy, spots.length - 1);
      previous.name = 'Earlier tips';
      previous.count = 0;
      previous.visible = false;
      furniture.push(part('Koffer', 'Guitar case', false), part('Wisselgeld', 'Loose change', true));
      for (const mesh of furniture) mesh.rotation.y = origin.yaw;
      scene.add(...furniture, coin, previous, shadow);
    } catch (error) {
      if (!disposed) console.warn('Guitar case unavailable', error);
      retry = performance.now() + 12000;
    }
  }

  return {
    casePosition,
    get ready() {
      return !!furniture[0]?.visible;
    },
    get casters() {
      return furniture.slice(0, 1);
    },
    shade(shadows: ReturnType<typeof contactShadows>) {
      if (!this.ready) return;
      for (const { x, z, yaw, w, h } of shade) {
        shadows.add(x, floor(x, z), z, yaw, false, 1.94, w, h, 0.011);
      }
    },
    update(near: boolean, grade: number, preload = near) {
      if (preload && !coin && performance.now() >= retry) void load();
      if (!coin || !previous) return;
      if (near && grade !== revision) {
        revision = grade;
        const height = floor(origin.x, origin.z);
        for (const mesh of furniture) mesh.position.set(origin.x, height, origin.z);
        casePosition.y = height + lining;
      }
      for (const mesh of furniture) mesh.visible = near;
      previous.visible = near && previous.count > 0;
      if (!near) coin.visible = shadow.visible = false;
    },
    updateCoin(time: number | undefined, hand: Vector3 | undefined) {
      if (!coin || !previous || !furniture[0]?.visible) return 0;
      if (time === undefined) {
        if (flight && (lastTime !== undefined || !shadow.visible)) {
          flight(Infinity, coin);
          shadow.position.copy(coin.position).setY(casePosition.y + 0.0007);
          shadow.material.opacity = 0.43;
          shadow.visible = true;
        }
        lastTime = undefined;
        coin.visible = !!flight;
        return 0;
      }
      if (lastTime === undefined || time < lastTime) {
        if (flight) {
          // A bounded batch keeps the preceding tips visible across throws.
          flight(Infinity, coin);
          coin.updateMatrix();
          previous.setMatrixAt(slot % previous.instanceMatrix.count, coin.matrix);
          previous.count = Math.min(previous.instanceMatrix.count, previous.count + 1);
          previous.instanceMatrix.needsUpdate = true;
          previous.boundingSphere = null;
          slot++;
        }
        flight = undefined;
        shadow.visible = false;
      }
      lastTime = time;
      if (!flight) {
        if (!hand) return 0;
        coin.visible = true;
        const { x, z } = spots[slot % spots.length];
        if (time < COIN_RELEASE) {
          coin.position.copy(hand);
          coin.rotation.set(1.18, Math.atan2(x - hand.x, z - hand.z), 0, 'YXZ');
          return 0;
        }
        flight = coinFlight(hand.clone(), new Vector3(x, casePosition.y + relief, z));
      }
      coin.visible = true;
      const hit = flight(time - COIN_RELEASE, coin);
      const height = coin.position.y - casePosition.y;
      shadow.visible = height < 0.14;
      if (shadow.visible) {
        shadow.position.copy(coin.position).setY(casePosition.y + 0.0007);
        shadow.material.opacity = 0.45 * (1 - height / 0.14);
      }
      return hit;
    },
    dispose() {
      disposed = true;
      for (const mesh of furniture) mesh.removeFromParent();
      coin?.removeFromParent();
      previous?.removeFromParent();
      previous?.dispose();
      shadow.removeFromParent();
      shadow.geometry.dispose();
      shadow.material.dispose();
      plush.dispose();
      alloy.dispose();
    },
  };
}
