import { clearPath, type Point, type RoamDrop, type WalkGrid } from '../../../shared/game.ts';

const key = 'leuven.return.v1';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

export function returnPoints(storage: () => Store = () => localStorage) {
  let saved: RoamDrop | undefined;
  let disabled = false;
  let persistent = true;
  try {
    const raw = storage().getItem(key);
    if (raw === 'off') disabled = true;
    else if (raw) {
      const { x, z, yaw } = JSON.parse(raw);
      if ([x, z, yaw].every(Number.isFinite) && Math.max(Math.abs(x), Math.abs(z)) < 10000) saved = { x, z, yaw };
    }
  } catch {
    // Ignore damaged data. A later write may still succeed.
  }
  function write() {
    try {
      storage().setItem(key, disabled ? 'off' : JSON.stringify(saved));
      persistent = true;
    } catch {
      persistent = false;
    }
  }
  return {
    get saved() {
      return saved;
    },
    get disabled() {
      return disabled;
    },
    get persistent() {
      return persistent;
    },
    remember({ x, z, yaw }: RoamDrop) {
      disabled = false;
      saved = { x, z, yaw };
      write();
    },
    clear() {
      disabled = true;
      saved = undefined;
      write();
    },
  };
}

// A bus landing or shop threshold may be close to a wall. It needs one
// usable way out, whereas recovery deliberately requires room on all sides.
export function canResume(nav: WalkGrid, p: Point) {
  return (
    nav.positionOpen(p) &&
    (clearPath(nav, p, { x: p.x + 0.8, z: p.z }) ||
      clearPath(nav, p, { x: p.x - 0.8, z: p.z }) ||
      clearPath(nav, p, { x: p.x, z: p.z + 0.8 }) ||
      clearPath(nav, p, { x: p.x, z: p.z - 0.8 }))
  );
}

export function resumeGround(nav: WalkGrid, p: RoamDrop, occupied?: (q: Point) => boolean): RoamDrop {
  const free = (q: Point) => !occupied?.(q) && canResume(nav, q);
  if (free(p)) return p;
  for (let r = 0.5; r <= 6; r += 0.5) {
    for (let i = 0; i < 16; i++) {
      const x = p.x + r * Math.cos((i * Math.PI) / 8);
      const z = p.z + r * Math.sin((i * Math.PI) / 8);
      if (free({ x, z })) return { x, z, yaw: p.yaw };
    }
  }
  return { x: 95, z: 73, yaw: 2.22 };
}
