import { stairTour } from './verifySteps.mjs';
import { werf } from '../../../shared/fittedFronts.ts';
import { deWerf } from '../../../shared/werf.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = deWerf.point;
await verifyWalkIn({
  name: 'De Werf',
  site: werf,
  room: deWerf,
  mesh: 'Werf_Room',
  explore: 'knabbel',
  enter: 'Enter De Werf (E)',
  exit: 'Back to Hogeschoolplein (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(1.31, -6.27),
  tour: stairTour(werf, deWerf, 'Werf_Door', [0.456, 0.781, 1.106], [0.53, 0.364, 0.198]),
});
