import { rectorEdges } from '../../../shared/rector.ts';

// Carry the same edge across the terrain, the road and the overlapping
// pedestrian polygons. The platform and the bus doors share metre units.
export const rectorPaint = `
vec2 rectorSection(float x){
  ${rectorEdges
    .slice(1)
    .map(([v, n, s], i) => {
      const [u, a, b] = rectorEdges[i];
      const f = (v: number) => v.toFixed(3);
      return `if(x<=${f(v)}) return mix(vec2(${f(a)},${f(b)}),vec2(${f(n)},${f(s)}),(x-${f(u)})/${f(v - u)});`;
    })
    .join('\n')}
  return vec2(0.);
}
`;
