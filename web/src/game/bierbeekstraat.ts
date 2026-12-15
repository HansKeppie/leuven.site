import * as T from 'three';
import { bx, bz, crossingPhase, posts } from '../../../shared/bierbeekstraat.ts';
import { propModel } from './livingFinish.ts';
import { paintedSign, lettering } from './mechelsestraatSignArt.ts';
import { receiveStreetSun } from './streetLighting.ts';

type Head = 'main' | 'side' | 'walk';
const paint = { red: '#ff3122', amber: '#ffb217', green: '#26ff89' };
const metal = '#888d8b',
  black = '#202626',
  white = '#ebece2';
export function streetPlate(label: string) {
  const width = label === 'Oudebaan' ? 1.04 : 1.39;
  return paintedSign(
    width,
    0.235,
    (c) => {
      c.fillStyle = '#14468c';
      c.fillRect(-width / 2, -0.12, width, 0.24);
      c.strokeStyle = white;
      c.lineWidth = 0.009;
      c.strokeRect(-width / 2 + 0.012, -0.103, width - 0.024, 0.206);
      lettering(c, label, 'bold @ Arial', 0.144, white, width - 0.1, 0, 0.007);
    },
    480,
  );
}
export function trafficSign(kind: string) {
  return paintedSign(
    0.67,
    0.67,
    (c) => {
      c.fillStyle = kind === 'zebra' ? '#1048a0' : white;
      if (kind !== 'side' && kind !== 'yield') c.fillRect(-0.335, -0.335, 0.67, 0.67);
      if (kind === 'zone') {
        lettering(c, 'ZONE', 'bold @ Arial', 0.091, black, 0.44, 0, -0.238);
        c.lineWidth = 0.042;
        c.strokeStyle = '#c42221';
        c.beginPath();
        c.arc(0, 0.055, 0.21, 0, Math.PI * 2);
        c.stroke();
        lettering(c, '30', 'bold @ Arial', 0.23, black, 0.3, 0, 0.068);
      } else if (kind === 'zebra') {
        c.fillStyle = white;
        c.beginPath();
        c.moveTo(-0.302, 0.237);
        c.lineTo(0, -0.284);
        c.lineTo(0.302, 0.237);
        c.fill();
        c.fillStyle = c.strokeStyle = black;
        c.lineWidth = 0.029;
        c.beginPath();
        c.arc(0.027, -0.085, 0.033, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(0.014, -0.049);
        c.lineTo(-0.015, 0.064);
        c.lineTo(0.062, 0.16);
        c.moveTo(-0.015, 0.064);
        c.lineTo(-0.085, 0.165);
        c.moveTo(-0.087, 0.041);
        c.lineTo(0.006, -0.028);
        c.lineTo(0.061, 0.035);
        c.stroke();
        for (let i = -2; i <= 2; i++) c.fillRect(0.088 * i - 0.028, 0.184, 0.056, 0.036);
      } else {
        // Inverted yield triangle with the yellow bicycle and turn arrow.
        c.beginPath();
        c.moveTo(-0.319, -0.254);
        c.lineTo(0.319, -0.254);
        c.lineTo(0, 0.299);
        c.closePath();
        c.fillStyle = white;
        c.fill();
        c.strokeStyle = '#d22020';
        c.lineJoin = 'round';
        c.lineWidth = 0.054;
        c.stroke();
        if (kind === 'yield') return;
        c.strokeStyle = '#dda300';
        c.lineWidth = 0.018;
        for (const x of [-0.072, 0.072]) {
          c.beginPath();
          c.arc(x, -0.045, 0.047, 0, Math.PI * 2);
          c.stroke();
        }
        c.beginPath();
        c.moveTo(0.072, -0.045);
        c.lineTo(0.034, -0.14);
        c.lineTo(0.06, -0.14);
        c.moveTo(0.046, -0.108);
        c.lineTo(-0.072, -0.045);
        c.lineTo(-0.038, -0.113);
        c.lineTo(0.006, -0.045);
        c.closePath();
        c.moveTo(-0.066, 0.062);
        c.lineTo(0.061, 0.062);
        c.lineTo(0.016, 0.017);
        c.moveTo(0.061, 0.062);
        c.lineTo(0.016, 0.105);
        c.stroke();
      }
    },
    256,
  );
}

// Build only when someone reaches the neighbourhood. All faces of a
// signal group share a single illuminated lens material per colour.
export function bierbeekSignals(
  parent: T.Group,
  floor: (x: number, z: number) => number,
  fixtures: T.Material,
  casters: T.Mesh[],
  depth: T.Material,
) {
  const group = new T.Group();
  group.name = 'Bierbeekstraat · crossings';
  parent.add(group);
  const lenses = new Map<string, T.MeshBasicMaterial>();
  const labels: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>[] = [];
  const bodies: T.Mesh[] = [];
  function pedestrianLens(walking: boolean) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#080808';
    c.fillRect(0, 0, 96, 96);
    c.fillStyle = c.strokeStyle = '#ffffff';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.arc(48, 18, 8, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(48, 33);
    c.lineTo(48, 51);
    c.moveTo(walking ? 25 : 34, 51);
    c.lineTo(38, 33);
    c.lineTo(56, 33);
    c.lineTo(walking ? 71 : 62, 51);
    c.moveTo(walking ? 30 : 42, 77);
    c.lineTo(46, 51);
    c.lineTo(walking ? 66 : 54, 77);
    c.stroke();
    return new T.CanvasTexture(canvas);
  }
  const glass = new T.CircleGeometry(0.107, 18);
  function face(root: T.Object3D, type: Head, yaw: number, overhead = false) {
    const head = new T.Group();
    head.rotation.y = yaw;
    head.position.y = overhead ? 5.36 : type === 'walk' ? 2.23 : 2.99;
    root.add(head);
    const person = type === 'walk';
    const housing = propModel();
    housing.box(0, 0, 0.2, person ? 0.322 : 0.39, person ? 0.625 : 1.03, 0.256, black);
    const colors = person ? (['red', 'green'] as const) : (['red', 'amber', 'green'] as const);
    for (const [j, key] of colors.entries()) {
      const y = ((colors.length - 1) / 2 - j) * 0.296;
      const hood = new T.CylinderGeometry(0.13, 0.135, 0.21, 14, 1, true, -Math.PI / 2, Math.PI);
      hood.rotateX(-Math.PI / 2).translate(0, y, 0.404);
      housing.paint(hood, black);
      const id = type + key;
      if (!lenses.has(id))
        lenses.set(
          id,
          new T.MeshBasicMaterial({ color: paint[key], map: person ? pedestrianLens(key === 'green') : null }),
        );
      const lens = new T.Mesh(glass, lenses.get(id));
      lens.position.set(0, y, 0.335);
      lens.name = type + ' ' + key;
      head.add(lens);
    }
    const shell = new T.Mesh(housing.finish(), fixtures);
    head.add(shell);
    bodies.push(shell);
  }
  function mount(sign: ReturnType<typeof paintedSign>, root: T.Object3D, y: number, angle = 0, z = 0.077) {
    sign.rotation.y = angle;
    sign.position.set(Math.sin(angle) * z, y, Math.cos(angle) * z);
    root.add(sign);
    labels.push(sign);
  }
  function build() {
    for (const [x, z, bearing, kind] of posts) {
      const root = new T.Group();
      root.position.set(bx + x, 0, bz + z);
      root.rotation.y = Math.PI - (bearing * Math.PI) / 180;
      group.add(root);
      const post = propModel();
      const high = kind === 'main',
        lights = high || kind === 'side' || kind === 'walk';
      const length = high ? 5.83 : kind === 'side' ? 3.45 : kind === 'street' ? 2.82 : 2.63;
      post.disk(0, 0.12, 0, 0.105, 0.147, 0.31, metal);
      post.disk(0, length / 2, 0, 0.046, 0.069, length, lights ? '#ffc333' : metal);
      if (lights) {
        for (let j = 0.49; j < length - 0.18; j += 0.55) post.disk(0, j, 0, 0.071, 0.071, 0.23, black);
        post.box(0.091, 1.05, 0, 0.114, 0.21, 0.128, '#fdbc20');
        post.box(0.15, 1.067, 0, 0.012, 0.082, 0.08, black);
        if (high) {
          post.rod([0, 5.64, 0], [-4.67, 5.64, 0], 0.075, metal, 12);
          post.rod([0, 4.41, 0], [-1.95, 5.64, 0], 0.055, metal);
          const bracket = new T.Group();
          bracket.position.x = -4.5;
          root.add(bracket);
          face(bracket, kind, 0, true);
        }
        face(root, kind, 0);
        if (kind === 'main') face(root, 'walk', -Math.PI / 2);
        if (kind === 'side') face(root, 'walk', -Math.PI / 2);
        if (kind === 'side') mount(trafficSign(kind), root, 2.025, 0, 0.12);
      } else if (kind === 'street') {
        for (const turn of [0, Math.PI]) {
          mount(streetPlate('Oudebaan'), root, 2.39, turn);
          mount(streetPlate('Bierbeekstraat'), root, 2.67, turn + Math.PI / 2);
        }
      } else {
        post.box(0, 2.31, 0.064, 0.677, 0.677, 0.025, metal);
        mount(trafficSign(kind), root, 2.31, 0, 0.08);
      }
      const pole = new T.Mesh(post.finish(), fixtures);
      root.add(pole);
      bodies.push(pole);
    }
    for (const mesh of bodies) {
      mesh.userData.depth = depth;
      casters.push(mesh);
    }
    receiveStreetSun(group);
  }
  let last = -1,
    phase = -1;
  return {
    update(x: number, z: number, revision: number) {
      group.visible = Math.abs(x - bx) < 177 && Math.abs(z - bz - 62) < 225;
      if (!group.visible) return;
      if (!group.children.length) build();
      if (revision !== last) {
        for (const root of group.children) root.position.y = floor(root.position.x, root.position.z);
        last = revision;
      }
      const seconds = Math.floor(Date.now() / 1000);
      if (seconds === phase) return;
      phase = seconds;
      const state = crossingPhase(seconds);
      for (const key of ['main', 'side', 'walk'] as const)
        for (const color of ['red', 'amber', 'green'] as const)
          lenses
            .get(key + color)
            ?.color.set(paint[color])
            .multiplyScalar(state[key] === color ? 2.45 : 0.033);
    },
    dispose() {
      for (const object of labels) {
        object.material.map?.dispose();
        object.material.dispose();
        object.geometry.dispose();
      }
      for (const body of bodies) body.geometry.dispose();
      for (const mat of lenses.values()) {
        mat.map?.dispose();
        mat.dispose();
      }
      glass.dispose();
    },
  };
}
