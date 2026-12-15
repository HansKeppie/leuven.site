import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { PhilipsPath } from '../../../web/src/game/philipsTraffic.ts';

const routes = JSON.parse(gunzipSync(readFileSync(new URL('../static/game/streets.json.gz', import.meta.url))));
export const route = new PhilipsPath(routes.find((r) => r[2] === 'Philipslaan')[3]);
export const northReady = () => window.scene.getObjectByName('Tiensesteenweg · Philipslaan')?.visible;
// Follow the continuous eastern pavement, taking shorter steps at
// bends, the traffic table and the narrow return onto Oudebaan.
export const footway = [
  821, 814, 809, 796, 789, 774, 722, 674, 633, 606, 602, 597, 594, 591, 585, 581, 579, 574, 570, 566, 560, 555, 548,
  543, 538, 531, 525, 520, 514, 505, 496, 486, 469, 454, 434, 411, 389, 378, 373, 368, 361, 347, 332, 320, 313, 306,
  279, 226, 168, 113, 74, 45, 41, 38, 35, 32, 28, 21, 15, 10, 5, 0,
].map((d) => route.at(Math.min(d, route.length), 4.15, 1));
