import type { Point } from './game.ts';

// Endpoints in the detailed building tile, running west to east on each side.
// The wall plane is shared by the glass, chairs, camera and collision model.
export const courses = {
  Burger: 'Burger & fries',
  Pizza: 'Margherita',
  Maki: 'Salmon maki',
  Mosselen: 'Mussels & fries',
  Wafel: 'Berry waffle',
} as const;
export type Course = keyof typeof courses;
type Room = {
  name: string;
  course: Course;
  side: 1 | -1;
  start: [number, number];
  end: [number, number];
  floorCount: number;
  canvas: string;
  paint: string;
  sign?: string;
  tables: number;
};
const ivory = '#e3dbc6',
  coal = '#333435',
  port = '#872e2b',
  pine = '#2b423b',
  sienna = '#813e27',
  blue = '#25467c';
const rooms: Room[] = [];
function front(
  side: 1 | -1,
  start: Room['start'],
  end: Room['end'],
  name: string,
  course: Course,
  canvas: string,
  paint: string,
  floorCount: number,
  tables: number,
  sign?: string,
) {
  rooms.push({ side, start, end, name, course, canvas, paint, floorCount, tables, sign });
}
// Opposite the back of the town hall.
front(-1, [38.88, 158.75], [44.38, 159.69], 'Burger Folie', 'Burger', coal, port, 2, 2, 'BURGER');
front(-1, [56.44, 162.56], [63.69, 164.31], 'Casa Mia', 'Pizza', port, pine, 2, 2, 'CASA MIA');
front(-1, [65.94, 164.88], [80.99, 168.69], 'Wabi Sabi', 'Maki', coal, '#604536', 3, 5, 'WABI SABI');
front(-1, [81, 168.69], [89.06, 170.44], 'La Cantina del Coronel', 'Burger', '#b95d35', '#28574e', 1, 3, 'CANTINA');
front(-1, [89.06, 170.44], [94.63, 171.63], 'La Favola', 'Pizza', pine, ivory, 2, 2);
front(-1, [94.63, 171.63], [99.44, 172.69], 'Antico Pizza', 'Pizza', port, coal, 2, 1, 'PIZZA');
front(-1, [99.44, 172.69], [104.81, 173.94], 'Deli Sushi', 'Maki', coal, sienna, 2, 2);
front(-1, [114.81, 177.81], [122.69, 180.94], 'Barcode', 'Burger', coal, coal, 1, 2);
front(-1, [145.81, 188.63], [152.13, 190.69], 'De Libertad', 'Wafel', '#4e4741', '#be4e31', 2, 2, 'LIBERTAD');
front(-1, [169.06, 195.81], [172.38, 196.88], 'Trente', 'Wafel', ivory, coal, 1, 1);
front(-1, [172.38, 196.88], [181.94, 200.56], 'New Mexico', 'Burger', '#64372b', '#8b3630', 1, 3, 'MEXICO');
front(-1, [185.63, 202.31], [197.56, 208.38], 'Mykene', 'Wafel', '#262425', '#714331', 1, 4);
front(-1, [197.56, 208.38], [207.69, 213.25], 'Muné', 'Wafel', pine, coal, 2, 3);
// North side at the bend.
front(1, [118.13, 172.75], [123.44, 174.88], 'You Sushi', 'Maki', coal, port, 1, 2, 'SUSHI');
front(1, [123.44, 174.88], [133.56, 178.13], 'Samourai', 'Maki', ivory, coal, 3, 4);
front(1, [133.56, 178.13], [146.69, 182.19], 'Quo Vadis', 'Pizza', pine, sienna, 2, 4, 'QUO VADIS');
front(1, [146.69, 182.19], [153.94, 184.5], 'De Kansel', 'Mosselen', port, '#633b2c', 1, 2);
front(1, [153.94, 184.5], [160.38, 186.56], 'Ascoli', 'Pizza', blue, '#533227', 1, 2, 'ASCOLI');
front(1, [160.38, 186.56], [169.13, 190], 'PepeNero', 'Pizza', '#403834', coal, 1, 3);
front(1, [169.44, 189.56], [174.25, 191.63], 'Sakura', 'Maki', port, pine, 2, 1, 'SAKURA');
front(1, [174.25, 191.63], [178.75, 193.63], 'Kreta', 'Mosselen', coal, '#595648', 2, 1);
front(1, [178.75, 193.63], [192.25, 200.25], 'Troubadour', 'Mosselen', coal, '#503527', 2, 5, 'TROUBADOUR');

front(-1, [163.13, 194.25], [169.06, 195.81], 'Sips', 'Wafel', '#4e4741', coal, 2, 2);
front(1, [197.5, 202.94], [210.56, 209.63], 'Baracca', 'Pizza', coal, pine, 3, 4, 'BARACCA');
front(1, [113.75, 171], [118.13, 172.75], 'Dulci', 'Wafel', coal, pine, 2, 1);
export const restaurants = rooms.map((room) => {
  const {
    start: [x, z],
    end: [a, b],
    side,
  } = room;
  return {
    ...room,
    x: (a + x) / 2,
    z: (b + z) / 2,
    width: Math.hypot(a - x, b - z),
    yaw: (side === 1 ? 0 : Math.PI) - Math.atan2(b - z, a - x),
  };
});
export type Restaurant = (typeof restaurants)[number];
export function outside({ x, z, yaw }: Point & { yaw: number }, along: number, depth: number) {
  return { x: x + along * Math.cos(yaw) + depth * Math.sin(yaw), z: z - along * Math.sin(yaw) + depth * Math.cos(yaw) };
}
export const tastingRoute = ['Burger Folie', 'Wabi Sabi', 'Quo Vadis', 'De Kansel', 'Mykene'];
export const mykeneWindows = [-5.13, -2.83, 2.19, 4.93] as const;
export const diningTables = restaurants.flatMap((room) => {
  const { tables: n, width: w, yaw } = room;
  // Leave an opening by the door at the left of the shopfront.
  const door = w > 4 ? 1.27 : 0.82,
    step = (w - door) / n;
  return Array.from({ length: n }, (_, i) => {
    // At 44 the oak door sits between the two pairs of windows.
    const along = room.name === 'Mykene' ? mykeneWindows[i] : -w / 2 + door + step * (i + 0.5);
    const p = outside(room, along, room.x > 195 ? 0.88 : room.x > 169 ? 1.01 : 1.16);
    return { ...p, yaw, room, cloth: room.side === 1 || room.name === 'Casa Mia', reserved: i === Math.floor(n / 2) };
  });
});
export type DiningTable = (typeof diningTables)[number];

export const lane: [number, number][] = [
  [28.27, 153.92],
  [63.68, 160.79],
  [94.97, 168.52],
  [111.63, 173.48],
  [125.85, 178.94],
  [143.46, 185.1],
  [159.06, 189.42],
  [172.41, 194.26],
  [185.01, 199.53],
  [204.37, 209.18],
];
export const pendants = lane.slice(1).map(([x, z], i) => {
  const [a, b] = lane[i];
  return { x, z, yaw: -Math.atan2(z - b, x - a) };
});
export function replacesPost(x: number, z: number) {
  return x > 60 && x < 206 && z > 160 && z < 211 && pendants.some((p) => Math.hypot(p.x - x, p.z - z) < 0.1);
}
