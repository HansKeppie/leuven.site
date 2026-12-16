import type { Marina } from './marina.ts';
import { school, lesson, handover } from './lesson.ts';
import { dijle, type Transfer, type Vessel } from './mooring.ts';
import { MathUtils } from 'three';
import type { Explorer, GameInput } from '../../../shared/game.ts';
import { canalAngle, moorings, north, quay, slip, south } from '../../../shared/vaartkom.ts';

export const gates = [
  [55, 11],
  [88, 16],
  [122, 11.6],
  [159, 19.2],
  [193, 12.5],
  [230, 19],
  [266, 15],
].map(([u, d]) => ({ u, d, ...quay(u, d) }));
export const halfGate = 3.45;
export const boatYaw = (phi: number) => -Math.PI / 2 - canalAngle - phi;
export function castOff(racing = false, vessel?: Vessel, marina: Marina | undefined = vessel?.marina) {
  return {
    ...(vessel?.berth ?? slip),
    vessel,
    lesson: vessel === school ? lesson() : undefined,
    marina,
    transfer: undefined as Transfer | undefined,
    speed: 0,
    turn: 0,
    throttle: 0,
    look: 0,
    blocked: 0,
    gate: racing ? 0 : -1,
    time: 0,
    started: false,
  };
}
export type Cruise = ReturnType<typeof castOff>;

// Keep the same stretch of the basin, with room to turn in either
// direction. A fresh trip also clears the wake, bank and race clock.
export function recoverBoat({ u, vessel, marina, lesson }: Cruise, p: Explorer) {
  let centre = MathUtils.clamp(u, 20, 275);
  if ((vessel?.style || lesson) && marina?.practice?.crossing(centre)) centre = marina.practice.u + 11;
  const d = (north(centre) + south(centre)) / 2;
  const fresh = { ...castOff(false, vessel, marina), lesson, u: centre, d, heading: 0 };
  Object.assign(p, quay(centre, d), { yaw: boatYaw(0), velocity: 0 });
  return fresh;
}

export function cruiseStatus(boat: Cruise, bestRun: number) {
  const best = bestRun ? ' · Best ' + bestRun.toFixed(1) + ' s' : '';
  if (boat.gate === gates.length) return 'Finished · ' + boat.time.toFixed(1) + ' s' + best;
  if (boat.lesson && boat.lesson.elapsed < handover && (!boat.transfer || boat.transfer.time > 3.35)) {
    return boat.lesson.direction < 0
      ? 'Skipper returning'
      : boat.lesson.direction
        ? 'Changing hands'
        : 'With the skipper';
  }
  if (
    boat.transfer?.boarding &&
    boat.transfer.time === boat.transfer.aboard &&
    boat.vessel?.style &&
    boat.marina?.practice?.crossing(boat.transfer.destination.approach.u)
  )
    return 'Waiting for rowers';
  if (boat.transfer) return boat.transfer.boarding ? 'Casting off' : 'Mooring';
  if (boat.blocked > 0) return 'Reverse or turn to clear the side';
  const gate = gates[boat.gate];
  if (!gate)
    return (boat.vessel?.name ?? 'Electric boat') + ' · ' + Math.round(3.6 * Math.abs(boat.speed)) + ' km/h' + best;
  const distance = Math.round(Math.hypot(gate.u - boat.u, gate.d - boat.d));
  return `Gate ${boat.gate + 1} / ${gates.length} · ${distance} m · ${boat.time.toFixed(1)} s`;
}

