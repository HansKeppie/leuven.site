import type { MechelsestraatShop } from './mechelsestraatShops.ts';

export type MechelsestraatFront = [
  x: number, z: number, width: number, bearing: number,
  wall: 'brick' | 'lime' | 'brickStone', shop: 'timber' | 'glass' | 'arch' | 'canvas' | 'beausi',
  color: string, sign?: string,
];

export interface MechelsestraatLayout {
  shops?: MechelsestraatShop[];
  fronts: MechelsestraatFront[];
  channel: [number, number][];
  replacedLampPoles: [number, number][];
  furniture: [x: number, z: number, bearing: number, kind: 'table' | 'display'][];
  lanterns: [[number, number], [number, number]][];
}
