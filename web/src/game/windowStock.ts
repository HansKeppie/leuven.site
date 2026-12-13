import * as T from 'three';
import { modelFile } from './pedestrian.ts';
export type Stock = 'Albums' | 'Boeken' | 'Espresso' | 'Kleding' | 'Koffie' | 'Patisserie' | 'Pralines';
const displays = new Map<Stock, T.BufferGeometry>();
let loading: Promise<void> | undefined;
function loadStock() {
  if (!loading)
    loading = modelFile('Etalage')
      .then(({ scene }) => {
        scene.traverse((o) => {
          if (o instanceof T.Mesh) displays.set(o.name as Stock, o.geometry);
        });
      })
      .catch((err) => {
        loading = undefined;
        console.warn('Shop displays unavailable', err);
      });
  return loading;
}
export { loadStock, displays };
