import { Path } from './routes.ts';
import { southKerbs } from '../../../shared/loosbeek.ts';

// Walk the paved returns around gardens instead of offsetting the simplified
// vehicle centreline. Keep a little passing room on each side of these lines.
function route(xz: number[]) {
  const points: [number, number][] = [];
  for (let i = 0; i < xz.length; i += 2) points.push([xz[i], xz[i + 1]]);
  return new Path(points);
}
export const oudebaanWalks = [
  // From the west, follow the return between 77 and the Vengerhof field.
  route([
    3818, 2056.9, 3831, 2061.7, 3844, 2067, 3856, 2072.6, 3860.8, 2066.4, 3861.6, 2060, 3864.25, 2038, 3866.2, 2014.6,
    3861.1, 2009.2, 3861.5, 2001, 3866, 1996, 3867.6, 1995.7,
  ]),
  // Eastern pavement opposite no. 8, around the planted circle.
  route([
    3869.8, 2077, 3868.35, 2068, 3868.7, 2060, 3873.18, 2015.6, 3880.3, 2011, 3881, 2003, 3877, 1996.4, 3875.7, 1996.3,
    3877.1, 1980,
  ]),
  route([
    3874, 2083.6, 3891, 2094.2, 3895, 2093.5, 3905, 2089.92, 3919, 2082.6, 3936.4, 2072.96, 3957.6, 2061.5, 3985,
    2047.95, 4005.7, 2039.12, 4006.3, 2036, 4003.6, 2020.5,
  ]),
  route([3819, 2066.8, 3834, 2072, 3857, 2083.8, 3885, 2101.4, 3894, 2105.5, 3911, 2116.5, 3930, 2125.6]),
  route([
    3909, 2096.99, 3946, 2077.65, 3985, 2056.9, 4010, 2045.63, 4017, 2043.46, 4035, 2038.1, 4047, 2034.8, 4086, 2030.81,
    4090, 2031.05, 4145, 2027.5, 4200, 2024.25, 4289, 2019.1, 4353, 2009.7,
  ]),
  // Rondelaan outer pavement, northern and western kerbs.
  route([
    4004, 1968.65, 3977, 1965.84, 3972, 1966, 3968.5, 1967.65, 3965, 1970.4, 3962.7, 1976, 3961.85, 1990, 3960.35, 2006,
    3961.3, 2011, 3964, 2015.2, 3969, 2018.6, 3972, 2019.4, 3984, 2017.8,
  ]),
  // Rozenlaan to the garden link beside Tiensesteenweg.
  route([
    4040, 2027.9, 4050, 2026.1, 4082.6, 2022.9, 4086, 2021.6, 4087.1, 2018.7, 4086, 2000, 4082.3, 1945, 4081.8, 1939,
    4077.2, 1933.4, 4071, 1929, 4023, 1920.8, 4016, 1915.4, 4015.4, 1909, 4020.5, 1876,
  ]),
  route([4050.4, 1818, 4036.2, 1856.5]),
  route([
    4090.39, 1951.6, 4094, 2000, 4095.25, 2018.4, 4097.7, 2021.3, 4101, 2022.3, 4200, 2016.45, 4250, 2013.81,
    4280, 2011.92, 4295, 2010.45, 4318, 2007.45, 4352,
    2002.1,
  ]),
  route([
    4363.53, 1973, 4364.05, 1960, 4364.25, 1946, 4363.8, 1935.5, 4361, 1930.5, 4318, 1915, 4190, 1868.5, 4045, 1815.6,
    3957, 1783.3,
  ]),
  // Vengerstraat, the Loosbeek crossing and the eastern Korbeekhof.
  route([3907, 2104.44, 3917, 2109.9, 3930, 2116.36, 3947.4, 2123.86, 4002, 2144]),
  route([4045, 2159.3, ...southKerbs[0].slice(6).map((c, i) => (i % 2 ? c - 1.24 : c))]),
  route([4318.8, 2378, 4345.3, 2292]),
  route([4430.5, 2055.28, 4433.39, 2060, 4446.97, 2099.15]),
  route([3865, 1967.51, 3874, 1968.35, 3911, 1972.11]),
];