// Sweep overlapping discs along the keel. A margin leaves the rubbing
// strip outside the timber deck, concrete banks and hulls of moored cruisers.
const launchKeel = [-1.52, 0, 1.52];
const yachtKeel = [-3.4, -1.73, 0, 1.92, 3.87];
const launches = [slip, dijle.berth, school.berth];
export function afloat(
  u: number,
  d: number,
  phi: number,
  vessel?: Vessel,
  marina: Marina | undefined = vessel?.marina,
) {
  const large = !!vessel?.style;
  const margin = large ? 0.87 : vessel === school ? 0.43 : 0;
  const c = Math.cos(phi),
    s = Math.sin(phi);
  for (const a of large ? yachtKeel : launchKeel) {
    const x = u + c * a,
      z = d + s * a;
    if (x < 7.72 + margin || x > 293 - margin || z < north(x) + (large ? 3.7 : 2.26) || z > south(x) - 1.44 - margin)
      return false;
    if (x > 10.9 - margin && x < 29.1 + margin && z < 4.46 + margin) return false;
    if (marina?.practice?.blocks(x, z, margin)) return false;
    // Sweep against the other launch, leaving the active berth empty.
    for (const neighbour of launches) {
      if ((!vessel && neighbour === slip) || vessel?.berth === neighbour) continue;
      const gap = margin + (neighbour === school.berth ? 0.43 : 0);
      if (Math.abs(x - neighbour.u) > 3.85 + gap || Math.abs(z - neighbour.d) > 3.85 + gap) continue;
      const along = MathUtils.clamp(
        (x - neighbour.u) * Math.cos(neighbour.heading) + (z - neighbour.d) * Math.sin(neighbour.heading),
        -1.52,
        1.52,
      );
      const dx = x - neighbour.u - along * Math.cos(neighbour.heading),
        dz = z - neighbour.d - along * Math.sin(neighbour.heading);
      if (dx * dx + dz * dz < (2.26 + gap) ** 2) return false;
    }
    for (const other of marina?.fleet ?? moorings) {
      if (other === vessel) continue;
      const boat = 'berth' in other ? other.berth : other;
      const cross = Math.abs(z - boat.d);
      if (cross > 3.32 + margin) continue;
      const along = Math.max(Math.abs(x - boat.u) - 4.21, 0);
      if (along * along + cross * cross < (3.32 + margin) ** 2) return false;
    }
  }
  return true;
}

export function steer(boat: Cruise, p: Explorer, input: GameInput, dt: number) {
  if (dt <= 0) return;
  // Substeps also keep the helm and the braking distance stable on slower GPUs.
  const steps = Math.max(1, Math.ceil(dt * 90)),
    h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const { u, d, heading } = boat;
    if (boat.gate >= 0 && boat.gate < gates.length && (boat.started || input.forward !== 0)) {
      boat.started = true;
      boat.time += h;
    }
    boat.look = Math.max(0, boat.look - h);
    boat.blocked = Math.max(0, boat.blocked - h);
    boat.throttle = MathUtils.damp(boat.throttle, input.forward, input.forward * boat.speed < 0 ? 8 : 5.7, h);
    const style = boat.vessel?.style;
    const target = (style?.speed ?? 1) * boat.throttle * (boat.throttle < 0 ? 3.5 : input.sprint ? 10.3 : 6.25);
    boat.speed = MathUtils.damp(boat.speed, target, boat.speed * target < 0 ? 2.45 : input.forward ? 1.35 : 0.87, h);
    boat.turn = MathUtils.damp(boat.turn, input.strafe, input.strafe ? 7.8 : 9.6, h);
    const phi = heading + (style?.rudder ?? 1) * boat.turn * h * (1.64 - 0.065 * Math.abs(boat.speed));
    if (afloat(u, d, phi, boat.vessel, boat.marina)) boat.heading = phi;
    const dx = Math.cos(boat.heading) * h * boat.speed,
      dz = Math.sin(boat.heading) * h * boat.speed;
    if (afloat(u + dx, d + dz, boat.heading, boat.vessel, boat.marina)) {
      boat.u += dx;
      boat.d += dz;
    } else {
      // Slide parallel to the quay on a glancing contact. A direct approach
      // loses propulsion, leaving enough room to reverse or pivot on the spot.
      if (afloat(u + dx, d, boat.heading, boat.vessel, boat.marina)) {
        boat.u += dx;
        boat.speed *= Math.cos(boat.heading) ** 2;
      } else if (afloat(u, d + dz, boat.heading, boat.vessel, boat.marina)) {
        boat.d += dz;
        boat.speed *= Math.sin(boat.heading) ** 2;
      } else boat.speed = 0;
      boat.blocked = 0.75;
    }
    const next = gates[boat.gate];
    if (next && Math.abs(boat.u - next.u) < 0.88 && Math.abs(boat.d - next.d) < halfGate) boat.gate++;
    p.yaw -= boat.heading - heading;
    const delta = boatYaw(boat.heading) - p.yaw;
    if (!boat.look && (Math.abs(boat.speed) > 0.55 || input.strafe))
      p.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-h * 3.2));
  }
  Object.assign(p, quay(boat.u, boat.d));
}
