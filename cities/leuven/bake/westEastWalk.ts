// Keep the bends fixed so a new obstruction cannot silently reroute a check.
// Pass the two central markers on the south pavement, outside the bus lanes.
const stops = [
  { name: 'Kruidtuin', x: -626, z: 222 },
  { name: 'Brusselsestraat', x: -119, z: 14 },
  { name: 'Grote Markt', x: 95, z: 78 },
  { name: 'Bondgenotenlaan', x: 480, z: -12 },
  { name: 'Station Leuven', x: 1013, z: -142 },
];

const turns = [
  // Kruidtuin → Brusselsestraat
  [
    [-563.5, 242],
    [-510, 253],
    [-457, 258],
    [-433, 255],
    [-378.75, 238.5],
    [-378, 227],
    [-356.25, 199.75],
    [-354.75, 190.25],
    [-354.5, 167.75],
    [-324, 167],
    [-304.25, 159],
    [-286.5, 146.75],
    [-281, 113.5],
    [-273.25, 78.5],
    [-242, 79.5],
    [-215, 84.5],
    [-173.75, 86.75],
    [-154.25, 54],
    [-129.5, 24],
  ],
  // Brusselsestraat → Grote Markt
  [
    [-92, 20],
    [-3, 53],
    [1.5, 55.25],
    [13, 59],
    [18, 65.5],
    [25.75, 67],
    [48.5, 66],
    [79, 79],
    [88.5, 81.5],
  ],
  // Grote Markt → Bondgenotenlaan
  [
    [116, 77],
    [151.5, 85],
    [200, 67.5],
    [204.5, 63.5],
    [218, 59],
    [319.5, 32.5],
    [324, 29.5],
    [369, 20],
    [374, 21],
    [383.5, 15.5],
    [476.5, -9.5],
  ],
  // Bondgenotenlaan → Station Leuven
  [
    [593.5, -40.5],
    [595, -41.5],
    [616, -46.5],
    [617.5, -47.5],
    [641.5, -53],
    [655.5, -52],
    [687, -65.5],
    [839, -107],
    [910.5, -122.5],
    [913, -124],
    [956.5, -134.5],
    [980, -132],
    [994, -137],
    [1007, -141],
  ],
];

export const westEastWalk = turns.map((leg, i) => ({
  start: stops[i],
  end: stops[i + 1],
  path: [stops[i], ...leg.map(([x, z]) => ({ x, z })), stops[i + 1]],
}));
