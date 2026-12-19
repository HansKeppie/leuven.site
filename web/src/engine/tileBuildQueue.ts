type Job = () => void;

/** Required meshes and traffic surfaces always precede decorative paving. */
export class TileBuildQueue {
  private builds: Job[] = [];
  private decorations: Job[] = [];

  get length() { return this.builds.length + this.decorations.length; }
  push(build: Job) { this.builds.push(build); }
  decorate(job: Job) { this.decorations.push(job); }

  drain(budgetMs: number, now = () => performance.now()) {
    if (budgetMs <= 0) return;
    if (!this.builds.length) {
      // A single drape can consume the whole budget. Never combine it with
      // the ground build, or run two decorative passes in the same frame.
      this.decorations.shift()?.();
      return;
    }
    const end = now() + budgetMs;
    while (this.builds.length && now() < end) this.builds.shift()!();
  }
}
