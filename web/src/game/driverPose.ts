import { Vector3 } from 'three';

// Stadsbus.glb faces -Z. Pose targets are in the seated actor's frame,
// turned through pi around Y at the base of the driver's chair.
export const driverSeat = new Vector3(-0.698, 0.522, -4.839);
export const wheelAxis = new Vector3(0, 0.8, 0.6);
export const turnLimit = 0.49;
// Both drivers face -Z. The launch has a smaller, more upright helm.
export const launchSeat = new Vector3(0, 0.114, 0.947);
export const helmAxis = new Vector3(0, 0.51, 0.86).normalize();
export const columnAngle = (helm = false) => (helm ? Math.atan2(0.86, 0.51) : Math.atan2(0.6, 0.8));
export function columnAxis(helm = false) {
  const v = helm ? helmAxis : wheelAxis;
  return new Vector3(0, v.y, -v.z);
}
export function driverPose(steer: number, lean: number, helm = false) {
  return {
    hip: helm ? new Vector3(0, -0.1672, 0.103) : new Vector3(0, -0.228, 0.096),
    pitch: (helm ? 0.18 : 0.113) + 0.45 * lean,
    twist: 0.1 * steer,
    goal(side: number) {
      const hand = side > 0 ? new Vector3(0.1757, 0.0268, -0.0414) : new Vector3(-0.1889, 0.0325, -0.0109);
      if (helm) {
        hand.x -= side * (side > 0 ? 0.0565 : 0.049);
        if (side < 0) hand.z += 0.002;
        hand.applyAxisAngle(new Vector3(1, 0, 0), columnAngle() - columnAngle(true));
      }
      hand
        .applyAxisAngle(columnAxis(helm), steer)
        .add(helm ? new Vector3(0, 0.861, 0.572) : new Vector3(-0.001, 0.7, 0.412));
      return { hand, foot: new Vector3(0.134 * side, 0.036, 0.32 - 0.018 * side), tilt: 0 };
    },
  };
}
