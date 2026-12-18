import { MathUtils, Object3D, Quaternion, Vector3 } from 'three';
import { survivorRunStride, survivorWalkStride } from './survivorRun.ts';

const { clamp, damp, smoothstep } = MathUtils;

// Keep the paper and its contents rigid. The elbow supplies the swing
// and the wrist counters most of the lean on a corner.
export class ConeCarry {
  readonly palm = new Vector3();
  private yaw?: number;
  private stride = 0;
  private amplitude = 0;
  private bank = 0;
  private readonly start = new Vector3();
  private readonly release = new Vector3();
  private passed = 0;
  weight = 1;
  private readonly rotation = new Quaternion();
  private readonly upright = new Quaternion();

  constructor(readonly mesh: Object3D) {}

  update(dt: number, speed: number, yaw: number, still: boolean, firstPerson: boolean, span: number) {
    if (this.passed) {
      // Let the elbow finish the reach, then return to the walking pose.
      this.weight = 1 - smoothstep(this.passed, 0.18, 0.92);
      this.palm.copy(this.release);
      this.palm.z += 0.091 * Math.sin(Math.PI * this.passed);
      this.palm.y -= 0.21 * (1 - this.weight);
      return;
    }
    const turn = yaw - (this.yaw ?? yaw);
    this.yaw = yaw;
    const rate = dt > 0 ? Math.atan2(Math.sin(turn), Math.cos(turn)) / dt : 0;
    const pace = clamp(speed, 0, 6.8);
    const strength = smoothstep(pace, 0, 3) * 0.63 + smoothstep(pace, 3, 6.8) * 0.37;
    const stride = pace > 4.7 ? survivorRunStride : survivorWalkStride;
    this.stride = (this.stride + (2 * Math.PI * dt * pace) / stride) % (2 * Math.PI);
    this.amplitude = still ? 0 : damp(this.amplitude, strength, 9, dt);
    this.bank = still ? 0 : damp(this.bank, clamp(rate * 0.035 * strength, -0.097, 0.097), 8, dt);
    const sweep = this.amplitude * Math.sin(this.stride);
    const lift = this.amplitude * Math.cos(this.stride * 2);
    this.palm.set(
      (firstPerson ? 0.096 + 0.18 * span : 0.238) + 0.014 * sweep + 0.11 * this.bank,
      (firstPerson ? 1.356 : 1.16) + 0.017 * lift,
      (firstPerson ? 0.49 : 0.412) + 0.036 * sweep,
    );
    this.mesh.rotation.set(-0.073 * sweep, yaw + Math.PI, this.bank + 0.022 * lift, 'YXZ');
    this.mesh.visible = false;
  }

  // The sleeve has a different palm offset on each side of the skeleton.
  grip(arm: Object3D) {
    if (this.passed || this.yaw === undefined) return;
    const p = this.mesh.position;
    arm.localToWorld(p.set(-0.05271, 0.53703, -0.03821));
    p.x += 0.048 * Math.cos(this.yaw);
    p.y += 0.022;
    p.z -= 0.048 * Math.sin(this.yaw);
    this.mesh.visible = true;
  }

  // Transfer ownership only once. Capture the last grip in the receiver's
  // frame so that neither the paper nor its stripes snap at the changeover.
  pass(receiver: Object3D, hand: Object3D, t: number, fallbackDistance: number) {
    const cone = this.mesh;
    if (cone.parent !== receiver) {
      receiver.attach(cone);
      if (!cone.visible) {
        cone.position.set(-0.21, 1.12, fallbackDistance);
        cone.quaternion.identity();
      }
      this.release.copy(this.palm);
      this.start.copy(cone.position);
      this.rotation.copy(cone.quaternion);
      cone.visible = true;
    }
    this.passed = t;
    const p = hand.localToWorld(cone.position.set(0.03943, 0.58793, 0.01044));
    receiver.worldToLocal(p);
    p.x += 0.048;
    p.y += 0.026;
    p.lerp(this.start, 1 - t);
    p.y += 0.092 * Math.sin(Math.PI * t);
    cone.quaternion.slerpQuaternions(this.rotation, this.upright, t);
  }
}
