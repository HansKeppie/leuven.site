import { BasketMotion } from './basketMotion.ts';
import { MathUtils as M, type PerspectiveCamera } from 'three';
import type { Explorer } from '../../../shared/game.ts';
import { castle, lawn } from '../../../shared/arenberg.ts';

function vista(name: string, x: number, z: number, lookX: number, lookZ: number) {
  return { name, x, z, yaw: Math.atan2(x - lookX, z - lookZ), range: Math.hypot(x - lookX, z - lookZ) };
}

// Park the basket upwind of each subject so the viewer can see its
// silhouette and the connecting streets, even in the overhead view.
export const views = [
  vista('Arenbergkasteel', lawn.x, lawn.z, castle.x, castle.z),
  vista('Groot Begijnhof', -363, 1027, -260, 882),
  vista('Oude Markt', -118, 375, -77, 195),
  vista('Grote Markt', 203, 186, 75, 64),
  vista('Ladeuzeplein', 306, 37, 469, 165),
  vista('Station Leuven', 799, -111, 1013, -142),
  vista('Vaartkom', -11, -777, 165, -851),
  vista('Kruidtuin', -446, 303, -679, 231),
];
const cruise = 162,
  minimum = 143,
  maximum = 303;

export class BalloonTour {
  readonly motion = new BasketMotion();
  private index = 0;
  private clock = 0;
  private target = cruise;
  private launch = false;
  private rise = false;
  private base = 0;
  private pitch = 0;
  heading = 0;
  y = 0;
  rate = 0;
  inside = false;
  paused = false;

  get next() {
    return views[(this.index + 1) % views.length];
  }
  get title() {
    return this.clock > 0 ? 'To ' + this.next.name : views[this.index].name;
  }
  get canGlide() {
    return this.y > 63;
  }
  get grounded() {
    return this.y <= this.base + 0.0001;
  }
  get atTop() {
    return this.y >= maximum - 0.3;
  }
  get atFloor() {
    return !this.rise && this.y <= minimum + 0.3;
  }

  start(p: Explorer, base: number) {
    this.inside = this.paused = false;
    this.launch = this.rise = true;
    this.base = base;
    this.target = cruise;
    this.stopAt(p, 0, base);
  }
  private stopAt(p: Explorer, i: number, y: number) {
    this.motion.reset();
    this.index = i;
    const here = views[i];
    this.clock = this.launch ? -16 : -6;
    this.rate = 0;
    this.y = y;
    p.x = here.x;
    p.z = here.z;
    p.yaw = this.heading = here.yaw;
    p.pitch = this.pitch = this.angle(here.range);
  }
  skip(p: Explorer) {
    this.visit(p, (this.index + 1) % views.length, this.paused);
  }
  visit(p: Explorer, index: number, pause = true) {
    if (!views[index]) return;
    this.paused = pause;
    this.launch = this.rise = false;
    this.target = Math.max(this.y, cruise);
    this.stopAt(p, index, this.target);
  }
  private angle(range: number) {
    return -Math.atan2(this.y - 31, range);
  }
  update(p: Explorer, dt: number, lift: boolean, descend: boolean, reduced = false) {
    // Use absolute elevation for a level ride over changing terrain.
    // Wait above the launch lawn until the basket clears the skyline.
    const prior = this.y,
      previousRate = this.rate,
      x = p.x,
      z = p.z;
    // The full descent is available only directly over the launch lawn.
    // Hold that position until the next takeoff clears the skyline.
    const landing = this.index === 0 && this.clock <= 0 && descend && !lift;
    if (landing) {
      this.rise = this.launch = true;
    } else if (this.y >= minimum) this.rise = false;
    if (lift && this.grounded) this.paused = false;
    const bottom = this.rise ? this.base : minimum;
    if (this.rise && !this.paused) this.target = cruise;
    else if (this.rise) this.target = this.y;
    else if (lift || descend) this.target = M.clamp(this.y + this.rate * 0.4, bottom, maximum);
    const speed = lift ? 13 : descend ? -8 : M.clamp((this.target - this.y) * 1.5, -8, 8.6);
    this.rate = M.damp(this.rate, speed, 2.4, dt);
    if (this.rise) this.rate = Math.max(this.rate, -Math.sqrt(0.36 + 5 * (this.y - this.base)));
    this.y = M.clamp(this.y + this.rate * dt, bottom, maximum);
    if (dt > 0) this.rate = (this.y - prior) / dt;
    if (this.grounded && (landing || previousRate < 0)) {
      this.paused = true;
      this.clock = -16;
    }
    if (!this.paused && !landing) {
      this.clock += dt;
      if (this.launch && this.clock >= 0) {
        if (this.rise) this.clock = 0;
        else this.launch = false;
      }
    }
    const a = views[this.index],
      b = this.next;
    const duration = Math.max(14, Math.hypot(b.x - a.x, b.z - a.z) / 31);
    const t = M.smoothstep(this.clock, 0, duration);
    p.x = M.lerp(a.x, b.x, t);
    p.z = M.lerp(a.z, b.z, t);
    const turn = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
    const yaw = a.yaw + turn(b.yaw - a.yaw) * t;
    const pitch = this.angle(M.lerp(a.range, b.range, t));
    // Apply just the change in framing. Keep any look-around input.
    if (!reduced) {
      p.yaw += turn(yaw - this.heading);
      p.pitch = M.clamp(p.pitch + pitch - this.pitch, -1.47, 1.27);
    }
    this.pitch = pitch;
    this.heading = yaw;
    this.motion.update(dt, p.x - x, p.z - z, yaw, p.yaw - yaw, this.y - this.base, this.rate, previousRate);
    if (t === 1) {
      this.index = (this.index + 1) % views.length;
      this.clock = -6;
    }
  }
  camera(cam: PerspectiveCamera, p: Explorer) {
    if (this.inside) {
      const lean = 0.814 + 0.264 * M.smoothstep(-p.pitch, 0.62, 1.26);
      cam.position.set(p.x - lean * Math.sin(p.yaw), this.y + 1.957, p.z - lean * Math.cos(p.yaw));
    } else {
      const distance = Math.max(44, 31 / cam.aspect);
      const side = Math.min(25, distance * cam.aspect * 0.308);
      // Keep the landmark to the right of the envelope. Rotate the
      // external orbit only, leaving the pilot's launch heading intact.
      cam.rotation.y += 0.46 * Math.min(1, cam.aspect);
      cam.rotation.x = Math.min(cam.rotation.x, Math.asin(Math.min(1, (this.y - 15) / distance)));
      cam.position.set(side, 0, distance).applyQuaternion(cam.quaternion);
      cam.position.x += p.x;
      cam.position.z += p.z;
      cam.position.y += this.y + 12.6;
    }
  }
}
