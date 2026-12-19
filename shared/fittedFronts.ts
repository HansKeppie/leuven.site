import type { Fixture } from './game.ts';

// Work in the same frame as the window survey. Facing a front, u goes
// right along the wall and d goes out onto the pavement, both in metres.
export const brasserie = {
  file: 'GrandCafe500',
  x: -358.7,
  z: 3631.91,
  yaw: 1.7275,
  left: -7.75,
  right: 9.15,
};
// The survey point sits on the end wall. The signed entrance
// faces the forecourt, 6.32 m around the right-hand corner.
export const minnepoort = {
  file: 'Minnepoort',
  x: -219.87,
  z: -214.61,
  yaw: -2.0526,
  left: -9.54,
  right: 4.49,
  base: 20.282,
  door: 6.32,
};
// The former workshop takes over both Sluisstraat survey windows.
// Its numbered doors are on the return behind the left corner.
export const smidse = {
  file: 'DeSmidse',
  x: -34.35,
  z: -667.02,
  yaw: -1.6468,
  left: -9.82,
  right: 21.65,
};
export const frituur = {
  file: 'Tervuursepoort',
  x: -1167.72,
  z: 361.75,
  yaw: 2.1656,
  left: -4.25,
  right: 4.3,
  depth: 3.86,
};
// Number 48 fronts Kapucijnenvoer. The restaurant door is on the
// Grasmushof return, 4.1 m past the left corner.
export const trente = {
  file: 'Trente',
  x: -695.36,
  z: 342.26,
  yaw: 1.4676,
  left: -4.071,
  right: 4.032,
  door: 4.1,
  sideYaw: -0.12016,
};
// The pharmacy occupies the west end of the brick row alongside the silos.
export const deVaart = {
  file: 'ApotheekDeVaart',
  x: 311.71,
  z: -794.7,
  yaw: 3.0191,
  left: -20.76,
  right: 4.43,
  door: 2.28,
};
// Jan-Pieter Minckelersstraat 73 has a recessed gate and splayed reveals.
export const goedhuys = {
  file: 'Goedhuys',
  x: 222.48,
  z: -604.53,
  yaw: 2.2442,
  left: -3.01,
  right: 3.03,
};
export const salons = {
  file: 'SalonsGeorges', x: 101.24, z: 221.23, yaw: -0.6587, left: -4.57, right: 23.9,
};
export const paus = {
  file: 'Pauscollege', x: 95.39, z: 295.81, yaw: -2.2414, left: -21.52, right: 31.69,
};
export const werf = {
  file: 'DeWerf', x: 73.14, z: 297.17, yaw: 2.481, left: -9.4, right: 7.44,
};
// De RuimteVaart marks the courtyard gate beside the tall window.
export const ruimtevaart = {
  file: 'RuimteVaart',
  x: -199.02,
  z: -771.65,
  yaw: 0.4104,
  left: -5.62,
  right: 4.65,
  gate: 3.12,
};
// The shop windows face the street. The entrance faces the stairs under the mill.
export const biotoop = {
  file: 'Biotoop',
  x: -275.42,
  z: 764.12,
  yaw: -0.0378,
  left: -16.28,
  right: 5.49,
  passage: -9.815,
};
export const antonius = {
  file: 'Antonius',
  x: -234.53,
  z: 510.1,
  yaw: 0.214,
  left: -12.88,
  right: 4.45,
  door: 1.43,
};
// Pastoriestraat 1. The second door faces Bierbeekstraat.
export const buurthuis = {
  file: 'Buurthuis',
  x: 4402.25,
  z: 2204.22,
  yaw: 0.1183,
  left: -9.19,
  right: 4.47,
};
// The salon entrance cuts across the corner. Keep its original survey
// point for loading the fitted model and index the second window separately.
export const sizoo = {
  file: 'Sizoo',
  x: 584.47,
  z: -114.07,
  yaw: 0.6392,
  left: -8.06,
  right: 4.25,
  sideYaw: 2.264,
};
// The club has three separate thresholds within the seven-metre facade.
export const rumba = {
  file: 'Rumba',
  x: -3.89,
  z: 121.64,
  yaw: -0.385,
  left: -3.59,
  right: 3.58,
  door: -1.27,
  pop: 2.38,
};
// Krakenstraat 8. The awning continues over the grid window next door.
export const nachtuil = {
  file: 'Nachtuil',
  x: -40.61,
  z: 227.7,
  yaw: -0.3194,
  left: -2.84,
  right: 2.85,
  door: -2.132,
  side: -3.69,
};
// The double door at Lakenweversstraat 1 faces the opposite direction
// to the signed passage between Casa Mia and Wabi Sabi on Muntstraat.
export const tajMahal = {
  file: 'TajMahal',
  x: 59.62,
  z: 205.1,
  yaw: -0.3357,
  left: -3.56,
  right: 3.64,
  door: -2.296,
};
export const tajPassage = {
  file: 'TajPassage',
  x: 64.815,
  z: 164.595,
  yaw: 2.8935,
  left: -1.15,
  right: 1.15,
};
// Both shutters of the small corner building face away from the party
// walls. The Parijsstraat side runs 0.41 m out of square over 3.93 m.
export const lama = {
  file: 'Lama',
  x: -163.58,
  z: 273.11,
  yaw: 2.7404,
  left: -2.265,
  right: 2.3,
  depth: 3.93,
};
// The side runs from -depth at the neighbour up to 0 at the corner.
export const lamaParijs = {
  ...lama,
  ...frontPoint(lama, lama.left, 0),
  yaw: lama.yaw - 1.466,
  left: -lama.depth,
  right: 0,
};
// Number 2 faces the narrow street. The tank and enamel sign face
// Vaartstraat on the slightly splayed eastern return.
export const boule = {
  file: 'InDenBoule',
  x: 70.98,
  z: -166.22,
  yaw: 0.3508,
  left: -3.85,
  right: 5.46,
  door: -0.194,
  depth: 6.468,
};
export const bouleSide = {
  ...frontPoint(boule, boule.right, 0),
  yaw: boule.yaw + Math.atan2(6.45, 0.43),
};
// The painted bevel at the west end meets a lower garden wall.
export const bouleBevel = {
  ...frontPoint(boule, boule.left, 0.052),
  yaw: boule.yaw - Math.atan2(1.402, 1.81),
};
export const bouleWall = {
  ...frontPoint(boule, -5.66, -1.35),
  yaw: boule.yaw - Math.atan2(5.386, 3.43),
};
// Andreas Vesaliusstraat 16. A separate door on the left serves
// the upper floors. Only the right-hand entrance carries a laundry sign.
export const superClean = {
  file: 'SuperClean',
  x: 329.89,
  z: 720.61,
  yaw: 0.8774,
  south: -8.15,
  left: -2.834,
  right: 2.793,
  north: 8.38,
  signLeft: -1.438,
  door: 0.711,
  lobby: -2.042,
};
// Janseniusstraat 10. Only the sectional door carries the name.
// Number 10 and the pedestrian entrance belong to the recess on its left.
export const nectar = {
  file: 'Nectar',
  x: -459.63,
  z: 502.25,
  yaw: -0.1293,
  left: -3.056,
  right: 3.066,
  door: -1.894,
  garage: 1.207,
  west: -8.563, // adjoining grey brick house, no. 12
  east: 9.751, // paired garage and entrance, no. 8
  eastDoor: 8.561,
};
// Tessenstraat 1A. The survey spans the apartment lobby on the left
// and part of the next shop. The barber occupies the central 4.55 m.
export const artBarber = {
  file: 'ArtBarber',
  x: -504.07,
  z: -121,
  yaw: 1.5247,
  left: -4.254,
  shopLeft: -2.129,
  right: 2.426,
  door: -0.829,
  post: 2.492,
};
// Tervuursestraat 10. The frosted left door is separate from the
// wine shop, whose entrance lies to the right of the window display.
export const rebost = {
  file: 'LoRebost',
  x: -809.53,
  z: 60.01,
  yaw: 1.3196,
  left: -2.644,
  right: 2.638,
  door: 1.027,
  returnDepth: 1.61,
};
// Number 2 and its lower meeting hall face Groenveldstraat. The narrow
// corner window separates them from the long Tervuursesteenweg frontage.
export const groenveld = {
  file: 'Groenveld',
  x: -1211.76,
  z: 340.73,
  yaw: 1.989,
  left: -9.87,
  right: 6.75,
  door: 1.418,
  depth: 12.116,
  screen: 6.328,
};
export const groenveldSide = {
  ...frontPoint(groenveld, 8.01, -1.15),
  yaw: groenveld.yaw + Math.atan2(12.09, 0.79),
};
export const groenveldCorner = {
  ...frontPoint(groenveld, groenveld.right, 0),
  yaw: groenveld.yaw + Math.atan2(1.15, 1.26),
};
// Sint-Janspoort spans the public path beside the three restaurant arches.
// U increases towards the millstone. The address marker is inside the mill.
export const abdijmolen = {
  file: 'Abdijmolen',
  x: 1004.2,
  z: 1730.95,
  yaw: -3.0847,
  left: -8.89,
  right: 12.98,
  door: -7.43,
  gate: 4.17,
  base: 27.48,
};
// The restaurant occupies all four bays of Onder den Toren. Its
// entrance is in the third, on a timber deck shared with the gable end.
export const mamaye = {
  file: 'Mamaye',
  x: -133.33,
  z: -477.21,
  yaw: -3.011,
  left: -4.5,
  right: 5.78,
  depth: 7.24,
  door: 1.683,
  base: 20.265,
};
export const mamayeGable = {
  ...frontPoint(mamaye, mamaye.left, 0),
  yaw: mamaye.yaw - Math.PI / 2,
};
// Den Tempst 13 shares its building with Sint-Barbarastraat 10. The
// window survey is centred on the three panes to the right of the door.
export const rawette = {
  file: 'Rawette',
  x: -180.48,
  z: 181.56,
  yaw: -2.0223,
  left: -12.35,
  right: 4.44,
  door: -3.955,
  depth: 20.385,
};
export const rawetteSide = {
  ...frontPoint(rawette, rawette.right, 0),
  yaw: rawette.yaw + Math.PI / 2,
};
// The survey point sits on the low workshop. The shop is next door
// under the projecting bay, with a bicycle parked to each side.
export const fietslab = {
  file: 'Fietslab',
  x: 239.52,
  z: -421.08,
  yaw: 0.5291,
  left: -28.04,
  right: 4.45,
  door: -9.6,
  gate: -0.55,
  cycles: [-13.17, -5.38],
};
// The three matching bays at number 11 have separate doors. Only the
// middle entry has an awning, with a chalkboard to its left.
export const wok = {
  file: 'WokDynasty',
  x: -381.8,
  z: 1871.26,
  yaw: 1.5596,
  left: -12.74,
  right: 6.76,
  door: -1.01,
};
// The low glazed lobby projects into the courtyard, around the
// corner from the blank wall on Edward Van Evenstraat.
export const alma = {
  file: 'Alma2',
  x: 175.205,
  z: 675.495,
  yaw: -1.0744,
  left: -4.81,
  right: 4.83,
};
// De Washoek faces the chamfer between Schapenstraat and Tervuursevest.
export const washoek = {
  file: 'Washoek',
  x: -201.71,
  z: 1174.91,
  yaw: 1.511,
  left: -6.99,
  right: 10.37,
  sideYaw: -0.363,
  doorU: -7.775,
  doorD: -1.3,
  doorYaw: 0.55575,
};
// The salon glazing runs obliquely behind the Mercatorpad arcade.
// Its door sits in the eastern bay beyond the wall lamp.
export const lagratcia = {
  file: 'Lagratcia',
  x: -221.53,
  z: -297.2,
  yaw: -0.0471,
  left: -13.05,
  right: 4.47,
  door: 0.63,
  plinth: -7.095,
};
// Number 14 keeps the iron gate between the tall window and triple light.
export const wiering = {
  file: 'Wiering14',
  x: -162.47,
  z: 58.91,
  yaw: 1.1468,
  left: -4.35,
  right: 4.44,
  door: -0.63,
};
// The 4.52 m elevation on Sint-Lambertusstraat carries the blade sign.
// The restaurant entrance faces Heverlee station across the corner.
export const seinhuis = {
  file: 'Seinhuis',
  x: -399.81,
  z: 1905.34,
  yaw: 2.924,
  left: -2.25,
  right: 2.27,
  doorU: -3.96,
  doorD: -4.01,
};

export function seinhuisSteps(across: number, out: number) {
  return frontPoint(seinhuis, seinhuis.doorU + (across - out) / Math.SQRT2, seinhuis.doorD + (across + out) / Math.SQRT2);
}

// The signed door is in bay two of the former miller's house.
// The adjoining warehouse turns towards the silos at its right edge.
export const maakleerplek = {
  file: 'Maakleerplek',
  x: 334.68,
  z: -757.35,
  yaw: -2.8875,
  left: -4.79,
  right: 4.44,
  door: -1.32,
  millYaw: 2.805,
};
// Blijde-Inkomststraat 31A is the second display from the corner.
// Keep the survey point over the same pavement as the long block.
export const medina = {
  file: 'Medina', x: 646.53, z: 381.56, yaw: -0.7067,
  left: -15.447, right: 24.317, depth: 6.248,
  window: -10.346, door: -6.531, jamb: -5.942,
};
// Craenendonck 3–7. The supermarket fascia bridges the two buildings
// on the right. All three elevations load together at the number 5 pin.
export const craenendonck = {
  file: 'Craenendonck', x: -93.39, z: -171.42, yaw: 2.569,
  left: -13.159, join: -3.353, right: 7.927, depth: 10.959,
  night: -5.605, ramp: -1.616, steps: 2.072,
};
// Keep the survey point on the workshop. Number 2 and its three
// signs face the junction, across the shorter wall of the same block.
export const craquele = {
  file: 'Craquele',
  x: 13.5,
  z: -209.44,
  yaw: -2.9162,
  left: -6.13,
  right: 4.43,
  end: { x: 8.3125, z: -205.09375, yaw: -1.8267394627995788 },
  board: -1.16,
};
// Number 6A at Jules Vandenbemptlaan has the green door on the
// left. Its two dining windows stop at the taller Boardhouse portal.
export const voltaire = {
  file: 'Voltaire',
  x: -642.98,
  z: 1831.83,
  yaw: 0.6747,
  left: -7.36,
  right: 18.94,
  door: -5.13,
  portal: 4.52,
};
// The corner showroom is addressed on Werkhuizenstraat. The doors
// face Diestsesteenweg and Blauwputplein.
export const lucien = {
  file: 'LucienKing',
  x: 1382.99,
  z: -426.04,
  yaw: -1.4396,
  left: -4.81,
  right: 15.44,
  door: -2.16,
  plazaDoor: 3.82,
  base: 28.947,
};
// The right unit of this glass wall meets the station passage.
// The separate door to the left is beside the stairs to Martelarenlaan.
export const vanDeMoer = {
  file: 'VanDeMoer',
  x: 1148.55,
  z: -252.52,
  yaw: -3.018,
  left: -10.33,
  right: 4.82,
  join: -3.64,
  door: 3.35,
};
// The entrance is on Justus Lipsiusstraat. The three showroom
// bays face Ravenstraat around the right corner.
export const designDistrict = {
  file: 'DesignDistrict',
  x: 760.92,
  z: 20.47,
  yaw: 2.4525,
  left: -8.55,
  right: 5.64,
  depth: 13.75,
  door: 0.88,
};
// Jozef II-straat 1 in July 2023. The entrance faces across the
// junction, on a 1.92 m diagonal between the two larger windows.
export const rosetta = {
  file: 'Rosetta',
  x: 793.81,
  z: 188.57,
  yaw: -0.6423,
  left: -5.83,
  right: 9.03,
  doorU: -5.155,
  doorD: -0.695,
  doorAngle: -Math.atan2(1.37, 1.35),
};
// Number 60 uses the wide left opening. Keep the house door and
// the shuttered window on the right in the same brick elevation.
export const weldadigheid = {
  file: 'Weldadigheid',
  x: 254.02,
  z: 1035.39,
  yaw: -0.8485,
  left: -6.42,
  right: 4.45,
  door: -3.455,
  depth: 3.38,
  house: 2.98,
};
// The window survey identifies the modern apartment at 193. The
// pharmacy is one building farther west, below the balcony at 191.
export const parkpoort = {
  file: 'Parkpoort',
  x: 516.86,
  z: 1218.36,
  yaw: -2.6519,
  left: -2.76,
  join: 2.745,
  right: 9.16,
  steps: 4.13,
  door: 6.99,
};
// The right half of the painted gate leads to bicycle parking.
// Keep the front door and window of the house separate from the passage.
export const coureur = {
  file: 'Coureur',
  x: 2102.02,
  z: -1108.11,
  yaw: 2.2012,
  left: -4.31,
  right: 4.27,
  door: -1.762,
  depth: 6.32,
  house: -0.051,
  window: 2.161,
};
// Jean-Baptiste Van Monsstraat 127 and Diestsevest 91 share a single
// entrance on the 2.04 m chamfer, to the right of the survey marker.
export const vleugels = {
  file: 'Vleugels',
  x: 742.9,
  z: -531.15,
  yaw: 0.6997,
  left: -4.4,
  right: 6.07,
  doorU: 5.005,
  doorD: -0.885,
  doorAngle: Math.atan2(1.39, 1.49),
};
// Numbers 3 and 5 share one wall. The tile runs due west, one degree
// away from the original shop survey along Pakenstraat.
export const delendeker = {
  file: 'Delendeker',
  x: 778.51,
  z: 1913.28,
  yaw: 3.1226,
  wall: { x: 778.53125, z: 1913.1875, yaw: Math.PI },
  left: -5.65625,
  right: 5.65625,
  garage: -3.94,
  home: -1.85,
  door: 2.43,
};
// The street wall of number 60 is the bus shelter. The chip shop
// faces the court on the left under the return of the same canopy.
export const giraffe = {
  file: 'Giraffe',
  x: 2042.47,
  z: 113.35,
  yaw: -0.8682,
  left: -4.31,
  right: 4.26,
  front: -1.58,
  side: -2.89,
  depth: 7.78,
  door: -5.51,
};
// Number 24 has a glazed bakery entrance at the left of the curved
// counter and a separate covered approach to the right-hand door.
export const lembrechts = {
  file: 'Lembrechts',
  x: 1310.97,
  z: -760.5,
  yaw: -1.2885,
  left: -3.04,
  right: 2.98,
  door: -1.243,
  house: 1.932,
  depth: 2.47,
  base: 23.269,
};
// Wilsele, Pastoor Legrandstraat 45. The entrance faces the
// bicycle court. Its west wing projects towards the pavement.
export const celis = {
  file: 'Celis',
  x: 190.94,
  z: -1857.97,
  yaw: 2.946,
  left: -5.67,
  right: 4.72,
  door: 1.91,
  wing: 5.55,
  end: 10.91,
};
// Middelweg 52. The survey is centred on the rendered house. Include
// the single-storey wing to its south and the sign by the driveway.
export const herbrand = {
  file: 'Herbrand',
  x: -595.44,
  z: 2354.81,
  yaw: 1.4753,
  left: -9.93,
  right: 4.45,
  door: 2.98,
  pole: 9.17,
  edge: 5.42,
};
// Number 62, Herent. Two windows face Onze-Lieve-Vrouwplein.
// The wooden shop door cuts across the corner with Van Bladelstraat.
export const colpaert = {
  file: 'Colpaert',
  x: -1897.05,
  z: -3041.38,
  yaw: 1.7427,
  left: -6.60,
  corner: 4.44,
  side: 6.11,
  setback: 0.86,
  end: 7.30,
  depth: 7.01,
  doorU: 5.275,
  doorD: -0.43,
  doorAngle: Math.atan2(0.86, 1.67),
  sideAngle: Math.atan2(6.15, 1.19),
};
// Slachthuislaan 1. The original survey picked the east wall of the
// complex. The laundry faces south inside its east-west passage.
export const sunWash = {
  file: 'SunWash',
  x: -707.03,
  z: 609.89,
  yaw: 1.4602,
  arch: -19.2,
  door: -7.54,
  front: -16.88,
  gallery: -26.12,
  north: 6.09,
  south: -44.41,
};
// Gemeenteplein 10. Separate entrances flank the display. The grocery
// is the one on the left, below the projecting red sign.
export const sar = {
  file: 'Sar',
  x: 2057.05,
  z: -1229.82,
  yaw: 1.2137,
  left: -2.417,
  right: 2.47,
  door: -1.713,
  house: 1.644,
  board: 0.923,
};
// Schoolstraat 18, Herent. Include the glazed stairs beside the shop.
export const openBakker = {
  file: 'OpenBakker',
  x: -1710.58,
  z: -3007.52,
  yaw: 1.4469,
  left: -4.46,
  shopLeft: -2.83,
  right: 7.1,
  door: 2.365,
};

// Belle-Vue Shop. The window pin faces the square, but the shutter
// and fascia run diagonally across the corner with Karel Schurmansstraat.
export const belleVue = {
  file: 'BelleVue',
  x: 1274.97,
  z: -64.71,
  yaw: -0.948,
  left: -3.27,
  turn: -1.94,
  doorU: -2.605,
  doorD: -0.735,
  doorAngle: -Math.atan2(1.47, 1.33),
  corner: 8.01,
  right: 9.88,
  depth: 9.16,
  pole: 5.518,
};
// Désiré Mellaertsstraat 123. The 8.8 m survey sits slightly to
// the right of the wall centre and turns 1.21° past the tile edge.
export const multipharma = {
  file: 'Multipharma',
  x: 2425.6,
  z: -160.42,
  yaw: -0.604,
  wall: { x: 2425.28125, z: -160.53125, yaw: Math.atan2(-5.5625, 8.4375) },
  left: -5.053,
  right: 5.053,
  door: 0.673,
  posts: [-2.57, 0.471, 4.528],
  kerb: 1.945,
};

// Vilvoordsebaan 40A. The roundabout side opens out behind the
// front corner before turning back at the second poster.
export const fietsenBram = {
  file: 'FietsenBram',
  x: -3814.58,
  z: -2575.63,
  yaw: 3.1033,
  left: -4.46,
  right: 4.83,
  door: -2.812,
  depth: 2.238,
  sideAngle: Math.atan2(10.4, 3.55),
  outline: [[-4.46, 0], [4.83, 0], [8.38, -10.4], [9.21, -10.79], [6.21, -17.16], [-4.32, -17.25]],
};

// Warotstraat 4. One sign spans a house and the old stepped gable.
// The ramp leads to the right leaf of the doorway beneath the J.
export const smederij = {
  file: 'Smederij',
  x: -4088.13,
  z: -2011.59,
  yaw: -0.3459,
  left: -4.46,
  right: 6.85,
  door: 5.57,
  base: 35.757,
};

// Termerestraat 2D. The street glazing has no entrance. The public
// door faces the path on the right, under the lower brick wing.
export const pharmacare = {
  file: 'Pharmacare',
  x: -4287.46,
  z: -1550.37,
  yaw: -1.9856,
  left: -4.24,
  right: 9.277,
  window: -1.065,
  depth: 14.234,
  doorU: 7.397,
  doorD: -1.769,
  rack: [-4.431, -3.739, -3.047, -2.355, -1.663],
  pole: 11.314,
};
// Paul Delvauxwijk 1. The shop door faces across the cut corner.
// The dark door further up the lane belongs to the upper floors.
export const delvaux = {
  file: 'Delvaux',
  x: -608.72,
  z: -485.9,
  yaw: 2.8934,
  left: -3.13,
  right: 3.19,
  join: 6.34,
  window: -1.636,
  lobby: 1.371,
};
export const delvauxCut = {
  ...frontPoint(delvaux, -3.7, -0.735),
  yaw: delvaux.yaw - Math.atan2(1.45, 1.14),
  width: Math.hypot(1.45, 1.14),
};
export const delvauxSide = {
  ...frontPoint(delvaux, -5.11, -3.89),
  yaw: delvaux.yaw - Math.atan2(4.86, 1.68),
  width: Math.hypot(4.86, 1.68),
};

// Move only the tree rooted in front of the diagonal entrance to the
// small bed on Donkerstraat. Tree tile coordinates are sixteenths of a metre.
export const delvauxTree = { x: -602.0625, z: -483.3125 };
export function shiftDelvauxTree(data: Int16Array, cx: number, cz: number, ground: (x: number, z: number) => number) {
  if (cx !== -500 || cz !== -500) return;
  for (let j = 0; j < data.length; j += 4) {
    if (data[j] !== -1668 || data[j + 2] !== 254) continue;
    const { x, z } = delvauxTree;
    data[j] = (x - cx) * 16;
    data[j + 1] = Math.round(ground(x, z) * 16);
    data[j + 2] = (z - cz) * 16;
    data[j + 3] = 49;
    break;
  }
}
// The tile squares two attached houses to the road. Use the GRB join
// beneath the change in roof height as the origin on the real wall.
export const nieuwRoute = {
  file: 'NieuwRoute',
  x: -4226.92,
  z: 4162,
  yaw: 0.6282,
  wall: {
    x: -4229.93934,
    z: 4164.15605,
    yaw: 0.76643124,
  },
  corner: -9.41,
  shopLeft: -5.62,
  door: -4.18,
  sign: -0.31,
  shopRight: 3.78,
  garage: 5.37,
  end: 7.33,
};
export const nijvelseCorner = {
  ...frontPoint(nieuwRoute.wall, nieuwRoute.corner, 0),
  yaw: nieuwRoute.wall.yaw - Math.atan2(2.42, 1.723),
  width: Math.hypot(2.42, 1.723),
};

// This corner is outside the detailed wall grid. Recover only the strip
// of paving in front of the two measured faces in the coarse grid.
export function nijvelsePavement(x: number, z: number) {
  const { wall, corner, end } = nieuwRoute;
  if (Math.abs(x - wall.x) > 12 || Math.abs(z - wall.z) > 12) return false;
  const c = Math.cos(wall.yaw), s = Math.sin(wall.yaw);
  const u = (x - wall.x) * c - (z - wall.z) * s;
  const d = (x - wall.x) * s + (z - wall.z) * c;
  return u >= corner && u <= end && d >= 0.68 && d <= 2.38;
}

