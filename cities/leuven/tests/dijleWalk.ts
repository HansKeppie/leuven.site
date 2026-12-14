import { campusPoint } from '../../../shared/sportcampus.ts';
import { stadiumPoint, forecourt } from '../../../shared/denDreef.ts';
import type { Point } from '../../../shared/game.ts';

// Keep the same line through the three crossings in the browser and grid checks.
const bridge = (v: number) => campusPoint(-0.06 - (v + 7.25) * 0.164, v);
const stops: (Point | [number, number])[] = [
  [-617.21, 1220.47],
  campusPoint(-1, 133),
  campusPoint(-1, 90),
  campusPoint(-1, 66),
  campusPoint(-1, 22),
  bridge(-6),
  bridge(-29),
  [-490.6, 1101.6],
  [-481.6, 1097.3],
  [-471.4, 1101.1],
  [-475.1, 1115.7],
  [-478.9, 1121.17],
  [-477.375, 1123.19],
  [-456.31, 1137.68],
  [-437, 1151],
  [-429.4, 1177.9],
  [-434.98, 1193],
  [-448.5, 1189],
  [-465, 1187.5],
  [-492.9, 1198],
  [-509.6, 1215.5],
  [-516.1, 1231.7],
  [-525.3, 1243],
  [-524.3, 1254.9],
  ...[
    [-57, 66],
    [-36, 66.4],
    [-28, 68],
    [-22.8, 73.75],
    [-21.8, 77],
    [-17.5, 81.7],
    [-8.5, 83],
  ].map(([u, d]) => stadiumPoint(u, d)),
  forecourt,
];
export const dijleWalk = stops.map((p): [number, number] => (Array.isArray(p) ? p : [p.x, p.z]));
