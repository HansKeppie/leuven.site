import { domusPlan } from '../../../shared/domus.ts';

// Stand in the aisle on the side of the table you want to serve.
// Positive depth leads back towards the street door.
type Spot = { u: number; d: number };
export const settings = [
  { table: 2, side: -1, hint: 'Green print, second table on the left as you enter.' },
  { table: 1, side: 1, hint: 'Red print, first table on the right as you enter.' },
  { table: 4, side: 1, hint: 'Dark red print, third table on the left as you enter.' },
].map(({ table, side, hint }) => {
  const [x, d] = domusPlan.tables[table];
  return { table, x, d, side, plate: d + side * 0.294, hint };
});

export function byBar({ u, d }: Spot) {
  const [x, z, width] = domusPlan.bar;
  return d < z + 1.62 && Math.abs(u + domusPlan.door - x) < width / 2;
}

export function tableAt({ u, d }: Spot) {
  const x = u + domusPlan.door;
  return domusPlan.tables.findIndex(([a, b]) => Math.abs(a - x) < 1.56 && Math.abs(b - d) < 0.98);
}

export class TableService {
  served = 0;
  carrying = false;
  get setting() {
    return this.carrying ? settings[this.served] : undefined;
  }
  action(p: Spot) {
    if (this.carrying) return tableAt(p) < 0 ? 'Table card' : 'Lay the plate';
    if (byBar(p)) return this.served ? 'Next plate' : 'Set the tables';
    return this.served ? 'Back to the bar' : '';
  }
  collect(p: Spot) {
    if (!this.carrying && this.served < settings.length && byBar(p)) {
      this.carrying = true;
      return true;
    }
    return false;
  }
  place(p: Spot, side: number) {
    const target = this.setting;
    if (!target || tableAt(p) !== target.table) return 'table';
    if (side !== target.side) return 'seat';
    this.carrying = false;
    this.served++;
    return this.served === settings.length ? 'done' : 'placed';
  }
  reset() {
    this.served = 0;
    this.carrying = false;
  }
}
