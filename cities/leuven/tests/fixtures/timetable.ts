import type { Operator } from '../../adapters/transit/_boards.ts';
import type { Schedule, Trip, XY } from '../../adapters/transit/_timetableData.ts';

// Synthetic Monday in Brussels. Times are seconds into the GTFS service day.
const morning = 8 * 3600;
const track = (x: number) => Array.from({ length: 11 }, (_, i): XY => [x, -1580 + 200 * i]);
function train(platform: number, line: string, destination: string, arrival: number, departure: number): Trip {
  const arr = morning + arrival * 60, dep = morning + departure * 60;
  return ['train-' + platform, 'weekday', platform + 's', line, destination, [
    ['', arr - 75, arr - 75, 1],
    ['gs:nmbssncb:8833001_' + platform, arr, dep, 0],
    ['', dep + 75, dep + 75, 1],
  ]];
}

export const fixed: Record<Operator, Schedule> = {
  delijn: {
    version: 'test-bus',
    calendar: { extra: ['', '', '', { 20261214: 1 }] },
    shapes: {},
    trips: [
      ['day', 'extra', '', '1', 'Kessel-Lo', [
        ['gs:delijn:303058', morning, morning, 0],
        ['gs:delijn:303059', morning + 180, morning + 180, 1],
      ]],
      ['late', 'extra', '', 'N', 'Station', [
        ['gs:delijn:303058', 25 * 3600, 25 * 3600, 0],
        ['gs:delijn:303059', 25 * 3600 + 180, 25 * 3600 + 180, 1],
      ]],
    ],
  },
  nmbssncb: {
    version: 'test-train',
    calendar: { weekday: ['20261214', '20261218', '1111100', {}] },
    shapes: { '1s': track(1085), '2s': track(1091), '3s': track(1097), '4s': track(1104.3) },
    trips: [
      train(4, 'S9', 'Landen', 5, 19),
      train(3, 'IC', 'Hasselt', 4, 7),
      train(2, 'IC', 'Gent', 19, 21),
      train(1, 'IC', 'Knokke', 3, 7),
    ],
  },
};
