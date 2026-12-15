import { entrance, passage, square, type Section } from '../../../shared/benedenplein.ts';

// Cut the two existing terrain layers at exactly the same edges as the
// ramps. The independent street deck stays above the plaza.
function walls(points: readonly Section[]) {
  return points
    .slice(1)
    .map(([b, n, s], i) => {
      const [a, l, r] = points[i];
      return `if(p.x<=${b}.){vec2 edges=mix(vec2(${l},${r}),vec2(${n},${s}),(p.x-(${a}.))/${b - a}.);
 return p.y>=edges.x && p.y<=edges.y;}`;
    })
    .join('\n');
}
const s = Math.sin(entrance.yaw),
  c = Math.cos(entrance.yaw);
export const stationCut = `
bool lowerSquare(vec2 xz){
 if(xz.x<1028.||xz.x>1241.||xz.y< -310.||xz.y> -220.)return false;
 vec2 p=mat2(${c},${s},-${s},${c})*(xz-vec2(${entrance.x},${entrance.z}));
 if(p.x< -115.)return false;
 ${walls(passage)}
 ${walls(square)}
 return false;
}
`;
