// Original procedural models. Local +Z is the actor's facing direction.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { streetObject } from './livingFurniture.ts';
import { propMaterial } from './livingFinish.ts';
import { receiveStreetSun } from './streetLighting.ts';
type Shape = 'box' | 'oval' | 'taper';
const forms = {
  box: new T.BoxGeometry(1, 1, 1),
  oval: new T.SphereGeometry(0.5, 8, 7),
  taper: new T.CylinderGeometry(0.42, 0.5, 1, 8),
};
const surface = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, flatShading: true });
const luminous = new T.MeshBasicMaterial({ vertexColors: true });
type Part = [Shape, string | number, number, number, number, number, number, number, number?];

function sculpt(parent: T.Object3D, parts: Part[], glow = false) {
  const geometries = parts.map(([shape, color, x, y, z, w, h, d, angle = 0]) => {
    const g = forms[shape].clone().scale(w, h, d).rotateZ(angle).translate(x, y, z);
    const tint = new T.Color(color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    return g;
  });
  const merged = mergeGeometries(geometries);
  geometries.forEach((g) => g.dispose());
  if (!merged) throw new Error('Cannot build street geometry');
  const mesh = new T.Mesh(merged, glow ? luminous : surface);
  mesh.castShadow = !glow;
  receiveStreetSun(mesh);
  parent.add(mesh);
  return mesh;
}
export function createStreetProp(kind: 'lamp' | 'wall-lamp' | 'column' | 'barrier' | 'bike' | 'crate') {
  const root = new T.Group();
  switch (kind) {
    case 'column':
      // Brushed steel bases and upright opal diffusers on Martelarenplein.
      sculpt(root, [
        ['taper', '#888b87', 0, 0.061, 0, 0.376, 0.198, 0.376],
        ['taper', '#b6b9b3', 0, 1.214, 0, 0.224, 2.441, 0.224],
        ['taper', '#747b7b', 0, 2.442, 0, 0.221, 0.137, 0.221],
        ['taper', '#737e7f', 0, 5.268, 0, 0.163, 0.075, 0.163],
      ]);
      sculpt(root, [['taper', '#ece7d9', 0, 3.862, 0, 0.164, 2.77, 0.164]], true);
      break;
    case 'lamp':
      sculpt(root, [
        ['taper', '#354443', 0, 0.19, 0, 0.26, 0.38, 0.26],
        ['taper', '#475456', 0, 1.94, 0, 0.085, 3.55, 0.085],
        ['box', '#435153', 0.22, 3.69, 0, 0.52, 0.064, 0.068],
        ['box', '#354043', 0.46, 3.65, 0, 0.38, 0.091, 0.22],
      ]);
      sculpt(root, [['box', '#ffe9b8', 0.46, 3.595, 0, 0.29, 0.025, 0.17]], true);
      break;
    case 'wall-lamp':
      // Local +X points out from the surveyed wall. The socket extends
      // slightly into the masonry so its back sits flush on a packed tile.
      sculpt(root, [
        ['box', '#354443', 0.025, 4.05, 0, 0.13, 0.36, 0.19],
        ['box', '#475456', 0.32, 4.18, 0, 0.64, 0.06, 0.065],
        ['box', '#475456', 0.23, 4.05, 0, 0.44, 0.038, 0.045, 0.53],
        ['box', '#354043', 0.65, 4.14, 0, 0.34, 0.11, 0.21],
      ]);
      sculpt(root, [['box', '#ffe9b8', 0.65, 4.079, 0, 0.27, 0.021, 0.16]], true);
      break;
    case 'barrier':
      sculpt(root, [
        ...[-0.61, 0.61].flatMap(
          (x) =>
            [
              ['box', '#384647', x, 0.04, 0, 0.18, 0.08, 0.54],
              ['box', '#69726f', x, 0.48, 0, 0.07, 0.87, 0.07],
            ] as Part[],
        ),
        ['box', '#e7d9bb', 0, 0.78, 0, 1.63, 0.19, 0.09],
        ...[-0.58, -0.2, 0.18, 0.56].map((x) => ['box', '#b14c3a', x, 0.78, 0.001, 0.18, 0.19, 0.097, -0.15] as Part),
      ]);
      break;
    case 'crate':
      sculpt(root, [
        ['box', '#6e6c52', 0, 0.24, 0, 0.83, 0.48, 0.54],
        ['box', '#86806a', 0, 0.49, 0, 0.86, 0.06, 0.57],
        ...[-0.29, 0.29].map((x) => ['box', '#3b4441', x, 0.26, 0, 0.063, 0.52, 0.56] as Part),
        ['box', '#ada989', 0.075, 0.28, 0.274, 0.16, 0.075, 0.009],
      ]);
      break;
    case 'bike': {
      const levels = new T.LOD();
      const material = propMaterial();
      levels.addLevel(new T.Mesh(streetObject('bike', 0), material), 0);
      levels.addLevel(new T.Mesh(streetObject('bike', 0, false), material), 16, 0.15);
      receiveStreetSun(levels, true);
      root.add(levels);
      break;
    }
  }
  return root;
}
