// Game coordinates in metres, signed speed in m/s and heading in radians.
// A player may only update their own pose. The server assigns the number.
const activities = ['walk', 'board', 'cycle', 'glide', 'zip', 'seated', 'ride'] as const;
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
  const { x, y, z, yaw, speed, jacket, mode, tick } = value as Pose;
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
  return pose;
}