// The road extract cuts straight through both turning islands and stops
// before the Vengerhof circle. Use the same approaches as the riding checks.
export const localRides = [
  route([
    3863.3, 2078, 3866.2, 2053, 3870, 2015.5, 3867.5, 2011.4, 3865.15, 2006.4, 3866.26, 2002.15, 3869, 1999.6, 3872,
    1998.4, 3874.31, 1971.45, 3913.88, 1975.5,
  ]),
  route([
    4011.4, 2036, 4006.8, 2014, 4009, 1976, 4007.5, 1973, 4003, 1972.1, 3981.03, 1969.73, 3977.5, 1969.1, 3973, 1969.63,
    3968.53, 1972.7, 3966.45, 1978.1, 3963.7, 2005, 3965.7, 2011.3, 3970, 2014.8, 3975, 2015.9, 3995, 2013.5, 4001,
    2012.55, 4005, 2009.5, 4006.8, 2002.9,
  ]),
  route([
    4090.5, 2024, 4088.9, 1984, 4086.25, 1948, 4086, 1940, 4090, 1937.5, 4110, 1936, 4115.3, 1934.7, 4116.3, 1931.3,
    4114, 1928, 4111, 1927, 4088, 1926, 4072, 1925, 4026, 1916.9, 4020.8, 1913.5, 4020, 1909, 4025, 1878, 4029.4,
    1858.9,
  ]),
  route([
    4509, 2166, 4499, 2147, 4494, 2139, 4491, 2137, 4481, 2133.6, 4478, 2130.2, 4463.25, 2103, 4463.6, 2099, 4443, 2060,
    4437.87, 2055.75, 4436.1, 2061.4, 4442.65, 2080, 4449.83, 2101, 4451.28, 2104.1, 4453.12, 2104.98, 4463.25, 2103,
  ]),
];
const walks = new Set(oudebaanWalks),
  rides = new Set(localRides);
export const fittedWalk = (path: Path) => walks.has(path);
export const fittedRide = (path: Path) => rides.has(path);
export const fittedPath = (path: Path) => walks.has(path) || rides.has(path);
const courts = ['Rozenlaan', 'Rondelaan', 'Vengerhof', 'Korbeekhof'];
export function courtyard(name: string, path: Path) {
  return courts.includes(name) && path.points[0][0] > 3800;
}

// The first section of the path north of Vengerhof follows the covered
// link between apartment blocks. At ground level it crosses the lawn.
export function groundPath(points: [number, number][]) {
  const [x, z] = points[0];
  if (Math.hypot(x - 3905.11, z - 1945.4) > 0.2) return points;
  const start = points.findIndex(([, v]) => v < 1939);
  return start > 0 && start < points.length - 1 ? points.slice(start) : points;
}

// Spacing in metres, speed in m/s. These are gameplay choices, not counts.
// Limit the changed density to the eastern neighbourhood. Both longer
// through roads extend far into other districts.
const main = { driving: 32, cycling: 61, speed: 10.8 };
const residential = { driving: 126, cycling: 54, speed: 6.4 };
const lane = { driving: 183, cycling: 95, speed: 5.7 };
const connector = { driving: 83, cycling: 73, speed: 7.6 };
export function roadTraffic(name: string, x: number, z: number) {
  if (x < 3810 || x > 4530 || z < 1760 || z > 2380) return;
  switch (name) {
    case 'Tiensesteenweg':
      return main;
    case 'Oudebaan':
      return residential;
    case 'Vengerstraat':
      return lane;
    case 'Bierbeekstraat':
      return connector;
  }
}

// Leave clearance between mirrors and the occupied bay on the westbound
// approach. Blend back to the usual lane between the bay and the fork.
export class OudebaanPath extends Path {
  override at(at: number, side = 0, direction = 1) {
    const p = super.at(at, side, direction);
    if (!side || p.x < 3912 || p.x > 3950) return p;
    const t = Math.max(0, Math.min(1, (p.x - 3912) / 11, (3950 - p.x) / 11));
    const target = direction > 0 ? 0.17 : 1.75;
    return super.at(at, side + (target - side) * t * t * (3 - 2 * t), direction);
  }
}
