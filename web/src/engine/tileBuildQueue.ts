type Job = () => void;
interface Request { used: number; wantT: number; kind: string }

export const sideStreet = 100_000;
const vegetation = sideStreet / 2;

// Outside the selection window a tile still carries its old distance.
// Keep it available for reversals without putting it ahead of new gaps.
export function tilePriority(tile: Request, frame: number) {
  if (tile.used < frame) return Number.MAX_SAFE_INTEGER;
  return tile.wantT + (tile.kind === 't' ? vegetation : 0);
}

// A burst of visible geometry can occupy up to four additional network
// slots. Keep the existing worker count and main-thread build budget.
export function requestLimit(tile: Request, frame: number) {
  return tilePriority(tile, frame) < vegetation ? 14 : 10;
}

/** Required meshes and traffic surfaces always precede decorative paving. */
export class TileBuildQueue {
  private builds: { build: Job; tile?: Request }[] = [];
  private decorations: Job[] = [];

  get length() { return this.builds.length + this.decorations.length; }
  push(build: Job, tile?: Request) { this.builds.push({ build, tile }); }
  decorate(job: Job) { this.decorations.push(job); }

  drain(budgetMs: number, frame?: number, now = () => performance.now()) {
    if (budgetMs <= 0) return;
    if (!this.builds.length) {
      // A single drape can consume the whole budget. Never combine it with
      // the ground build, or run two decorative passes in the same frame.
      this.decorations.shift()?.();
      return;
    }
    const end = now() + budgetMs;
    if (frame !== undefined && this.builds.length > 1) {
      const rank = ({ tile }: { tile?: Request }) => tile ? tilePriority(tile, frame) : 0;
      this.builds.sort((a, b) => rank(a) - rank(b));
    }
    while (this.builds.length && now() < end) this.builds.shift()!.build();
  }
}
