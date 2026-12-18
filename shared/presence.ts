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
  /** A fall remains a walk for older clients. The sign selects the leading shoulder. */
  fall?: [seconds: number, signedPower: number, tumble: 0 | 1];
  /** Optional for peers that only understand the original travel modes. */
  vehicle?: SharedVehicle;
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
  const { x, y, z, yaw, speed, jacket, mode, tick, bike, jump, wing, fall } = value as Pose;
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
  if (
    mode === 'walk' && pose.jump === undefined && Array.isArray(fall) && fall.length === 3 &&
    fall.every(Number.isFinite) && fall[0] >= 0 && fall[0] < 3 &&
    Math.abs(fall[1]) >= 0.05 && Math.abs(fall[1]) <= 1 && (fall[2] === 0 || fall[2] === 1)
  )
    pose.fall = [Math.round(fall[0] * 1000) / 1000, cm(fall[1]), fall[2]];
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
  const vehicle = readVehicle(pose, (value as Pose).vehicle);
  if (vehicle) pose.vehicle = vehicle;
  return pose;
}
// A snapshot of one nearby vehicle, in the existing player packet.
// Time is the animation clock in seconds. No start message is required
// for a late arrival, or when walking back into rendering range.
export type Occupant = [x: number, z: number, yaw: number, age: number, stride: number];
export type SharedVehicle = {
  key: string;
  slot: number;
  phase: 'exchange' | 'ride' | 'park';
  time: number;
  side: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  bank: number;
  grade: number;
  steer: number;
  wheel: number;
  crank: number;
  dive?: number;
  bump?: number;
  support?: number;
  weight: number;
  backwards: boolean;
  // The character who left this vehicle lives in the sender's population.
  walker?: Occupant;
};

function readVehicle(p: Pose, v?: SharedVehicle): SharedVehicle | undefined {
  if (
    !v ||
    typeof v.key !== 'string' ||
    !/^(cycling|driving):-?\d{1,8}:-?\d{1,6}$/.test(v.key) ||
    !Number.isInteger(v.slot) ||
    v.slot < 0 ||
    v.slot > 3 ||
    !['exchange', 'ride', 'park'].includes(v.phase) ||
    (v.phase === 'park' ? p.mode !== 'walk' : p.mode !== (v.key.startsWith('cycling:') ? 'cycle' : 'ride')) ||
    ![v.x, v.y, v.z, v.yaw, v.bank, v.grade, v.steer, v.wheel, v.crank, v.weight, v.time, v.side].every(
      Number.isFinite,
    ) ||
    Math.hypot(v.x - p.x, v.y - p.y, v.z - p.z) > (v.phase === 'park' ? 85 : 5) ||
    Math.abs(v.side) !== 1 ||
    v.time < -3 ||
    v.time > 9 ||
    Math.abs(v.bank) > (v.phase === 'park' && v.key.startsWith('cycling:') ? 1.4 : 0.8) ||
    Math.abs(v.grade) > 0.8 ||
    Math.abs(v.steer) > 1.57 ||
    v.weight < 0 ||
    v.weight > 1
  )
    return;
  const q = (n: number) => Math.round(n * 1000) / 1000;
  const angle = (a: number) => q(a % (2 * Math.PI));
  const result: SharedVehicle = {
    key: v.key,
    slot: v.slot,
    phase: v.phase,
    time: q(v.time),
    side: v.side,
    x: q(v.x),
    y: q(v.y),
    z: q(v.z),
    yaw: angle(v.yaw),
    bank: q(v.bank),
    grade: q(v.grade),
    steer: q(v.steer),
    wheel: angle(v.wheel),
    crank: angle(v.crank),
    weight: q(v.weight),
    backwards: v.backwards === true,
  };
  if (typeof v.support === 'number' && v.support >= 0 && v.support <= 1) result.support = q(v.support);
  if (typeof v.dive === 'number' && v.dive >= 0 && v.dive <= 0.12) result.dive = q(v.dive);
  if (typeof v.bump === 'number' && v.bump >= -0.09 && v.bump <= 0.12) result.bump = q(v.bump);
  const w = v.walker;
  if (
    Array.isArray(w) &&
    w.length === 5 &&
    w.every(Number.isFinite) &&
    Math.hypot(w[0] - v.x, w[1] - v.z) < 140 &&
    w[3] >= 0 &&
    w[3] <= 86400 &&
    Math.abs(w[4]) <= 8
  )
    result.walker = [q(w[0]), q(w[1]), angle(w[2]), q(w[3]), q(w[4])];
  return result;
}
