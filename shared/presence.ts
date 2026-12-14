// Game coordinates in metres, signed speed in m/s and heading in radians.
// A player may only update their own pose. The server assigns the number.
const activities = ['walk', 'board', 'cycle', 'glide', 'zip', 'seated', 'ride'] as const;
export type Wing = [bank: number, pitch: number, swing: number, tilt: number, brake: number, tuck: number];
export type Pose = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  jacket: number;
  mode: (typeof activities)[number];
  /** Elapsed simulation milliseconds in this street visit. */
  tick?: number;
  /** 0 at takeoff, 1 at touchdown, then recovery. */
  jump?: number;
  wing?: Wing;
  /** Radians. Wheel travel alone cannot distinguish pedalling from coasting. */
  bike?: [crank: number, turn: number, bank: number, grade: number];
};
export type Roster = Map<number, Pose>;
export type PlayerPin = [id: number, x: number, y: number, z: number];
export const poseInterval = 100;
export const keepAlive = 3000;
export const staleAfter = 15000;

export const chatLimit = 160;
export type ChatLine = { sender: number; text: string };

// Keep one line per message. Match the input's maxlength in UTF-16 units.
export function chatText(raw: unknown) {
  if (typeof raw !== 'string' || raw.length > chatLimit) return '';
  return raw
    .replace(/[\p{Cc}\u2028\u2029]/gu, ' ')
    .replace(/[\u200b\u202a-\u202e\u2066-\u2069]/g, '')
    .trim();
}

export function readPose(value: unknown): Pose | undefined {
  if (!value || typeof value !== 'object') return;
  const { x, y, z, yaw, speed, jacket, mode, tick, bike, jump, wing } = value as Pose;
  if (
    ![x, y, z, yaw, speed].every(Number.isFinite) ||
    Math.abs(x) > 20000 ||
    Math.abs(z) > 20000 ||
    y < -100 ||
    y > 3000 ||
    Math.abs(speed) > 100 ||
    !Number.isInteger(jacket) ||
    jacket < 0 ||
    jacket > 12 ||
    !activities.includes(mode)
  )
    return;
  const cm = (n: number) => Math.round(n * 100) / 100;
  const pose: Pose = { x: cm(x), y: cm(y), z: cm(z), yaw: cm(yaw % (2 * Math.PI)), speed: cm(speed), jacket, mode };
  if (tick !== undefined && Number.isSafeInteger(tick) && tick >= 0) pose.tick = tick;
  if (
    (mode === 'walk' || mode === 'board') &&
    typeof jump === 'number' &&
    Number.isFinite(jump) &&
    jump >= 0 &&
    jump <= 1.48
  )
    pose.jump = Math.round(jump * 1000) / 1000;
  if (mode === 'glide' && Array.isArray(wing) && wing.length === 6 && wing.every(Number.isFinite)) {
    const bound = (v: number, limit: number) => Math.round(1000 * Math.max(-limit, Math.min(v, limit))) / 1000;
    pose.wing = [
      bound(wing[0], 0.5),
      bound(wing[1], 0.26),
      bound(wing[2], 0.54),
      bound(wing[3], 0.22),
      Math.max(0, bound(wing[4], 1)),
      Math.max(0, bound(wing[5], 1)),
    ];
  }
  if (mode === 'cycle' && Array.isArray(bike) && bike.length === 4 && bike.every(Number.isFinite)) {
    const limit = (v: number, max: number) => cm(Math.max(-max, Math.min(v, max)));
    pose.bike = [cm(bike[0] % (2 * Math.PI)), limit(bike[1], 1.57), limit(bike[2], 0.32), limit(bike[3], 0.35)];
  }
  return pose;
}
