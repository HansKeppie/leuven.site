import * as T from 'three';
import { kouter } from '../../../shared/kouterstraat.ts';
import { streetModel } from './streetModel.ts';

// Kouterstraat 31 and 33, Herent, from street photographs taken between
// September and November 2026. Mixed red facing brick, black aluminium
// frames with roller-shutter boxes, red-brown pantiles and a black eaves
// band. Number 33 carries the front solar array.
const brick = '#c27b5d',
  frame = '#2a2b2e',
  shutter = '#25262a',
  door = '#34373b',
  sill = '#3b3c3f',
  tile = '#a3492f',
  ridgeTile = '#7e3a29',
  fascia = '#232427',
  zinc = '#5f6366',
  panel = '#1d2633',
  cell = '#263449';

export function kouterPair() {
  const shell = streetModel(),
    glass = streetModel();
  const { box, rod } = shell;
  const { south, north, main, rear, extension, eaves, ridge } = kouter;
  const width = north - south,
    mid = (north + south) / 2;
  const half = main / 2,
    rise = ridge - eaves,
    pitch = Math.atan2(rise, half);

  // Walls. The front face is at d = 0 and the block sits on a short
  // dark course so it meets sloping gravel without a gap.
  box(mid, eaves / 2 - 0.15, -0.15, width, eaves + 0.3, 0.3, brick, 1);
  box(mid, eaves / 2 - 0.15, -main + 0.15, width, eaves + 0.3, 0.3, brick, 1);
  for (const u of [south + 0.15, north - 0.15]) box(u, eaves / 2 - 0.15, -main / 2, 0.3, eaves + 0.3, main, brick, 1);
  box(mid, -0.12, 0.005, width + 0.01, 0.3, 0.02, '#4f4b47');
  // The joint between the two halves.
  box(0, eaves / 2, 0.006, 0.035, eaves, 0.02, '#8f8478');

  // Brick gables up to the ridge, on both ends.
  const gable = new T.Shape([new T.Vector2(0.15, eaves), new T.Vector2(-half, ridge), new T.Vector2(-main + 0.15, eaves)]);
  for (const u of [south, north - 0.3]) {
    const g = new T.ExtrudeGeometry(gable, { depth: 0.3, bevelEnabled: false });
    g.rotateY(-Math.PI / 2).translate(u + 0.3, 0, 0);
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    shell.paint(g, brick, 1);
  }

  // Single-storey rear extension with a flat roof and a dark coping.
  const back = (extension + north) / 2,
    span = north - extension,
    deep = rear - main;
  box(back, 1.5, -main - deep / 2, span, 3.3, deep, brick, 1);
  box(back, 3.2, -main - deep / 2 + 0.02, span + 0.08, 0.14, deep + 0.08, fascia);

  // Roof slopes with a small eaves overhang and courses of pantiles.
  const over = 0.4;
  const length = Math.hypot(half, rise) + over / Math.cos(pitch);
  function slope(front: boolean) {
    const sign = front ? 1 : -1;
    const along = (z: number) => (front ? z : -main - z);
    const ez = along(over),
      ey = eaves - over * Math.tan(pitch);
    const cz = (ez + along(-half)) / 2,
      cy = (ey + ridge) / 2;
    shell.paint(
      new T.BoxGeometry(width + 0.3, 0.2, length).rotateX(sign * pitch).translate(mid, cy + 0.1 / Math.cos(pitch), cz),
      tile,
    );
    // Horizontal tile courses every 0.34 m up the slope.
    for (let k = 0.2; k < length - 0.2; k += 0.34) {
      const f = k / length;
      const z = ez + (along(-half) - ez) * f,
        y = ey + (ridge - ey) * f;
      shell.paint(
        new T.BoxGeometry(width + 0.3, 0.03, 0.05).rotateX(sign * pitch).translate(mid, y + 0.215 / Math.cos(pitch), z),
        '#7d3826',
      );
    }
    // Fascia and gutter along the eaves.
    box(mid, eaves - 0.12, front ? 0.22 : -main - 0.22, width + 0.3, 0.32, 0.44, fascia);
    rod([south - 0.1, eaves - 0.12, front ? 0.5 : -main - 0.5], [north + 0.1, eaves - 0.12, front ? 0.5 : -main - 0.5], 0.07, fascia, 10);
  }
  slope(true);
  slope(false);
  box(mid, ridge + 0.17, -half, width + 0.32, 0.2, 0.36, ridgeTile);
  // Black verge trims on both gables.
  for (const u of [south - 0.13, north + 0.13])
    for (const front of [true, false]) {
      const sign = front ? 1 : -1;
      shell.paint(
        new T.BoxGeometry(0.06, 0.3, length)
          .rotateX(sign * pitch)
          .translate(u, (eaves - over * Math.tan(pitch) + ridge) / 2 + 0.12, front ? (over - half) / 2 : (-main - over - half) / 2),
        fascia,
      );
    }

  // A point on the front roof slope, f = 0 at the eaves and 1 at the ridge.
  function onRoof(u: number, f: number, lift: number, w: number, l: number, color: string, onGlass = false, back = false) {
    const z = back ? -main + half * f : -half * f,
      y = eaves + rise * f + 0.22 / Math.cos(pitch) + lift;
    (onGlass ? glass : shell).paint(new T.BoxGeometry(w, 0.04, l).rotateX(back ? -pitch : pitch).translate(u, y, z), color);
  }
  // Roof windows: two on each half.
  for (const u of [-5.2, -2.3, 2.2, 5.3]) {
    const f = u < 0 ? 0.3 : 0.42;
    onRoof(u, f, 0.02, 0.9, 1.3, frame);
    onRoof(u, f, 0.05, 0.74, 1.12, '#46647a', true);
  }
  // Solar arrays: number 33's on the street side, both halves at the rear.
  function solar(u0: number, count: number, rows: number[], back = false) {
    for (let i = 0; i < count; i++)
      for (const f of rows) {
        const u = u0 + i * 1.14;
        onRoof(u, f, 0.06, 1.1, 1.66, '#8d9296', false, back);
        onRoof(u, f, 0.09, 1.06, 1.6, panel, false, back);
        for (let k = 1; k < 3; k++) onRoof(u - 0.53 + k * 0.353, f, 0.1, 0.012, 1.58, cell, false, back);
      }
  }
  solar(-6.75, 5, [0.58, 0.8]);
  solar(-7.0, 6, [0.36, 0.58, 0.8], true);
  solar(0.9, 4, [0.58, 0.8], true);
  for (const [u, f] of [[-4.4, 0.16], [5.6, 0.3]]) {
    onRoof(u, f, 0.02, 0.9, 1.3, frame, false, true);
    onRoof(u, f, 0.05, 0.74, 1.12, '#46647a', true, true);
  }

  // Black frames with flush glass. Each frame has a shutter box on top.
  function windowAt(u: number, sillY: number, w: number, h: number, lights: number, closed = false) {
    const y = sillY + h / 2;
    box(u, y, 0.012, w + 0.12, h + 0.12, 0.03, '#2f2a27');
    box(u, sillY - 0.04, 0.06, w + 0.14, 0.05, 0.14, sill);
    box(u, sillY + h + 0.11, 0.035, w + 0.04, 0.2, 0.07, shutter);
    for (const k of [-1, 1]) {
      box(u + k * (w / 2 - 0.035), y, 0.05, 0.07, h, 0.07, frame);
      box(u, y + k * (h / 2 - 0.035), 0.05, w, 0.07, 0.07, frame);
    }
    if (closed) {
      box(u, y, 0.045, w - 0.07, h - 0.07, 0.03, shutter);
      for (let k = 0.06; k < h - 0.08; k += 0.07) box(u, sillY + 0.04 + k, 0.062, w - 0.08, 0.01, 0.012, '#34353a');
      return;
    }
    const pane = (w - 0.07) / lights;
    for (let i = 0; i < lights; i++) {
      const x = u - w / 2 + 0.035 + pane * (i + 0.5);
      glass.box(x, y, 0.035, pane - 0.04, h - 0.1, 0.012, i % 2 ? '#3a5466' : '#3d5869');
      if (i) box(x - pane / 2, y, 0.05, 0.06, h, 0.07, frame);
    }
  }
  // Ground floor: the two garages meet at the party wall. 33 has a
  // glazed entrance unit on the left; 31 a wide window behind a shutter.
  for (const k of [-1, 1]) {
    const u = 1.7 * k;
    box(u, 1.2, 0.03, 2.72, 2.48, 0.06, frame);
    box(u, 1.18, 0.045, 2.56, 2.36, 0.06, door);
    for (let y = 0.5; y < 2.3; y += 0.5) box(u, y, 0.08, 2.54, 0.025, 0.012, '#26292c');
    box(u, 2.48, 0.05, 2.8, 0.1, 0.1, sill);
  }
  // 33's front door is on the side, so this tall unit is a window.
  windowAt(-5.3, 0.06, 1.6, 2.5, 2);
  windowAt(5.4, 0.06, 2.3, 2.45, 2, true);
  // First floor: two broad windows per house.
  for (const u of [-5.45, -1.7, 1.7, 5.45]) windowAt(u, 3.95, Math.abs(u) > 3 ? 2.6 : 2.5, 1.42, 2);
  // Downpipes at both outer corners of the front.
  for (const u of [south + 0.25, north - 0.25]) {
    rod([u, 0.05, 0.12], [u, eaves - 0.3, 0.12], 0.045, zinc, 8);
    rod([u, eaves - 0.3, 0.12], [u, eaves - 0.14, 0.46], 0.045, zinc, 8);
  }

  // Narrow upright windows on both gables, read from the corner view.
  function sideWindow(u: number, d: number, sillY: number, h: number) {
    const out = u < 0 ? -1 : 1;
    const y = sillY + h / 2;
    box(u + out * 0.01, y, d, 0.03, h + 0.1, 0.66, '#2f2a27');
    box(u + out * 0.045, y, d, 0.06, h, 0.6, frame);
    glass.box(u + out * 0.08, y, d, 0.012, h - 0.1, 0.48, '#3d5869');
    box(u + out * 0.06, sillY - 0.04, d, 0.12, 0.05, 0.66, sill);
  }
  for (const u of [south, north]) {
    sideWindow(u, -1.7, 0.6, 1.9);
    sideWindow(u, -1.7, 3.6, 1.6);
    sideWindow(u, -8.6, 3.6, 1.6);
    sideWindow(u, -half, eaves + 0.6, 1.4);
  }

  // The rear. First-floor windows are narrow and
  // upright, three to each house, above the single-storey extension.
  function rearWindow(u: number, sillY: number, w: number, h: number, face: number, lights = 1) {
    const y = sillY + h / 2;
    box(u, y, face - 0.012, w + 0.12, h + 0.12, 0.03, '#2f2a27');
    box(u, sillY - 0.04, face - 0.06, w + 0.14, 0.05, 0.14, sill);
    for (const k of [-1, 1]) {
      box(u + k * (w / 2 - 0.035), y, face - 0.05, 0.07, h, 0.07, frame);
      box(u, y + k * (h / 2 - 0.035), face - 0.05, w, 0.07, 0.07, frame);
    }
    const pane = (w - 0.07) / lights;
    for (let i = 0; i < lights; i++) {
      const x = u - w / 2 + 0.035 + pane * (i + 0.5);
      glass.box(x, y, face - 0.035, pane - 0.04, h - 0.1, 0.012, i % 2 ? '#3a5466' : '#3d5869');
      if (i) box(x - pane / 2, y, face - 0.05, 0.06, h, 0.07, frame);
    }
  }
  for (const u of [-5.9, -4.1, -2.4, 1.6, 3.0, 4.4]) rearWindow(u, 3.95, 0.8, 1.35, -main);
  // Glazing in the extension: 33 has a wide sliding door and a
  // window, 31 a glazed wall and a window.
  for (const [u, w, sillY, h, lights] of [
    [-4.7, 4.2, 0.12, 2.6, 3],
    [-1.2, 1.9, 0.9, 1.8, 2],
    [5.3, 3.2, 0.12, 2.6, 2],
    [2.5, 2.0, 0.9, 1.8, 2],
  ])
    rearWindow(u, sillY, w, h, -rear, lights);

  // Hedges between the houses, behind the rear wall: yew on the south
  // side of 33 and beech between 33 and 31.
  function hedge(u0: number, u1: number, d0: number, d1: number, h: number, color: string) {
    box((u0 + u1) / 2, h / 2 + 0.1, (d0 + d1) / 2, Math.abs(u1 - u0), h, Math.abs(d0 - d1), color);
    box((u0 + u1) / 2, h + 0.08, (d0 + d1) / 2, Math.abs(u1 - u0) - 0.12, 0.12, Math.abs(d0 - d1) - 0.12, color);
  }
  hedge(-11, -10.3, -rear, -38.9, 2.0, '#2f4a2a');
  hedge(-0.5, 0.05, -19.2, -38.25, 1.6, '#4f5f2e');

  // The house number beside 33's garage.
  return { body: shell.finish(), glass: glass.finish(), bell: -3.35 };
}

export function kouterHomes() {
  return [{ ...kouterPair(), number: 33, plate: '33', base: kouter.base, x: kouter.x, z: kouter.z, angle: kouter.yaw }];
}
