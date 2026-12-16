import type { Shop } from './shopSites.ts';

// Match the original wall coordinates. The names also occur elsewhere
// and the opposite pavement already belongs to the next group.
const pins = new Map([
  [104.42, 18.45],
  [111.49, 13.62],
  [116.11, 10.63],
  [122.1, 6.92],
  [129.91, 2.26],
  [136.9, -2.01],
  [144.29, -6.4],
  [152.32, -10.78],
]);
export function diestWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && pins.get(x) === z;
}
const walls = new Map([
  [122.0625, 6.9375],
  [126.21875, 4.4375],
  [136.75, -1.9375],
  [148.5, -8.75],
  [152.34375, -10.78125],
]);
export function diestUpper(x: number, z: number) {
  return walls.get(x) === z;
}

// Keep both sides of the crossing separate from the first survey.
// Number 29's old label points into the block, behind the actual entrance.
const junctionPins = new Map([
  [119.61, 22.59],
  [156.76, -13.06],
  [162.48, -15.83],
  [167.85, -23.24],
  [175.73, -22.06],
  [184.31, -12.14],
  [189.67, -14.66],
  [194.54, -31.96],
]);
export function junctionWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && junctionPins.get(x) === z;
}
const junctionWalls = new Map([
  [122.28125, 20.90625],
  [156.78125, -13.0625],
  [162.46875, -15.8125],
  [166.78125, -25.28125],
  [167.90625, -18.34375],
  [171.71875, -20.125],
  [175.71875, -22.03125],
  [182.96875, -11.53125],
  [185.78125, -12.875],
  [190.0625, -14.84375],
  [197.65625, -11.53125], // Leopold Vanderkelenstraat
  [194.53125, -31.96875],
  [201.71875, -34.25],
]);
export function junctionUpper(x: number, z: number) {
  return junctionWalls.get(x) === z;
}

