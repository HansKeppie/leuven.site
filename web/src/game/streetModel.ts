import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Point3 = [number, number, number];
export function streetModel() {
  const parts: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  function paint(g: THREE.BufferGeometry, color: string, grain = 0) {
    // Polyhedra and rounded boxes can arrive as triangle lists. Three.js
    // requires every part in the batch to use the same indexing convention.
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    g.deleteAttribute('uv');
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.setAttribute(
      'finishKind',
      new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(grain), 1),
    );
    parts.push(g);
  }
  function disk(
    x: number,
    y: number,
    z: number,
    top: number,
    bottom: number,
    h: number,
    color: string,
    sides = 12,
    grain = 0,
  ) {
    paint(new THREE.CylinderGeometry(top, bottom, h, sides).translate(x, y, z), color, grain);
  }
  function rod(a: Point3, b: Point3, r: number, color: string, sides = 6, grain = 0) {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b);
    const axis = end.clone().sub(start);
    const g = new THREE.CylinderGeometry(r, r, axis.length(), sides, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()));
    start.lerp(end, 0.5);
    paint(g.translate(start.x, start.y, start.z), color, grain);
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, grain = 0) {
    paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color, grain);
  }
  function finish() {
    const merged = mergeGeometries(parts)!;
    parts.forEach((g) => g.dispose());
    return merged;
  }
  return { paint, disk, rod, box, finish };
}