// Kouterstraat 29, Herent. The two balconies share the wide
// entrance beam. The southwest shop windows follow the angled side.
export const louis = {
  file: 'LouisHerent',
  x: -2274.4,
  z: -2384.21,
  yaw: 1.0309,
  left: -4.47,
  right: 8.06,
  door: -1.254,
  west: -Math.atan2(45.36, 24.35),
  posts: [4.227, 5.719, 7.211],
  flag: { u: 4.539, d: 9.672 },
};

// The garage entry at Waversebaan 199 now carries the same circular
// FØMAR sign as the gable and entrance at Wijngaardlaan 2C.
export const fomar = {
  file: 'Fomar',
  x: -736.82,
  z: 2173.31,
  yaw: -2.1916,
  left: -3.003,
  join: 2.998,
  right: 8.869,
  door: 1.781,
  side: -5.377,
  garage: -12.715,
  slope: 0.08845,
  stops: [-1.479, -3.86, -6.241, -8.622],
  kerb: [-4.396, -6.591, -8.786],
};

// Jodenstraat 4. The entrance under the short canopy shares a
// shopfront with the tall corner building on Schrijnmakersstraat.
export const deBlick = {
  file: 'DeBlick', x: 12.56, z: -58.87, yaw: -0.6225,
  left: -9.77, join: -1.61, right: 1.61, door: 0.706,
};
export const deBlickSide = {
  ...frontPoint(deBlick, deBlick.left, 0), yaw: deBlick.yaw - Math.atan2(8.46, -1.08),
};

// Schrijnmakersstraat. Retain the survey anchors, which are off-centre
// at both addresses. Only the left portal of number 17 is open.
export const barboek = {
  file: 'Barboek', x: 41.67, z: -121.8, yaw: 0.4766,
  left: -4.579, right: 9.33, entrance: -2.968, depth: 12.468,
};
export const tMore = {
  file: 'TMore', x: 78.68, z: -143.13, yaw: 0.5318,
  left: -3.556, right: 4.491, entrance: -0.28, depth: 8.431,
};

// Vlamingenstraat 72C. The survey pin is on the party wall. Follow
// both projecting houses back to the three leaves in the recess.
export const loempia = {
  file: 'Loempialand', x: 271.9125, z: 479.5495, yaw: 0.6287,
  left: -1.899, right: 1.898, door: -0.898, depth: 8.541,
  pin: [272.01, 475.87] as const,
  edge: [[-6.278, 1.173], [-2.023, 1.45], [-1.899, 0], [1.898, 0], [1.727, 1.637], [7.115, 1.905]],
};

// Guzzi, Frederik Lintsstraat 5. The door is offset towards the grey gate.
export const guzzi = {
  file: 'Guzzi', x: 284.94, z: 504.18, yaw: -1.224,
  left: -4.468, right: 5.493, door: 1.368, depth: 10.83,
};

// The former post office. Kruidvat occupies the paired arches
// under the corner tower. The steps at number 2 are farther west.
export const postKruidvat = {
  file: 'PostKruidvat', x: 29.6, z: -46.86, yaw: -0.6131,
  left: -19.24, right: 4.45, door: 2.118, steps: -17.701, side: 2.542, end: 15.186,
};
export const postSide = {
  ...frontPoint(postKruidvat, postKruidvat.right, -0.02), yaw: postKruidvat.yaw + Math.atan2(38.53, 3.61),
};

// The second Lucien shop has an open forecourt on Diestsevest. The
// width includes the grille and upper-floor stair in the white facade.
export const lucienVest = {
  file: 'LucienVest', x: 751.01, z: -585.2, yaw: -1.013,
  left: -7.89, right: 7.17, door: 2.45, recess: -4.137,
  bayLeft: -0.472, bayRight: 6.338, depth: 5.313,
};
export const midas = {
  file: 'Midas', x: 757.43, z: -575.65, yaw: -0.9227,
  left: -4.35, right: 4.35, door: 0.94, recess: -2.218,
  bayLeft: -1.367, bayRight: 3.677, depth: 7.308,
};
export const diestsevestSites = [lucienVest, midas];

// The restaurant sits 1.4 m behind the neighbouring pub. Their walls
// follow slightly different bearings on this pedestrian lane.
export const ristoranteRossi = {
  file: 'RistoranteRossi', x: 27.02, z: 259.71, yaw: 2.9367,
  left: -4.13, right: 4.17, door: 0.076,
};
export const thomasStapleton = {
  file: 'ThomasStapleton', x: 40.39, z: 261.6, yaw: 2.8786,
  left: -5.81, right: 9.39, door: 3.712, sideDoor: 6.108,
};
export const standonckSites = [ristoranteRossi, thomasStapleton];

// The corner at number 2 presents five bays on Rijschoolstraat and four
// on Vaartstraat. Ivy follows the garden wall up to the school gate.
export const galerieLouisPierre = {
  file: 'GalerieLouisPierre', x: 137.24, z: -110.22, yaw: -2.4713,
  left: -9.19, right: 5.713, door: -6.941, garden: -28.96, gate: -25.724,
};
export const louisPierreSide = {
  x: 136.78125, z: -103.15625, yaw: -0.719379, left: -5.359, right: 5.359,
};

// The former art pin belongs to Tweebronnen. The entrance canopy
// between the two runs of low windows faces the same street as number 2.
export const tweebronnen = {
  file: 'Tweebronnen', x: 183.41, z: -146.62, yaw: -2.4731,
  left: -11.28, right: 29.83, door: 8.43, garage: -9.306, passage: 26.984,
};

// Keep the two returns of the entry walkable, including the recess
// behind the flanking window strips. The bicycle passage ends at a gate.
export const tweebronnenRecesses = [
  { u: tweebronnen.door, half: 2.071, d: -2.251 },
  { u: tweebronnen.passage, half: 1.644, d: -5.482 },
];

// The square at Dirk Boutslaan. Number 7 has a long window on the avenue.
// The recessed entrance faces Pensstraat, just around the corner.
export const harvestClub = {
  file: 'HarvestClub', x: -42.03125, z: -25.34375, yaw: 2.53906, half: 6.562, door: 2.925,
};
export const harvestSquare = { x: -39.09375, z: -18.0625, yaw: 0.964796, half: 4.334 };
export const styleTime = {
  file: 'StyleTime', x: -50.09375, z: -30.9375, yaw: 2.52693, half: 3.251,
};

// The former ice-cream pin landed on the GVE windows. The sign of
// number 8 is one plot farther north, past the chamfered office door.
export const immoGve = {
  file: 'ImmoGve', x: -24.96875, z: -37.90625, yaw: 0.964029, half: 3.233,
};
export const immoDirk = { x: -33.125, z: -37.34375, yaw: -0.617756, half: 4.37 };
export const immoEntry = { x: -28.1875, z: -35.03125, yaw: 0.157769, half: 1.392 };
export const moochie = {
  file: 'Moochie', x: -21.46875, z: -44.15625, yaw: 1.13894,
  half: 3.957, door: -0.316, flat: 2.996, board: 1.147, bin: -3.135,
};

// Keep the survey keys for the original windows separate from the
// current tenants. In particular, the two names for Harvest Club used
// to occupy opposite ends of two adjoining buildings on the avenue.
export const layensSites = [
  { pin: [-40.32, -24.17], name: 'Harvest Club', trade: 'clothes', walls: [harvestClub, harvestSquare] },
  { pin: [-50.1, -30.96], name: 'Style Time', trade: 'hairdresser', walls: [styleTime] },
  { pin: [-33.11, -37.35], name: 'GVE Immo', trade: 'estate_agent', walls: [immoGve, immoDirk, immoEntry] },
  { pin: [-25, -37.91], name: 'Moochie', trade: 'ice_cream', walls: [moochie] },
] as const;

// Heilige-Geeststraat 41. The central door faces the frituur. The large
// lettered window turns into Bankstraat beyond the narrow corner pane.
export const dewit = {
  file: 'Dewit', x: -820.13, z: 431.87, yaw: -1.6791,
  left: -1.94, right: 1.95, end: 6.389, door: -0.107, cabinet: 2.574,
};
export const dewitChamfer = {
  ...frontPoint(dewit, dewit.left, 0.02), yaw: dewit.yaw - Math.atan2(1.84, 1.65),
};
export const dewitSide = {
  ...frontPoint(dewit, -3.59, -1.82), yaw: dewit.yaw - Math.atan2(9.89, -0.81),
};

// Heilige-Geeststraat 102. Both doors sit under one white upper floor.
export const grotteke = {
  file: 'Grotteke', x: -832.02, z: 435.16, yaw: 1.4641,
  start: -7.559, left: -2.54, right: 2.51, end: 9.44, door: 0.678, flat: 1.83,
};

// Groenstraat 97–99. Two entrances sit behind square steel posts.
export const excelsior = {
  file: 'Excelsior', x: -239.52, z: 1975.06, yaw: -1.4575,
  left: -8.824, right: 5.083, end: 9.83, reveal: -4.911, inset: 1.552,
  door: -4.182, second: 0.815, garage: 3.282, posts: [-1.794, 1.391, 4.857],
};

// Groenstraat 127. Only the left opening is a laundry. Number 129
// and the flat entrance share the grey wall and the white top floor.
export const ecoWash = {
  file: 'EcoWash', x: -235.72, z: 2067.25, yaw: -1.6234,
  start: -8.191, left: -4.065, right: 7.705, end: 13.223, door: -2.296, academy: 3.779, flat: 6.559,
};

// Frederik Lintsstraat 162. The café window faces Brabançonnestraat.
// The door is on the narrow facet between it and the cellar grille.
export const reynaert = {
  file: 'Reynaert', x: 453.77, z: 1019.43, yaw: 0.8703,
  left: -9.33, turn: 3.439, door: 1.364, corner: 6.067, end: 8.509,
};
export const reynaertEntry = {
  ...frontPoint(reynaert, reynaert.turn, 0.018), yaw: reynaert.yaw + Math.atan2(0.734, 2.628),
};
export const reynaertSide = {
  ...frontPoint(reynaert, reynaert.corner, -0.716), yaw: reynaert.yaw + Math.atan2(2.561, 2.442),
};
export const reynaertHouse = {
  ...frontPoint(reynaert, reynaert.end, -3.277), yaw: reynaert.yaw + Math.atan2(3.512, 4.069),
};

// Brabançonnestraat 117. The former shop faces Frederik Lintsstraat.
// Its doorway is under the oriel, around the corner from the white doors.
export const clubMet = {
  file: 'ClubMet', x: 459.24, z: 1030.52, yaw: -2.2709,
  left: -4.055, seam: 4.059, right: 9.99, offset: -0.029, end: 0.152,
  sideYaw: -Math.atan2(4.37, 2.864), door: -2.717, homes: [-1.017, 5.273],
  returnEnd: -20.456,
};

export const clubMetSide = {
  ...frontPoint(clubMet, clubMet.left, clubMet.offset), yaw: clubMet.yaw + clubMet.sideYaw,
};

// Arnould Nobelstraat. Two entrances in the same projecting block.
export const gloria = {
  file: 'Gloria', x: 928.19, z: 245.54, yaw: -2.2562,
  left: -19.836, right: 16.76, rearLeft: -21.084, rearRight: 13.023,
  door: -9.795, hall: 3.509, inset: 1.87, column: -2.847,
};

// Heerstraat 9. The salon and garage share one narrow gable.
// The front door of the house sits behind the projecting garage.
export const hairConcept = {
  file: 'HairConcept', x: -1442.19, z: -2507.26, yaw: -1.6425,
  left: -2.996, right: 8.969, corner: 2.958, depth: 15.942,
  inset: 4.132, door: -0.812, house: 3.742,
};

// Pleinstraat 8, Holsbeek. The address point is in the brick house.
// The salon occupies the detached, flat-roofed volume on its left.
export const naturel = {
  file: 'Naturel', x: 1643.13, z: -3542.22, yaw: -0.8924,
  left: -3.228, right: 3.263, depth: 3.018, door: 2.386,
};

// Peter Benoitlaan 29. Keep the original display anchor. Measure
// the bevel and both rows of windows from the tile's square corner.
export const allure = { file: 'Allure', x: 1617.69, z: 449.72, yaw: 0.7339 };
export const allureWall = {
  x: 1613.1875,
  z: 453.75,
  yaw: Math.atan2(8.5, 9.9375),
  width: Math.hypot(8.5, 9.9375),
  depth: 9.043,
  cut: 1.554,
  arch: 7.873,
  bollards: [[-2.384, 0.618], [-0.074, 2.597]],
};

// Mezenlaan 1. The salon door returns behind the round pier between
// the two displays. The residential entrance is in the parking bay.
export const estilo = {
  file: 'Estilo',
  x: -341.69,
  z: 2245.88,
  yaw: 2.529,
  left: -3.988,
  right: 11.032,
  door: { u: -4.379, d: -0.737 },
  turn: -Math.atan2(1.437, 0.781),
  road: -Math.atan2(2.388, 1.602),
};

// Kapelstraat 20. The former stable bends north of the low door.
// The taller gable facing the road has no windows.
export const vertier = {
  file: 'Vertier',
  x: -1580.17,
  z: -4721.44,
  yaw: -1.8052,
  left: -14.388,
  bend: -4.435,
  north: -Math.atan2(3.471, 9.953),
  right: 7.708,
  door: -2.874,
  posts: [[-12.596, -1.193], [-8.941, 0.145], [-5.204, 1.073], [6.778, 1.514]],
  pole: 3.809,
};

// Schoolbergenstraat 218. The pub door is set back on the diagonal
// between the narrow road window and the three bays on the square.
export const kastaar = {
  file: 'Kastaar',
  x: 3402.68,
  z: -1637.94,
  yaw: 2.854,
  left: -3.588,
  right: 3.573,
  door: { u: -4.61, d: -1.018 },
  turn: -Math.atan2(2.067, 2.045),
  picnics: [-2.656, -5.514, -8.371, -11.228],
  tables: [-3.868, -7.556, -11.383],
  posts: [[-10.152, -1.113], [-12.097, -1.411], [-14.062, -1.736],
    [-15.933, -2.146], [-16.702, -3.711], [-15.614, -5.654], [-14.57, -7.431]],
};

// Paardenstraat 13. The four green bays project to either side of
// the recessed entrance. The two-sided sign faces along the street.
export const moeys = {
  file: 'Moeys',
  x: -4806.26,
  z: 1956.55,
  yaw: -1.2613,
  left: -10.026,
  right: 10.511,
  door: 0.242,
  sign: 7.974,
  gate: -7.313,
};

// Neringenweg 3106. The original storefront record points at the
// angled Volvo Selekt showroom across the driveway at number 3102.
export const motoutlet = {
  file: 'Motoutlet',
  x: 1310.08148,
  z: 3502.00065,
  yaw: 1.128721356,
  left: -8.575,
  right: 8.575,
  boels: -21.2275,
  door: -4.02,
  rails: [-4.987, -3.053],
  selekt: { x: 1317.12, z: 3463.94, yaw: 2.0874 },
};

// Gebroeders Massantstraat 46. The glazed door is the broad leaf
// to the right of a fixed sidelight, between two raised windows.
export const flyBikes = {
  file: 'FlyBikes',
  x: -2131.09,
  z: -2971.31,
  yaw: -2.9357,
  left: -5.51,
  right: 4.95,
  door: -0.417,
};

// Ten Halve, Karrestraat 12. The two public approaches face the
// garage and the separate shelter on the other side of the drive.
export const tenHalve = {
  file: 'TenHalve',
  x: -1176.01,
  z: -4170.36,
  yaw: 1.714,
  left: -5.10,
  right: 4.39,
  garage: -3.147,
  board: { u: 0.237, d: 8.837 },
};
export const halveShelter = {
  ...frontPoint(tenHalve, -13.015, 6.915),
  yaw: tenHalve.yaw + Math.atan2(0.15, 6.15),
  width: Math.hypot(6.15, 0.15),
  depth: Math.hypot(2.98, 0.07),
};

// Jozef Pierrestraat 68. The entrance cuts across the corner.
export const hermans = {
  file: 'Hermans',
  x: 1615.56,
  z: -601.64,
  yaw: -2.4109,
  left: -2.128,
  right: 2.096,
  corner: [-3.455, -1.59],
  rear: [-0.156, -17.45],
  post: [-5.746, -0.738],
  base: 25.986,
};
export const hermansDoor = {
  ...frontPoint(hermans, (hermans.left + hermans.corner[0]) / 2, hermans.corner[1] / 2),
  yaw: hermans.yaw + Math.atan2(hermans.corner[1], hermans.left - hermans.corner[0]),
};
// Distance along Patroonschapstraat runs from the rear towards the door.
export const hermansSide = {
  ...frontPoint(hermans, hermans.corner[0], hermans.corner[1]),
  yaw: hermans.yaw + Math.atan2(hermans.rear[1] - hermans.corner[1], hermans.corner[0] - hermans.rear[0]),
  span: Math.hypot(hermans.rear[1] - hermans.corner[1], hermans.rear[0] - hermans.corner[0]),
};

// Nobelberg 51. The sign covers the shutter on the left. The
// wicket is the second of four white leaves along the other opening.
export const robberechts = {
  file: 'Robberechts', x: 3776.71, z: -4469.41, yaw: 0.0684,
  left: -4.444, right: 7.444, door: 3.778, sign: -0.972,
  rear: [2.791, -16.954],
};

// Nobelberg 4. Frituur J&S and the night shop point to a shared
// doorway in the inset frontage between the two projecting corners.
export const nobelberg = {
  file: 'Nobelberg',
  x: 4057.43,
  z: -4495.91,
  yaw: 1.958,
  left: -2.47,
  right: 2.43,
  door: -1.087,
  notice: 1.355,
  bollards: [[-13.86, 5.19], [-9.543, 8.78], [-5.491, 6.552], [-2.149, 5.042], [-0.979, 4.549], [3.427, 0.989]],
};

// An outer grid cell covers the walk up to the shared entrance and
// the rack. Only open pavement in front of those two measured walls.
export function nobelbergPavement(x: number, z: number) {
  const { yaw, left, right } = nobelberg;
  const dx = x - nobelberg.x, dz = z - nobelberg.z;
  if (Math.abs(dx) > 8 || Math.abs(dz) > 8) return false;
  const u = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const d = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  if (u >= left + 0.53 && u <= -0.164 && d >= 0.641 && d <= 2.67) return true;
  return u >= -5.24 && u <= right && d >= 1.316 && d <= 2.677;
}

// Blandenstraat 60. Two recessed glass bays sit between a bread
// machine under a small hood and the garage beside the drive.
export const kempeneers = {
  file: 'Kempeneers',
  x: 1995.96,
  z: 4818.85,
  yaw: 1.287,
  left: -4.46,
  right: 9.365,
  door: 1.84,
  depth: 0.864,
  base: 69.188,
};

// Brusselsestraat 220, 202 and 182–184. Local x increases downhill.
// The drives beside the displays pass under the first floor.
export const maes = {
  file: 'Maes',
  x: -751.1, z: -196.25, yaw: -0.5331,
  left: -7.54, right: 4.65,
  walls: [
    [-11.59, -0.06, -11.59, -9.41],
    [-7.54, -9.42, -7.54, -0.05],
    [-7.54, -1.7, 4.65, -1.67],
    [4.65, -1.67, 4.72, -2.44],
  ],
  piers: [-7.38, -5.01, -2.64, -0.27, 2.1, 4.47],
};
export const fikaLab = {
  file: 'FikaLab',
  x: -701.03, z: -156.8, yaw: -0.4691,
  left: -8.39, right: 3.31,
  walls: [
    [-8.93, -9.96, -9.51, -1.32],
    [-9.51, -1.32, -8.39, -0.11],
    [-8.39, -0.11, -3.35, -0.01],
    [-3.35, -0.01, 3.31, 0],
    [3.31, 0, 3.27, -1.7],
    [3.27, -1.7, 7.79, -2.18],
  ],
};
export const interBikes = {
  file: 'InterBikes',
  x: -631.18, z: -132.4, yaw: -0.3369,
  left: -13.12, right: 2.32,
  walls: [
    [-15.52, -5.98, -15.52, 0.64],
    [-13.12, -5.98, -13.12, 0.55],
    [-13.12, 0.55, -4.84, 0.43],
    [-4.84, 0.43, -4.83, 0.03],
    [-4.83, 0.03, 2.32, 0.01],
    [2.32, 0.01, 6.58, 0],
  ],
};
export const brusselsWest = [maes, fikaLab, interBikes];

// Brusselsestraat 246. The two leaves of the west door face the
// four arches across a recess, behind the straight line of the eaves.
export const docsBar = {
  file: 'DocsBar',
  x: -845.3,
  z: -246.22,
  yaw: -0.333,
  left: -5.47,
  right: 4.46,
  edge: [
    [-12.05, 0.03], [-5.47, 0.01], [-5.03, 0], [-3.54, -1.53],
    [-1.13, -1.03], [3.97, 0.01], [4.46, 0.03], [9.73, 0.15],
  ],
  tree: [-1.582, 2.552],
};

// Martelarenplaats, Linden. Number 3 has two recessed glazed bays.
// The former chip shop pin is on the narrow private house at 5.
export const nuu = {
  file: 'Nuu',
  x: 4757.41,
  z: -1747.29,
  yaw: -1.4232,
  left: -7.41,
  right: 5.57,
  edge: [
    [-9.47, -7.78], [-7.41, -0.81], [-3.52, -1.96], [-3.15, -0.86],
    [-0.15, -0.9], [-0.36, -1.63], [4.09, -2.91], [4.58, -1], [5.57, -1],
  ],
  terrace: [-6.43, -4.17, -1.894],
};
export const frietverslinder = {
  file: 'Frietverslinder',
  ...frontPoint(nuu, 7.635, -1.425),
  yaw: nuu.yaw,
  width: Math.hypot(4.13, 0.85),
  // Both façades measured from the Nuu. pin.
  edge: [[5.57, -1], [9.7, -1.85], [13.95, -2.75]],
};

// Vlamingenstraat 2. Include the missing corner of Tiensestraat
// 96 in the same frame so the stonework and two roofs can meet.
export const printingShop = {
  file: 'PrintingShop',
  x: 420.34,
  z: 398.88,
  yaw: 0.9702,
  left: -3.24,
  right: 3.28,
  edge: [
    [-10.26, -8.35], [-7.9, -4.41], [-3.24, 0], [3.28, 0], [16.42, 0], [17.29, -4.88], [17.99, -10.75],
  ],
};

// Boekhandelstraat. Edge coordinates run south from the travel
// agency, including the first straight bay of the Cera building.
// The shop spans themselves use their respective snapshot frames.
export const joker = {
  file: 'Joker',
  x: 84.05,
  z: 122.01,
  yaw: -2.0567,
  left: -4.18,
  right: 4.07,
  edge: [[-4.18, 0.03], [4.07, -0.02]],
};
export const pureHair = {
  file: 'PureHair',
  x: 81.27,
  z: 127.32,
  yaw: -2.0444,
  left: -1.924,
  right: 1.886,
  edge: [[4.07, -0.02], [7.88, 0], [18.1, -0.07]],
};


// Albert Woutersstraat 13B, GRB 2904997. Turn the frame along
// the footway instead of following a single chord of the round bay.
// Follow the two retaining walls of GBA 393870 below the balcony.
export const crelanDD = {
  file: 'CrelanDD',
  x: -41.32,
  z: -1576.12,
  yaw: -1.9151,
  base: 44.915639,
  left: -17.57,
  right: 6.51,
  edge: [
    [-17.57, 8.19], [-17.57, -0.72], [-11.445, -0.72], [-11.445, 8.19],
  ],
  wall: [
    [-11.445, 1.29], [-10.54, 2.19], [-9.02, 0.66], [-5.81, 0.64], [-3.74, -1.42],
    [-2.51, -0.3], [-1.6, 0.29], [-0.55, 0.29], [0.32, -0.31], [2.12, -2.14],
    [2.93, -1.4], [6.51, -5.03], [2.95, -8.55], [2.92, -12.83], [-5.93, -12.77],
    [-9.49, -16.28], [-12.72, -13], [-12.01, -12.3], [-16.05, -8.27], [-13.86, -6.12],
    [-14.49, -5.48], [-15.48, -5.47], [-15.48, -4.48], [-16.38, -3.57], [-16.38, -0.72],
  ],
};

const atWilsele = hermansLocal(crelanDD);

// Same two grades as wouters.py. Both meet the terrain at the
// pavement. The only vertical steps are behind the retaining walls.
export function wilseleLevel(x: number, z: number, ground: number) {
  const { u, v: d } = atWilsele(x, z);
  if (u < -17.57 || u >= 20 || d >= 8.2 || d <= -9) return ground;
  if (u < -11.445) {
    if (d < -0.72) return ground;
    return ground + Math.min(1, (8.2 - d) / 6.6) * (crelanDD.base - 1.06 - ground);
  }
  const bank = Math.min(1, (8.2 - d) / 4.3, (20 - u) / 12, (d + 9) / 5);
  return ground + bank * (crelanDD.base + 1.285 - ground);
}

// Eikstraat. The GRB edges run west in the frame of number 10.
// Keep the snapshot names even when the street door has no sign.
export const terEycken = {
  file: 'TerEycken',
  x: 132.95,
  z: 126.9,
  yaw: 2.8298,
  left: -2.87,
  right: 3,
  edge: [[-11.68, 0.06], [-2.87, 0.07], [3, 0.07], [9.12, 0.07]],
};
export const maHua = {
  file: 'MaHua',
  x: 102.87,
  z: 114.93,
  yaw: 2.6154,
  // Local span in the turned frame of the shop itself.
  left: -2.106,
  right: 2.36,
  edge: [[9.12, 0.07], [30.23, 1.78], [34.59, 2.75], [39.41, 3.27]],
};