// These are the eight original survey records. The Maison and Pull & Bear
// entrances occupy the neighbouring bay, while Torfs shares a stone façade.
const fashionPins = new Map([
  [165.09, -2.8],
  [208.48, -23.95],
  [218.33, -29.39],
  [226.32, -32.69],
  [235.49, -37.06],
  [246.07, -41.79],
  [236.48, -50.62],
  [242.82, -53.41],
]);
export function fashionWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && fashionPins.get(x) === z;
}
const fashionWalls = new Map([
  [166.0625, -3.28125],
  [209.625, -24.53125],
  [206.46875, -16.375],
  [216.53125, -28.53125],
  [220.25, -30.3125],
  [227.6875, -33.34375],
  [246.125, -41.84375],
  [236.5, -50.625],
  [249.84375, -56.53125],
]);
export function fashionUpper(x: number, z: number) {
  return fashionWalls.get(x) === z;
}
// Only one of the two Neckermann records belongs to this block. The
// window at 63 is the dark return of the Orange shop in the August walk.
const eastPins = new Map([
  [211.52, -38.94],
  [218.76, -42.43],
  [224.13, -45.06],
  [256.92, -59.07],
  [266.29, -61.02],
  [271, -61.72],
  [275.99, -62.45],
  [280.52, -52.33],
]);
export function eastWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && eastPins.get(x) === z;
}
const eastWalls = new Map([
  [211.6875, -39],
  [217.34375, -41.71875],
  [220.25, -43.15625],
  [224.15625, -45.09375],
  [229.625, -47.625],
  [256.875, -59.0625],
  [261.6875, -60.125],
  [266.3125, -61.03125],
  [269.8125, -61.5625],
  [272.21875, -61.9375],
  [274.875, -62.3125],
  [280.53125, -52.34375],
]);
export function eastUpper(x: number, z: number) {
  return eastWalls.get(x) === z;
}
// INNO retains its three measured sections and working fitting room.
// The former Sac d'Anvers pin marks the second half of Veritas.
const arcadePins = new Map([
  [271.5, -50.13],
  [308.27, -55.51],
  [343.42, -68.09],
  [349.53, -69.33],
  [356.05, -70.65],
  [362.96, -72.05],
  [368.11, -73.1],
]);
export function arcadeWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && arcadePins.get(x) === z;
}
const arcadeWalls = new Map([
  [272.125, -50.28125],
  [308.71875, -55.53125],
  [336.90625, -75.8125], // Vital Decosterstraat
  [343.4375, -68.09375],
  [349.5625, -69.3125],
  [356.09375, -70.65625],
  [363, -72.0625],
  [368.125, -73.09375],
]);
export function arcadeUpper(x: number, z: number) {
  return arcadeWalls.get(x) === z;
}
// Retain the playable Panos City pin and the six surveyed upper walls
// from Vital Decosterstraat to the alley. Number 66 has no generic upper.
const terracePins = new Map([
  [346.31, -57.72],
  [356.8, -59.98],
  [372.99, -61.6],
  [380.79, -63.63],
  [386.2, -65.04],
  [386.39, -76.81],
  [392.74, -78.1],
]);
export function terraceWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && terracePins.get(x) === z;
}
const terraceWalls = new Map([
  [371.875, -61.3125],
  [386.1875, -65.0625],
  [386.40625, -76.8125],
  [392.75, -78.125],
]);
export function terraceUpper(x: number, z: number) {
  return terraceWalls.get(x) === z;
}
// PME Legend and LolaLiza each span two houses. The pin for number 84 falls on its neighbour.
const sportsPins = new Map([
  [374.79, -74.45],
  [396.99, -78.96],
  [407.64, -81.18],
  [412.52, -71.9],
  [431.88, -77.72],
  [442.06, -80.91],
  [450.07, -83.39],
  [460.22, -86.95],
]);
export function sportsWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && sportsPins.get(x) === z;
}
const sportsWalls = new Map([
  [376.15625, -74.71875],
  [397, -78.96875],
  [400.25, -79.625],
  [402.65625, -80.125],
  [403.375, -69.53125],
  [407.6875, -81.1875],
  [432.40625, -77.875],
  [442.34375, -81],
  [450.03125, -83.40625],
  [455.1875, -85.15625],
  [460.21875, -86.9375],
  [466.28125, -89.03125],
]);
export function sportsUpper(x: number, z: number) {
  return sportsWalls.get(x) === z;
}
// The old Fintro marker sits behind the shop at 113 on a perpendicular wall.
const gablePins = new Map([
  [437.9, -90.38],
  [446.48, -97.84],
  [473.14, -91.31],
  [479.28, -95.85],
  [489.1, -99.46],
  [480.36, -107.08],
  [488.95, -112],
  [496.22, -116.15],
]);
export function gableWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && gablePins.get(x) === z;
}
const gableWalls = new Map([
  [445.09375, -92.75],
  [459.59375, -98.375],
  [473.15625, -91.3125],
  [479.28125, -95.875],
  [488.375, -99.0625],
  [496.1875, -116.15625],
]);
export function gableUpper(x: number, z: number) {
  return gableWalls.get(x) === z;
}
// Number 131 is WEAR. Number 141 is a clothing shop, distinct from
// the other Neckermann record further down the same street.
const cornerPins = new Map([
  [498.75, -108.12],
  [505.52, -111.79],
  [501.34, -119.07],
  [515.01, -126.88],
  [530.78, -135.98],
  [536.31, -139.13],
  [542.55, -142.67],
  [555.42, -149.99],
]);
export function cornerWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && cornerPins.get(x) === z;
}
const cornerWalls = new Map([
  [494.40625, -102.34375],
  [496.1875, -105.03125],
  [498.78125, -108.125],
  [501.3125, -119.09375],
  [530.75, -135.96875],
  [542.5625, -142.6875],
  [552.8125, -148.5],
]);
export function cornerUpper(x: number, z: number) {
  return cornerWalls.get(x) === z;
}
// Keep these eight original coordinates even where a dated sign or an unsigned
// stair has superseded the old tenant. The two halves at 122 share a counter.
const salonPins = new Map([
  [535.32, -125.77],
  [556.91, -138.36],
  [562.52, -141.58],
  [574, -160.51],
  [578.26, -162.12],
  [591.21, -157.51],
  [596.05, -159.69],
  [600.45, -161.69],
]);
export function salonWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && salonPins.get(x) === z;
}
const salonWalls = new Map([
  [535.34375, -125.78125],
  [540.03125, -128.53125],
  [544.21875, -131.0625],
  [547.8125, -133.1875],
  [552.34375, -135.75],
  [555.84375, -137.75],
  [557.9375, -138.96875],
  [562.5, -141.5625],
  [570.4375, -159.15625],
  [574, -160.5],
  [578.25, -162.125],
  [579.21875, -152.09375],
  [582.75, -163.84375],
  [585.71875, -155.03125],
  [596.03125, -159.6875],
  [600.4375, -161.6875],
]);
export function salonUpper(x: number, z: number) {
  return salonWalls.get(x) === z;
}
// Follow the original pins even where the tenant has changed. At 136 the
// survey's café pin spans two separate entrances on the same brick frontage.
const coffeePins = new Map([
  [598.28, -169.73],
  [601.56, -170.97],
  [607.09, -163.99],
  [637.7, -173.34],
  [644.19, -175.34],
  [644.1, -183.92],
  [650.53, -185.77],
  [652.6, -177.79],
]);
export function coffeeWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && coffeePins.get(x) === z;
}
const coffeeWalls = new Map([
  [598.28125, -169.71875],
  [605.125, -172.21875],
  [611.15625, -165.21875],
  [614.84375, -175.21875],
  [626.28125, -169.8125],
  [632.375, -180.46875],
  [637.28125, -173.21875],
  [643.0625, -175],
  [644.125, -183.9375],
  [648.46875, -176.59375],
  [652.59375, -177.78125],
]);
export function coffeeUpper(x: number, z: number) {
  return coffeeWalls.get(x) === z;
}
// Keep the shops at 174 and 176 separate across the mouth of Lepelstraat.
const sparPins = new Map([
  [657.03, -179.13],
  [661.1, -188.86],
  [678.16, -194.16],
  [683.71, -187.22],
  [701.52, -192.62],
  [708.64, -203.21],
  [710.15, -195.27],
  [717.9, -197.56],
]);
export function sparWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && sparPins.get(x) === z;
}
const sparWalls = new Map([
  [657, -179.09375],
  [664.5, -181.375],
  [670.0625, -191.5625],
  [671.5625, -183.53125],
  [675.34375, -184.6875],
  [683.125, -187.0625],
  [687.25, -197.15625],
  [691.375, -189.5625],
  [696.28125, -191.03125],
  [701.5, -192.625],
  [710.15625, -195.25],
  [716.53125, -205.59375],
  [720.90625, -198.4375],
]);
export function sparUpper(x: number, z: number) {
  return sparWalls.get(x) === z;
}
// The two older survey markers at the cinema sit under a single striped wall.
const cinemaPins = new Map([
  [731.17, -201.46],
  [742.06, -213.23],
  [747.64, -206.44],
  [753.41, -216.73],
  [762.05, -210.79],
  [775.6, -214.84],
  [779.29, -224.39],
  [786.28, -226.48],
]);
export function cinemaWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && cinemaPins.get(x) === z;
}
const cinemaWalls = new Map([
  [729.375, -209.46875],
  [731.1875, -201.46875],
  [733.3125, -210.625],
  [738.4375, -203.65625],
  [753.4375, -216.75],
  [757.28125, -209.34375],
  [765.875, -220.34375],
  [772.0625, -222.21875],
  [777.28125, -223.8125],
  [781.84375, -225.15625],
  [786.25, -226.46875],
]);
export function cinemaUpper(x: number, z: number) {
  return cinemaWalls.get(x) === z;
}
// Ladbrokes moved across the street. Preserve the opposite clothing and café doors.
const pianoPins = new Map([
  [791.7, -228.11],
  [803.84, -231.28],
  [830.31, -239.49],
  [838.99, -242.52],
  [846.57, -244.46],
  [865.03, -236.75],
  [865.88, -249.31],
  [886.85, -242.99],
]);
export function pianoWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && pianoPins.get(x) === z;
}
const pianoWalls = new Map([
  [791.6875, -228.125],
  [853.875, -246.28125],
  [867.28125, -249.6875],
  [874, -239.28125],
]);
export function pianoUpper(x: number, z: number) {
  return pianoWalls.get(x) === z;
}
// The red T2 disc belongs over the right door. The Ice for All pin
// falls on the narrower premises beyond the insurance office.
export function vintageWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && ((x === 897.9 && z === -261.38) || (x === 907.44 && z === -267.4));
}
export function vintageUpper(x: number, z: number) {
  return x === 897.90625 && z === -261.375;
}
// The two shuttered shops face each other at 246 and 261.
const gatePins = new Map([
  [896.57, -247.92],
  [905.05, -252.21],
  [911, -269.82],
  [912.98, -256.8],
  [917.74, -259.73],
  [923.62, -263.7],
  [923.95, -278.66],
  [929.69, -267.82],
]);
export function gateWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && gatePins.get(x) === z;
}
export function gateUpper(x: number, z: number) {
  return x === 904.96875 && z === -252.1875;
}
export function diestReplaced(shop: Shop) {
  return diestWindow(shop) || junctionWindow(shop) || fashionWindow(shop) || eastWindow(shop) || arcadeWindow(shop) || terraceWindow(shop) || sportsWindow(shop) || gableWindow(shop) || cornerWindow(shop) || salonWindow(shop) || coffeeWindow(shop) || sparWindow(shop) || cinemaWindow(shop) || pianoWindow(shop) || vintageWindow(shop) || gateWindow(shop);
}
export function upperReplaced(x: number, z: number) {
  return diestUpper(x, z) || junctionUpper(x, z) || fashionUpper(x, z) || eastUpper(x, z) || arcadeUpper(x, z) || terraceUpper(x, z) || sportsUpper(x, z) || gableUpper(x, z) || cornerUpper(x, z) || salonUpper(x, z) || coffeeUpper(x, z) || sparUpper(x, z) || cinemaUpper(x, z) || pianoUpper(x, z) || vintageUpper(x, z) || gateUpper(x, z);
}
