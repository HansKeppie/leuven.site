import { Vector3 } from 'three';

// Stadsbus.glb faces -Z. Pose targets are in the seated actor's frame,
// turned through pi around Y at the base of the driver's chair.
export const driverSeat = new Vector3(-0.698, 0.522, -4.839);
export const wheelAxis = new Vector3(0, 0.8, 0.6);
export const turnLimit = 0.49;
export function driverPose(steer: number, lean: number) {
  return {
    hip: new Vector3(0, -0.228, 0.096),
    pitch: 0.113 + 0.45 * lean,
    twist: 0.1 * steer,
    goal(side: number) {
      const hand = (side > 0 ? new Vector3(0.1757, 0.0268, -0.0414) : new Vector3(-0.1889, 0.0325, -0.0109))
        .applyAxisAngle(new Vector3(0, 0.8, -0.6), steer)
        .add(new Vector3(-0.001, 0.7, 0.412));
      return { hand, foot: new Vector3(0.134 * side, 0.036, 0.32 - 0.018 * side), tilt: 0 };
    },
  };
}
