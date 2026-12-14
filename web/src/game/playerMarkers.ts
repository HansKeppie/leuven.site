import type { Point } from '../../../shared/game.ts';

export interface ScreenPoint {
  x: number;
  y: number;
}

// North is up on the street map. Keep a little space around the white
// direction pointer, and fan out coincident bearings without turning the arrows.
export function streetPin(center: Point, player: Point, radius: number, occupied: ScreenPoint[]) {
  const dx = player.x - center.x,
    dy = player.z - center.z;
  const distance = Math.hypot(dx, dy),
    angle = Math.atan2(dy, dx);
  const outside = distance > radius;
  const r = Math.max(12, Math.min(distance, radius - (outside ? 7 : 5)));
  let x = 0,
    y = 0;
  for (let i = 0; i < 32; i++) {
    const bearing = angle + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 12) / r;
    x = Math.cos(bearing) * r;
    y = Math.sin(bearing) * r;
    if (occupied.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 >= 110)) break;
  }
  return { x, y, angle, distance, outside };
}

// Work in homogeneous clip coordinates. Dividing by w before clipping would
// flip the direction of points behind an oblique camera.
export function cityPin(clip: { x: number; y: number; w: number }, width: number, height: number) {
  const cx = width / 2,
    cy = height / 2;
  const dx = clip.x * cx,
    dy = -clip.y * cy;
  const margin = Math.min(42, cx * 0.4);
  // Leave room for the tool bar, Free roam button and view selector.
  const projectedX = cx + dx / Math.max(clip.w, Math.abs(dx) / (cx - margin), 0.0001);
  const top = projectedX < 180 ? (width < 761 ? 234 : 206) : 96;
  const bottom = width < 761 ? (projectedX < 125 ? 168 : 136) : 104;
  const vertical = Math.min(cy * 0.58, dy < 0 ? top : bottom);
  const edge = Math.max(Math.abs(dx) / (cx - margin), Math.abs(dy) / (cy - vertical));
  if (edge === 0 && clip.w <= 0) return { x: cx, y: height - vertical, angle: Math.PI / 2, outside: true };
  const scale = 1 / Math.max(clip.w, edge);
  return { x: cx + dx * scale, y: cy + dy * scale, angle: Math.atan2(dy, dx), outside: edge > clip.w };
}
