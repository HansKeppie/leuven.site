import type { Path } from './routes.ts';
import type { stationTurns } from './stationTraffic.ts';

type Turns = ReturnType<typeof stationTurns>;
type Actor = { kind: string; path: Path; at: number; direction: number };
type Request = {
  actor: Actor;
  approach: Path;
  room: number;
  age: number;
  stalled: number;
  released: boolean;
  retry: number;
};

// The two turning lanes cross the through lane from the north.
// Stop 4 m into each straight approach, 8.5 m from the junction.
// The exit lane opens up at the same distance on the far side.
export class StationPriority {
  private bends = new Map<Path, Path>();
  private pending = new Map<Actor, Request>();
  private limits = new Map<Actor, number>();

  constructor(private cars: Turns, private bikes: Turns) {
    for (const turns of [cars, bikes]) {
      for (const [approach, turn] of turns) this.bends.set(turn.path, approach);
    }
  }

  update(actors: Iterable<Actor>, dt: number) {
    this.limits.clear();
    const waiting: Request[] = [];
    const tail = new Map<Path, Pick<Request, 'actor' | 'room'>>();
    let riding = false, driving = false;
    for (const actor of actors) {
      if (actor.kind === 'walking') continue;
      const { path, direction, at } = actor;
      const entry = (actor.kind === 'cycling' ? this.bikes : this.cars).get(path)?.entry;
      const approach = entry?.direction === direction ? path : this.bends.get(path);
      if (!approach) continue;
      const room = 4 + (entry ? (entry.at - at) * direction : -at);
      if (room > 14) continue;
      if (room < -0.001) {
        if (room > -6) tail.set(approach, { actor, room });
        if (at < path.length - 4) {
          if (actor.kind === 'cycling') riding = true;
          else driving = true;
        }
        continue;
      }
      const last = this.pending.get(actor);
      const age = room > 5 ? 0 : (last?.age ?? 0) + dt;
      const stalled = last?.released && Math.abs(last.room - room) < 0.001 ? last.stalled + dt : 0;
      const retry = stalled >= 1 ? 1 : Math.max(0, (last?.retry ?? 0) - dt);
      waiting.push({ actor, approach, room: Math.max(room, 0), age, stalled, released: false, retry });
    }
    this.pending.clear();
    if (!waiting.length) return;
    // Keep each lane in order. A car and bicycle share the same approach
    // and cannot pass each other while waiting to enter the bend.
    const heads: Request[] = [];
    const extent = (a: Actor) => a.kind === 'cycling' ? 1 : 2.5;
    for (const request of waiting.sort((a, b) => a.room - b.room)) {
      const { actor, approach, room } = request;
      const ahead = tail.get(approach);
      if (ahead) {
        request.age = 0;
        const clearance = room - ahead.room - extent(actor) - extent(ahead.actor) - 0.9;
        this.limits.set(actor, Math.max(0, Math.min(room, clearance)));
      } else {
        this.limits.set(actor, room);
        if (request.age > 0) heads.push(request);
        else if (!riding && !driving) this.limits.delete(actor);
      }
      tail.set(approach, request);
      this.pending.set(actor, request);
    }
    if (driving || !heads.length) return;
    // When arrivals coincide, bicycles go before turning vehicles,
    // then the one-way through lane (no lateral offset). Age outranks
    // any newcomer after 3 s. Offer the empty junction to the next
    // traveller if the winner cannot move for 1 s, e.g. behind a player.
    const score = (r: Request) => r.age +
      (r.actor.kind === 'cycling' ? 3 : this.cars.get(r.approach)?.entry.side ? 1 : 0);
    heads.sort((a, b) => score(b) - score(a));
    const winner = heads.find((r) => !r.retry) ?? heads[0];
    // The opposing cycle tracks stay over 4.5 m apart and may move
    // together. Once a driver is due, drain both tracks before turning.
    if (riding && winner.actor.kind !== 'cycling') return;
    for (const r of heads) {
      if (r !== winner && !(winner.actor.kind === 'cycling' && r.actor.kind === 'cycling')) continue;
      r.released = true;
      this.limits.delete(r.actor);
    }
  }

  room(actor: Actor) {
    return this.limits.get(actor) ?? Infinity;
  }
}
