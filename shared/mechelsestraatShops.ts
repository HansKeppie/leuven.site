export type Display = 'jewellery' | 'fashion' | 'shoes' | 'optics' | 'curios' | 'books' | 'toys' |
  'frames' | 'textiles' | 'home' | 'care' | 'hardware' | 'bakery' | 'cheese' | 'deli' |
  'fish' | 'patisserie' | 'wine' | 'beer' | 'bistro' | 'salon';

export interface MechelsestraatShop {
  address: string;
  name: string;
  x: number;
  z: number;
  width: number;
  bearing: number;
  display: Display;
  frame: string;
  accent: string;
  fascia?: string;
  jamb?: string;
  caseWall?: string;
  bayWidth?: number;
  style: 'stone' | 'timber' | 'modern' | 'arch' | 'awning';
  door?: 'left' | 'center' | 'right';
  sign?: 'glass' | 'fascia' | 'blade';
  source: string;
}
