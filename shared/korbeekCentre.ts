// The GRB footway boundaries 1526949 and 1526991 run between the
// Rozenlaan return and the western edge of the Bierbeekstraat junction.
export const centreKerbs = [
  [4101.5, 2023.07, 4280.6, 2012.5, 4295, 2011.1, 4313.3, 2008.8, 4318, 2008.1],
  [4318, 2014.2, 4312.4, 2015.1, 4298.3, 2016.8, 4282.4, 2018.4, 4261.1, 2019.8, 4101.5, 2029.25],
];
export const centreWay = [
  4101.5, 2020.55, 4115.6, 2019.7, 4137.2, 2018.9, 4149.2, 2018.2, 4221.3, 2014.5, 4228.1, 2013.7, 4269.6, 2011, 4280.5,
  2010.5, 4292.7, 2008.8, 4299.6, 2008.2, 4318, 2005, 4318, 2016.7, 4302, 2018.3, 4287.7, 2019.8, 4276.3, 2020.7,
  4246.4, 2022.5, 4101.5, 2031.04,
];
export const centreRoad = centreKerbs.flat();

// Mark the long edges and ends of the shared parking strips seen on the
// winter photograph. The outer edge is the gutter, with no individual stalls.
export function atKerb(side: number, x: number, d: number) {
  const k = centreKerbs[side];
  let i = 2;
  while (i + 2 < k.length && (side ? x < k[i] : x > k[i])) i += 2;
  const z = k[i - 1] + ((x - k[i - 2]) * (k[i + 1] - k[i - 1])) / (k[i] - k[i - 2]);
  return [x, z + (side ? -d : d)];
}
export const centreBays = [
  [1, 4109.05, 4120.53],
  [0, 4203.38, 4215.07],
  [1, 4246.72, 4268.31],
  [0, 4308.72, 4331.58],
];
export const bayLines = centreBays.flatMap(([side, x, u]) => {
  function mark(a: number, b: number, near: number, far: number) {
    return [...atKerb(side, a, near), ...atKerb(side, b, near), ...atKerb(side, b, far), ...atKerb(side, a, far)];
  }
  const join = centreKerbs[1][0];
  const line = x < join && u > join ? [mark(x, join, 2.09, 2.22), mark(join, u, 2.09, 2.22)] : [mark(x, u, 2.09, 2.22)];
  return [mark(x, x + 0.135, 0.14, 2.09), ...line, mark(u - 0.135, u, 0.14, 2.09)];
});

// GRB WPI records the position of each pole. Heights and arms
// are approximations. The open strip along the southern field stays clear.
export const centrePosts = [
  [4110.85, 2030.5],
  [4135.4, 2029],
  [4176.08, 2026.87],
  [4208.1, 2024.7],
  [4243.64, 2022.7],
  [4276.1, 2020.8],
  [4307.2, 2017.3],
];
export const centreDrives = [
  [4250, 2012.3, 4253.3, 2012.05, 4252.9, 1998.7, 4249.98, 1999.2],
  [4257.3, 2011.95, 4258.7, 2011.82, 4258.7, 2005.12, 4257.3, 2005.27],
  [4266.86, 2011.18, 4269.65, 2011.05, 4269.58, 1994, 4267.08, 1994.24],
  [4272.5, 2010.87, 4277.42, 2010.49, 4277.5, 2008.4, 4272.58, 2008.25],
  [4300, 2008.34, 4309.9, 2007.26, 4308.01, 1994.61, 4300.12, 1995.23],
  [4324.6, 2005.44, 4330, 2004.6, 4326.7, 1983, 4321.22, 1983.68],
  [4330.06, 2004.52, 4331.57, 2004.32, 4330.14, 1993.91, 4328.64, 1994.16],
];