// Sint-Hubertusstraat. Measure the continuous wall in the frame of
// number 3. The second model has its own origin 51 cm higher uphill.
export const demoSpel = {
  file: 'DemoSpel',
  x: -761.33,
  z: 40.67,
  yaw: 2.8947,
  left: -3.24,
  right: 3.27,
  edge: [
    [-14.24, -0.16], [-14.23, -2.94], [-3.18, -2.69],
    [-3.24, 0], [3.27, 0.05], [7.25, -0.04], [14.52, -0.01],
  ],
};
export const auFlan = {
  file: 'AuFlan',
  x: -785.6,
  z: 34.58,
  yaw: 2.896,
  left: 18.91,
  right: 29.27,
  // The door cuts across the corner, behind paired stone arches.
  edge: [
    [14.52, -0.01], [18.91, -0.18], [27.67, -0.51], [27.83, -0.74],
    [29.16, -2.11], [29.33, -2.21], [29.67, -10.69],
  ],
  pier: [29.134, -0.701],
  pump: [18.899, 1.916],
  signals: [[26.99, 1.8], [31.97, -6.09]],
};

// Rijweg 93 and 91 share a five-bay shed. Use the same dimensions
// across both meshes. Only the terrain and display origins differ.
export const fremozia = {
  file: 'Fremozia',
  x: -2040.63,
  z: -2180.12,
  yaw: -0.0365,
  left: -7.23,
  right: 7.77,
  edge: [
    [-7.23, -8.17], [-7.23, 0], [-6.71, 0], [-6.71, -2.57], [-2.49, -2.57],
    [-2.49, 0], [2.77, 0], [7.77, 0],
  ],
};
export const barFit = {
  file: 'BarFit',
  x: -2030.18,
  z: -2179.74,
  yaw: -0.0365,
  left: 7.77,
  right: 17.78,
  edge: [[7.77, 0], [13.07, 0], [13.07, -2.43], [17.36, -2.43], [17.36, 0], [17.78, 0], [17.78, -8.17]],
};
export const rijwegBeds = [
  [-2.63, -0.83, 1.94, 6.51], [7.61, 11.86, 1.77, 6.47], [17.46, 20.48, 0.41, 6.44],
];

// Ravenstraat. The sushi bar and private door share one porch.
// The brickwork over the drive at 23 continues all the way to 25.
export const tokio = {
  file: 'Tokio',
  x: 556.29,
  z: 182.4,
  yaw: 0.7321,
  left: -2.84,
  right: 2.88,
  edge: [
    [-2.84, 0], [-2.39, 0], [-2.39, -0.43], [-0.38, -2.46], [1.01, -2.46],
    [2.41, -0.43], [2.41, 0], [2.88, 0], [8.23, 0.02], [8.28, -7.18],
    [10.95, -7.21], [10.95, 0.01], [16.2, 0],
  ],
};
export const deRaaf = {
  file: 'DeRaaf',
  x: 570.65,
  z: 169.33,
  yaw: 0.7704,
  left: -3.22,
  right: 3.24,
  edge: [[-3.22, 0], [-2.85, 0], [-2.85, -0.19], [2.87, -0.19], [2.87, 0], [3.24, 0]],
};

// Kerkstraat 28. The old display covered the whole building.
// The salon sign occupies only the pier to the left of the white door.
export const frisador = {
  file: 'Frisador',
  x: -4983.38,
  z: 2058.5,
  yaw: 1.9201,
  left: -3.11,
  right: 5.86,
  edge: [
    [-3.47, -8.77], [-3.13, 0.52], [-3.11, 1.12], [5.86, 0.86], [5.63, -8.45],
  ],
  next: [[8.17, -14.3], [8.17, -8.69], [15.41, -8.76], [15.64, -14.14]],
};

// Weygenstraat 21A. The roll-up shade spans both plots.
// At the north join, 25 has two closed garage doors again.
export const xocolata = {
  file: 'Xocolata',
  x: -4655.8,
  z: 1030.38,
  yaw: 1.4269,
  left: -3.97,
  right: 12.48,
  edge: [
    [-3.95, -9.37], [-3.97, 0.04], [4.23, 0.06], [12.48, 0.08],
    [20, 0.06], [27.54, 0.04], [25.78, -9.39],
  ],
  flags: [[-7.397, 1.405], [-5.511, 1.754], [-3.784, 2.111], [-0.074, 3.039], [10.726, 3.61]],
};

// Brouwersstraat. The former salon pin spans the last bay of 5
// and the first two bays of 7. Both have a black carriage entrance.
export const brouwers = {
  file: 'Brouwers',
  x: -316.01,
  z: -307.05,
  yaw: 2.8314,
  left: -12.48,
  join: 0.68,
  right: 15.03,
  edge: [
    [-16.647, -0.123], [-12.48, 0.02], [-12.024, 0.029],
    [-12.024, -0.133], [-10.641, -0.273], [-10.641, -2.482],
    [-9.109, -2.482], [-9.109, 0.087], [-8.95, 0.09], [0.68, -0.06],
    [10.795, -0.216], [10.795, -0.432], [14.034, -0.479],
    [14.034, -0.264], [15.03, -0.28],
  ],
};

// The glass entrance of Vlinderlaan 18 lies below the projecting
// gable. The three broad steps sit left of the sloping parking bays.
export const bandagisterie = {
  file: 'Bandagisterie', x: 3169.71, z: 1716.99, yaw: 0.7895,
  left: -8.73, right: 7.27, door: -3.624, front: -1.164,
  porch: [-4.568, -2.68], posters: [-6.536, 4.262], depth: 9.04,
  steps: [-6.397, -2.248], landing: 2.329, top: 0.482,
};

const atVlinderlaan = hermansLocal(bandagisterie);

// Height relative to the shop origin. Ease over the risers on the
// left, and follow the continuous sloping bays to the right.
export function vlinderPaving(x: number, z: number, base: number, ground: number) {
  const { u, v } = atVlinderlaan(x, z);
  const { left, right, steps, landing, top, front } = bandagisterie;
  if (u < left || u > right || v < front || v > 7.72) return ground;
  if (v <= landing) return base + top;
  if (u < steps[0]) return ground;
  if (u < steps[1]) return ground + Math.max(0, 1 - (v - landing) / 1.054) * (base + top - ground);
  const toe = base + 0.21 + 0.017 * u;
  const t = (v - landing) / (7.352 - landing);
  return t < 1 ? base + top + t * (toe - base - top) :
    toe + (ground - toe) * (v - 7.352) / (7.72 - 7.352);
}

// Albert Woutersstraat 9. The right end of the white fascia
// spans the private entrance and recessed garage beside the shop.
export const pharmanema = {
  file: 'Pharmanema', x: 71.67, z: -1815.6, yaw: -2.0151,
  left: -5.06, right: 6.4, door: -0.164, front: -0.089,
  shopEnd: 2.126, garage: 4.366, garageBack: -1.353,
  cross: [9.18, 3.998], depth: 12.32,
};

// The left bay of the Van Arenbergh house is flush with number 9.
// The two rusticated window bays project into the pavement.
export const fakbar = {
  file: 'Fakbar', x: 531.41, z: 283.3, yaw: -0.705,
  left: -5.29, right: 4.46, door: -3.64, front: -0.183, sign: -1.881,
  divide: -1.98, windows: [-0.411, 2.834],
};

// Brusselsesteenweg 174 and 168. Only the middle 14.9 metres of
// the first tile carry Orient's dining-room windows and fascia.
export const orientHerent = {
  file: 'OrientHerent', x: -3791.5, z: -1293.11, yaw: -0.279,
  left: -7.48, right: 15.54, door: 7.07, depth: 13.67,
  front: -2.24, start: -5.42, end: 9.48,
  edge: [[-6.6, -13.67], [-6.6, -3.42], [-5.42, -2.24], [9.48, -2.24],
    [11.18, -2.24], [11.18, -4.97], [14.75, -4.97], [14.75, -13.67]],
};
export const mesAmis = {
  file: 'MesAmis', x: -3729.04, z: -1277.13, yaw: -0.2205,
  left: -22.1, right: 16.51, door: 13.54, depth: 15.08,
  front: 0, start: -4.44, end: 16.51,
  edge: [[-22.1, -8.82], [-22.1, -2.5], [-4.44, -2.5], [-4.44, 0],
    [16.51, 0], [16.51, -15.08]],
};
export const brusselsesteenwegSites = [orientHerent, mesAmis];

// Duigemstraat 11 and 11A, Winksele. The survey pin is on the old
// house. Sales were advertised at the mouth of the drive to its right.
export const duigem = {
  file: 'Duigem',
  x: -3382.44,
  z: -2811.3,
  yaw: 0.193,
  sign: [6.282, -12.715],
  door: 0.328,
  edge: [
    [-38.8, 1.93], [-10.1, 3.16], [-9.94, -0.51], [4.46, 0.03],
    [5.12, -8.43], [-12.52, -9.76], [-11.98, -18.15], [6.16, -18.43],
    [6.37, -40.44], [-23.44, -40.7], [-23.63, -18.93], [-25.8, -18.95],
    [-26.17, -13], [-38.01, -13.44], [-38.8, 1.93],
  ],
};

// Gezusters Grégoirestraat. The first pair shares a projecting
// brick bay. The entrance to 15 is in the recess on its right.
export const oliveera = {
  file: 'Oliveera',
  x: 2655.33,
  z: 342.82,
  yaw: -0.7957,
  left: -3.29,
  right: 4.02,
  door: 2.062,
  edge: [
    [-10.37, -15.78], [-10.42, -2.38], [-7.07, -2.29], [-7.1, -1.76],
    [0.5, -1.72], [0.5, -2.22], [4.02, -2.21], [4.04, -1.94],
    [11.02, -1.89], [18, -1.84], [18, 0],
  ],
  boxes: [-6.548, 3.121, 5.466, 16.364],
};

// Grensstraat 14 and the adjoining brick half at 16.
// The basement drive is skewed by 28 cm between the garage and the pavement.
export const grensstraat = {
  file: 'Grensstraat',
  x: 2241.29,
  z: 734.25,
  yaw: -2.0533,
  adjoining: -11.41,
  left: -3.72,
  right: 3.73,
  ramp: [[-3.72, 0.01], [-3.99, 4.68], [0.32, 4.68], [0.6, 0]],
};

// Jan Davidtsstraat 70 and 72 share a roofline, raised terrace
// and two below-street garages. There is no shop window at this pin.
export const davidts = {
  file: 'Davidts',
  x: 3613.85,
  z: -1383.05,
  yaw: -1.5895,
  left: -4.34,
  right: 4.16,
  adjoining: -12.74,
  door: 1.276,
  path: 5.409,
};

// Paternosterstraat 16. The street runs between the two wings
// and the row of odd numbers. The visitor gate is on the left
// in the recessed wall. The covered drive is private.
export const martens = {
  file: 'Martens',
  x: 1305.747,
  z: -503.161,
  yaw: 2.27489,
  left: -13.637,
  right: 13.637,
  gate: -3.878,
  walls: [
    [-13.637, 0], [-6.144, 0.01], [-6.146, -4.49],
    [5.947, -4.518], [6.007, -0.006], [13.637, 0],
  ],
  trees: [-9, 2.14, 6.76, 12.64],
};

// The Monstertjes survey point is on Paswerkerij 15. The registered
// office at number 12 is further north on the opposite side.
export const paswerkerij = {
  file: 'Paswerkerij',
  x: 1698.52,
  z: -407.15,
  yaw: -1.4344,
  left: -4.55,
  right: 1.67,
  turn: -1.68,
  west: [-16.65, -10.77],
  edges: [
    [[-16.3, -3.16], [-14.22, -3.16], [-14.21, -1.45], [-4.74, -1.44], [-4.75, 0],
      [-1.68, 0], [-1.69, -1.46], [5.03, -1.5], [5.04, -0.02], [7.6, -0.02]],
    [[-22.78, 5.44], [-19.69, 5.43], [-19.68, 6.9], [-10.77, 6.86], [-10.77, 5.43],
      [-8.35, 5.42], [-8.34, 6.85], [-4.4, 6.83], [-4.4, 17.98]],
  ],
};

// Kortrijksebaan 41. The restaurant steps sit between two shop
// windows. The passage to the right belongs to the newer number 39.
export const kwadraat = {
  file: 'Kwadraat',
  x: 4517.07,
  z: -4525.69,
  yaw: -3.0893,
  left: -4.47,
  right: 5.11,
  door: 0.317,
  wing: -9.45,
  posts: [-2.895, 4.082, 10.768],
  planters: [
    [-6.673, -1.329], [-7.326, -3.192], [-7.612, -5.324],
    [-7.683, -7.537], [-10.294, -7.863], [-13.612, -7.928],
  ],
};

// The coarse grid covers the kerb beside the step. The posts and
// the three treads still have their own collision in both grids.
export function kwadraatPavement(x: number, z: number) {
  const dx = x - kwadraat.x, dz = z - kwadraat.z;
  if (Math.abs(dx) > 21 || Math.abs(dz) > 4) return false;
  const s = Math.sin(kwadraat.yaw), c = Math.cos(kwadraat.yaw);
  const u = dx * c - dz * s, d = dx * s + dz * c;
  return u >= -5.249 && u <= 19.857 && d >= 0.483 && d <= 2.308 + u * 0.006;
}

// Blokkenstraat 3. The lower part is clad in dark boards and has
// two entrances. Above them a perforated screen covers the original brick.
export const gielis = {
  file: 'Gielis',
  x: -2214.8,
  z: 4013.99,
  yaw: 1.9764,
  left: -6.27,
  right: 4.46,
  door: -1.782,
  second: 2.806,
  logo: -4.06,
};
export const blokkenNext = {
  ...frontPoint(gielis, 4.64, -0.8),
  yaw: gielis.yaw + Math.atan2(5.71, 14.64),
  width: Math.hypot(14.64, 5.71),
};

// Recover the forecourt where the coarse outer grid protrudes across
// both doors. Leave the rack, removable posts and threshold solid.
export function blokkenPavement(x: number, z: number) {
  const { yaw } = gielis;
  const dx = x - gielis.x, dz = z - gielis.z;
  if (Math.abs(dx) > 8 || Math.abs(dz) > 8) return false;
  const u = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const d = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  return u >= -5.925 && u <= 4.23 && d >= 0.673 && d <= 2.826;
}

// Sint-Benedictusstraat 1 in July 2021. The original pin looks
// across the forecourt towards the double doors of the fruit shed.
export const pypen = {
  file: 'Pypen',
  x: -3500.3,
  z: -4095.96,
  yaw: 1.2252,
  left: -15.462,
  right: 27.26,
  gable: 7.094,
  wall: -3.375,
  door: 0.007,
  doors: -1.765,
  board: 4.397,
};

// The surveyed wall turns just under one degree from the old tile.
export const pypenFarm = { ...pypen, yaw: pypen.yaw + 0.0165 };

// W315 • The stair at Nieuwstraat 2 and the showroom on
// Tiensesteenweg 41 share one tile and one GRB building.
export const nieuwstraat = { file: 'Nieuwstraat', x: 3744.8, z: 1656.66, yaw: 2.8181 };
export const nieuwBlock = {
  ...nieuwstraat, yaw: nieuwstraat.yaw - 0.03, door: 5.5, landing: -2.07,
  front: [
    [-3.74, 0.65], [-1.23, 3.148], [1.779, 3.148], [1.779, 0.455], [4.085, 0.455],
    [4.085, -1.35], [4.49, -1.42], [5.09, -1.66], [5.91, -2.48], [6.19, -3.46],
    [7.5, -3.46], [10.226, -6.53], [10.226, -8.72], [11.39, -8.93], [12.5, -9.45],
    [13.43, -10.31], [14.02, -11.43], [14.22, -12.86], [14, -14.07], [13.49, -15.1],
    [12.76, -15.9], [11.83, -16.44], [10.78, -16.7], [10.226, -16.755],
    [-3.74, -16.755], [-3.74, 0.65],
  ],
};

