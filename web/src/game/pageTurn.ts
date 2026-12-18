// Orthographic view of a leaf bound at x = z = 0. Integrate the tangent
// along the sheet instead of shrinking it to the projected chord length.
// For 0 <= t <= 1 the tangent stays above both resting pages (z >= 0).
export const strips = 48;
export function bendLeaf(t: number, x: Float64Array, z: Float64Array) {
  const angle = Math.PI * t;
  const curl = 0.89 * Math.sin(angle);
  x[0] = z[0] = 0;
  for (let i = 0; i < strips; i++) {
    const tangent = angle + curl * (((i + 0.5) * 2) / strips - 1);
    x[i + 1] = x[i] + Math.cos(tangent) / strips;
    z[i + 1] = z[i] + Math.sin(tangent) / strips;
  }
}

export class PageTurn {
  spread = 0;
  position = 0;
  private speed = 0;
  private grip?: { x: number; direction: 1 | -1 };
  constructor(readonly last: number) {}
  get turning() {
    return !!this.grip || this.position !== this.spread;
  }
  flip(direction: 1 | -1, reduced: boolean) {
    if (this.turning || this.spread + direction < 0 || this.spread + direction > this.last) return;
    this.spread += direction;
    if (reduced) this.position = this.spread;
  }
  hold(x: number) {
    if (this.turning) return false;
    const direction = x < 0.5 ? -1 : 1;
    if (this.spread + direction < 0 || this.spread + direction > this.last) return false;
    this.grip = { x, direction };
    return true;
  }
  drag(x: number) {
    if (!this.grip) return;
    const { x: origin, direction } = this.grip;
    // The projected free edge moves as the cosine of its angle.
    const distance = Math.min(1, Math.max(0, ((origin - x) * direction) / 0.8));
    this.position = this.spread + (direction * Math.acos(1 - 2 * distance)) / Math.PI;
  }
  release(cancelled: boolean, reduced: boolean) {
    if (!this.grip) return;
    if (!cancelled) this.spread = Math.round(this.position);
    this.grip = undefined;
    if (reduced) this.position = this.spread;
  }
  step(dt: number, reduced: boolean) {
    if (this.grip || !this.turning) return;
    const error = this.position - this.spread;
    const w = 19,
      decay = Math.exp(-w * dt),
      k = this.speed + w * error;
    this.position = this.spread + (error + k * dt) * decay;
    this.speed = (this.speed - w * k * dt) * decay;
    if (reduced || Math.abs(this.position - this.spread) < 0.0008) {
      this.position = this.spread;
      this.speed = 0;
    }
  }
}
