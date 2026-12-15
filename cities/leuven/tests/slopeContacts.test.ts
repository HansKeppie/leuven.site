import { Group, InstancedMesh, Matrix4, Scene, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { contactShadows } from '../../../web/src/game/contact.ts';

const grade = (x: number, z: number) => .14 * x - .03 * z;
function setup(first: string, second: string) {
  const scene = new Scene(), root = new Group();
  const shadows = contactShadows(scene, grade);
  const mesh = scene.getObjectByName('Actor contact shadows') as InstancedMesh;
  const joints = [first, second].map(name => {
    const node = new Group();
    node.name = name;
    root.add(node);
    return node;
  });
  function centre(i: number) {
    const matrix = new Matrix4();
    mesh.getMatrixAt(i, matrix);
    return new Vector3().setFromMatrixPosition(matrix);
  }
  return { shadows, root, joints, mesh, centre };
}

it('projects both tyre contacts down a pitched frame, independently of wheel spin', () => {
  const { shadows, root, joints: [rear, front], mesh, centre } = setup('Rear wheel', 'Front wheel');
  root.rotation.z = Math.atan(.14);
  rear.position.set(-.55, .343, 0);
  front.position.set(.56, .343, .04);
  shadows.detail(root, true, 5, grade);
  expect(mesh.count).toBe(2);
  const at = centre(1);
  expect(at.x).toBeCloseTo(.56 * Math.cos(root.rotation.z));
  expect(at.z).toBeCloseTo(.04);
  expect(at.y).toBeCloseTo(grade(at.x, at.z) + .012);
  front.rotation.z = 2.4;
  shadows.start();
  shadows.detail(root, true, 5, grade);
  expect(centre(1)).toEqual(at);
  shadows.dispose();
});

it('moves the shadow between planted feet and fades the detail over distance', () => {
  const { shadows, root, joints: [left, right], mesh, centre } = setup('ikfootL', 'ikfootR');
  left.position.set(-.11, .04, .21);
  right.position.set(.11, .18, -.23);
  shadows.detail(root, false, 4, grade);
  expect(mesh.count).toBe(1);
  expect(centre(0).x).toBeCloseTo(left.position.x);
  const strength = mesh.geometry.getAttribute('contactStrength');
  const near = strength.getX(0);
  left.position.y = .19;
  right.position.y = .04;
  shadows.start();
  shadows.detail(root, false, 15, grade);
  expect(mesh.count).toBe(1);
  expect(centre(0).x).toBeCloseTo(right.position.x);
  expect(strength.getX(0)).toBeCloseTo(near / 2);
  shadows.start();
  shadows.detail(root, false, 19, grade);
  expect(mesh.count).toBe(0);
  shadows.dispose();
});
