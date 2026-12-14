import { Vector3 } from 'three';

// Fiets.glb pivots at the front axle. Both the grip and the rider's palm
// turn about this point. The delivery bike has a separate fixed handlebar.
export const maxSteer = 0.46;
export const steerAngle = (turn: number) => Math.min(maxSteer, Math.max(-maxSteer, turn * 0.47));
export const steeringTime = (angle: number) => 0.5 + angle / (2 * maxSteer);

export function grip(side: number, steer: number) {
  const x = 0.254 * side,
    z = -0.228;
  return new Vector3(
    x * Math.cos(steer) + z * Math.sin(steer),
    1.1545,
    0.55 + z * Math.cos(steer) - x * Math.sin(steer),
  );
}

export function pedal(side: number, phase: number, out = new Vector3()) {
  return out.set(0.144 * side, 0.317 + 0.153 * side * Math.cos(phase), 0.153 * side * Math.sin(phase));
}

// The ball of the foot travels with the rubber block. At the top the
// heel drops a little, then lifts as the shoe sweeps back under the rider.
export function pedalFoot(side: number, phase: number) {
  const pitch = 0.052 - 0.108 * side * Math.cos(phase) - 0.07 * side * Math.sin(phase);
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  const target = pedal(side, phase);
  target.y += 0.011 + 0.037 * c + 0.108 * s + 0.043 * Math.abs(Math.tan(pitch));
  target.z -= 0.108 * c - 0.037 * s;
  return { target, pitch };
}

// Offset from the centre of the curled fingers to the cuff. The wrist
// rolls inwards as the elbow opens on the outside of a turn.
export function ridingWrist(side: number, steer: number) {
  // The two hands in Survivor.glb close at slightly different angles.
  const right = side < 0;
  return grip(side, steer).add(
    new Vector3(
      (right ? -0.024 : 0.039) + 0.043 * steer,
      right ? 0.054 : 0.043 - 0.016 * steer,
      (right ? -0.046 : -0.04) + 0.032 * steer * steer,
    ),
  );
}
