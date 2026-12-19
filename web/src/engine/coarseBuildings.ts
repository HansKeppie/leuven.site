import { indoorShell } from '../../../shared/indoor.ts';
import { campusShell } from '../../../shared/sportcampus.ts';
import { clearKiosk } from '../../../shared/hogeschoolplein.ts';
import { centreRoofs } from '../../../shared/korbeekHomes.ts';
import { ladeuzeRoof } from '../../../shared/ladeuzeRoof.ts';
import { alaboneurRoof } from '../../../shared/alaboneur.ts';
import { hogeschoolRoofs } from '../../../shared/hogeschoolRoofs.ts';
import { jacobShell } from '../../../shared/jacobsplein.ts';
import { diestRoofs } from '../../../shared/diestRow.ts';
import { crownRoofs } from '../../../shared/philipsBend.ts';
import { esplanadeRoofs } from '../../../shared/esplanade.ts';
import { westEndRoofs } from '../../../shared/hoegaard.ts';
import { philipsRoofs } from '../../../shared/philipsHomes.ts';
import { shopRoofs } from '../../../shared/oudebaanShops.ts';
import { neighbourhoodRoofs } from '../../../shared/neighbourhoodRoofs.ts';
import { oudebaanRoofs } from '../../../shared/oudebaanFronts.ts';
import { chapelShell } from '../../../shared/kapel.ts';
import { kouterShell } from '../../../shared/kouterstraat.ts';
import { hartShell } from '../../../shared/heiligHart.ts';
import { lowerMatShell } from '../../../shared/arenaField.ts';
import { standShell } from '../../../shared/arenaStand.ts';
import type { Sections } from './codec.ts';

export interface CoarseTile {
  kind: 'm' | 'l';
  tx: number;
  ty: number;
  cx: number;
  cz: number;
}

// Replace faces before sorting the final index buffer into street blocks.
export function fitCoarseBuildings(s: Sections, t: CoarseTile) {
  if (t.ty === 0 && ((t.kind === 'l' && t.tx === 0) || (t.kind === 'm' && t.tx === 2))) {
    standShell(s, t.cx, t.cz);
    if (t.kind === 'm') lowerMatShell(s);
  }
  if (t.tx === 0 && ((t.kind === 'l' && t.ty === -1) || (t.kind === 'm' && t.ty === -3))) {
    hartShell(s, t.cx, t.cz);
  }
  if (t.tx === -1 && ((t.kind === 'l' && t.ty === -1) || (t.kind === 'm' && t.ty === -2))) {
    if (t.kind === 'm') chapelShell(s, t.cx, t.cz);
    indoorShell(s, t.cx, t.cz);
    campusShell(s, t.cx, t.cz);
  }
  if (t.kind === 'm' && t.tx === 0 && t.ty === -1) {
    clearKiosk(s);
    ladeuzeRoof(s);
    alaboneurRoof(s);
    hogeschoolRoofs(s);
  }
  if (t.ty === 0) {
    if (t.tx === -1) jacobShell(s, t.cx, t.cz);
    if (t.tx === 0 && t.kind === 'm') diestRoofs(s);
  }
  if (t.kind === 'm' && t.tx === -3 && t.ty === 2) kouterShell(s, t.cx, t.cz);
  if (t.kind === 'm' && t.tx === 1 && t.ty === -2) { westEndRoofs(s); esplanadeRoofs(s,1500); }
  if (t.kind === 'm' && t.tx === 2 && t.ty === -2) { shopRoofs(s, t.cx, t.cz); philipsRoofs(s); esplanadeRoofs(s,2500); crownRoofs(s); }
  if (t.kind === 'm' && (t.tx === 3 || t.tx === 4)) {
    if (t.tx === 4 && (t.ty === -2 || t.ty === -3)) centreRoofs(s, t.cz);
    if (t.ty === -3) oudebaanRoofs(s, t.cx);
    if (t.tx === 3 && t.ty === -3) shopRoofs(s, t.cx, t.cz);
    if (t.ty === -2 || t.ty === -3) neighbourhoodRoofs(s, t.cx, t.cz);
  }
}
