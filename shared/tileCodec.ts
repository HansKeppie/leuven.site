import { clearStanGable } from './stanRoof.ts';
import { centreRoofs } from './korbeekHomes.ts';
import { ladeuzeRoof } from './ladeuzeRoof.ts';
import { alaboneurRoof } from './alaboneur.ts';
import { clearKiosk } from './hogeschoolplein.ts';
import { hogeschoolRoofs } from './hogeschoolRoofs.ts';
import { jacobShell } from './jacobsplein.ts';
import { diestRoofs } from './diestRow.ts';
import { crownRoofs } from './philipsBend.ts';
import { esplanadeRoofs } from './esplanade.ts';
import { westEndRoofs } from './hoegaard.ts';
import { philipsRoofs } from './philipsHomes.ts';
import { shopRoofs } from './oudebaanShops.ts';
import { neighbourhoodRoofs } from './neighbourhoodRoofs.ts';
import { oudebaanRoofs } from './oudebaanFronts.ts';
import { chapelShell } from './kapel.ts';
import { kouterShell } from './kouterstraat.ts';
import { indoorShell } from './indoor.ts';
import { hartShell } from './heiligHart.ts';
import { lowerMatShell } from './arenaField.ts';
import { standShell } from './arenaStand.ts';
import { gymnasiumPassage, campusShell } from './sportcampus.ts';
import { museumRoof } from './museumRoof.ts';
import { correctSurveyedRoofs } from './surveyedRoofs.ts';

/** Inverse of tools/bake/codec.py: byte planes -> zigzag deltas -> values. */
export type Sections = Record<string, any>;
const unI2 = (src: Uint8Array, o: number, n: number, c: number) => {
  const out = new Int16Array(n * c);
  for (let j = 0; j < c; j++) { const lo = o + j * 2 * n, hi = lo + n; let v = 0; for (let i = 0, k = j; i < n; i++, k += c) { const z = src[lo + i] | (src[hi + i] << 8); v = (v + ((z >>> 1) ^ -(z & 1))) | 0; out[k] = v; } }
  return out;
};
const unU1 = (src: Uint8Array, o: number, n: number, c: number) => { const out = new Uint8Array(n * c); for (let j = 0; j < c; j++) { let v = 0, p = o + j * n; for (let i = 0, k = j; i < n; i++, k += c) { v = (v + src[p++]) & 255; out[k] = v; } } return out; };
const unU2 = (src: Uint8Array, o: number, n: number) => { const out = new Uint16Array(n); let v = 0; for (let i = 0; i < n; i++) { const z = src[o + i] | (src[o + n + i] << 8); v = (v + ((z >>> 1) ^ -(z & 1))) & 65535; out[i] = v; } return out; };
const unU4 = (src: Uint8Array, o: number, n: number) => { const out = new Uint32Array(n); let v = 0; for (let i = 0; i < n; i++) { const z = (src[o + i] | (src[o + n + i] << 8) | (src[o + 2 * n + i] << 16) | (src[o + 3 * n + i] << 24)) >>> 0; v = (v + ((z >>> 1) ^ -(z & 1))) | 0; out[i] = v; } return out; };
export function decodeTile(buf: ArrayBuffer, surveyedRoofs = false): { head: any; s: Sections } {
  const dv = new DataView(buf); if (dv.getUint32(0) !== 0x4c425432) throw new Error('unknown tile format'); // "LBT2"
  const hl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), src = new Uint8Array(buf), o = 8 + hl, s: Sections = {};
  for (const [k, [off, n, t, c]] of Object.entries<any>(head.s)) s[k] = t === 'i2' ? unI2(src, o + off, n / c, c) : t === 'u1' ? unU1(src, o + off, n / c, c) : t === 'u2' ? unU2(src, o + off, n) : unU4(src, o + off, n);
  if (surveyedRoofs) correctSurveyedRoofs(s);
  if (surveyedRoofs && head.names?.includes('Sint-Jacobskerk')) jacobShell(s);
  if (surveyedRoofs && head.names?.includes('Residentie Waterview 14')) diestRoofs(s);
  if (surveyedRoofs && head.names?.includes('Voeding Karine')) { westEndRoofs(s); esplanadeRoofs(s,1500); }
  if (surveyedRoofs && head.names?.includes('Residentie Ilse')) { shopRoofs(s,2500,1500); philipsRoofs(s); esplanadeRoofs(s,2500); crownRoofs(s); }
  if (surveyedRoofs && head.names?.includes('De Spiegel')) neighbourhoodRoofs(s,3500,1500);
  if (surveyedRoofs && head.names?.includes('Best Beef')) neighbourhoodRoofs(s,4500,1500);
  if (surveyedRoofs && head.names?.includes('Best Beef')) centreRoofs(s,1500);
  if (surveyedRoofs && head.names?.includes('Containerpark Bierbeek')) centreRoofs(s,2500);
  if (surveyedRoofs && head.names?.includes('Oude Badzaal')) neighbourhoodRoofs(s,3500,2500);
  if (surveyedRoofs && head.names?.includes('Oude Badzaal')) {
    oudebaanRoofs(s,3500);
    shopRoofs(s,3500,2500);
  }
  if (surveyedRoofs && head.names?.includes('Containerpark Bierbeek')) oudebaanRoofs(s);
  if (surveyedRoofs && head.names?.includes('Sint-Pieterskerk')) { clearStanGable(s); clearKiosk(s); ladeuzeRoof(s); alaboneurRoof(s); hogeschoolRoofs(s); }
  if (surveyedRoofs && head.names?.includes('M-Museum')) museumRoof(s);
  if (surveyedRoofs && head.names?.includes('Daring Club Leuven Atletiek')) {
    standShell(s, 2500, -500);
    lowerMatShell(s);
  }
  if (surveyedRoofs && head.names?.includes('Sporthal (E)')) hartShell(s, 500, 2500);
  if (surveyedRoofs && head.names?.includes('Gymnasium - Zwembad')) {
    chapelShell(s, -500, 1500);
    indoorShell(s, -500, 1500);
    gymnasiumPassage(s);
    campusShell(s, -500, 1500);
  }
  if (surveyedRoofs && head.names?.includes('Bunker He7 antitankcentrum Herent (KW-linie)')) kouterShell(s, -2500, -2500);
  delete head.s; return { head, s };
}
export function decodeHeight(buf: ArrayBuffer, w: number, h: number): Int16Array {
  const src = new Uint8Array(buf); if (new DataView(buf).getUint32(0) !== 0x4c424832) return new Int16Array(buf); // "LBH2"
  const d = unI2(src, 4, w * h, 1); for (let r = 0; r < h; r++) { let v = 0; for (let i = r * w, e = i + w; i < e; i++) { v = (v + d[i]) | 0; d[i] = v; } } return d;
}