export function nieuwLocal(x: number, z: number) {
  const c = Math.cos(nieuwBlock.yaw), s = Math.sin(nieuwBlock.yaw);
  const a = x - nieuwBlock.x, b = z - nieuwBlock.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

// W257 • Keep the original search point. The GRB walls turn just
// over half a degree from the baked face before rounding onto Vaartdijk.
export const deBrug = { file: 'DeBrug', x: -591.56, z: -4867.03, yaw: 1.455 };
export const deBrugWall = {
  ...deBrug, yaw: deBrug.yaw - 0.01, left: -5.937, split: -1.146, right: 10.386,
  level: -0.944, frituur: -4.387, door: 3.028,
  edge: [
    [-19.968, -10.711], [-19.968, -0.944], [13.4, -0.944], [13.917, -1.01],
    [14.245, -1.124], [14.49, -1.256], [14.853, -1.55], [15.162, -1.946],
    [15.3, -2.219], [21.324, -15.923], [18.367, -18.233], [13.784, -14.634], [10.386, -10.711],
  ],
};

export function deBrugLocal(x: number, z: number) {
  const c = Math.cos(deBrugWall.yaw), s = Math.sin(deBrugWall.yaw);
  const a = x - deBrug.x, b = z - deBrug.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

// W258 • The upper fins turn with the north window of the unit.
// Keep the survey point on the glass, a few metres left of the door.
export const go4 = { file: 'Go4Electric', x: 489.3, z: -3132.75, yaw: -1.5673 };
export const go4Wall = {
  ...go4, yaw: go4.yaw + 0.002868, level: 0.013, left: -3.927, right: 26.762,
  joint: 12.473, door: 3.501, gate: 7.278,
  edge: [
    [-12.694, -19.414], [-3.927, 0.013], [26.762, 0.013], [26.829, -6.191], [20.862, -19.414],
  ],
};

export function go4Local(x: number, z: number) {
  const c = Math.cos(go4Wall.yaw), s = Math.sin(go4Wall.yaw);
  const a = x - go4.x, b = z - go4.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

// W277 • The Dorpstraat shopfront crosses the two party walls at
// an angle. Its glazed door is on the left side of the covered drive.
export const argenta = {
  file: 'Argenta', x: -4786.93, z: 1854.8, yaw: -2.6352,
  left: -4.367, right: 4.41, passage: 1.429, pier: 4.186, entrance: -3.728,
};
export const argentaFace = (u: number) => -0.577 + 0.14053 * u;

export function argentaLocal(x: number, z: number) {
  const c = Math.cos(argenta.yaw), s = Math.sin(argenta.yaw);
  const a = x - argenta.x, b = z - argenta.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

// W254 • The lean-to and the gable on Blokkenstraat are one restaurant.
// The white door surround is to the right of the original window marker.
export const ilDaino = {
  file: 'IlDaino', x: -2167.71, z: 4030.31, yaw: 1.4994,
  left: -5.986, right: 5.958, door: 2.045, sign: 3.126,
  outline: [
    [-5.986, 0], [5.958, -0.006], [6.134, -8.159], [5.826, -11.905], [-2.234, -11.698],
    [-1.991, -8.15], [-5.856, -8.074], [-5.986, 0],
  ],
};

// W291 · Herestraat 1. The shop door is on the narrow return, between
// the corner post and the blue window, before the step in the stone wall.
export const waypoint = {
  file: 'Waypoint', x: -1225.04, z: 316.96, yaw: 1.9059,
  left: -3.662, right: 3.705, door: -0.842,
  walls: [
    [-7.356, -30.979], [-5.075, -31.018], [-4.895, -22.411],
    [-4.666, -11.452], [-4.529, -4.864], [-3.739, -4.842],
    [-3.662, 0.007], [3.705, 0.003], [3.707, 0.257], [9.892, 0.246], [20.263, 0.225],
  ],
  bollards: [-3.649, -1.683, 0.287],
};

// W045 · Diestsesteenweg 22. Keep the loader at the shop marker.
// The glass follows GRB 2901354, then steps in beside the red sign.
export const kreatos = {
  file: 'Kreatos', x: 1136.37, z: -477.08, yaw: 2.2118,
  left: -6.828, right: 7.928, door: 7.392, turn: 0.14878,
  duplicateCrossing: { x: 1142.54, z: -469.05 },
  walls: [
    [-6.828, -7.283], [-6.811, -4.182], [-6.8, -2.028], [-6.364, -0.795],
    [-6.096, -0.343], [-5.726, -0.089], [-5.275, 0], [-4.522, -0.297],
    [-1.202, -0.795], [-0.357, -0.921], [5.456, -1.793], [5.411, -2.092],
    [7.834, -2.455], [7.928, -2.163], [7.923, -7.18],
  ],
};

// W344 · The unsigned gate of Vanden Tymplestraat 12 on 6 July 2022.
// The line of GRB parcel 3281663 turns slightly towards the south.
export const footloose = {
  file: 'Footloose', x: 778.62, z: -304.59, yaw: -1.0369,
  left: -8.522, right: 7.499, turn: 0.025149, door: 0.757,
};

// W256 · The source point is on the service lane at the back.
// The two customer doors face the gravel court on the west and north.
export const lekkerbekske = {
  file: 'Lekkerbekske', x: -4753.25, z: 1352.03, yaw: 1.7549,
  west: 2.488, north: -5.36, sign: [15.172, -19.956],
  edge: [
    [-3.517, -13.296], [4.044, -13.136], [3.863, 0.025], [-9.588, -0.023], [-9.58, -2.089],
    [-10.141, -2.102], [-10.147, -3.833], [-16.799, -3.913], [-16.786, -4.82], [-17.469, -5.2],
    [-17.975, -6.141], [-17.894, -7.09], [-17.416, -7.825], [-16.737, -8.278], [-16.57, -20.109],
    [-6.529, -19.956], [-6.178, -16.063], [-5.429, -15.781], [-4.91, -15.438], [-4.366, -14.787],
    [-3.517, -13.296],
  ],
};

// W237 · Jozef Pierrestraat 48. The diagonal between the two
// windows is the salon entrance. The last edge runs down Kerkstraat.
export const nouga = {
  file: 'Nouga', x: 1499.51, z: -579.25, yaw: 3.1218,
  edges: [[-9.007, 0.005], [-2.397, 0.004], [4.458, 0.002], [6.089, -2.087], [4.716, -7.744]],
  pole: [1.435, 0.443], bike: [3.839, 0.362],
};

// W240 · Kerkstraat 62. The deep display and the stepped right
// entrance sit inside the same 5.564 m orange brick front.
export const rudi = {
  file: 'Rudi', x: 1508.46, z: -723.27, yaw: -1.6999,
  left: -2.794, right: 2.77, door: 1.916,
};

// W247 · The two sides of the shopping lane. Keep the Bel&Bo
// display datum. Its entrance faces southwest on a separate bevel.
export const belBo = {
  file: 'BelBo', x: 3553.36, z: 1675.59, yaw: -0.3482,
  edge: [[-26.33, -24.967], [-26.348, -4.517], [-26.839, -4.028], [-22.348, 0.485],
    [-21.858, 0.003], [4.453, 0.01], [4.457, -12.02], [21.572, -12.009], [21.579, -24.902]],
};
export const belBoDoor = {
  ...frontPoint(belBo, -24.594, -1.771),
  yaw: belBo.yaw - Math.atan2(4.513, 4.491),
};
// The survey put Torfs on the service wall. Both yellow squares
// actually face the car park, on the 42.81 m north wall.
export const torfs = {
  file: 'Torfs', ...frontPoint(belBo, -42.945, 21.03),
  yaw: belBo.yaw + Math.PI, door: 13.305,
  edge: [[-21.405, 0], [21.408, 0], [21.46, -29.196], [-0.517, -29.115],
    [-9.194, -18.868], [-11.423, -20.795], [-15.455, -16.118], [-13.168, -14.179], [-21.377, -4.492]],
};

// 's-Meiersstraat 1 and 3. The second shop is just 3 cm behind
// the line through number 1. Both meet at the zinc drainpipe.
export const meiers = {
  file: 'Meiersstraat', x: 142.43, z: 195.93, yaw: -1.933,
  left: -2.417, join: 2.391, right: 7.624, depth: 6.828,
  aisle: 0.493, door: 6.67,
};

export const lukemieke = { file: 'Lukemieke', x: 175.03, z: 548.26, yaw: -2.5957, left: -2.895, right: 2.882, door: -1.91 };

// The old window landed on Parkstraat 4. Number 2 is the corner building.
// The survey pin was on the opposite side of the street, at number 49.
export const mediterranee = {
  file: 'Mediterranee', pin: [776.14, 183.18],
  x: 764.6111, z: 214.6671, yaw: -2.26329, left: -2.165, right: 2.165, door: 0,
};

export const filosofia = {
  file: 'Filosofia', pin: [-25.14, 631.54],
  x: -32.2174, z: 632.0314, yaw: -3.11877, left: -4.093, right: 4.096, door: -0.16,
};

export const kaminsky = {
  file: 'Kaminsky', x: 991.27, z: 722.81, yaw: -2.1382, left: -11.535, right: 4.452, door: -5.04,
};

export const iceMonki = {
  file: 'IceMonki', x: 1377.12, z: 412.02, yaw: -1.4176, left: -5.455, right: 6.106, door: -0.035,
  cone: { u: -3.23, d: 7.2 },
};

export const acco = {
  file: 'Acco', x: 584.22, z: 432.59, yaw: -2.2608, left: -21.575, right: 10.747, door: -1.72,
};

// Mechelsesteenweg 543, Herent. The former shoe shop, a bakery since
// October 2026. Survey frame centred on the street wall of the block.
export const vleugelsHerent = {
  file: 'VleugelsHerent',
  x: -2396.15,
  z: -3216.85,
  yaw: -1.2827,
  left: -6.2,
  right: 6.2,
  depth: 8.78,
};

// Mechelsesteenweg 478-480, Herent. The white front spans the mapped
// shop and most of the next block. Survey frame centred on the front,
// with the sign band from -9.76 to 9.5 and a passage on the left.
export const groeve = {
  file: 'Groeve',
  x: -2223.84,
  z: -3012.11,
  yaw: 2.3446,
  left: -10.5,
  right: 13.68,
  passage: [-8.17, -2.94],
  depth: 9.05,
  wing: [-0.9, 4.9, 15],
};

export const fittedFronts = [
  acco,
  iceMonki,
  kaminsky,
  filosofia,
  mediterranee,
  lukemieke,
  ...diestsevestSites,
  ...standonckSites,
  medina, craenendonck, galerieLouisPierre, tweebronnen, meiers,
  ...layensSites.map(({ walls }) => walls[0]),
  ...brusselsesteenwegSites,
  bandagisterie, fakbar, pharmanema, groeve, vleugelsHerent,
  brasserie, minnepoort, smidse, frituur, trente, belBo, deVaart, goedhuys, salons, paus, werf,
  ruimtevaart, biotoop, antonius, buurthuis, sizoo, rumba, nachtuil, tajMahal, lama, boule, abdijmolen, mamaye, rawette, fietslab, wok, alma, washoek, lagratcia, wiering, seinhuis, maakleerplek, craquele, voltaire, lucien, vanDeMoer, designDistrict, rosetta, weldadigheid, parkpoort, coureur, vleugels, delendeker, giraffe, lembrechts, groenveld, rebost, celis, herbrand, colpaert, artBarber, sunWash, sar, openBakker, nectar, belleVue, multipharma, fietsenBram, superClean, smederij, pharmacare, delvaux, nieuwRoute, louis, flyBikes, tenHalve, moeys, hermans, nobelberg, fomar, kempeneers, gielis, kastaar, kwadraat, pypen, vertier, davidts, grensstraat, estilo, nieuwstraat, paswerkerij, allure, deBrug, hairConcept, naturel, go4, oliveera, argenta, ilDaino, duigem, clubMet, gloria, brouwers, waypoint, docsBar, ...brusselsWest, kreatos, reynaert, excelsior, ecoWash, footloose, lekkerbekske, dewit, grotteke, xocolata, nouga, frisador, deBlick, postKruidvat, rudi, nuu, robberechts, tokio, deRaaf, fremozia, barFit, barboek, tMore, guzzi, demoSpel, auFlan, terEycken, maHua, joker, pureHair, crelanDD, printingShop, loempia,
];
type Front = Pick<(typeof fittedFronts)[number], 'x' | 'z' | 'yaw'>;

export function frontPoint(site: Front, u: number, d: number) {
  const c = Math.cos(site.yaw),
    s = Math.sin(site.yaw);
  return { x: site.x + c * u + s * d, z: site.z - s * u + c * d };
}

export const belleVueLamp = frontPoint(belleVue, belleVue.pole, 2.273);
export const fomarLamp = frontPoint(fomar, 8.688, 0.391);

export function millLocal(x: number, z: number) {
  const c = Math.cos(abdijmolen.yaw), s = Math.sin(abdijmolen.yaw);
  const a = x - abdijmolen.x, b = z - abdijmolen.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function salonLocal(x: number, z: number) {
  const c = Math.cos(lagratcia.yaw), s = Math.sin(lagratcia.yaw);
  const a = x - lagratcia.x, b = z - lagratcia.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function weldadigheidLocal(x: number, z: number) {
  const c = Math.cos(weldadigheid.yaw), s = Math.sin(weldadigheid.yaw);
  const a = x - weldadigheid.x, b = z - weldadigheid.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function coureurLocal(x: number, z: number) {
  const c = Math.cos(coureur.yaw), s = Math.sin(coureur.yaw);
  const a = x - coureur.x, b = z - coureur.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function giraffeLocal(x: number, z: number) {
  const c = Math.cos(giraffe.yaw), s = Math.sin(giraffe.yaw);
  const a = x - giraffe.x, b = z - giraffe.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function lembrechtsLocal(x: number, z: number) {
  const c = Math.cos(lembrechts.yaw), s = Math.sin(lembrechts.yaw);
  const a = x - lembrechts.x, b = z - lembrechts.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function celisLocal(x: number, z: number) {
  const c = Math.cos(celis.yaw), s = Math.sin(celis.yaw);
  const a = x - celis.x, b = z - celis.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function herbrandLocal(x: number, z: number) {
  const c = Math.cos(herbrand.yaw), s = Math.sin(herbrand.yaw);
  const a = x - herbrand.x, b = z - herbrand.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function colpaertLocal(x: number, z: number) {
  const c = Math.cos(colpaert.yaw), s = Math.sin(colpaert.yaw);
  const a = x - colpaert.x, b = z - colpaert.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function belleVueLocal(x: number, z: number) {
  const c = Math.cos(belleVue.yaw), s = Math.sin(belleVue.yaw);
  const a = x - belleVue.x, b = z - belleVue.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function multipharmaLocal(x: number, z: number) {
  const { wall } = multipharma;
  const c = Math.cos(wall.yaw), s = Math.sin(wall.yaw);
  const a = x - wall.x, b = z - wall.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function fomarLocal(x: number, z: number) {
  const c = Math.cos(fomar.yaw), s = Math.sin(fomar.yaw);
  const a = x - fomar.x, b = z - fomar.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function estiloLocal(x: number, z: number) {
  const c = Math.cos(estilo.yaw), s = Math.sin(estilo.yaw);
  const a = x - estilo.x, b = z - estilo.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function vertierLocal(x: number, z: number) {
  const c = Math.cos(vertier.yaw), s = Math.sin(vertier.yaw);
  const a = x - vertier.x, b = z - vertier.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function kastaarLocal(x: number, z: number) {
  const c = Math.cos(kastaar.yaw), s = Math.sin(kastaar.yaw);
  const a = x - kastaar.x, b = z - kastaar.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function moeysLocal(x: number, z: number) {
  const c = Math.cos(moeys.yaw), s = Math.sin(moeys.yaw);
  const a = x - moeys.x, b = z - moeys.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function motoutletLocal(x: number, z: number) {
  const c = Math.cos(motoutlet.yaw), s = Math.sin(motoutlet.yaw);
  const a = x - motoutlet.x, b = z - motoutlet.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function pharmacareLocal(x: number, z: number) {
  const c = Math.cos(pharmacare.yaw), s = Math.sin(pharmacare.yaw);
  const a = x - pharmacare.x, b = z - pharmacare.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function sarLocal(x: number, z: number) {
  const c = Math.cos(sar.yaw), s = Math.sin(sar.yaw);
  const a = x - sar.x, b = z - sar.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function sunWashLocal(x: number, z: number) {
  const c = Math.cos(sunWash.yaw), s = Math.sin(sunWash.yaw);
  const a = x - sunWash.x, b = z - sunWash.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function openBakkerLocal(x: number, z: number) {
  const c = Math.cos(openBakker.yaw), s = Math.sin(openBakker.yaw);
  const a = x - openBakker.x, b = z - openBakker.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function fietsenBramLocal(x: number, z: number) {
  const c = Math.cos(fietsenBram.yaw), s = Math.sin(fietsenBram.yaw);
  const a = x - fietsenBram.x, b = z - fietsenBram.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function smederijLocal(x: number, z: number) {
  const c = Math.cos(smederij.yaw), s = Math.sin(smederij.yaw);
  const a = x - smederij.x, b = z - smederij.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function flyBikesLocal(x: number, z: number) {
  const c = Math.cos(flyBikes.yaw), s = Math.sin(flyBikes.yaw);
  const a = x - flyBikes.x, b = z - flyBikes.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function louisLocal(x: number, z: number) {
  const c = Math.cos(louis.yaw), s = Math.sin(louis.yaw);
  const a = x - louis.x, b = z - louis.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

// Supply a separate pavement frame for each of the three faces.
export function hermansLocal({ x, z, yaw }: Front) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return (a: number, b: number) => ({
    u: (a - x) * c - (b - z) * s,
    v: (a - x) * s + (b - z) * c,
  });
}
const atHermansDoor = hermansLocal(hermansDoor);

export function pypenLocal(x: number, z: number) {
  const c = Math.cos(pypenFarm.yaw), s = Math.sin(pypenFarm.yaw);
  const a = x - pypen.x, b = z - pypen.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function kempeneersLocal(x: number, z: number) {
  const c = Math.cos(kempeneers.yaw), s = Math.sin(kempeneers.yaw);
  const a = x - kempeneers.x, b = z - kempeneers.z;
  return { u: a * c - b * s, v: a * s + b * c };
}

export function fittedFrontFixtures() {
  const obstacles: Fixture[] = [];
  function post(site: Front, u: number, d: number, radius: number, top: number) {
    obstacles.push({ ...frontPoint(site, u, d), radius, parts: [{ radius, top, bottom: 0 }] });
  }
  // Bakkerij Vleugels in Herent. Stop at the street wall and the reveals.
  for (let u = vleugelsHerent.left + 0.1; u < vleugelsHerent.right; u += 0.36)
    post(vleugelsHerent, u, -0.05, 0.17, 4.3);
  // Optiek De Groeve. Keep the passage on the left open to the yard
  // and stop at the canopy columns and the two box-ball pots.
  for (let u = groeve.left + 0.1; u < groeve.right; u += 0.36) {
    if (u > groeve.passage[0] - 0.05 && u < groeve.passage[1] + 0.05) continue;
    post(groeve, u, -0.1, 0.17, 6.9);
  }
  for (const d of [-0.4, -3, -6, -8.9]) {
    post(groeve, groeve.passage[0] - 0.12, d, 0.12, 2.9);
    post(groeve, groeve.passage[1] + 0.12, d, 0.12, 2.9);
  }
    for (const u of [1.85, 6.95]) post(groeve, u, 0.55, 0.28, 1.05);
  // The two fruit stands sit either side of the grocery entrance.
  for (const sign of [-1, 1]) {
    for (const u of [0.85, 1.236, 1.622]) {
      for (const d of [0.45, 0.864]) post(mediterranee, sign * u, d, 0.217, d < 0.6 ? 1.48 : 1.04);
    }
  }
  // The ice cream cone stands on the grass strip beside the approach.
  post(iceMonki, iceMonki.cone.u, iceMonki.cone.d, 0.398, 2.056);
  // The door follows the small quarter circle under the balcony.
  // Leave the opening in the grey screen accessible from the old pin.
  {
    function trace(edge: number[][], top: number, radius: number) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        const n = Math.ceil(Math.hypot(u - x, d - z) / 0.391);
        for (let j = 0; j <= n; j++)
          post(nieuwBlock, u + (x - u) * j / n, d + (z - d) * j / n, radius, top);
      }
    }
    trace(nieuwBlock.front, 3.17, 0.155);
    trace([[-3.954, 0.6], [-3.954, 5.408], [3.604, 5.408], [3.604, 4.103]], 1.77, 0.082);
    trace([[3.604, 2.406], [3.604, 0.466]], 1.83, 0.082);
    trace([[8.094, -3.929], [8.094, 1.037], [10.247, 1.037], [10.247, -0.288]], 1.938, 0.082);
    for (const x of [4.844, 7.393]) post(nieuwBlock, x, 2.294, 0.109, 3.56);
    for (const x of [4.852, 7.487]) post(nieuwBlock, x, 0.59, 0.25, 0.685);
    for (const x of [4.491, 5.141]) post(nieuwBlock, x, -0.641, 0.425, 1.41);
    post(nieuwBlock, 10.61, 1.46, 0.081, 0.882);
  }
  // Sint-Benedictusstraat. The old shed faces the bend. Its side
  // leads past the fruit sign to the doors at the back of the yard.
  {
    const { left, right, wall, gable, doors } = pypenFarm;
    const edge = [
      [-14.04, -17.416], [-14.04, doors], [left, doors], [left, gable], [wall, gable],
      [wall, doors], [4.534, doors], [4.534, 0.422], [right, 0.422], [right, -17.078],
      // The rear walls extend up to two metres past the coarse tile.
      [11.914, -17.078], [11.914, -17.416], [-14.04, -17.416],
    ];
    for (let i = 1; i < edge.length; i++) {
      const [a, b] = edge[i - 1], [c, d] = edge[i];
      const count = Math.ceil(Math.hypot(a - c, b - d) / 0.422);
      for (let j = 0; j < count; j++)
        post(pypenFarm, a + (c - a) * j / count, b + (d - b) * j / count, 0.191, i === 4 ? 3.19 : 4.86);
    }
    // Pole, planting by the downpipe and the orchard fence.
    post(pypenFarm, 18.784, 7.414, 0.152, 7.67);
    post(pypenFarm, -15.796, 6.675, 0.489, 1.28);
    post(pypenFarm, -3.021, -1.496, 0.38, 2.19);
    post(pypenFarm, 11.726, 0.874, 0.57, 1.24);
    for (let j = 0; j < 6; j++)
      for (const d of [4.293, 6.12]) post(pypenFarm, 19.832 + j * 1.253, d, 0.16, 2.98);
    for (let j = 0; j < 11; j++) post(pypenFarm, 19.13, 1.699 + j * 0.528, 0.278, 1.27);
    for (let j = 0; j < 15; j++) post(pypenFarm, 19.132 + j * 0.528, 7.146, 0.26, 1.17);
    for (let j = 0; j < 10; j++) post(pypenFarm, 19.498 + j * 0.612, 0.885, 0.483, 2.69);
  }
  // Blandenstraat 60. Follow both returns to the glass, then the
  // garage wall to the hedge at the far side of the drive.
  {
    const { right, depth } = kempeneers;
    const edge = [
      [-7.347, -0.07], [-2.424, -0.07], [-2.424, -1.556], [-0.86, -1.556],
      [-0.86, -0.748], [0.289, -0.748], [0.289, -0.082], [1.328, -0.082],
      [1.328, -depth], [3.467, -depth], [3.467, -0.07], [right, -0.07], [10.08, -15.323],
    ];
    for (let i = 1; i < edge.length; i++) {
      const [x, d] = edge[i - 1], [u, v] = edge[i];
      const n = Math.ceil(Math.hypot(u - x, v - d) / 0.317);
      for (let j = 0; j < n; j++) post(kempeneers, x + (u - x) * j / n, d + (v - d) * j / n, 0.157, 5.94);
    }
    for (let i = 0; i <= 14; i++) post(kempeneers, 13.023, -0.482 - i * 0.44, 0.294, 2.19);
    post(kempeneers, -4.986, 1.842, 0.069, 3.32);
    post(kempeneers, 9.53, 0.387, 0.092, 4.38);
    post(kempeneers, 9.109, 0.319, 0.229, 0.824);
  }
  // Jozef Pierrestraat. The outside bicycle, one-way sign and
  // school-street post leave a walkable path past the corner.
  for (let i = 0; i <= 19; i++) post(hermans, hermans.left + i * 0.302, -0.054, 0.16, 5.94);
  for (let i = -3; i <= 3; i++) post(hermansDoor, i * 0.313, -0.123, 0.163, 5.94);
  for (let i = 0; i <= 54; i++) post(hermansSide, -0.301 * i, -0.048, 0.16, 5.94);
  // The final pavement cell also touches the next front.
  for (let i = 1; i <= 5; i++) post(hermansSide, -hermansSide.span - 0.302 * i, -0.048 - 0.012 * i, 0.16, 5.94);
  for (let i = -2; i <= 2; i++) post(hermansSide, -4.765 + i * 0.335, 0.324, 0.176, 1.07);
  post(hermansSide, -7.819, 0.483, 0.073, 3.46);
  post(hermans, hermans.post[0], hermans.post[1], 0.163, 2.67);
  // Gebroeders Massantstraat. The two display windows and door
  // have no intervening recess accessible from the narrow footway.
  for (let i = 0; i <= 34; i++)
    post(flyBikes, flyBikes.left + (flyBikes.right - flyBikes.left) * i / 34, -0.055, 0.163, 6.79);
  // The two end cells straddle the neighbours. Retain the brick
  // wall on the left and the angled window line on the right.
  for (let i = 1; i <= 2; i++) post(flyBikes, flyBikes.left - i * 0.304, -0.05, 0.163, 5.86);
  for (let i = 1; i <= 5; i++) post(flyBikes, flyBikes.right + i * 0.303, -0.05 - i * 0.057, 0.163, 5.86);
  function row(site: Front, u: number, d: number, x: number, z: number, radius: number, top: number) {
    const n = Math.ceil(Math.hypot(u - x, d - z) / (radius * 1.94));
    for (let i = 0; i <= n; i++)
      post(site, u + ((x - u) * i) / n, d + ((z - d) * i) / n, radius, top);
  }
  // Ongefilterd's folded glass leaves a passage between the row of
  // dining chairs and the bar. The back counter closes the aisle.
  row(meiers, -2.51, 0.119, -1.194, 0.119, 0.143, 3.11);
  row(meiers, -1.839, 0.583, -0.622, 0.583, 0.241, 0.91);
  row(meiers, -0.303, -0.748, -0.303, -3.839, 0.218, 0.94);
  row(meiers, -1.257, -0.612, -0.31, -0.612, 0.188, 0.91);
  row(meiers, -0.31, -3.967, 1.49, -3.967, 0.16, 1.02);
  row(meiers, 1.48, -3.971, 1.48, -0.049, 0.161, 1.07);
  row(meiers, 1.508, -0.86, 1.587, 0.056, 0.097, 2.467);
  post(meiers, 1.963, 0.657, 0.267, 1.12);
  row(meiers, 1.594, 0.075, 7.947, 0.049, 0.132, 3.09);
  // Two terrace tables face the glass, clear of the right-hand door.
  row(meiers, 2.683, 0.412, 2.683, 1.379, 0.147, 0.853);
  for (const u of [3.508, 5.041])
    row(meiers, u, 0.386, u, 1.374, 0.287, 0.949);
  row(meiers, 3.341, 0.891, 5.264, 0.891, 0.331, 0.797);
  post(meiers, 5.593, 0.312, 0.268, 1.04);
  // The bollards flank both pedestrian approaches. Torfs has two
  // freestanding pennants, Bel&Bo an island with four bike stands.
  row(belBo, -21.948, -0.09, 4.39, -0.09, 0.197, 6);
  row(belBo, 4.355, -0.079, 4.355, -3.48, 0.201, 6);
  row(belBo, -26.255, -4.4, -26.255, -7.58, 0.2, 6);
  row(belBoDoor, -3.106, -0.156, 3.119, -0.156, 0.203, 5.57);
  for (const u of [-3.086, -1.47, 1.786, 2.609]) post(belBoDoor, u, 1.121, 0.081, 0.98);
  row(belBo, -31.29, 4.006, -28.912, 4.006, 0.338, 0.514);
  row(belBo, -31.511, 2.009, -29.643, 2.009, 0.929, 0.692);
  row(belBo, 1.069, 5.37, 2.081, 4.79, 0.142, 1.755);
  for (const z of [2.223, 3.532]) row(belBo, 1.435, z, 3.997, z, 1.046, 0.391);
  post(belBo, 2.962, 3.318, 0.938, 2.553);
  row(torfs, -21.284, -0.099, 21.297, -0.099, 0.209, 6.41);
  for (const u of [11.178, 12.488, 14.153, 15.404]) post(torfs, u, 0.941, 0.081, 0.98);
  post(torfs, 10.951, 1.398, 0.213, 2.891);
  post(torfs, 15.601, 1.384, 0.213, 2.891);
  row(belBo, -29.312, -33.961, 5.86, -33.961, 0.958, 1.209);
  for (const x of [-24.64, -11.16, 4.55]) post(belBo, x, -30.83, 0.198, 5.75);
  row(torfs, -33.542, -0.788, -7.41, -28.45, 1.202, 1.91);
  // The door of 31A and the returning bakery window are closed.
  row(medina, medina.left, -0.042, medina.right, -0.042, 0.143, 3.08);
  row(medina, medina.left, 0, medina.left - 0.084, -medina.depth, 0.129, 3.08);
  // Three paired arches, service cabinet and trolley bay. Only the
  // level side of number 5 allows passage as far as the glass doors.
  row(craenendonck, -13.918, -0.145, -3.189, 0.029, 0.133, 3.8);
  row(craenendonck, -3.728, 0.188, -3.433, 0.22, 0.169, 1.095);
  row(craenendonck, -3.186, 0, -3.186, -2.178, 0.136, 3.6);
  row(craenendonck, -3.186, -2.178, -1.095, -2.178, 0.126, 3.6);
  row(craenendonck, -1.095, -2.178, -1.095, 0.036, 0.139, 3.6);
  row(craenendonck, -2.632, -0.407, -2.632, -1.507, 0.343, 1.023);
  row(craenendonck, -1.095, 0.036, 8.527, 0.095, 0.137, 3.6);
  // The door sits behind the barrel of the stone arch. A bike rack
  // and a pair of terrace tables leave the central strip of setts open.
  row(barboek, -5.531, 0, -4.281, 0, 0.152, 3.24);
  row(barboek, -1.665, 0, 10.221, 0, 0.152, 3.24);
  for (const x of [-4.281, -1.665]) row(barboek, x, 0, x, -4.831, 0.143, 3.124);
  row(barboek, -4.281, -4.831, -1.665, -4.831, 0.152, 3.24);
  row(barboek, -0.113, 0.621, -0.113, 1.382, 0.279, 1.137);
  for (const x of [2.948, 5.469]) row(barboek, x - 0.69, 0.77, x + 0.69, 1.54, 0.297, 0.851);
  for (const x of [1.569, 4.23]) post(barboek, x, 0.438, 0.251, 0.851);
  post(barboek, -4.979, 1.266, 0.37, 1.18);
  post(barboek, 9.611, 1.62, 0.37, 1.18);
  row(tMore, -4.436, -0.02, tMore.right, 0, 0.152, 3.213);
  row(tMore, tMore.right, 0, 4.163, -9.325, 0.151, 3.213);
  for (const x of [-2.329, 1.841]) row(tMore, x, 0.352, x, 1.871, 0.296, 0.85);
  post(tMore, -1.24, 2.08, 0.433, 1.719);
  // The menu is beside the entrance. Leave the tiled hall open to its inner door.
  for (let i = 1; i < loempia.edge.length; i++) {
    const [u, d] = loempia.edge[i - 1], [x, z] = loempia.edge[i];
    row(loempia, u, d, x, z, 0.145, 3.362);
  }
  row(guzzi, -5.15, 0.077, 0.64, 0.077, 0.131, 3.53);
  row(guzzi, 2.094, 0.077, 6.23, 0.077, 0.131, 3.53);
  for (const x of [0.662, 2.072]) row(guzzi, x, 0, x, -2.982, 0.108, 2.874);
  row(guzzi, 0.662, -2.982, 2.072, -2.982, 0.126, 2.874);
  post(guzzi, -0.168, 0.412, 0.241, 1.531);
  // The outside step reaches slightly beyond the right door jambs.
  row(rudi, rudi.left - 1.176, -0.035, rudi.right + 1.252, -0.035, 0.156, 3.12);
  row(rudi, rudi.door - 0.589, 0.149, rudi.door + 0.589, 0.149, 0.154, 0.244);
  {
    const { edges, pole, bike } = nouga;
    for (let i = 1; i < edges.length; i++) {
      const [u, d] = edges[i - 1], [x, z] = edges[i];
      row(nouga, u, d, x, z, 0.162, 3.12);
    }
    // Return the boundary to the coarse cells at both party walls.
    row(nouga, -10.317, 0, edges[0][0], 0, 0.162, 3.12);
    row(nouga, 4.716, -7.744, 4.365, -9.186, 0.162, 3.12);
    post(nouga, pole[0], pole[1], 0.071, 3.978);
    row(nouga, bike[0] - 0.691, bike[1], bike[0] + 0.691, bike[1], 0.168, 1.074);
  }
  // Two low flights, plant pots, bicycle rack and the diagonal
  // house steps. Leave the gravel open right up to each bottom tread.
  {
    const { edge, west, north, sign: [u, d] } = lekkerbekske;
    for (let i = 1; i < edge.length; i++) {
      const [x, z] = edge[i - 1], [a, b] = edge[i];
      row(lekkerbekske, x, z, a, b, 0.169, 3.58);
    }
    row(lekkerbekske, west - 0.772, -14.28, west + 0.772, -14.241, 0.226, 0.34);
    row(lekkerbekske, 5.013, north - 0.772, 5.013, north + 0.772, 0.226, 0.38);
    for (const s of [-1, 1]) {
      post(lekkerbekske, west + s * 1.183, -13.684, 0.312, 1.06);
      post(lekkerbekske, 4.452, north + s * 1.183, 0.312, 1.06);
    }
    row(lekkerbekske, 4.261, -1.644, 4.334, -3.876, 0.318, 0.389);
    row(lekkerbekske, 4.615, north + 0.688, 6.787, north + 0.688, 0.326, 0.341);
    row(lekkerbekske, -4.859, -16.511, -3.146, -14.811, 0.427, 0.421);
    row(lekkerbekske, u - 0.402, d - 0.132, u + 0.402, d + 0.132, 0.113, 2.19);
    row(lekkerbekske, 15.482, -18.794, 15.482, -3.128, 0.537, 1.16);
    row(lekkerbekske, 4.036, -27.148, -2.784, -31.928, 0.784, 1.612);
    post(lekkerbekske, 4.723, -26.983, 0.292, 1.15);
  }

  // The painted leaves are shut. Keep the low guards and the two
  // ends of the narrow pavement distinct from the gate opening.
  row(footloose, footloose.left, 0.026, footloose.right, -0.377, 0.159, 4.17);
  row(footloose, 7.499, -0.377, 7.912, -0.424, 0.159, 4.17);
  for (const x of [-0.791, 2.314]) post(footloose, x, -0.032 - x * 0.02515, 0.162, 0.429);
  row(footloose, -8.339, 0.188, -7.671, 0.171, 0.191, 1.155);
  post(footloose, 7.367, -0.109, 0.086, 5.29);

  // The display tapers towards the door, then meets the adjacent
  // brick wall. The two cabinets sit against the side pane.
  for (let i = 1; i < kreatos.walls.length; i++) {
    const [a, b] = kreatos.walls[i - 1], [c, d] = kreatos.walls[i];
    row(kreatos, a, b, c, d, 0.154, 2.84);
  }
  // The last 1.5 m grid cell straddles the next house on the same line.
  row(kreatos, -6.828, -7.283, -6.849, -8.136, 0.154, 2.84);
  row(kreatos, -7.135, -6.18, -7.135, -5.34, 0.238, 1.21);
  post(kreatos, -8.513, -2.19, 0.054, 2.61);
  post(kreatos, -5.426, 1.973, 0.063, 2.94);

  // Keep the crossing open between the three short posts and the
  // projecting first floor. Only the ground-floor glass stops a walker.
  for (let i = 1; i < waypoint.walls.length; i++) {
    const [a, b] = waypoint.walls[i - 1], [c, d] = waypoint.walls[i];
    row(waypoint, a, b, c, d, 0.165, 3.12);
  }
  for (const x of waypoint.bollards) post(waypoint, x, 2.612, 0.084, 0.86);
  post(waypoint, 2.095, 2.663, 0.048, 2.737);
  post(waypoint, -6.507, 0.655, 0.113, 3.05);
  post(waypoint, 4.699, 1.185, 0.239, 0.143);

  // The side passage runs along the outside of the terrace screen.
  for (let i = 1; i < ilDaino.outline.length; i++) {
    const [a, b] = ilDaino.outline[i - 1], [c, d] = ilDaino.outline[i];
    row(ilDaino, a, b, c, d, 0.168, i < 3 ? 5.98 : 3.25);
  }
  row(ilDaino, -5.73, -8.074, -5.73, -17.937, 0.155, 1.81);
  row(ilDaino, -5.73, -17.937, 5.673, -17.937, 0.229, 1.81);
  row(ilDaino, 5.673, -17.937, 5.715, -11.905, 0.207, 1.97);
  for (const x of [-5.891, 5.823]) row(ilDaino, x, 0.26, x, 2.063, 0.111, 1.283);
  row(ilDaino, 3.749, 0.856, 5.139, 0.839, 0.343, 0.891);
  row(ilDaino, 1.632, 0.123, 2.454, 0.123, 0.126, 0.16);
  post(ilDaino, -5.982, 2.266, 0.057, 2.532);
  post(ilDaino, -5.574, 1.385, 0.192, 0.934);

  // The display ends before the passage. Its two sides continue into
  // a narrow open court, with daylight beyond the balcony.
  for (const [a, b] of [[-10.195, argenta.passage], [argenta.pier, 10.837]])
    row(argenta, a, argentaFace(a), b, argentaFace(b), 0.161, 5.41);
  for (const [x, back] of [[argenta.passage, -21.618], [argenta.pier, -9.352], [-10.195, -15.137], [10.837, -9.162]])
    row(argenta, x, argentaFace(x), x, back, 0.175, 2.71);
  row(argenta, 4.186, -9.352, 5.831, -9.352, 0.153, 2.57);
  row(argenta, 5.831, -9.352, 5.831, -21.618, 0.167, 2.57);
  row(argenta, 1.429, -21.618, 6.531, -21.618, 0.165, 3.13);
  row(argenta, 5.831, -9.162, 10.837, -9.162, 0.161, 5.45);
  row(argenta, -3.465, 0.144, -2.777, -0.327, 0.113, 2.071);
  row(argenta, -4.635, 0.118, -3.758, -0.458, 0.278, 1.123);
  row(argenta, -9.965, -0.666, -6.709, -0.208, 0.171, 0.522);

  // The door, overhead gate and angled glass share a single wall.
  for (let i = 1; i < go4Wall.edge.length; i++) {
    const [x, d] = go4Wall.edge[i - 1], [u, v] = go4Wall.edge[i];
    row(go4Wall, x, d, u, v, 0.158, 4.06);
  }
  // Seal both steps where the straight tile meets the splayed returns.
  row(go4Wall, -13.389, -19.414, -12.694, -19.414, 0.166, 4.06);
  row(go4Wall, 18.957, -19.414, 20.862, -19.414, 0.166, 4.06);
  row(go4Wall, -13.339, -19.391, -14.087, -21.063, 0.132, 4.06);
  row(go4Wall, 20.071, -19.391, 19.336, -21.063, 0.142, 4.06);
  row(go4Wall, 19.336, -21.063, 18.268, -21.063, 0.142, 4.06);
  for (const [a, b] of [[-2.793, 1.977], [10.368, 16.648], [20.006, 26.036]])
    row(go4Wall, a, 0.569, b, 0.569, 0.317, 0.519);
  row(go4Wall, -4.533, -0.162, -6.578, -0.162, 0.235, 0.516);
  row(go4Wall, -6.578, -0.162, -9.625, -6.92, 0.255, 0.593);
  row(go4Wall, -9.625, -6.92, -7.198, -6.92, 0.207, 0.432);

  // Keep the walk between the takeaway bins and the parking post clear.
  for (let i = 1; i < deBrugWall.edge.length; i++) {
    const [x, d] = deBrugWall.edge[i - 1], [u, v] = deBrugWall.edge[i];
    row(deBrugWall, x, d, u, v, 0.157, 3.37);
  }
  for (const x of [-5.824, 2.146]) post(deBrugWall, x, -0.742, 0.17, 0.85);
  post(deBrugWall, 9.317, 1.874, 0.055, 2.74);
  post(deBrugWall, 9.789, -0.596, 0.04, 1.56);
  post(deBrugWall, -10.711, -0.604, 0.05, 2.74);

  for (const site of brusselsWest)
    for (const [u, d, x, z] of site.walls) row(site, u, d, x, z, 0.146, 3.15);
  for (const u of maes.piers) {
    row(maes, u, -0.304, u, -0.082, 0.182, 2.86);
    post(maes, u, -1.799, 0.164, 3.15);
  }
  row(maes, -4.876, -1.141, -2.81, -1.141, 0.138, 0.237);
  row(fikaLab, 3.586, -0.879, 3.586, -0.218, 0.242, 1.821);
  row(fikaLab, 4.258, -0.941, 5.864, -0.941, 0.194, 1.052);
  row(interBikes, -2.781, 0.337, -2.482, 0.337, 0.118, 2.361);

  // The two set-backs lead to the café door and the private door.
  for (const edge of [nuu.edge, frietverslinder.edge]) {
    for (let j = 1; j < edge.length; j++) {
      const [u, d] = edge[j - 1], [x, z] = edge[j];
      row(nuu, u, d, x, z, 0.121, 5.92);
    }
  }
  for (const x of nuu.terrace) row(nuu, x - 0.58, 0.328, x + 0.58, 0.328, 0.285, 0.817);
  row(nuu, 12.59, -2.213, 13.488, -2.401, 0.302, 0.437);
  post(nuu, -5.65, 10.94, 0.087, 5.64);

  // The Printing Shop windows follow the bend, with one step
  // at the front. The windbreak stops short of the two planters.
  for (let i = 1; i < printingShop.edge.length; i++) {
    const [u, d] = printingShop.edge[i - 1], [x, z] = printingShop.edge[i];
    row(printingShop, u, d, x, z, 0.128, 3.41);
  }
  row(printingShop, -0.643, 0.179, 0.643, 0.179, 0.186, 0.16);
  post(printingShop, 0.74, 5.29, 0.158, 3.63);
  row(printingShop, 3.42, 0, 3.42, 3.59, 0.089, 2.11);
  row(printingShop, 3.42, 3.59, 6.44, 3.59, 0.089, 2.11);
  row(printingShop, 3.76, 0.29, 12.22, 0.29, 0.271, 0.48);
  for (const u of [8.04, 8.96]) post(printingShop, u, 3.68, 0.421, 0.797);
  row(printingShop, 16.23, 0, 16.23, 3.59, 0.089, 2.11);
  row(printingShop, 14.81, 3.59, 16.23, 3.59, 0.089, 2.11);

  // Boekhandelstraat. Follow the inset entrance at 3 and the
  // dark fluted wall set back under the screen south of number 5.
  row(joker, -4.18, 0.03, 2.19, 0, 0.127, 3.34);
  for (const x of [2.19, 3.55]) row(joker, x, 0, x, -1.164, 0.063, 3.34);
  row(joker, 2.19, -1.164, 3.55, -1.164, 0.076, 3.34);
  row(joker, 3.55, 0, 7.88, 0, 0.148, 3.67);
  row(joker, 5.34, 0.119, 6.61, 0.119, 0.117, 0.187);
  post(joker, 7.979, 0.107, 0.151, 0.422);
  row(joker, 7.88, 0, 7.88, -0.739, 0.114, 3.79);
  row(joker, 7.88, -0.739, 15.573, -1.094, 0.115, 3.79);
  row(joker, 15.573, -1.094, 18.1, -0.07, 0.115, 3.79);

  // The separate garage ramp runs under the first floor.
  for (const edge of [crelanDD.wall, crelanDD.edge]) {
    for (let j = 1; j < edge.length; j++) {
      const [u, d] = edge[j - 1], [x, z] = edge[j];
      row(crelanDD, u, d, x, z, 0.126, edge === crelanDD.edge ? 1.34 : 3.28);
    }
  }
  for (const [u, d] of [[-5.351, 1.204], [-3.297, -0.849]]) post(crelanDD, u, d, 0.164, 0.641);
  row(crelanDD, 5.311, 2.39, 7.529, 2.39, 0.286, 0.77);
  row(crelanDD, 6.261, 1.928, 6.261, 3.747, 0.15, 1.14);
  row(crelanDD, 8.4, 6.395, 8.4, 7.405, 0.102, 3.5);
  post(crelanDD, 9.62, 7.54, 0.208, 1.11);
  post(crelanDD, 6.22, 8.53, 0.116, 8.51);
  for (const [u, d] of [[-29.65, 8.69], [40.18, 8.16]]) post(crelanDD, u, d, 0.121, 7.8);
  row(crelanDD, 6.51, -5.03, 8.71, -3.01, 0.142, 1.88);
  row(crelanDD, 8.71, -3.01, 15.376, -2.752, 0.292, 1.88);

  // Eikstraat. The steps at the green pedestrian door project
  // over the paving. The two sets of steps at 8 and 10 turn inward.
  for (const { edge } of [terEycken, maHua]) {
    for (let j = 1; j < edge.length; j++) {
      const [u, d] = edge[j - 1], [x, z] = edge[j];
      row(terEycken, u, d, x, z, 0.139, 3.71);
    }
  }
  row(terEycken, -8.694, 0.681, -6.996, 0.588, 0.317, 1.12);
  for (const u of [5.362, 5.986, 6.622, 7.199, 7.778])
    row(terEycken, u - 0.192, 1.669, u + 0.192, 0.263, 0.214, 1.11);
  row(terEycken, 15.036, 0.997, 17.124, 1.164, 0.176, 0.478);
  post(terEycken, 34.674, 2.973, 0.228, 1.11);

  // Sint-Hubertusstraat and the return onto Tervuursestraat.
  for (const { edge } of [demoSpel, auFlan]) {
    for (let j = 1; j < edge.length; j++) {
      const [u, d] = edge[j - 1], [x, z] = edge[j];
      row(demoSpel, u, d, x, z, 0.122, 3.46);
    }
  }
  row(demoSpel, -14.24, -0.29, -3.24, -0.29, 0.132, 2.39);
  for (const [u, d] of auFlan.signals) post(demoSpel, u, d, 0.099, 2.63);
  post(demoSpel, auFlan.pier[0], auFlan.pier[1], 0.192, 3.664);
  post(demoSpel, auFlan.pump[0], auFlan.pump[1], 0.328, 3.028);
  row(demoSpel, 18.329, 1.906, 19.469, 1.906, 0.092, 1.816);
  row(demoSpel, 25.022, -0.071, 25.693, -0.071, 0.169, 1.118);
  row(demoSpel, 29.962, -3.137, 29.975, -3.669, 0.228, 1.078);

  // The garage and health centre doors sit across their respective
  // returns. Leave an uninterrupted route behind the two front beds.
  for (const { edge } of [fremozia, barFit]) {
    for (let j = 1; j < edge.length; j++) {
      const [u, d] = edge[j - 1], [x, z] = edge[j];
      row(fremozia, u, d, x, z, 0.127, 3.16);
    }
  }
  for (const [a, b, d, e] of rijwegBeds) {
    for (const u of [a, b]) row(fremozia, u, d, u, e, 0.096, 0.48);
    for (const v of [d, e]) row(fremozia, a, v, b, v, 0.096, 0.48);
  }
  for (const [a, b] of [[-10.12, -7.23], [17.78, 20.67]]) {
    row(fremozia, a, 0, b, 0, 0.111, 1.95);
    row(fremozia, a, -6.68, b, -6.68, 0.121, 3.24);
    row(fremozia, a < 0 ? a : b, -6.68, a < 0 ? a : b, 0, 0.119, 3.24);
  }
  for (const [u, d] of [[9.45, 3.74], [18.68, 3.23]]) post(fremozia, u, d, 0.172, 3.83);
  post(fremozia, 11.75, 6.21, 0.142, 7.93);
  for (const x of [-23.5, 46.55]) post(fremozia, x, 7.16, 0.131, 7.996);
  row(fremozia, 16.533, -2.118, 16.638, -0.176, 0.346, 1.132);

  for (const site of [tokio, deRaaf]) {
    const { edge } = site;
    for (let j = 1; j < edge.length; j++) {
      const [u, d] = edge[j - 1], [x, z] = edge[j];
      row(site, u, d, x, z, 0.121, 3.04);
    }
  }
  post(tokio, -0.452, -0.124, 0.082, 2.406);

  // The passage alongside number 28 leads to the set-back gable at 26.
  for (const edge of [frisador.edge, frisador.next]) {
    for (let j = 1; j < edge.length; j++) {
      const [u, d] = edge[j - 1], [x, z] = edge[j];
      row(frisador, u, d, x, z, 0.128, 5.78);
    }
  }
  row(frisador, 3.931, 1.252, 4.904, 1.224, 0.163, 0.267);
  post(frisador, 5.511, 1.085, 0.179, 1.283);
  row(frisador, -9.421, -0.413, -3.14, 0.631, 0.091, 1.938);
  row(frisador, -9.421, -0.413, -9.421, -1.174, 0.092, 1.938);
  row(frisador, 12.786, -8.462, 14.368, -8.482, 0.151, 0.269);
  row(frisador, 14.565, -8.438, 14.206, 3.845, 0.26, 1.45);
  post(frisador, -9.01, 6.64, 0.137, 7.417);

  // The screen round the terrace runs perpendicular to the long shade.
  // Leave the path to each side door and all the public pavement clear.
  for (let j = 1; j < xocolata.edge.length; j++) {
    const [u, d] = xocolata.edge[j - 1], [x, z] = xocolata.edge[j];
    row(xocolata, u, d, x, z, 0.122, 5.94);
  }
  post(xocolata, -9.6, 2.48, 0.118, 7.136);
  for (const [u, d] of xocolata.flags) post(xocolata, u, d, 0.071, 2.19);
  for (const d of [-8.44, -6.152]) row(xocolata, -4.455, d - 0.371, -4.455, d + 0.371, 0.411, 1.21);
  row(xocolata, -0.213, 0.807, -0.213, 3.008, 0.201, 0.681);
  row(xocolata, 0.342, 1.369, 0.342, 2.681, 0.244, 0.912);
  post(xocolata, 1.088, 0.641, 0.302, 0.899);
  row(xocolata, 2.278, 0.556, 5.997, 0.556, 0.273, 0.918);
  row(xocolata, 12.348, 0.326, 12.348, 3.929, 0.301, 0.63);

  // The straight footprint misses both doorways under the red canopy.
  for (let j = 1; j < docsBar.edge.length; j++) {
    const [u, d] = docsBar.edge[j - 1], [x, z] = docsBar.edge[j];
    row(docsBar, u, d, x, z, 0.143, 3.596);
  }
  post(docsBar, docsBar.tree[0], docsBar.tree[1], 0.111, 3.492);
  for (let j = 0; j < 8; j++) {
    const u = 1.363 + j * 1.133, d = 2.631 - u * 0.025;
    row(docsBar, u, d - 0.565, u, d + 0.565, 0.085, 0.82);
  }
  for (const [u, d] of [[2.718, 2.601], [7.941, 2.522]])
    row(docsBar, u, d - 0.648, u, d + 0.648, 0.201, 1.074);
  post(docsBar, 6.446, 2.966, 0.096, 2.324);

  // Stop at the parked bicycles in the open side of the entrance.
  // Keep the mailboxes, stone guards and two private gates solid.
  for (let j = 1; j < brouwers.edge.length; j++) {
    const [u, d] = brouwers.edge[j - 1], [x, z] = brouwers.edge[j];
    row(brouwers, u, d, x, z, 0.158, j >= 5 && j <= 6 ? 1.09 : 3.65);
  }
  row(brouwers, -7.965, 0.138, -7.002, 0.126, 0.157, 1.356);
  post(brouwers, 10.841, -0.028, 0.182, 0.574);
  post(brouwers, 14.004, -0.079, 0.182, 0.574);

  // Vlinderlaan 18. Retain the terrace edge at the left of the
  // open stairs and keep both the landing and ramp passable.
  {
    const { left, right, porch, front, steps, landing } = bandagisterie;
    row(bandagisterie, left, 0, porch[0], 0, 0.136, 3.47);
    row(bandagisterie, porch[1], 0, right, 0, 0.136, 3.47);
    for (const u of porch) row(bandagisterie, u, 0, u, front, 0.119, 3.34);
    row(bandagisterie, porch[0], front, porch[1], front, 0.117, 3.34);
    row(bandagisterie, left, -0.168, left, landing, 0.125, 0.54);
    row(bandagisterie, left, landing, steps[0], landing, 0.131, 0.54);
    row(bandagisterie, steps[0], landing, steps[0], landing + 1.126, 0.121, 0.51);
    row(bandagisterie, right, -0.091, right, 6.14, 0.224, 0.76);
    row(bandagisterie, right, 6.14, 9.935, 6.14, 0.265, 0.96);
  }

  // Albert Woutersstraat 9. Leave the garage recess accessible
  // between the shop and the low chair under the vine.
  {
    const { left, right, shopEnd, garageBack, cross } = pharmanema;
    row(pharmanema, left, 0.015, shopEnd, 0.015, 0.134, 3.2);
    for (const u of [shopEnd, right]) row(pharmanema, u, 0, u, garageBack, 0.126, 3.2);
    row(pharmanema, shopEnd, garageBack, right, garageBack, 0.138, 2.43);
    row(pharmanema, 5.947, -0.118, 5.947, 0.215, 0.26, 0.85);
    row(pharmanema, 6.42, 0.084, 7.386, 0.061, 0.32, 0.83);
    row(pharmanema, 7.798, -0.071, 8.594, -0.071, 0.138, 0.31);
    row(pharmanema, 8.944, 0.16, 9.335, 3.892, 0.355, 0.83);
    row(pharmanema, 9.335, 3.892, 12.592, 4.918, 0.375, 0.83);
    post(pharmanema, cross[0], cross[1], 0.094, 4.34);
    row(pharmanema, -7.093, 1.912, -5.246, 1.912, 0.26, 1.91);
    row(pharmanema, -5.246, 1.912, -5.246, -0.114, 0.26, 1.91);
  }

  // Blijde-Inkomststraat 11. The sign hangs above head height.
  // Keep the doorway recessed between its two stone guards.
  row(fakbar, fakbar.left, 0.058, fakbar.door - 1.15, 0.058, 0.132, 5.68);
  row(fakbar, fakbar.door + 1.15, 0.058, fakbar.divide, 0.058, 0.132, 5.68);
  row(fakbar, fakbar.door - 1.15, fakbar.front, fakbar.door + 1.15, fakbar.front, 0.132, 4.49);
  row(fakbar, fakbar.divide, 0.193, fakbar.right, 0.193, 0.145, 5.68);
  for (const u of [fakbar.door - 1.31, fakbar.door + 1.31]) post(fakbar, u, 0.171, 0.192, 0.54);

  for (const site of brusselsesteenwegSites) {
    for (let j = 1; j < site.edge.length; j++) {
      const [u, d] = site.edge[j - 1], [x, z] = site.edge[j];
      row(site, u, d, x, z, 0.161, 3.14);
    }
  }
  // Number 168 has an open sliding gate between the mailbox and
  // roadside sign. Keep a direct route through to the double door.
  row(mesAmis, -22.1, 4.5, 11.96, 9.4, 0.135, 1.93);
  post(mesAmis, 11.96, 9.49, 0.248, 1.27);
  row(mesAmis, 16.95, 7.47, 16.95, 10.1, 0.416, 5.34);
  row(mesAmis, 16.95, 0.18, 16.95, 7.47, 0.352, 0.95);
  for (const u of [12.26, 14.82]) post(mesAmis, u, 0.58, 0.238, 0.46);

  // The drive passes the flower bed on the south and turns behind it.
  for (let j = 1; j < duigem.edge.length; j++) {
    const [u, d] = duigem.edge[j - 1], [x, z] = duigem.edge[j];
    row(duigem, u, d, x, z, 0.179, 4.31);
  }
  row(duigem, 1.341, 1.016, 2.533, 1.016, 0.264, 0.547);
  row(duigem, -10.12, 3.26, -0.842, 3.151, 0.14, 1.064);
  row(duigem, -0.842, 3.151, -0.782, -0.064, 0.14, 1.064);
  row(duigem, 4.977, -6.447, 5.193, -8.106, 0.32, 0.44);
  row(duigem, 5.223, -13.082, 6.809, -13.082, 0.527, 0.652);
  row(duigem, 5.431, -13.087, 5.583, -17.925, 0.548, 0.642);
  post(duigem, duigem.sign[0], duigem.sign[1], 0.152, 1.419);

  // Keep the side of number 13 and the forecourts accessible.
  // Leave the path to 15 open between the flowers and the climber.
  for (let j = 1; j < oliveera.edge.length; j++) {
    const [u, d] = oliveera.edge[j - 1], [x, z] = oliveera.edge[j];
    row(oliveera, u, d, x, z, 0.168, 5.53);
  }
  for (const x of oliveera.boxes) post(oliveera, x, 2.887, 0.256, 1.075);
  row(oliveera, -10.247, 2.785, -6.914, 2.827, 0.398, 0.68);
  row(oliveera, 0.584, 0.046, 0.642, 2.854, 0.361, 0.47);
  row(oliveera, 3.641, -1.246, 3.578, 2.671, 0.452, 0.86);
  post(oliveera, 0.897, -1.804, 0.246, 2.36);
  row(oliveera, 10.461, 0.978, 10.439, 2.783, 0.395, 0.34);

  // The private garage descends under the street terrain. Keep both
  // ends of the pavement and the path between the white piers clear.
  for (const [edge, height] of [
    [[[grensstraat.adjoining, -15.36], [grensstraat.adjoining, 0], [grensstraat.right, 0], [3.73, -11.96]], 4.62],
    [[[-10.08, 4.427], [-4.18, 4.427], [-4.051, 0]], 1.36],
    [[[0.32, 4.529], [3.411, 4.509], [3.713, 0]], 0.37],
    [[[6.214, 4.45], [6.379, 0.021], [6.266, -11.432]], 1.89],
  ] as const) {
    for (let j = 1; j < edge.length; j++) {
      const [x, z] = edge[j - 1], [u, d] = edge[j];
      row(grensstraat, x, z, u, d, 0.163, height);
    }
  }
  for (let j = 1; j < grensstraat.ramp.length; j++) {
    const [x, z] = grensstraat.ramp[j - 1], [u, d] = grensstraat.ramp[j];
    row(grensstraat, x, z, u, d, 0.146, j === 2 ? 0.16 : 0.68);
  }
  post(grensstraat, 3.415, 4.36, 0.323, 1.11);
  post(grensstraat, 6.114, 4.365, 0.317, 1.07);
  row(grensstraat, 4.061, -5.835, 5.749, -5.824, 0.319, 2.64);
  row(grensstraat, 6.443, 3.213, 6.498, -10.817, 0.413, 1.687);

  // The two raised private gardens meet the terrace at the garages.
  // Leave the full driveway and the pavements around the bend open.
  for (const edge of [
    [[-12.744, -0.07], [4.163, -0.066], [4.163, -13.91]],
    [[-12.744, -13.824], [-12.744, -0.07]],
    [[-12.78, -2.467], [-15.865, -2.475], [-15.853, 9.18], [-10.772, 9.346], [-9.708, 9.014],
      [-9.047, 8.448], [-8.698, 7.573], [-8.572, 6.513], [-8.593, 1.912], [0.603, 1.965]],
    [[0.603, 1.965], [0.551, 6.048], [0.763, 7.528], [1.216, 8.561], [1.989, 9.214],
      [3.118, 9.545], [8.822, 9.837], [11.052, 9.921], [12.891, 9.976], [13.597, 9.523],
      [12.873, 6.449], [8.316, -13.768], [4.166, -13.76]],
  ]) {
    for (let j = 1; j < edge.length; j++) {
      const [x, z] = edge[j - 1], [u, d] = edge[j];
      row(davidts, x, z, u, d, 0.178, 2.393);
    }
  }
  post(davidts, 2.267, 9.747, 0.053, 1.927);
  post(davidts, -17.09, 9.81, 0.127, 7.923);

  for (let i = 1; i < martens.walls.length; i++) {
    const [x, d] = martens.walls[i - 1], [u, v] = martens.walls[i];
    row(martens, x, d, u, v, 0.144, 3.92);
  }
  for (const x of martens.trees) post(martens, x, 3.39, 0.13, 3.92);
  for (const [x, d, r] of [[-6.859, 0.557, 0.45], [2.695, 3.289, 0.357], [12.072, 3.393, 0.451]])
    post(martens, x, d, r, 0.793);
  row(martens, 7.584, 3.443, 11.421, 3.443, 0.485, 0.98);

  // Ground floor returns only. Keep the lane and the space beneath
  // the upper rooms clear except for the parked bicycles and planter.
  for (const edge of paswerkerij.edges) {
    for (let i = 1; i < edge.length; i++) {
      const [x, d] = edge[i - 1], [u, v] = edge[i];
      row(paswerkerij, x, d, u, v, 0.145, 2.98);
    }
  }
  row(paswerkerij, -13.996, 6.304, -12.374, 6.304, 0.193, 1.09);
  row(paswerkerij, -14.306, 5.865, -12.8, 5.865, 0.191, 1.08);
  row(paswerkerij, -0.377, -1.073, 1.221, -1.073, 0.182, 1.07);
  row(paswerkerij, -6.276, 5.773, -4.728, 5.773, 0.405, 1.14);
  post(paswerkerij, -0.849, -1.227, 0.177, 0.58);
  // The Kwadraat steps, courtyard, lamp and posts leave a strip
  // of pavement between the windows and the kerb.
  row(kwadraat, kwadraat.left, -0.084, kwadraat.right, -0.054, 0.14, 7.13);
  row(kwadraat, -0.57, 0.534, 1.202, 0.534, 0.141, 0.52);
  row(kwadraat, -0.57, 0.27, 1.202, 0.27, 0.141, 0.52);
  for (const u of kwadraat.posts) post(kwadraat, u, 2.127 + 0.006 * u, 0.064, 0.817);
  post(kwadraat, -4.98, -0.02, 0.106, 6.9);
  row(kwadraat, -4.824, -0.433, -4.824, -1.329, 0.23, 0.921);
  row(kwadraat, -4.361, -0.122, -4.361, -9.537, 0.162, 7.13);
  row(kwadraat, -12.839, -9.502, -4.443, -9.502, 0.151, 3.643);
  for (const [u, d] of kwadraat.planters) post(kwadraat, u, d, 0.49, 0.818);
  // Preserve the passage below the first floor of number 39.
  row(kwadraat, 5.19, 0.041, 5.19, -13.944, 0.144, 6.13);
  row(kwadraat, 10.461, 0.036, 19.851, 0.043, 0.17, 5.887);
  row(kwadraat, 14.888, 0.458, 15.95, 0.458, 0.19, 0.226);
  row(kwadraat, 10.461, 0.029, 10.461, -2.467, 0.156, 3.107);
  row(kwadraat, 8.616, -2.453, 10.469, -2.453, 0.162, 3.107);
  row(kwadraat, 8.616, -2.453, 8.63, -5.875, 0.162, 3.107);
  post(kwadraat, 8.593, -0.994, 0.286, 0.571);

  // Blokkenstraat. Both glazed doors are recessed behind the new
  // cladding. Follow the turn of number 5 away from the forecourt.
  row(gielis, gielis.left, -0.035, gielis.right, -0.354, 0.15, 6.53);
  row(gielis, -6.37, -2.741, -6.37, -0.01, 0.171, 6.53);
  row(gielis, -9.529, -2.786, -6.365, -2.786, 0.145, 3.25);
  row(gielis, -9.608, -9.859, -9.529, -2.786, 0.145, 3.25);
  row(gielis, -0.612, 0.347, 0.923, 0.316, 0.208, 0.429);
  post(gielis, -6.696, 0.199, 0.246, 1.224);
  post(gielis, 4.181, 0.358, 0.155, 1.264);
  post(gielis, 4.177, 3.416, 0.179, 1.293);
  row(blokkenNext, 0.036, -0.097, blokkenNext.width, -0.115, 0.168, 3.11);
  // Nobelberg 51. Keep both approaches and the central pedestrian
  // leaf clear between the short stacks of crates.
  {
    const { left, right, rear } = robberechts;
    row(robberechts, left - 1.33, -0.055, right - 0.084, -0.047, 0.158, 6.14);
    row(robberechts, right - 0.084, -0.047, rear[0] - 0.09, rear[1], 0.159, 6.14);
    post(robberechts, 0.026, 0.31, 0.34, 0.843);
    post(robberechts, 1.747, 0.081, 0.188, 1.691);
    row(robberechts, 2.482, 0.329, 2.971, 0.366, 0.296, 0.95);
    row(robberechts, 4.619, 0.334, 5.494, 0.339, 0.289, 0.653);
    post(robberechts, 6.859, 0.341, 0.327, 1.122);
    row(robberechts, 9.797, -0.66, 7.521, -8.922, 0.494, 1.774);
  }
  // The concrete cylinders line the edge of the cycle path at Nobelberg.
  // Leave the entrance, rack approach and side path unobstructed.
  {
    const site = nobelberg;
    for (const [u, d] of site.bollards) post(site, u, d, 0.302, 0.51);
    post(site, -2.135, 0.487, 0.224, 1.056);
    row(site, 0.143, 0.373, 2.273, 0.373, 0.18, 0.433);
    row(site, -13.49, 3.933, -5.944, 3.995, 0.153, 6.32);
    row(site, -5.968, 3.995, -5.968, 0.443, 0.154, 6.32);
    row(site, -5.968, 0.443, site.left, 0.518, 0.144, 6.32);
    row(site, site.left, 0.518, site.left, -0.104, 0.146, 6.32);
    row(site, site.left, -0.104, 2.812, -0.104, 0.142, 6.32);
    row(site, 2.523, 0.479, 2.819, 0.479, 0.157, 6.32);
    row(site, 2.819, 0.479, 2.809, -3.612, 0.157, 6.32);
    row(site, 2.809, -3.612, 6.405, -3.612, 0.158, 6.32);
    row(site, 6.405, -3.612, 6.403, -9.529, 0.151, 6.32);
    row(site, 6.403, -9.529, 11.098, -9.494, 0.151, 6.32);
    post(site, -13.8, 4.43, 0.092, 2.873);
    row(site, 8.372, -9.103, 9.813, -9.095, 0.262, 0.923);
  }
  // Karrestraat. Keep the two open sides of the machine shelter
  // accessible. The cabinet fronts turn across the back of the left bay.
  {
    const hut = halveShelter;
    const { left, right, board } = tenHalve;
    row(tenHalve, left, 0.294, right, 0.258, 0.162, 5.41);
    row(tenHalve, left, 0.294, left - 0.078, -15.54, 0.156, 5.41);
    row(tenHalve, right, 0.258, right - 0.078, -15.54, 0.156, 5.41);
    row(tenHalve, -5.38, -0.076, -5.38, -2.153, 0.235, 0.749);
    row(tenHalve, -1.30, 0.757, 3.11, 0.741, 0.399, 0.682);
    row(tenHalve, 9.02, -14.75, 9.08, 4.36, 0.374, 1.99);
    row(tenHalve, -10.461, -15.09, -10.444, 2.376, 0.28, 1.838);
    row(tenHalve, board.u - 0.48, board.d + 0.389, board.u + 0.48, board.d - 0.389, 0.114, 1.476);
    post(tenHalve, -1.561, 10.557, 0.247, 0.931);
    row(hut, -2.943, -0.084, -2.943, -2.832, 0.159, 2.456);
    row(hut, -2.344, -0.096, -2.344, -2.448, 0.191, 2.091);
    row(hut, -2.894, -2.812, 2.929, -2.812, 0.182, 2.456);
    row(hut, -2.29, -2.092, 0.251, -2.092, 0.188, 2.166);
    row(hut, 0.356, -2.145, 0.356, -0.104, 0.179, 2.296);
    row(hut, -0.338, -0.032, 1.022, -0.084, 0.165, 2.108);
    row(hut, 0.411, -0.602, 2.914, -0.602, 0.186, 2.383);
    row(hut, 2.973, -2.776, 2.973, -0.115, 0.124, 2.472);
    post(hut, 1.236, 0.046, 0.164, 0.373);
  }
  // Kouterstraat. Follow the three windows around the southwest
  // corner and the return to the bicycle storage beside number 29.
  for (let i = 0; i <= 38; i++)
    post(louis, louis.left + (louis.right - louis.left) * i / 38, -0.058, 0.151, 3.04);
  for (let i = 1; i <= 39; i++) {
    const d = -0.34 * i;
    post(louis, louis.left + d * Math.cos(louis.west), -d * Math.sin(louis.west), 0.159, 6.96);
  }
  for (let i = 1; i <= 17; i++)
    post(louis, louis.right + 0.034 * i, 0.33 * i, 0.162, 6.95);
  for (const u of louis.posts) post(louis, u, 4.29, 0.071, 0.812);
  post(louis, -3.72, 0.827, 0.177, 2.48);
  post(louis, louis.flag.u, louis.flag.d, 0.157, 3.522);
  // Waversebaan 199 and Wijngaardlaan 2C share a corner. The garage,
  // two entrances and raised step at 201 face the two open walks.
  {
    const { left, join, right, slope, stops, kerb } = fomar;
    for (const [a, b, x, z, radius, height] of [
      [left, 0, join, 0, 0.113, 6.14],
      [join, 0, right, -0.281, 0.113, 6.33],
      [3.258, 0.231, 4.347, 0.231, 0.181, 0.252],
      [left, 0, left - slope * 10.214, -10.214, 0.118, 6.14],
      [-4.463, -10.214, -4.865, -14.972, 0.127, 3.14],
      [-4.326, -14.972, -13.46, -15.24, 0.121, 0.823],
      [-12.873, -2.943, -12.971, -10.543, 0.061, 0.483],
      [11.314, -1.032, 16.813, -0.715, 0.653, 2.565],
    ]) {
      const n = Math.ceil(Math.hypot(x - a, z - b) / 0.354);
      for (let i = 0; i <= n; i++) post(fomar, a + (x - a) * i / n, b + (z - b) * i / n, radius, height);
    }
    // Low concrete wheel stops leave the gap in front of the side ramp.
    for (const k of [-0.311, 0, 0.311]) {
      for (const d of stops) post(fomar, -7.136 + slope * d, d + k, 0.143, 0.179);
      for (const u of kerb) post(fomar, u + k, -0.298, 0.143, 0.179);
      post(fomar, -12.18 + k * 0.64, -1.22 - k * 0.77, 0.143, 0.179);
    }
    post(fomar, -10.89, 0.072, 0.076, 2.998);
    post(fomar, -13.093, -1.947, 0.082, 2.945);
    post(fomar, 8.688, 0.028, 0.103, 7.075);
    post(fomar, -2.739, 0.157, 0.164, 0.432);
  }
  // Jodenstraat. Keep both arches open through to the same vestibule.
  row(deBlick, deBlick.left, 0.044, deBlick.right, 0.035, 0.151, 3.318);
  row(deBlickSide, -8.513, 0.041, 0, 0.041, 0.149, 3.487);
  row(deBlick, -2.943, 0.27, -2.137, 0.27, 0.185, 0.485);
  row(postKruidvat, postKruidvat.left, 0.076, 0.873, 0.076, 0.166, 5.86);
  row(postKruidvat, 0.762, 0, 0.762, -3.84, 0.142, 5.87);
  row(postKruidvat, 0.762, -3.84, 4.855, -3.84, 0.151, 5.87);
  row(postSide, 3.787, 0.095, postKruidvat.end, 0.095, 0.161, 5.87);
  row(postKruidvat, 3.336, 0.068, 4.461, 0.068, 0.168, 5.87);
  row(postSide, 0, 0.053, 1.382, 0.053, 0.159, 5.87);
  row(postKruidvat, 3.417, -0.084, 3.417, -1.244, 0.156, 5.87);
  row(postKruidvat, 3.417, -1.244, 4.467, -1.244, 0.156, 5.87);
  row(postKruidvat, postKruidvat.steps - 0.895, 0.469, postKruidvat.steps + 0.895, 0.469, 0.278, 0.56);
  // Low bicycle line, promotional boards and two wheeled displays.
  row(postKruidvat, -6.805, 0.613, -1.743, 0.613, 0.326, 1.266);
  for (const [site, cart, board, flag] of [
    [postKruidvat, 3.93, -0.553, 0.408], [postSide, 0.609, 5.104, 4.129],
  ] as const) {
    row(site, cart - 0.299, 0.672, cart + 0.299, 0.672, 0.254, 1.655);
    row(site, board - 0.218, 0.627, board + 0.218, 0.627, 0.266, 1.252);
    post(site, flag, 0.512, 0.249, 3.358);
  }
  for (const site of diestsevestSites) {
    const { left, right, bayLeft: a, bayRight: b, recess: d } = site;
    row(site, left, 0.025, a, 0.025, 0.145, 3.722);
    row(site, a, 0.015, a, d, 0.146, 3.722);
    row(site, a, d, b, d, 0.146, site === midas ? 1.543 : 3.722);
    row(site, b, d, b, 0.015, 0.146, 3.722);
    row(site, b, 0.025, right, 0.025, 0.145, 3.722);
  }
  // Two flags frame Lucien’s open door. Leave a path between the
  // display bikes to the glazing at the back of the forecourt.
  for (const u of [-2.526, 6.212]) post(lucienVest, u, 0.451, 0.262, 2.961);
  row(lucienVest, 0.095, -1.638, 0.997, -2.124, 0.604, 1.189);
  row(lucienVest, 4.061, -1.43, 5.421, -2.456, 0.804, 1.329);
  row(midas, -4.003, 0.586, -2.243, 0.586, 0.327, 1.679);
  row(midas, 3.329, -0.52, 3.329, -2.027, 0.301, 2.588);
  // The coarse fallback cells straddle both outer side walls.
  row(lucienVest, -8.28, -0.162, -8.28, -5.485, 0.166, 9.251);
  row(midas, 4.808, -0.438, 4.808, -7.646, 0.166, 6.376);
  {
    const r = ristoranteRossi, p = thomasStapleton;
    row(r, r.left, 0.021, r.right, 0.021, 0.143, 3.558);
    row(p, p.left, 0.046, p.right, 0.046, 0.159, 3.689);
    // Exposed return to number 2, two folded parasols and the
    // raised threshold at the head of the wooden ramp.
    row(p, p.right, 0, 9.28, -1.42, 0.145, 3.787);
    for (const u of [-5.334, 2.279]) post(p, u, 0.566, 0.288, 2.904);
    row(p, p.door - 0.811, 0.381, p.door + 0.811, 0.381, 0.123, 0.127);
    row(p, p.sideDoor - 0.823, 0.274, p.sideDoor + 0.823, 0.274, 0.113, 0.161);
  }
  // Number 2 and its garden boundary follow the same building line.
  {
    const g = galerieLouisPierre, v = louisPierreSide;
    row(g, g.garden, -0.035, g.left, 0.016, 0.155, 3.59);
    row(g, g.left, 0.016, g.right, 0.016, 0.164, 3.973);
    row(g, g.door - 0.817, 0.29, g.door + 0.817, 0.29, 0.156, 0.244);
    row(v, v.left, 0.024, v.right, 0.024, 0.157, 3.932);
    post(g, -10.792, 0.24, 0.103, 1.267);
    post(g, 5.313, 0.469, 0.083, 4.93);
  }
  {
    const t = tweebronnen;
    let start = t.left;
    for (const { u, half, d } of tweebronnenRecesses) {
      row(t, start, 0, u - half, 0, 0.158, 3.882);
      row(t, u - half, 0, u - half, d, 0.159, 3.384);
      row(t, u - half, d, u + half, d, 0.142, 3.384);
      row(t, u + half, d, u + half, 0, 0.159, 3.384);
      start = u + half;
    }
    row(t, start, 0, t.right, 0, 0.159, 3.73);
    row(t, 7.116, 0.285, 7.116, -0.544, 0.099, 1.642);
    post(t, 29.347, 0.519, 0.319, 0.991);
    post(t, 10.926, 0.265, 0.093, 3.291);
  }
  // The door to Harvest Club sits behind the angled end of the display.
  for (const { walls } of layensSites) {
    for (const site of walls) {
      if (site !== harvestSquare) row(site, -site.half, 0.032, site.half, 0.032, 0.159, 3.522);
    }
  }
  row(harvestSquare, -harvestSquare.half, 0.036, 2.175, 0.036, 0.155, 3.607);
  row(harvestSquare, 2.175, 0.036, 2.293, -0.624, 0.137, 3.607);
  row(harvestSquare, 2.293, -0.624, 3.558, -0.624, 0.153, 3.607);
  row(harvestSquare, 3.558, -0.624, 3.627, 0.047, 0.138, 3.607);
  row(harvestSquare, 3.627, 0.047, harvestSquare.half, 0.047, 0.147, 3.607);
  row(harvestClub, -1.703, 0.273, -1.366, 0.273, 0.194, 1.346);
  row(moochie, moochie.board - 0.158, 0.599, moochie.board + 0.158, 0.599, 0.275, 1.228);
  post(moochie, moochie.bin, 0.38, 0.202, 0.717);
  // Both grey cabinets sit on the pavement, clear of the glazed doors.
  row(dewit, dewit.left, 0.021, dewit.end, 0.085, 0.136, 3.119);
  row(dewitChamfer, -2.472, 0, 0, 0, 0.143, 3.119);
  row(dewitSide, -9.923, 0, 0, 0, 0.146, 3.119);
  row(dewitSide, -4.693, 0.262, -3.711, 0.262, 0.171, 0.143);
  row(dewit, dewit.cabinet - 0.476, 0.366, dewit.cabinet + 0.476, 0.366, 0.212, 1.341);
  row(grotteke, grotteke.start, 0.113, grotteke.left, 0.149, 0.157, 3.096);
  row(grotteke, grotteke.left, 0.036, grotteke.right, 0.131, 0.141, 3.096);
  row(grotteke, grotteke.right, 0.217, grotteke.end, 0.268, 0.144, 3.096);
  post(grotteke, -2.635, 0.426, 0.217, 0.984);
  // Groenstraat. The glass blocks and doors are behind the line
  // of steel posts. Keep the whole covered strip between them open.
  {
    const { left, reveal, inset, right, posts } = excelsior;
    row(excelsior, left, -0.024, reveal, -0.024, 0.145, 3.125);
    row(excelsior, reveal - 0.074, 0, reveal - 0.074, -inset, 0.126, 3.125);
    row(excelsior, reveal, -inset, right, -inset, 0.142, 3.125);
    row(excelsior, right - 0.082, -inset, right - 0.082, 0, 0.126, 3.125);
    row(excelsior, right, -0.024, excelsior.end, -0.024, 0.145, 3.125);
    for (const u of posts) post(excelsior, u, -0.034, 0.135, 3.125);
    row(ecoWash, ecoWash.left, -0.028, ecoWash.right, -0.028, 0.152, 3.7);
    row(ecoWash, ecoWash.start, 0.143, ecoWash.left, 0.143, 0.159, 3.7);
    row(ecoWash, ecoWash.right, 0.123, ecoWash.end, 0.123, 0.149, 3.7);
    row(ecoWash, -5.356, 0.327, -4.33, 0.327, 0.179, 0.285);
    row(ecoWash, 4.472, 0.143, 5.724, 0.143, 0.123, 1.974);
  }
  // De Reynaert. Keep the corner stairs clear of the parked cycles.
  {
    const { left, turn, door } = reynaert;
    row(reynaert, left, -0.035, turn, -0.017, 0.162, 3.925);
    row(reynaertEntry, 0, -0.035, 2.729, -0.035, 0.162, 3.925);
    row(reynaertSide, 0, -0.035, 3.539, -0.035, 0.162, 3.925);
    row(reynaertHouse, 0, -0.035, 5.376, -0.035, 0.162, 3.925);
    row(reynaertEntry, door - 0.712, 0.268, door + 0.712, 0.268, 0.238, 0.56);
    row(reynaert, -8.891, 0.236, -7.725, 0.236, 0.203, 0.426);
    row(reynaertHouse, 0.509, 0.202, 1.587, 0.202, 0.176, 0.351);
    row(reynaertSide, 1.291, 0.255, 2.553, 0.255, 0.182, 0.712);
    row(reynaert, -6.877, 0.354, 0.627, 0.354, 0.222, 1.049);
    post(reynaert, 3.132, 0.312, 0.064, 3.133);
  }
  // Brabançonnestraat. Two raised white doors on the long wall
  // and a third set of steps around the corner on Frederik Lintsstraat.
  {
    const { left, seam, right, door, homes } = clubMet;
    row(clubMet, left, -0.06, seam, -0.06, 0.163, 3.78);
    row(clubMet, seam, -0.06, right, 0.101, 0.163, 3.78);
    for (const x of homes) row(clubMet, x - 0.808, 0.345, x + 0.808, 0.345, 0.25, 0.669);
    row(clubMetSide, clubMet.returnEnd, -0.045, 0, -0.045, 0.147, 3.78);
    row(clubMetSide, -7.179, 0.279, -6.208, 0.279, 0.187, 0.411);
    row(clubMetSide, door - 0.743, 0.339, door + 0.743, 0.339, 0.256, 0.567);
    row(clubMet, 0.881, 0.321, 3.418, 0.321, 0.173, 1.074);
    row(clubMet, -4.381, 0.264, -3.109, 0.264, 0.158, 0.984);
    post(clubMet, -4.721, 0.388, 0.062, 3.476);
    post(clubMetSide, -4.449, 0.723, 0.052, 3.241);
  }
  // Gloria. Both sets of doors are behind the cladding. Keep the
  // through walk clear of the menu stand, cycle and three poles.
  {
    const { left, right, door, hall, inset, column } = gloria;
    for (const [a, b] of [[left, door - 0.704], [door + 0.704, hall - 0.704], [hall + 0.704, right]])
      row(gloria, a, -0.091, b, -0.091, 0.148, 3.27);
    for (const u of [door, hall]) {
      for (const x of [u - 0.765, u + 0.765]) row(gloria, x, 0, x, -inset, 0.105, 3.27);
      row(gloria, u - 0.668, -inset, u + 0.668, -inset, 0.139, 3.27);
    }
    post(gloria, column, -0.101, 0.222, 3.27);
    post(gloria, 2.393, 0.365, 0.319, 1.06);
    row(gloria, -4.016, 0.238, -2.556, 0.238, 0.142, 1.02);
    post(gloria, -10.979, 0.85, 0.087, 6.18);
    for (const u of [-19.664, 16.368]) post(gloria, u, 0.882, 0.051, 3.73);
    for (const u of [-23.395, -21.224, 18.219, 20.547]) post(gloria, u, -0.72, 0.095, 0.71);
    row(gloria, -27.913, -8.294, -23.607, -8.294, 0.093, 2.21);
    row(gloria, 18.672, -8.294, 22.904, -8.294, 0.093, 2.21);
  }
  // Heerstraat 9. Two doorways, a garage and a gate across the
  // narrow left-hand path. Keep the residential entrance reachable.
  {
    const { left, corner, inset, right, house } = hairConcept;
    for (const [a, b, x, d] of [
      [left, -0.084, corner, -0.084], [corner, 0, corner, -inset], [corner, -inset, right, -inset],
      [left, -0.07, left, -8.851], [right, -inset, right, -8.838],
    ]) row(hairConcept, a, b, x, d, 0.147, 3.42);
    row(hairConcept, house - 0.445, -3.923, house + 0.445, -3.923, 0.203, 0.206);
    row(hairConcept, -6.355, -8.817, left, -8.817, 0.134, 1.214);
    row(hairConcept, -6.509, -8.817, -6.509, 4.971, 0.301, 1.779);
    row(hairConcept, -9.379, 5.017, -6.393, 5.017, 0.101, 1.363);
    for (const [x, d] of [[-2.733, 5.112], [6.453, 5.437], [8.347, 5.522], [10.251, 5.605]])
      post(hairConcept, x, d, 0.111, 0.676);
    post(hairConcept, 5.977, 5.248, 0.344, 0.982);
    post(hairConcept, 4.989, 2.337, 0.489, 0.651);
    post(hairConcept, 9.737, 5.879, 0.142, 6.62);
    post(hairConcept, 9.376, 5.606, 0.207, 0.61);
    post(hairConcept, 9.617, 4.478, 0.834, 1.356);
  }
  // Pleinstraat. Keep the gravel between the hedge and both houses
  // open all the way to the shopfront. The third tree is on the island.
  {
    const { left, right } = naturel;
    row(naturel, left, -0.084, right, -0.084, 0.145, 3.14);
    row(naturel, 6.14, 0.62, 13.46, 0.5, 0.147, 6.16);
    row(naturel, 7.588, 1.126, 8.846, 1.103, 0.248, 0.451);
    row(naturel, -7.831, -4.104, -7.831, 8.805, 0.407, 1.804);
    row(naturel, -14.541, 8.814, -7.831, 8.814, 0.294, 1.774);
    row(naturel, -7.714, -1.571, -3.275, -1.571, 0.311, 1.902);
    row(naturel, 5.079, 2.339, 6.604, 2.309, 0.319, 0.514);
    row(naturel, 13.471, 0.501, 17.89, 0.431, 0.136, 2.284);
    row(naturel, 17.846, 0.412, 17.846, 8.842, 0.107, 1.328);
    for (const [u, d] of [[-5.054, 0.947], [4.526, 0.88], [9.911, 7.112]])
      post(naturel, u, d, 0.483, 3.894);
    post(naturel, 16.051, 8.942, 0.234, 1.103);
  }
  // Peter Benoitlaan. The shop door cuts across the corner, while
  // the residential arch leads back to a second door by the stairs.
  {
    const { cut, width, depth, arch, bollards } = allureWall;
    const edges = [[0, -depth], [0, -cut], [cut, 0], [arch - 0.704, 0],
      [arch - 0.704, -1.78], [arch + 0.704, -1.78], [arch + 0.704, 0], [width, 0]];
    for (let i = 1; i < edges.length; i++) {
      const [a, b] = edges[i - 1], [x, z] = edges[i];
      row(allureWall, a, b, x, z, 0.174, 2.71);
    }
    for (const [x, d] of bollards) post(allureWall, x, d, 0.099, 0.938);
    for (const [x, d] of [[-0.276, -1.185], [1.185, 0.276]]) post(allureWall, x, d, 0.312, 0.864);
    row(allureWall, -0.223, -9.141, -2.656, -9.141, 0.276, 0.971);
    row(allureWall, -2.656, -9.141, -2.656, -14.589, 0.276, 0.971);
    post(allureWall, -2.987, -13.492, 0.056, 2.317);
  }
  // Follow the three returns at the salon, then the recessed garage
  // gates and the piers carrying the flats above Mezenlaan.
  {
    const walls = [[-7.854, -2.801], [-6.252, -0.413], [-4.769, -1.455], [estilo.left, -0.018],
      [3.954, -0.018], [3.954, -5.762], [10.647, -5.762], [10.647, -0.018],
      [estilo.right, -0.018], [estilo.right, -4.081]];
    for (let k = 1; k < walls.length; k++) {
      const [a, b] = walls[k - 1], [x, z] = walls[k];
      const n = Math.ceil(Math.hypot(x - a, z - b) / 0.364);
      for (let i = 0; i <= n; i++) post(estilo, a + (x - a) * i / n, b + (z - b) * i / n, 0.128, 2.67);
    }
    for (const x of [5.176, 7.847]) post(estilo, x, -0.179, 0.169, 2.68);
    post(estilo, -6.252, -0.413, 0.186, 2.67);
    post(estilo, -8.704, -3.09, 0.118, 3.41);
    post(estilo, -8.315, -2.675, 0.232, 1.03);
    post(estilo, -1.315, 0.405, 0.053, 3.07);
  }
  // Kapelstraat. Follow the bend to the inset red door. Leave the
  // paved approach between the two patches of ground cover clear.
  {
    const { left, bend, right, door, posts, pole } = vertier;
    for (const [a, b, x, z, radius, height] of [
      [left, -3.536, bend, -0.065, 0.152, 3.045],
      [bend, -0.065, right, -0.073, 0.152, 3.045],
      [right, -0.023, 8.74, -17.49, 0.129, 4.65],
      [door - 0.584, 0.251, door + 0.584, 0.251, 0.117, 0.152],
      [8.948, -9.211, 13.716, -9.211, 0.574, 1.94],
      [13.716, -8.631, 13.716, -1.375, 0.278, 0.472],
    ]) {
      const n = Math.ceil(Math.hypot(x - a, z - b) / 0.356);
      for (let i = 0; i <= n; i++) post(vertier, a + (x - a) * i / n, b + (z - b) * i / n, radius, height);
    }
    for (const [u, d] of posts) post(vertier, u, d, 0.087, 0.74);
    post(vertier, pole, 0.512, 0.168, 7.644);
    post(vertier, 13.042, -1.724, 0.433, 1.18);
  }
  // Schoolbergenstraat. Follow the chamfer onto the square. Leave a
  // continuous path between the café seating and the picnic tables.
  {
    const { left, right, door, picnics, tables, posts } = kastaar;
    for (const [a, b, x, z, radius, height] of [
      [left, -0.07, right, -0.07, 0.163, 3.34],
      [right, -0.07, 6.87, 0.043, 0.131, 2.85],
      [left, 0, -5.633, -2.051, 0.158, 6.3],
      [-5.581, -2.051, -5.964, -13.285, 0.142, 6.3],
      [-6.585, -14.684, -7.517, -14.684, 0.553, 2.3],
    ]) {
      const n = Math.ceil(Math.hypot(x - a, z - b) / 0.342);
      for (let i = 0; i <= n; i++) post(kastaar, a + (x - a) * i / n, b + (z - b) * i / n, radius, height);
    }
    for (const t of [-1, 1]) post(kastaar, door.u + t * 0.713, door.d + t * 0.721, 0.304, 2.78);
    for (const d of tables)
      for (const offset of [-0.644, 0, 0.644]) post(kastaar, -6.942, d + offset, 0.405, 0.895);
    for (const d of picnics) {
      for (const x of [-11.312, -10.454])
        for (const z of [-0.474, 0.474]) post(kastaar, x, d + z, 0.483, 0.78);
      post(kastaar, -10.883, d, 0.075, 2.56);
    }
    for (const [x, z] of posts) post(kastaar, x, z, 0.071, 0.573);
  }
  // Paardenstraat. Walk between the planted beds to the paired doors.
  // The directory faces along the street, leaving the full pavement clear.
  {
    const { left, right, door, gate, sign } = moeys;
    for (const [a, b, x, z, radius, height] of [
      [left, 0.1, door - 1.65, 0.1, 0.164, 7.5],
      [door - 1.65, 0, door - 1, -0.622, 0.118, 2.71],
      [door - 1, -0.622, door + 1, -0.622, 0.118, 2.28],
      [door + 1, -0.622, door + 1.65, 0, 0.118, 2.71],
      [door + 1.65, 0.1, right, 0.1, 0.164, 7.5],
      [door, sign - 0.62, door, sign + 0.62, 0.15, 4.25],
      [door - 1.35, 0.29, door - 1.35, 4.03, 0.223, 0.24],
      [door + 1.35, 0.29, door + 1.35, 4.03, 0.223, 0.24],
      [-9.84, 3.36, door - 1.48, 3.36, 0.232, 0.452],
      [door + 1.48, 3.36, 10.77, 3.36, 0.232, 0.452],
      [-9.82, 0.33, -9.82, 4.24, 0.411, 1.23],
      [10.951, gate, 10.951, 5.595, 0.478, 1.47],
      [10.73, gate, 16.78, gate, 0.127, 2.23],
      [16.78, gate, 16.78, 6.125, 0.122, 1.73],
    ]) {
      const n = Math.ceil(Math.hypot(x - a, z - b) / 0.373);
      for (let i = 0; i <= n; i++) post(moeys, a + (x - a) * i / n, b + (z - b) * i / n, radius, height);
    }
    for (const u of [-7.14, -3.48, 3.97, 7.63]) post(moeys, u, 3.89, 0.339, 0.91);
  }
  // Neringenweg. Keep the two striped rails separate at the entrance.
  // The cut in the tile follows only the shop and the narrow side path.
  {
    const { left, right, rails } = motoutlet;
    for (const [a, b, x, z, radius, height] of [
      [left - 1.42, 0, right, 0, 0.145, 4.31],
      [right, 0, right, -10.02, 0.145, 4.31],
      [-1.03, 0.594, 8.29, 0.594, 0.356, 0.628],
      [-8.28, 0.421, -6.54, 0.421, 0.264, 0.673],
      [-8.89, 0.51, -8.89, 18.614, 0.113, 1.998],
      [-8.89, 18.614, -19.1, 18.614, 0.113, 1.998],
    ]) {
      const n = Math.ceil(Math.hypot(x - a, z - b) / 0.397);
      for (let i = 0; i <= n; i++) post(motoutlet, a + (x - a) * i / n, b + (z - b) * i / n, radius, height);
    }
    for (const x of rails)
      for (const d of [1.207, 1.56, 1.912, 2.265]) post(motoutlet, x, d, 0.11, 1.021);
    // Container and pitched hut alongside the Selekt parking area.
    for (const u of [15.761, 17.099])
      for (let i = 0; i <= 8; i++) post(motoutlet, u, 7.251 + i * 1.023, 0.721, 2.725);
    for (const u of [14.96, 17.76, 20.56]) post(motoutlet, u, 6.021, 0.117, 5.452);
    for (const u of [15.201, 15.814, 16.427]) post(motoutlet, u, 3.282, 0.432, 1.222);
  }
  // Warotstraat. Reserve the complete window line with the two
  // returns, the chalkboard and four low three-place bicycle racks.
  for (let i = 0; i <= 34; i++)
    post(smederij, smederij.left + (smederij.right - smederij.left) * i / 34, -0.104, 0.146, 4.52);
  for (let i = 1; i <= 56; i++)
    for (const u of [smederij.left, smederij.right])
      post(smederij, u, -0.341 * i, 0.134, 4.52);
  for (const d of [0.779, 1.091, 1.403]) post(smederij, -4.388, d, 0.225, 1.09);
  for (let i = 0; i < 16; i++)
    for (const d of [0.264, 0.62]) post(smederij, -0.59 + i * 0.353, d, 0.183, 0.372);
  // Frituur De Nieuw Route, including the corner house and the short
  // garden wall. The two high signs are both above pedestrian height.
  const { wall, corner, door, end } = nieuwRoute;
  for (let i = 0; i < 48; i++) post(wall, corner + ((i + 0.5) * (end - corner)) / 48, 0, 0.181, 4.93);
  for (let i = 0; i < 9; i++) post(nijvelseCorner, -0.164 - i * 0.329, 0, 0.176, 5.86);
  for (let i = 0; i < 4; i++) post(wall, door - 0.412 + 0.275 * i, 0.183, 0.147, 0.164);
  for (let i = 0; i < 15; i++) post(wall, 7.534 + 0.357 * i, -0.117, 0.189, 0.886);
  post(wall, 7.529, 1.845, 0.177, 8.183);
  post(wall, 7.147, 0.19, 0.179, 0.741);
  // Follow the three sides of the night shop and the two separate steps.
  for (const [site, u, width] of [
    [delvaux, delvaux.left, delvaux.right - delvaux.left],
    [delvauxCut, -delvauxCut.width / 2, delvauxCut.width],
    [delvauxSide, -delvauxSide.width / 2, delvauxSide.width],
  ] as const) {
    const n = Math.ceil(width / 0.35);
    for (let j = 0; j < n; j++) post(site, u + ((j + 0.5) * width) / n, 0.012, 0.18, 3.9);
  }
  for (let i = 0; i < 4; i++) {
    post(delvauxCut, -0.472 + 0.314 * i, 0.144, 0.155, 0.171);
    post(delvaux, delvaux.lobby - 0.417 + 0.278 * i, 0.129, 0.154, 0.193);
  }
  for (let i = 0; i < 9; i++) post(delvaux, 3.369 + 0.348 * i, 0.055, 0.158, 3.23);
  post(delvaux, 2.273, 0.208, 0.179, 1.375);
  post(delvaux, -2.874, 0.713, 0.059, 3.639);
  post(delvaux, -2.81, 1.381, 0.087, 0.82);
  post(delvauxSide, 1.973, 0.215, 0.094, 6.294);
  for (const [u, d] of [[-3.15, 1.15], [-2.066, 2.606], [0.542, 2.68]]) post(delvauxSide, u, d, 0.074, 0.778);
  obstacles.push({
    ...delvauxTree,
    radius: 0.475,
    parts: [{ radius: 0.475, top: 0.131, bottom: 0 }, { radius: 0.118, top: 3.28, bottom: 0.131 }],
  });
  // The wall mask ends at the stepped corners. Follow the actual
  // glass behind the two fins all the way to the recessed door.
  const bram = fietsenBram;
  const { left, right, depth, outline, sideAngle } = bram;
  const perimeter = [
    [left, -3.221], [left, 0], [-3.79, 0], [-3.79, -depth], [-1.52, -depth], [-1.52, 0],
    [-1.154, 0], [-1.154, -depth], [3.88, -0.084], [right, 0], ...outline.slice(2, 5),
  ];
  for (let j = 1; j < perimeter.length; j++) {
    const [a, b] = perimeter[j - 1], [x, z] = perimeter[j];
    const n = Math.ceil(Math.hypot(x - a, z - b) / 0.344);
    for (let i = 0; i < n; i++) post(bram, a + (x - a) * i / n, b + (z - b) * i / n, 0.135, 5.48);
  }
  for (let i = 0; i < 5; i++) {
    post(bram, -1.742, -1.112 + 0.333 * i, 0.16, 1.03);
    post(bram, -0.216 + 0.334 * i, -0.321 - 0.093 * i, 0.17, 1.03);
  }
  for (const x of [-0.939, 0.328, 3.287, 4.594]) post(bram, x, 0.414, 0.083, 0.792);
  for (let i = 0; i < 6; i++) {
    const t = 6.126 + 0.952 * i;
    post(bram, right + t * Math.cos(sideAngle) + 0.069, -t * Math.sin(sideAngle) + 0.016, 0.084, 0.792);
  }
  for (const x of [1.476, 1.867, 2.258]) post(bram, x, 0.248, 0.113, 0.161);
  post(bram, 1.322, 2.946, 0.15, 1.28);
  post(bram, 1.539, 4.266, 0.148, 3.97);
  post(bram, 2.264, 5.842, 0.148, 3.32);
  // The door is on the short diagonal between the two rolling
  // shutters. The street name is mounted on the lamp by the gate.
  for (const [a, b, x, z] of [
    [belleVue.left, -9.1, belleVue.left, -1.47],
    [belleVue.left, -1.47, belleVue.turn, 0],
    [belleVue.corner, 0, belleVue.right, -1.03],
  ]) {
    const n = Math.ceil(Math.hypot(x - a, z - b) / 0.317);
    for (let i = 0; i <= n; i++) post(belleVue, a + (x - a) * i / n, b + (z - b) * i / n, 0.148, 9.12);
  }
  // Deeper along the long wall to fill the coarse cells behind it.
  for (let i = 0; i <= 16; i++)
    post(belleVue, belleVue.turn + 0.214 + i * 0.597, -0.643, 0.782, 9.12);
  post(belleVue, belleVue.pole, 2.273, 0.103, 4.21);
  post(belleVue, -3.584, -6.367, 0.187, 0.749);
  // The footway follows the white shutters and both glass bays before
  // turning onto the pharmacy drive. Three short posts line the kerb.
  const { wall: pharmacy, posts, kerb } = multipharma;
  for (let i = 0; i <= 43; i++) {
    const u = -14.58 + 0.449 * i;
    post(pharmacy, u, -0.51 + Math.min(u + 5.053, 0) * 0.0279, 0.598, 3.04);
  }
  // Follow the letterboxes and the wider cream bay along the drive.
  for (let i = 0; i <= 17; i++) {
    const d = -0.51 - 0.46 * i;
    post(pharmacy, d < -3.35 ? 4.799 : 4.704, d, 0.598, 3.04);
  }
  for (const u of posts) post(pharmacy, u, kerb, 0.085, 0.869);
  // The pharmacy on Termerestraat has a deep side entrance and a
  // separate lower drive under the cantilever at its opposite end.
  {
    const { left, right, doorU, window: start } = pharmacare;
    for (const [a, b, x, z, height] of [
      [start, 0, right, 0, 3.35], [right, 0, right, -0.307, 3.35],
      [right, -0.307, doorU, -0.307, 3.35], [doorU, -0.307, doorU, -3.231, 2.76],
      [doorU, -3.231, right, -3.231, 3.35], [right, -3.231, right, -7.94, 3.35],
      [left, -6.86, start, -6.86, 3.17], [start, -6.86, start, 0, 3.17],
      [left, -6.86, left, -10.16, 3.17],
      [start, 0, -6.834, 0, 0.9], [left, -6.86, -7.892, -6.86, 0.9],
    ]) {
      const n = Math.ceil(Math.hypot(x - a, z - b) / 0.341);
      for (let i = 0; i <= n; i++) post(pharmacare, a + (x - a) * i / n, b + (z - b) * i / n, 0.137, height);
    }
    for (const u of pharmacare.rack)
      for (const d of [3.273, 3.614]) post(pharmacare, u, d, 0.105, 0.823);
    post(pharmacare, pharmacare.pole, 7.082, 0.148, 8.27);
    post(pharmacare, -5.463, 6.307, 0.071, 2.86);
  }
  // The door mat is clear. A small advertising board leans against
  // the right-hand window beside the shutter on Gemeenteplein.
  for (let i = 0; i <= 10; i++) post(sar, sar.left + 0.42 + 0.405 * i, -0.417, 0.514, 6.84);
  for (const offset of [-0.143, 0.143]) post(sar, sar.board + offset, 0.31, 0.135, 1.07);
  // Schoolstraat 18. Keep the entrance free between the trough
  // and the bakery board, then up to the sliding door.
  for (let i = 0; i <= 34; i++) post(openBakker, openBakker.left + i * 0.34, -0.084, 0.142, 7.04);
  for (const u of [-2.268, -1.793, -1.318]) {
    for (const d of [0.255, 0.691]) post(openBakker, u, d, 0.236, 2.4);
  }
  for (const x of [0.084, 5.061]) {
    for (const dx of [-0.634, 0, 0.634]) post(openBakker, x + dx, 0.713, dx ? 0.291 : 0.381, 0.91);
  }
  for (let i = -2; i <= 2; i++) post(openBakker, 0.024 + i * 0.431, 1.653, 0.312, 0.98);
  for (const k of [-1, 0, 1]) post(openBakker, 3.874 + k * 0.167, 1.62 - k * 0.242, 0.225, 1.17);
  // Follow the three shop walls and the short posts at the edge of
  // the square. Keep the corner and the Van Bladelstraat footway open.
  for (let i = 0; i <= 30; i++) post(colpaert, colpaert.left + i * 0.368, -0.041, 0.155, 6.87);
  for (let i = 1; i < 6; i++)
    post(colpaert, colpaert.corner + i * 1.67 / 6, -i * colpaert.setback / 6, 0.177, 6.87);
  for (let i = 0; i <= 20; i++) post(colpaert, colpaert.side + i * 0.0595, -0.86 - i * 0.3075, 0.16, 6.87);
  for (let i = 1; i <= 11; i++) post(colpaert, colpaert.end + i * 0.064, -colpaert.depth - i * 0.329, 0.174, i > 6 ? 3.18 : 6.87);
  for (const u of [-2.096, 1.428, 5.394]) post(colpaert, u, 2.492, 0.106, 0.651);
  // Slachthuislaan. The glass roof and the passage to the laundry
  // span two public paths. Bound the sides independently of grid size.
  for (const side of [-1, 1]) {
    const { arch, front, gallery, south } = sunWash;
    for (let i = 0; i <= 85; i++) {
      const u = south + i * 0.594;
      if (side > 0 && Math.abs(u - arch) < 1.21) continue;
      post(sunWash, u, gallery + side * 6.09, 0.321, 7.24);
    }
    for (let i = 0; i <= 46; i++)
      post(sunWash, arch + side * (front - arch + 0.203), 5.12 - 0.55 * i, 0.287, 3.2);
    // Narrow portal opposite the supermarket, then the two runs of
    // clipped hedge and the bollards towards Kapucijnenvoer.
    for (let i = 0; i <= 3; i++)
      post(sunWash, arch + side * (1.163 + 0.47 * i), -20.64, 0.238, 3.27);
    for (let i = 0; i <= 14; i++)
      post(sunWash, arch + side * 2.21, 5.75 + i * 0.744, 0.408, i < 3 ? 2.57 : 0.87);
    for (const u of [1.01, 2.04]) post(sunWash, arch + side * u, 16.97, 0.095, 0.91);
    for (const u of [south, sunWash.north])
      for (const d of [1.44, 4.18]) post(sunWash, u, gallery + side * d, 0.082, 0.86);
  }
  for (const u of [-15.61, -12.91, -10.21, -7.51, 7.59, 10.29, 12.99, 15.69])
    for (let i = -2; i <= 2; i++) post(sunWash, sunWash.arch + u + i * 0.26, -21.043, 0.141, 0.76);
  // Pastoor Legrandstraat 45. Two groups of bicycles flank the
  // approach to the arched door. The raised bed stops at the kerb.
  for (let i = 0; i <= 30; i++) post(celis, celis.left + i * 0.346, -0.02, 0.169, 5.96);
  for (let i = -1; i <= 1; i++) post(celis, celis.door + i * 0.35, 0.212, 0.171, 0.23);
  for (let i = 0; i <= 15; i++) post(celis, 4.68, i * 0.365, 0.148, 5.96 - i * 0.18);
  for (let i = 0; i <= 17; i++) post(celis, 4.68 + i * 0.357, 5.477, 0.149, 3.13);
  for (const [u, d, angle] of [
    [-1.662, 2.955, -0.047], [-1.308, 3.78, 0.061], [-1.491, 4.484, 0.297], [-0.742, 5.234, -0.107],
    [3.092, 1.497, -1.323], [3.818, 1.395, 1.654], [3.547, 3.432, 1.598], [4.219, 3.514, 1.437],
  ]) {
    for (let i = -2; i <= 2; i++)
      post(celis, u + i * 0.34 * Math.cos(angle), d - i * 0.34 * Math.sin(angle), 0.187, 1.06);
  }
  for (let i = 0; i <= 5; i++) {
    for (const d of [5.826, 6.412]) post(celis, 3.56 + i * 0.562, d, 0.3, 1.36);
  }
  // Middelweg. Keep the recessed shutter closed, with space to walk
  // up the pale strip between the notice stand and the cycle hoops.
  for (let i = 0; i <= 42; i++) post(herbrand, herbrand.left + 0.12 + i * 0.337, 0, 0.172, 2.71);
  for (const u of [-2.46, -0.3])
    for (let i = -3; i <= 3; i++) post(herbrand, u + i * 0.184, 0.67, 0.099, 0.75);
  post(herbrand, 3.65, 1.26, 0.183, 1.05);
  post(herbrand, 5.71, 0.02, 0.119, 2.65);
  post(herbrand, herbrand.pole, herbrand.edge, 0.083, 3.18);
  post(herbrand, 9.56, 5.57, 0.197, 1.28);
  for (const u of [-10.49, 10.1]) {
    for (let i = 0; i <= 10; i++) post(herbrand, u, 0.29 + i * 0.494, 0.41, 1.69);
    for (let i = 1; i <= 7; i++) post(herbrand, u + Math.sign(u) * i * 0.531, 5.23, 0.41, 1.69);
  }
  // Under the pavilion, stop at the two real walls and leave both
  // covered strips open. The shelter glass wraps around the corner.
  for (let i = 0; i <= 20; i++) post(giraffe, -2.735 + 0.34 * i, -1.72, 0.198, 2.71);
  for (let i = 0; i <= 17; i++) post(giraffe, -2.74, -1.768 - 0.343 * i, 0.2, 2.71);
  for (let i = 0; i <= 12; i++) post(giraffe, -2.86 + 0.166 * i, -0.126, 0.102, 2.64);
  for (let i = 1; i <= 8; i++) post(giraffe, -2.86, -0.126 - 0.163 * i, 0.102, 2.64);
  for (let i = 0; i <= 5; i++) post(giraffe, 0.013 + 0.344 * i, -1.202, 0.304, 0.924);
  for (let i = 0; i <= 2; i++) post(giraffe, -3.08, -2.329 - 0.294 * i, 0.247, 0.873);
  post(giraffe, 3.592, 1.957, 0.092, 3.1);
  // Two picnic tables and their benches behind the low court wall.
  for (const d of [-3.61, -6.68]) {
    for (const edge of [-0.657, 0, 0.657]) {
      for (let i = 0; i <= 4; i++) post(giraffe, -11.85 + 0.481 * i, d + edge, 0.303, edge ? 0.53 : 0.88);
    }
  }
  for (let i = 0; i <= 13; i++) post(giraffe, -13.1 + 0.33 * i, -1.437, 0.188, 0.831);
  for (const d of [-7.67, -2.181]) post(giraffe, -8.61, d, 0.209, 2.687);
  // Super Clean. The two stone treads end between the tiled panels.
  // Stop at the fitted entrance and leave the footway clear of the post boxes.
  for (let i = 0; i <= 13; i++) post(superClean, -2.662 + 0.411 * i, -0.02, 0.209, 3.49);
  for (let i = 0; i <= 4; i++) post(superClean, -0.048 + 0.377 * i, 0.113, 0.203, 0.264);
  for (let i = 0; i <= 2; i++) post(superClean, -1.019 + 0.349 * i, 0.154, 0.181, 1.633);
  // The missing house on the left of Nectar is 5.51 m wide and
  // widens to 5.69 m at the skewed back wall. Interpolate three
  // columns along the party walls so the old gap cannot admit a spawn.
  for (let row = 0; row <= 10; row++) {
    for (let i = 0; i < 3; i++) {
      const t = row / 10;
      const d = 0.902 + t * (15.56 + i * 0.08);
      const west = nectar.west - d * 0.0595, east = nectar.left - d * 0.048;
      post(nectar, west + 0.91 + (east - west - 1.82) * i / 2, -d, 1.08, 9.626);
    }
  }
  for (let i = 0; i <= 43; i++) post(nectar, nectar.west + 0.424 * i, -0.042, 0.181, 2.805);
  // Art Barber Shop. Follow the bench beneath the display, leaving
  // both the apartment entrance and the left-hand shop door clear.
  for (let i = 0; i <= 15; i++) post(artBarber, -4.08 + i * 0.422, -0.057, 0.213, 2.687);
  for (let i = 0; i <= 5; i++) post(artBarber, 0.217 + i * 0.361, 0.363, 0.241, 0.536);
  post(artBarber, artBarber.post, 0.395, 0.107, 2.78);
  // Lo Rebost. The two stone steps stop at the right pier. The
  // projecting mailbox hangs clear of the shop entrance.
  for (let i = 0; i <= 12; i++) post(rebost, -2.473 + i * 0.411, 0.016, 0.216, 3.47);
  for (let i = 0; i <= 10; i++) post(rebost, -2.236 + i * 0.394, 0.089, 0.21, 0.337);
  post(rebost, 2.061, 0.161, 0.219, 1.56);
  // Groenveld. The bench sits beneath the front window. Keep the low
  // windbreak on the right, with a clear way around its outside end.
  for (let i = 0; i <= 39; i++) post(groenveld, groenveld.left + i * 0.426, 0.012, 0.211, 3.48);
  for (let i = 0; i <= 28; i++) post(groenveldSide, i * groenveld.depth / 28, 0.026, 0.214, 3.48);
  for (let i = 1; i < 4; i++) post(groenveldCorner, i * 0.426, 0.015, 0.209, 3.48);
  for (let i = 0; i <= 4; i++) post(groenveld, -9.879, 0.144 + i * 0.356, 0.171, 4.12);
  for (const u of [-7.558, -7.131, -6.706]) post(groenveld, u, 0.274, 0.277, 1.56);
  for (let i = 0; i <= 12; i++) post(groenveld, -5.634 + i * 0.441, 0.422, 0.279, 1.19);
  for (let i = 0; i <= 7; i++) post(groenveld, groenveld.screen, 0.156 + i * 0.317, 0.152, 1.59);
  // Follow the shallow splay on Vaartstraat, the bevel with the painted
  // barrel and the much lower wall around the bend in Augustijnenstraat.
  for (let i = 0; i <= 21; i++) post(boule, boule.left + i * 0.443, 0.074, 0.224, 3.29);
  for (let i = 0; i <= 14; i++) {
    post(bouleSide, i * boule.depth / 14, 0.067, 0.221, 3.29);
    post(bouleWall, -i * 0.456, 0, 0.191, 2.92);
  }
  for (let i = 0; i <= 5; i++) post(bouleBevel, -i * 0.457, 0, 0.194, 3.29);
  // At Vleugels the two glass displays and the door follow the full
  // chamfer. The city tile has a short bevel and a narrower return.
  for (let i = 0; i <= 23; i++) post(vleugels, -4.355 + i * 0.374, -0.164, 0.188, 3.32);
  for (let i = 0; i <= 6; i++) post(vleugels, 4.26 + i * 1.49 / 6, -0.19 - i * 1.39 / 6, 0.185, 3.32);
  for (let i = 0; i <= 12; i++) post(vleugels, 5.75 + i * 0.32 / 12, -1.58 - i * 0.34, 0.191, 3.32);
  for (let i = 0; i < 3; i++) post(vleugels, 5.13 + i * 0.32, -5.73, 0.171, 3.32);
  for (const u of [-2.552, -1.939, -1.544, -0.903]) post(vleugels, u, 0.243, 0.287, 1.29);
  post(vleugels, 3.966, 0.272, 0.068, 3.11);
  for (let i = -2; i <= 2; i++) post(vleugels, 6.53 + i * 0.027, -6.384 - i * 0.35, 0.187, 1.12);
  // Protect both walls through Sint-Janspoort and the low stone wheel
  // guards at its mouths. The pedestrian route goes under the arch.
  for (const sign of [-1, 1]) {
    const edge = abdijmolen.gate + sign * 1.81;
    // Centre the collision volumes inside the masonry, including the
    // slivers of the wall opened by rounding to 1.5 m ground cells.
    for (let i = 0; i <= 17; i++) post(abdijmolen, -17.526 + i * 0.502, edge + sign * 0.337, 0.48, 3.84);
    for (const u of [-18.04, -8.48]) post(abdijmolen, u, edge - sign * 0.11, 0.195, 0.68);
  }
  // The western bay steps out slightly. Leave a path to the entrance
  // under the first arch, clear of the menu boards and occupied tables.
  for (let i = 0; i <= 41; i++) {
    const u = abdijmolen.left + 0.146 + i * 0.523;
    post(abdijmolen, u, u > 7 ? 0.112 : -0.212, 0.467, 3.21);
  }
  for (const d of [1.223, 1.573, 1.923]) post(abdijmolen, -8.59, d, 0.17, 1.54);
  for (const u of [-5.735, -4.923, -4.111, -3.231, -2.419, -1.607]) {
    for (const d of [0.568, 1.331]) post(abdijmolen, u, d, 0.43, 1.02);
  }
  post(abdijmolen, -3.656, 1.847, 0.162, 2.37);
  for (const u of [-0.74, -0.317, 0.106, 0.529]) post(abdijmolen, u, 0.272, 0.233, 1.53);
  // Lembrechts. The left glazing folds back towards the bakery door,
  // then the display bows out again. The right-hand passage stays open.
  for (let i = 0; i <= 6; i++) post(lembrechts, -1.941 + i * 0.274, -0.643, 0.144, 2.86);
  for (let i = 0; i <= 3; i++) post(lembrechts, -2.42 + i * 0.132, -i * 0.19, 0.12, 2.86);
  for (let i = 0; i <= 8; i++) {
    const a = i * Math.PI / 8;
    post(lembrechts, 0.535 - 0.827 * Math.cos(a), -0.613 + 0.688 * Math.sin(a), 0.143, 2.86);
  }
  // Keep the cell centres behind the bow window out of spawn searches.
  for (const u of [0.127, 0.907]) {
    post(lembrechts, u, -0.622, 0.396, 2.86);
    post(lembrechts, u, -1.237, 0.396, 2.86);
  }
  for (let i = 0; i <= 5; i++) post(lembrechts, -1.99 + i * 0.323, -1.257, 0.254, 2.86);
  for (let i = 0; i < 10; i++) {
    const d = 0.126 - i * 0.284;
    for (const u of [1.315, 2.574]) post(lembrechts, u, d, 0.153, 2.86);
  }
  for (let i = 0; i < 4; i++) post(lembrechts, 1.497 + i * 0.284, -lembrechts.depth, 0.148, 2.86);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) post(lembrechts, -0.03 + side * (2.59 + i * 0.236), 0.026, 0.154, 3.32);
    for (let i = 1; i < 5; i++) post(lembrechts, -0.03 + side * 2.585, -i * 0.317, 0.174, 3.32);
  }
  // The existing tree is at (1308.25, -759.75) in the street tile.
  post(lembrechts, -0.04, 2.82, 0.222, 6);
  for (const u of [-0.416, -0.04, 0.336])
    for (const d of [2.523, 3.117]) post(lembrechts, u, d, 0.316, 0.31);
  for (let i = 0; i < 6; i++) post(lembrechts, -2.396 + i * 0.291, 2.541 + i * 0.105, 0.172, 1.05);
  // The door is closed just behind a short metal ramp. Keep a clear
  // approach between the two rails and keep all the glazed bays solid.
  for (let i = 0; i <= 36; i++)
    post(delendeker.wall, delendeker.left + 0.159 + i * 0.305, 0.026, 0.172, 2.955);
  for (const side of [-1, 1])
    post(delendeker.wall, delendeker.door + side * 0.582, 0.33, 0.072, 1.24);
  // Keep the glazed entrance and two residential doors solid, also
  // on the fallback grid. The three left steps project slightly farther.
  for (let i = 0; i <= 41; i++) {
    const u = parkpoort.left + 0.118 + i * 0.285;
    post(parkpoort, u, Math.abs(u - parkpoort.steps) < 0.815 ? 0.17 : 0.063, 0.163, 3.27);
  }
  // Borstelsstraat 20. The left panel stays closed. The right panel
  // folds against the wall, leaving a lane past the parked bicycles.
  for (let i = 0; i <= 4; i++) post(coureur, -4.17 + i * 0.39, 0.05, 0.124, 3.27);
  for (let i = 0; i <= 12; i++) post(coureur, -0.925 + i * 0.425, 0.116, 0.139, 3.3);
  for (let i = 0; i <= 15; i++) {
    for (const u of [-4.077, -0.947]) post(coureur, u, -i * 0.414, 0.152, 3.26);
  }
  for (let i = 0; i <= 7; i++) post(coureur, -3.917 + i * 0.4, -coureur.depth, 0.15, 3.26);
  for (let i = 0; i <= 10; i++) post(coureur, -3.533, -0.77 - i * 0.409, 0.309, 1.15);
  // The supermarket's outer opening leads to the sliding doors.
  // Keep the trolley rack to the left and the poster stand to the right.
  for (let i = 0; i <= 14; i++)
    post(weldadigheid, weldadigheid.door - 2.45 + i * 0.35, -weldadigheid.depth, 0.15, 3.14);
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 11; i++) post(weldadigheid, weldadigheid.door + sign * 2.63, 0.13 - i * 0.303, 0.17, 3.37);
  }
  for (let i = 0; i < 5; i++) post(weldadigheid, -5.52, -0.57 - i * 0.45, 0.394, 1.14);
  post(weldadigheid, -1.285, 0.32, 0.386, 1.23);
  for (const u of [2.35, 2.77, 3.19, 3.61]) post(weldadigheid, u, 0.272, 0.235, 0.42);
  // The instrument display projects from the station retaining wall.
  for (let i = 0; i <= 26; i++) post(vanDeMoer, -3.53 + i * 0.295, 0.392, 0.314, 5.81);
  // Keep the glass solid on the coarse grid along both elevations
  // and at the threshold. Only the door leaf projects onto the walk.
  for (let i = 0; i <= 11; i++) post(rosetta, -5.52 - i * 0.028, -6.66 + i * 0.471, 0.166, 2.77);
  for (let i = 0; i <= 4; i++) post(rosetta, -5.79 + i * 0.326, -1.33 + i * 0.328, 0.157, 2.62);
  for (let i = 0; i <= 26; i++) post(rosetta, -4.407 + i * 0.51, -0.034 - i * 0.05, 0.157, 2.77);
  // Rosetta's open door and its two menu boards. Keep the route
  // between the boards clear up to the diagonal doorstep.
  for (const k of [0, 0.32, 0.64, 0.96]) post(rosetta, -5.56 - 0.563 * k, -1.11 + 0.826 * k, 0.162, 2.45);
  for (const [u, d] of [[-4.784, 1.452], [-6.678, -1.789]]) post(rosetta, u, d, 0.363, 0.905);
  for (let i = 0; i <= 21; i++) post(rosetta, -3.53 + 0.42 * i, 2.43 - 0.041 * i, 0.29, 0.59);
  for (const u of [-3.41, -2.975, -2.54]) post(rosetta, u, 2.14, 0.44, 1.28);
  for (const [u, d] of [[-2.283, 1.051], [0.751, 0.758]]) {
    post(rosetta, u, d, 0.406, 0.8);
    for (const side of [-1, 1]) post(rosetta, u + side * 0.674, d, 0.302, 0.86);
  }
  post(rosetta, 2.371, 0.653, 0.307, 2.86);
  // A coarse cell can straddle the showroom glass at Ravenstraat.
  // Reserve its three panels and the narrow light next to the stairs.
  for (let i = 0; i <= 25; i++) post(designDistrict, designDistrict.right + 0.075, -0.084 - i * 0.544, 0.223, 5.12);
  for (let i = 0; i <= 15; i++) post(designDistrict, -8.638 + i * 0.539, 0.078, 0.22, 3.34);
  // Two steps, the low chair between planters and the raised bed.
  // Leave the path past number 18 open on both sides of the planting.
  for (let i = -3; i <= 3; i++) post(designDistrict, designDistrict.door + i * 0.456, 0.479, 0.442, 0.313);
  for (let i = 0; i < 6; i++)
    for (const d of [0.423, 1.113]) post(designDistrict, 2.95 + i * 0.474, d, 0.41, 0.87);
  post(designDistrict, 5.32, 1.612, 0.27, 0.48);
  for (let i = 0; i <= 24; i++) post(designDistrict, -7.94 + i * 0.497, 3.995, 0.526, 0.7);
  // The folding sign stands to the left of the studio entrance.
  for (const u of [-0.16, 0.16]) post(craquele.end, craquele.board + u, 0.856, 0.238, 0.97);
  for (let i = 0; i <= 16; i++) post(craquele.end, -3.27 + i * 0.409, 0.025, 0.238, 4.16);
  for (let i = 0; i <= 25; i++) post(craquele, -5.97 + i * 0.408, 0.018, 0.225, 5.32);
  // Shallow stone ramp, two clipped trees and the signpost outside
  // Voltaire. The two entrances to the right each have silver pots.
  for (const u of [-0.38, 0, 0.38]) post(voltaire, voltaire.door + u, 0.569, 0.409, 0.19);
  for (const u of [-6.25, -4.044]) post(voltaire, u, 0.512, 0.245, 1.33);
  post(voltaire, -3.684, 0.741, 0.072, 2.71);
  for (const u of [3.452, 5.617, 10.434, 12.52]) post(voltaire, u, 0.453, 0.256, 1.047);
  // Two short flights and the edge of the planting bed outside
  // Het Seinhuis. The diagonal flight is wider than the service steps.
  for (const u of [-0.85, -0.43, 0, 0.43, 0.85]) {
    const { x, z } = seinhuisSteps(u, 0.602);
    obstacles.push({ x, z, radius: 0.441, parts: [{ radius: 0.441, top: 0.47, bottom: 0 }] });
  }
  for (const d of [-1.31, -0.935, -0.56]) post(seinhuis, -2.709, d, 0.406, 0.46);
  for (let i = 0; i < 6; i++) post(seinhuis, -10.747 + i * 0.371, -1.032, 0.329, 0.536);
  // The ramp at Alma 2 bends towards the doors between two beds.
  // Leave the path from Edward Van Evenstraat open beside the lobby.
  for (let i = 0; i <= 12; i++)
    for (const u of [5.47, 6.62, 7.77]) post(alma, u, -2.94 + i * 0.75, 0.61, 1.37);
  for (let i = 0; i <= 7; i++)
    for (const u of [-12.29, -11.31, -10.33, -9.35, -8.37, -7.39]) post(alma, u, 3.73 + i * 0.8, 0.53, 1.24);
  for (let i = 0; i <= 6; i++) post(alma, -6.68 + i * 0.49, 3.53, 0.28, 1.04);
  for (let i = 0; i <= 16; i++) post(alma, -3.64, 6.94 + i * 0.147, 0.115, 0.93);
  for (let i = 0; i <= 20; i++) post(alma, -15.79 + i * 0.45, -2.24, 0.173, 0.83);
  // The terrace at Halfmaartstraat 2 wraps around a guarded tree.
  // Leave the two treads and the passage to the arched door clear.
  for (const [a, b] of [[-6.734, 0.673], [2.693, 5.713]]) {
    const n = Math.ceil((b - a) / 0.415);
    const atTree = (u: number) => u > -4.882 && u < -3.03;
    for (let i = 0; i < n; i++) {
      const u = a + (i + 0.5) * (b - a) / n;
      post(mamaye, u, atTree(u) ? 2.431 : 2.731, 0.214, 1.33);
    }
    const m = Math.ceil((b - a) / 0.84);
    for (let i = 0; i < m; i++) {
      const u = a + (i + 0.5) * (b - a) / m;
      for (const d of [0.535, 1.391, atTree(u) ? 1.945 : 2.245]) post(mamaye, u, d, 0.486, 1.22);
    }
  }
  for (let i = 0; i < 10; i++)
    for (const d of [0.423, 1.127, 1.834]) post(mamayeGable, -0.288 - i * 0.674, d, 0.503, 1.22);
  for (let i = -3; i <= 3; i++) post(mamaye, mamaye.door + i * 0.296, 0.072, 0.167, 3.17);
  // The plants flank the recessed shop door. Keep access clear
  // between them while protecting both banks of low display glass.
  for (const sign of [-1, 1]) post(rawette, rawette.door + sign * 1.139, 0.304, 0.291, 0.92);
  for (const [site, u0, span] of [
    [rawette, rawette.left, rawette.right - rawette.left],
    [rawetteSide, 0, rawette.depth],
  ] as const) {
    const n = Math.ceil(span / 0.374);
    for (let i = 0; i < n; i++) post(site, u0 + (i + 0.5) * span / n, 0.019, 0.192, 3.4);
  }
  // Two closed shutters meet at the brick pier. Leave both approaches
  // open up to the shallow ledges, including the path around the corner.
  for (const wall of [lama, lamaParijs]) {
    const n = Math.ceil((wall.right - wall.left) / 0.3);
    for (let i = 0; i < n; i++)
      post(wall, wall.left + (i + 0.5) * (wall.right - wall.left) / n, 0.155, 0.159, 2.98);
  }
  // The screens end to the left of the door. Include the four tubs.
  for (let i = 0; i <= 24; i++) post(brasserie, -7.51 + i * 0.345, 1.56, 0.082, 1.52);
  for (const u of [-7.14, -4.72, -2.36, -0.04]) post(brasserie, u, 1.97, 0.336, 1.54);
  // Four café tables flanked by chairs. Leave both corner doors accessible.
  for (const u of [-5.67, -2.94, -0.21, 2.52]) {
    post(buurthuis, u, 0.692, 0.386, 0.755);
    for (const side of [-1, 1]) post(buurthuis, u + side * 0.682, 0.692, 0.301, 0.81);
  }
  // Folding menu stand beside the Wok Dynasty steps.
  for (const t of [-0.24, 0, 0.24]) post(wok, -3.68 + t * Math.cos(0.38), 1.66 + t * Math.sin(0.38), 0.241, 1.27);
  // Timber bicycle rack on the short white wall facing the square.
  for (let i = 0; i < 6; i++) post(maakleerplek, -5.231, -0.61 - 0.422 * i, 0.39, 0.76);
  for (let i = 0; i < 8; i++) post(maakleerplek, -5.66, -3.98 - 0.62 * i, 0.746, 8.85);
  // Three open arcade bays beside the Dijle. The statue stands
  // on a square stone plinth in front of the second pier.
  for (const u of [-12.765, lagratcia.plinth, -1.445, 4.185]) post(lagratcia, u, 0.075, 0.36, 4.11);
  post(lagratcia, lagratcia.plinth, 3.12, 0.538, 2.45);
  // A 1.5 m grid cell can straddle the slanted glass. Keep the panes
  // solid even when the detailed wall mask is unavailable.
  for (let i = 0; i <= 30; i++) {
    const u = -11.48 + i * 0.5;
    post(lagratcia, u, -3.057 - u * 0.199, 0.23, 3.68);
  }
  // The garden is raised. Leave the flight between its two rails clear.
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      post(minnepoort, 5.044 + i * 0.826, -0.472 - j * 0.846, 0.49, 1.28);
    }
  for (const hand of [-1, 1])
    for (let i = 0; i <= 14; i++) {
      const t = 0.32 + 0.364 * i;
      post(
        minnepoort,
        minnepoort.right + t,
        -minnepoort.door + hand * 2.766,
        0.069,
        3.13 - Math.max(0, t - 1.84) * 0.533,
      );
    }
  // Two low bollards flank number 12 on the north side of De Smidse.
  for (const d of [-10.36, -14.56]) post(smidse, smidse.left + d * 0.0092 - 0.5, d, 0.202, 0.68);
  // The limestone plinth stops at the recessed pharmacy entrance.
  for (let i = 0; i <= 42; i++) post(deVaart, -20.48 + i * 0.5, 0.824, 0.42, 4.1);
  for (const u of [0.71, 3.85]) {
    post(deVaart, u, 1.16, 0.265, 3.66);
    post(deVaart, u, 0.572, 0.333, 3.66);
  }
  post(deVaart, 4.16, 0.81, 0.394, 4.1);
  // Extend the short corner cut in the tile to the surveyed door width.
  // Keep the bevel and the two shallow window sills out of the walking lane.
  for (let i = 0; i <= 43; i++) post(sizoo, -7.98 + i * 0.284, 0.384, 0.167, 3.75);
  for (let i = 0; i <= 8; i++) post(sizoo, 4.2 + i * 0.184, 0.38 - i * 0.204, 0.165, 3.65);
  for (let i = 0; i <= 18; i++) post(sizoo, 5.654 - i * 0.019, -1.32 - i * 0.282, 0.166, 3.75);
  // The club doors and poster board stand slightly in front of the tile.
  for (let i = 0; i <= 44; i++) post(rumba, -8.918 + i * 0.281, 0.249, 0.154, 3.8);
  // The two doors are recessed behind the stonework. Keep both approaches clear.
  for (let i = 0; i <= 40; i++) {
    const u = -8.446 + i * 0.279;
    const inset = Math.min(Math.abs(u - nachtuil.door), Math.abs(u - nachtuil.side)) < 0.466;
    post(nachtuil, u, inset ? 0.089 : 0.361, 0.155, 3.79);
  }
  // The first step and stone course at number 14 meet the pavement.
  for (let i = 0; i <= 30; i++) post(wiering, -4.2 + i * 0.284, 0.247, 0.155, 4.53);
  // The low granite sills stop at the double door. The passage on the
  // other street has two narrow stone piers beside the open arch.
  for (let i = 0; i <= 16; i++) post(tajMahal, -1.294 + i * 0.299, 0.251, 0.156, 3.46);
  post(tajMahal, -3.38, 0.251, 0.156, 3.46);
  for (let i = -3; i <= 3; i++) post(tajMahal, tajMahal.door + i * 0.28, 0.127, 0.14, 2.46);
  for (const sign of [-1, 1]) post(tajPassage, sign * 0.906, 0.204, 0.188, 3.86);
  // The visible corridor is a backdrop. Match the building boundary on
  // fallback grids that lack the higher-resolution wall mask.
  for (let i = -2; i <= 2; i++) post(tajPassage, i * 0.304, -0.164, 0.165, 2.58);
  // The door is behind the mapped wall. Only the two piers stand proud.
  post(goedhuys, -2.849, 0.326, 0.186, 3.46);
  post(goedhuys, 2.803, 0.281, 0.232, 3.46);
  // Street cabinet at the junction of the hall and the low entrance wing.
  for (const u of [-2.734, -2.441, -2.148]) post(antonius, u, 0.264, 0.18, 1.02);
  for (const centre of fietslab.cycles)
    for (let i = -2; i <= 2; i++) post(fietslab, centre + i * 0.35, 0.402, 0.188, 1.1);
  // The concrete return and railing run down Werkhuizenstraat.
  for (let i = 0; i < 29; i++) post(lucien, -3.985 + i * 0.664, 0.883, 0.921, 1.98);
  // Along Diestsesteenweg the stairs and ramp share a landing. Leave
  // the top open between them but block the three exposed railings.
  for (let i = 0; i <= 12; i++) post(lucien, -8.898 + i * 0.33, 0.167, 0.095, 1.74);
  for (let i = 0; i <= 5; i++) post(lucien, -8.898 + i * 0.341, -4.028, 0.095, 1.74);
  for (let i = 0; i <= 42; i++) post(lucien, -7.11, -4.028 - i * 0.332, 0.09, 1.74);
  return obstacles;
}

export function fittedFrontSteps(x: number, z: number, terrain?: number) {
  // The left landing runs under the bread machine. The two stone
  // steps to the right-hand door end at the return of the window.
  if (Math.abs(x - kempeneers.x) < 4.5 && Math.abs(z - kempeneers.z) < 4.5) {
    const { u, v } = kempeneersLocal(x, z);
    if (u > -3.629 && u < 0.288 && v >= -1.56 && v < 0.172)
      return Math.max(terrain ?? -Infinity, kempeneers.base + (v < -1.106 ? 0.313 : 0.166));
    if (u > 1.328 && u < 3.467 && v >= -kempeneers.depth && v < 0.172)
      return Math.max(terrain ?? -Infinity, kempeneers.base + (v < -0.321 ? 0.313 : 0.166));
  }
  // Two stone treads at the corner of Patroonschapstraat.
  if (Math.abs(x - hermansDoor.x) < 1.35 && Math.abs(z - hermansDoor.z) < 1.35) {
    const { u, v } = atHermansDoor(x, z);
    if (Math.abs(u) < 0.604 && v >= -0.132 && v <= 0.634)
      return Math.max(terrain ?? -Infinity, hermans.base + (v > 0.36 ? 0.192 : 0.32));
  }
  // Short checker-plate ramp to the glazed restaurant entrance.
  if (Math.abs(x - smederij.x) < 7 && Math.abs(z - smederij.z) < 4) {
    const { u, v } = smederijLocal(x, z);
    if (Math.abs(u - smederij.door) < 0.474 && v > 0 && v < 1.164)
      return Math.max(terrain ?? -Infinity, smederij.base + 0.169 - v * 0.138);
  }
  // Blend the two black stone treads into the raised tile floor.
  if (Math.abs(x - lembrechts.x) < 4 && Math.abs(z - lembrechts.z) < 4) {
    const { u, v } = lembrechtsLocal(x, z);
    if (u > -2.445 && u < 2.42 && v < 0.638 && v > -lembrechts.depth)
      return Math.max(terrain ?? -Infinity, lembrechts.base + 0.334 - Math.max(0, v - 0.058) * 0.552);
  }
  // The passage through the terrace runs from the timber steps
  // to the door between the two rows of tables. The geometry samples
  // street level at (0, 1), to the left of the raised passage.
  if (Math.abs(x - mamaye.x) < 4 && Math.abs(z - mamaye.z) < 4) {
    const c = Math.cos(mamaye.yaw), s = Math.sin(mamaye.yaw);
    const u = (x - mamaye.x) * c - (z - mamaye.z) * s;
    const d = (x - mamaye.x) * s + (z - mamaye.z) * c;
    if (Math.abs(u - mamaye.door) < 1.036 && d > 0 && d < 3.366)
      return Math.max(terrain ?? -Infinity, mamaye.base + 0.24 - Math.max(0, d - 2.726) * 0.375);
  }
  const dx = x - lucien.x, dz = z - lucien.z;
  if (Math.abs(dx) > 31 || Math.abs(dz) > 23) return minnepoortSteps(x, z);
  const c = Math.cos(lucien.yaw), s = Math.sin(lucien.yaw);
  const u = dx * c - dz * s, d = dx * s + dz * c;
  const top = lucien.base + 0.67;
  // The mapped square is flat. Blend the raised threshold back into
  // its pavement along the three exposed edges of the concrete apron.
  if (d < -18.04) {
    const edge = Math.max(0, (-0.5 - u) / 4.36, (u - 14.55) / 4.26, (-d - 20.95) / 5.39);
    if (edge < 1) return Math.max(terrain ?? -Infinity, top - edge * 0.92);
    return;
  }
  if (u > lucien.left || d > 0.167) return;
  if (d < -4.028) {
    if (u < -7.11) return;
    return top - (-4.028 - d) * (0.887 / 14.012);
  }
  // Match the centre of each tread while smoothing the five risers.
  if (u >= -9.065) return top - Math.max(0, -7.315 - u) * (0.825 / 1.75);
}

// Smooth the eye line between the twelve 16 cm risers. The centre
// of each tread meets the same height as the Blender staircase.
export function minnepoortSteps(x: number, z: number) {
  const dx = x - minnepoort.x,
    dz = z - minnepoort.z;
  if (Math.abs(dx) > 16 || Math.abs(dz) > 16) return;
  const c = Math.cos(minnepoort.yaw),
    s = Math.sin(minnepoort.yaw);
  const t = dx * c - dz * s - minnepoort.right;
  if (t < 0 || t > 5.42 || Math.abs(dx * s + dz * c + minnepoort.door) > 2.766) return;
  return minnepoort.base + 2.16 - Math.max(0, t - 1.82) * (1.92 / 3.6);
}
