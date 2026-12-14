import { hart, hartPoint } from '../../../shared/heiligHart.ts';
import { oval, sportkotFrame, sportkotPoint } from '../../../shared/sportkot.ts';
import { arena, arenaFrame, arenaPoint } from '../../../shared/roelants.ts';
import { Path } from '../../../web/src/game/routes.ts';

// Start halfway down the sprint straight, sampling the tangent arcs on
// either side of the tighter tip at the same offset from the inner kerb.
export function sportkotLap(offset: number) {
  const { shoulder, halfWidth, tip } = oval;
  const { straight, end, turn } = sportkotFrame;
  const quarter: [number, number][] = [[0, halfWidth + offset]];
  for (let i = 0; i <= 150; i++) {
    const t = (i * Math.PI) / 300;
    const r = (t < turn ? shoulder : tip) + offset;
    const x = t < turn ? straight : end;
    const y = t < turn ? halfWidth - shoulder : 0;
    quarter.push([x + r * Math.sin(t), y + r * Math.cos(t)]);
  }
  return mirrorLap(quarter, sportkotPoint);
}

export function arenaLap(offset: number) {
  return circularEnds(arenaFrame.straight, arena.radius + offset, arenaPoint);
}

export function hartLap(offset: number) {
  return circularEnds(hart.straight, hart.radius + offset, hartPoint);
}

function circularEnds(straight: number, r: number, point: typeof arenaPoint) {
  const quarter: [number, number][] = [[0, r]];
  for (let i = 0; i <= 150; i++) {
    const t = (i * Math.PI) / 300;
    quarter.push([straight + r * Math.sin(t), r * Math.cos(t)]);
  }
  return mirrorLap(quarter, point);
}

function mirrorLap(quarter: [number, number][], point: typeof sportkotPoint) {
  const half: [number, number][] = [
    ...quarter,
    ...quarter
      .slice(0, -1)
      .reverse()
      .map(([x, y]): [number, number] => [x, -y]),
  ];
  const points = [...half, ...half.slice(1).map(([x, y]): [number, number] => [-x, -y])];
  return new Path(
    points.map(([u, v]) => {
      const { x, z } = point(u, v);
      return [x, z];
    }),
  );
}
