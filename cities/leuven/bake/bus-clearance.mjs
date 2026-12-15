import { readFileSync } from 'node:fs';
import { playableGrid } from '../tests/playableGrid.ts';
import { lightPosts, squarePlantings } from '../../../shared/beckerRemy.ts';
import { footprints } from '../../../shared/livingCity.ts';
import { streetRoute } from '../../../web/src/game/busTrip.ts';
import { inspectCalls } from './busClearance.ts';

const routes = JSON.parse(readFileSync(new URL('../static/game/buses.json', import.meta.url), 'utf8')).map(streetRoute);
const grid = playableGrid().withFixtures([...lightPosts, ...squarePlantings.flatMap(footprints)]);
const calls = inspectCalls(routes, grid);
const failed = calls.filter((c) => c.issues.length);
const field = (s) => (typeof s === 'number' ? s.toFixed(3) : '"' + (s ?? '').replaceAll('"', '""') + '"');
console.log('Line,Direction,Call,Stop,Door,Clearance_m,Landing_X,Landing_Z,Walk_X,Walk_Z,Status');
for (const c of calls) {
  const { line, direction, index, name, door, gap, out, end, issues } = c;
  console.log(
    [line, direction, String(index + 1), name, door, gap, out.x, out.z, end?.x, end?.z, issues.join(' / ') || 'pass']
      .map(field)
      .join(','),
  );
}
console.error(calls.length, 'calls checked,', failed.length, 'failures');
for (const f of failed) console.error(f.line, f.direction, f.name, f.issues);
if (failed.length) process.exitCode = 1;
