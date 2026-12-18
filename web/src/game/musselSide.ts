import { Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three';
import { streetModel } from './streetModel.ts';
import { musselLayer } from './musselLid.ts';
import type { Side } from './musselOrder.ts';

// Keep the food inside the raised lip of the guest's plate. The plate
// itself belongs to the room, so the same camera sees it under the food.
export function musselSide(side: Side) {
  const part = streetModel();
  if (side === 'Bread') {
    for (const s of [-1, 1]) {
      const z = s * 0.042;
      part.paint(new SphereGeometry(1, 18, 10).scale(0.074, 0.034, 0.038).translate(0, 0.034, z), '#bb6220');
      for (const x of [-0.034, 0, 0.034]) {
        const y = 0.066 - 0.006 * Math.abs(x / 0.034);
        part.paint(
          new SphereGeometry(1, 10, 7).scale(0.009, 0.004, 0.021).rotateY(-0.414).translate(x, y, z),
          '#f7cf80',
        );
      }
    }
  } else {
    for (const [x, z] of [
      [-0.042, 0.026],
      [0.042, 0.02],
      [0, -0.045],
    ]) {
      // A soft rind around each slice and a ring of pith between sections.
      part.disk(x, 0.011, z, 0.038, 0.038, 0.022, '#f3bf0f', 24);
      part.disk(x, 0.022, z, 0.034, 0.034, 0.001, '#f9d958', 24);
      part.paint(new TorusGeometry(0.033, 0.002, 5, 24).rotateX(Math.PI / 2).translate(x, 0.023, z), '#fcf1c8');
      for (let j = 0; j < 9; j++) {
        const a = (j * Math.PI * 2) / 9 + z * 11;
        part.rod([x, 0.023, z], [x + 0.033 * Math.cos(a), 0.023, z + 0.033 * Math.sin(a)], 0.00085, '#fff6cb', 4);
      }
    }
  }
  const mesh = new Mesh(part.finish(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.71 }));
  mesh.name = side;
  mesh.layers.enable(musselLayer);
  mesh.position.set(0.291, 0.023, -0.017);
  return mesh;
}
