import { DEPARTURE_FRESHNESS_MS, type Movements, type StationDeparture } from '../../../shared/streetTransit.ts';
import * as THREE from 'three';
import { streetModel } from './streetModel.ts';
import { stationClockHeight } from './leuvenLandmarks.ts';
import { U } from '../engine/env.ts';

const cream = '#d4c6a9',
  limestone = '#c4b8a3',
  bronze = '#886537',
  gold = '#c29847';
const iron = '#32393a',
  panes = '#303d40',
  oak = '#6f4935';

// Local +Z points out to the square. The same threshold and 18 × 10 m room
// are cut into the survey mesh and walking masks in bake/station.py.
export function stationHall() {
  const m = streetModel();
  // Batch the dial with the hall lamps. The dark hour and minute marks
  // stay on the unlit stone elevation, just in front of this face.
  m.paint(new THREE.CylinderGeometry(0.92, 0.92, 0.14, 40)
    .rotateX(Math.PI / 2).translate(0, stationClockHeight, 0.87), '#f2e7cb', 2);
  const trim = '#9b8869';
  // Inside face of the entrance, open in the middle.
  for (const sign of [-1, 1]) {
    m.box(sign * 5.42, 4.35, -1.05, 7.16, 10.1, 0.2, limestone);
    m.box(sign * 1.86, 2.01, -0.43, 0.14, 4.62, 1.59, oak);
    m.box(sign * 7.3, 2.55, -1.17, 2.98, 4.88, 0.18, oak);
    for (const dx of [-0.67, 0.67]) m.box(sign * 7.3 + dx, 2.8, -1.29, 1.19, 3.38, 0.08, panes);
    m.box(sign * 8.98, 4.51, -6, 0.22, 10.8, 10.15, limestone);
    m.box(sign * 8.79, 1, -6, 0.22, 2.8, 9.79, '#494942');
    for (let j = 0; j < 4; j++) {
      const z = -2.29 - j * 2.46;
      m.box(sign * 8.76, 4.45, z, 0.36, 5.03, 1.98, trim);
      m.box(sign * 8.54, 4.44, z, 0.13, 4.58, 1.64, j === 1 ? '#525144' : panes);
      m.box(sign * 8.46, 4.41, z, 0.18, 4.78, 0.09, bronze);
      m.box(sign * 8.45, 5.73, z, 0.18, 0.16, 1.76, bronze);
      m.box(sign * 8.58, 1.93, z, 0.73, 0.19, 2.22, oak);
    }
  }
  m.box(0, 7, -0.52, 4, 5.53, 1.27, cream);
  m.box(0, 4.62, -1.22, 3.82, 0.88, 0.13, oak);
  m.box(0, 4.56, -10.97, 18, 10.57, 0.22, limestone);
  m.box(0, 1.11, -10.78, 18, 3.02, 0.22, '#424843');
  for (let j = -2; j <= 2; j++) {
    const x = j * 3.37;
    m.box(x, 3.86, -10.68, 2.97, 6.84, 0.23, oak);
    for (const dx of [-0.62, 0.62]) m.box(x + dx, 3.89, -10.53, 1.09, 5.9, 0.14, panes);
    for (const y of [2.83, 4.91, 6.19]) m.box(x, y, -10.41, 2.61, 0.14, 0.16, oak);
    // Glazed doors to the platform concourse with polished pull bars.
    for (const side of [-1, 1]) {
      const handle = x + side * 0.201;
      m.rod([handle, 0.819, -10.254], [handle, 1.677, -10.254], 0.033, gold, 10);
      for (const y of [0.916, 1.58]) m.rod([handle, y, -10.47], [handle, y, -10.25], 0.024, bronze);
      for (const y of [0.51, 2.38]) m.box(x + 0.621 * side, y, -10.423, 1.127, 0.067, 0.088, bronze);
      for (let k = 0; k < 8; k++) m.box(x + side * (0.139 + 0.139 * k), 1.389, -10.451, 0.072, 0.077, 0.022, cream);
      m.box(x + side * 0.885, 2.62, -10.374, 0.63, 0.064, 0.053, '#eef4de');
      m.box(x + side * 1.152, 1.367, -10.433, 0.013, 1.902, 0.022, '#849b9f');
    }
    for (const z of [-1.25, -10.56]) {
      m.box(x, 7.78, z, 2.41, 1.05, 0.18, '#586363');
      for (const dx of [-0.76, 0, 0.76]) m.box(x + dx, 7.78, z, 0.095, 1.18, 0.37, cream);
    }
  }
  for (let i = 0; i <= 5; i++) {
    const x = (i - 2.5) * 3.37;
    for (const z of [-1.39, -10.42]) {
      m.box(x, 4.49, z, 0.46, 8.5, 0.47, cream);
      for (const y of [0.53, 1.13, 7.01, 8.32, 8.61]) m.box(x, y, z, 0.73, 0.23, 0.62, trim);
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * 4.27;
    m.box(x, 3.51, -1.24, 2.71, 5.71, 0.14, trim);
    m.box(x, 3.5, -1.36, 2.46, 5.42, 0.14, cream);
    m.paint(new THREE.TorusGeometry(0.79, 0.08, 6, 24).translate(x, 4.72, -1.47), trim);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      m.rod([x, 4.72, -1.48], [x + 0.63 * Math.sin(a), 4.72 + 0.63 * Math.cos(a), -1.48], 0.097, limestone);
    }
    m.box(x, 1.46, -1.51, 2.62, 1.44, 0.27, oak);
    m.box(x, 2.21, -1.59, 2.72, 0.13, 0.45, bronze);
  }
  m.box(0, 9.44, -6, 18.4, 0.44, 10.4, '#958165');
  for (const sign of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const r = 4.7 - i * 0.29;
      const c = i % 2 ? trim : cream;
      m.box(0, 8.56 + i * 0.18, -6 + sign * r, 2 * r + 8, 0.18, 0.32, c);
      m.box(sign * (r + 4), 8.56 + i * 0.18, -6, 0.32, 0.18, 2 * r, c);
    }
  // Twin brass chandeliers above the hall.
  for (const x of [-4.25, 4.25]) {
    m.disk(x, 9.1, -6, 1.08, 0.73, 0.3, cream, 16);
    m.disk(x, 8.29, -6, 0.052, 0.052, 1.72, iron);
    for (const y of [6.22, 6.56])
      m.paint(new THREE.TorusGeometry(1.13, 0.065, 6, 32).rotateX(Math.PI / 2).translate(x, y, -6), bronze);
    for (let j = 0; j < 12; j++) {
      const a = (Math.PI * j) / 6,
        px = x + 1.13 * Math.sin(a),
        z = -6 + 1.13 * Math.cos(a);
      if (j % 3 === 0) m.rod([x, 7.66, -6], [px, 6.45, z], 0.031, bronze);
      m.disk(px, 6.38, z, 0.038, 0.046, 0.54, bronze);
      m.paint(new THREE.SphereGeometry(0.147, 12, 8).translate(px, 6.11, z), '#fff4bd', 1);
    }
  }
  m.box(0, 4.95, -9.83, 6.28, 2.34, 0.28, iron);
  for (const x of [-2.64, 2.64]) m.disk(x, 7.51, -9.83, 0.052, 0.052, 3.04, iron);
  return m.finish();
}

export function hallLighting() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
  mat.customProgramCacheKey = () => 'station-hall';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.stationDusk = U.uLamps;
    shader.vertexShader =
      'attribute float finishKind; varying float finish;varying vec3 vHall;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
   #include <project_vertex>
   finish=finishKind;vHall=position;
   `,
      );
    shader.fragmentShader =
      'uniform float stationDusk; varying float finish;varying vec3 vHall;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     if (finish > 1.5) {
       float radius = length(vHall.xy - vec2(0., ${stationClockHeight}));
       float glow = 1.32 - .46 * smoothstep(.42, .92, radius);
       outgoingLight += diffuseColor.rgb * vec3(1., .86, .65) * stationDusk * glow;
     } else {
       vec3 toBulb=vec3(abs(vHall.x)-4.25,vHall.y-6.1,vHall.z+6.);
       float pool=1./(1.+dot(toBulb,toBulb)*.06);
       outgoingLight+=diffuseColor.rgb*vec3(1.,.839,.645)*(.25+.81*pool+3.1*finish);
     }
     #include <opaque_fragment>`,
      );
  };
  return mat;
}

const stationTime = new Intl.DateTimeFormat('nl-BE', {
  timeZone: 'Europe/Brussels', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function leuvenDepartures(feed: Movements | undefined, now: number, missed = false) {
  const rows: StationDeparture[] = [];
  const connected = feed && !missed && now - feed.at < DEPARTURE_FRESHNESS_MS;
  for (const row of feed?.station ?? []) {
    if (!row.estimated || (connected && row.updatedAt !== undefined && now - row.updatedAt < DEPARTURE_FRESHNESS_MS)) {
      if (row.time >= now) rows.push(row);
    } else if (row.scheduledTime !== undefined && row.scheduledTime >= now) {
      // Never relabel an expired prediction as the published time.
      rows.push({ ...row, time: row.scheduledTime, estimated: false });
    }
  }
  rows.sort((a, b) => a.time - b.time);
  const visible = rows.slice(0, 4);
  const updated = Math.max(...visible.map((row) => row.estimated ? row.updatedAt! : -Infinity));
  const source = feed?.sources.find((s) => s.startsWith('NMBS-SNCB')) ?? 'NMBS-SNCB';
  const status = Number.isFinite(updated)
    ? 'NMBS-SNCB · Laatste update ' + stationTime.format(updated)
    : 'Geen livegegevens · ' + source;
  return { rows: visible, status };
}

export function departureBoard() {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 420;
  const c = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(6.08, 2.15), new THREE.MeshBasicMaterial({ map: texture }));
  panel.name = 'Leuven · Vertrek';
  panel.position.set(0, 4.95, -9.68);
  // Both are children of the hall. Pin the hands to the outside of its pediment.
  const metal = new THREE.MeshStandardMaterial({ color: '#262e33' });
  function hand(name: string, length: number, width: number, depth: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, length, 0.056).translate(0, length * 0.37, 0), metal);
    mesh.name = name;
    mesh.position.set(0, stationClockHeight, depth);
    return mesh;
  }
  const short = hand('Station Leuven · hours', 0.61, 0.095, 1.044);
  const long = hand('Station Leuven · minutes', 0.81, 0.065, 1.111);
  let previous = '';
  function refresh(feed?: Movements, now = Date.now(), missed = false) {
    const { rows, status } = leuvenDepartures(feed, now, missed);
    const clock = stationTime.format(now);
    const [hours, minutes] = clock.split(':').map(Number);
    short.rotation.z = (-((hours % 12) + minutes / 60) * Math.PI) / 6;
    long.rotation.z = (-minutes * Math.PI) / 30;
    const key = clock + status + JSON.stringify(rows);
    const hasEstimates = rows.some((row) => row.estimated);
    if (previous === key) return hasEstimates;
    previous = key;
    panel.userData.departures = rows;
    panel.userData.status = status;
    c.fillStyle = '#0c2343';
    c.fillRect(0, 0, 1200, 420);
    c.fillStyle = '#1461ab';
    c.fillRect(0, 0, 1200, 82);
    c.fillStyle = '#fff';
    c.font = 'bold 47px Arial';
    c.fillText('Leuven', 25, 58);
    c.font = '41px Arial';
    c.fillText('Vertrek', 295, 57);
    c.fillText('Spoor', 865, 57);
    c.font = 'bold 42px Arial';
    c.fillText(clock, 1052, 57);
    for (let i = 0; i < 4; i++) {
      const y = 82 + i * 71;
      c.fillStyle = i % 2 ? '#102f55' : '#143a6a';
      c.fillRect(0, y, 1200, 69);
      const row = rows[i];
      if (!row) continue;
      c.fillStyle = row.estimated ? '#92f3ca' : '#ffdd88';
      c.font = 'bold 46px Arial';
      c.fillText(stationTime.format(row.time), 25, y + 52);
      c.fillStyle = '#d5efff';
      c.font = 'bold 34px Arial';
      c.fillText(row.line, 185, y + 48, 85);
      c.fillStyle = '#fff';
      c.font = '41px Arial';
      c.fillText(row.destination, 295, y + 51, 548);
      c.font = 'bold 45px Arial';
      c.fillText(row.platform, 910, y + 52, 62);
      c.fillStyle = '#b8d5ed';
      c.font = '26px Arial';
      c.fillText(row.estimated ? 'Verwacht' : 'Gepland', 1037, y + 46);
    }
    if (!rows.length) {
      c.fillStyle = '#fff';
      c.font = 'bold 47px Arial';
      c.fillText('Geen vertrektijden beschikbaar', 40, 195);
      c.font = '34px Arial';
      c.fillText('Uitgang  ·  Martelarenplein                                    Bussen  ·  De Lijn', 40, 301, 1110);
    }
    c.fillStyle = hasEstimates ? '#92f3ca' : '#ffdd88';
    c.font = 'bold 33px Arial';
    c.fillText(status, 25, 404, 1150);
    texture.needsUpdate = true;
    return hasEstimates;
  }
  refresh();
  return Object.assign(panel, {
    refresh,
    hands: [short, long],
    dispose() {
      short.geometry.dispose();
      long.geometry.dispose();
      metal.dispose();
      panel.geometry.dispose();
      texture.dispose();
      panel.material.dispose();
    },
  });
}

// Glazed barrel vaults of the platform shed behind the historic pavilions.
export function trainShed() {
  const m = streetModel();
  for (const side of [-1, 1]) {
    const cx = side * 20;
    // Dark glass screens close the gap between the low wings and the arches.
    m.box(cx, 7.59, -17.98, 25.9, 3.08, 0.18, panes);
    m.paint(new THREE.CircleGeometry(1, 32, 0, Math.PI).scale(13, 5.6, 1).translate(cx, 9, -17.97), '#35474d');
    for (let j = -8; j <= 8; j++) {
      const dx = j * 1.5;
      const h = 3 + 5.6 * Math.sqrt(1 - (dx / 13) ** 2);
      m.box(cx + dx, 6 + h / 2, -17.85, 0.105, h, 0.16, iron);
    }
    for (const y of [7.6, 9.1, 10.6]) m.box(cx, y, -17.84, 24.7, 0.125, 0.17, iron);
    const step = Math.PI / 16;
    for (let i = 0; i < 16; i++) {
      const a = i * step;
      const x = cx + Math.cos(a) * 13,
        y = 9 + Math.sin(a) * 5.6;
      const x1 = cx + Math.cos(a + step) * 13,
        y1 = 9 + Math.sin(a + step) * 5.6;
      m.paint(
        new THREE.BoxGeometry(Math.hypot(x1 - x, y1 - y), 0.18, 13)
          .rotateZ(Math.atan2(y1 - y, x1 - x))
          .translate((x + x1) / 2, (y + y1) / 2, -24.4),
        '#627579',
      );
      for (const d of [0, 1.09]) m.rod([x, y - d, -17.8], [x1, y1 - d, -17.8], 0.098, iron);
      m.rod([x, y, -17.8], [x1, y1 - 1.09, -17.8], 0.065, limestone);
      m.rod([x, y, -17.8], [x, y - 1.09, -17.8], 0.08, iron);
      m.rod([x, y, -17.8], [x, y, -31], 0.115, iron);
    }
  }
  return m.finish();
}

// The triangular plinth follows the six surveyed corners, including the
// short bevels. Its long faces look towards the station and the two hotels.
export function martelarenmonument() {
  const m = streetModel();
  const chalk = '#d8d1c1',
    grey = '#a8a398';
  const corners = [
    [2.16, -9.23],
    [-10.26, 1.92],
    [-10.03, 2.63],
    [7.17, 7.17],
    [7.78, 6.57],
    [3.06, -9],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [x, z] = corners[i],
      [ex, ez] = corners[(i + 1) % corners.length];
    const length = Math.hypot(ex - x, ez - z),
      yaw = -Math.atan2(ez - z, ex - x);
    const panel = (u: number, y: number, inset: number, w: number, h: number, depth: number, colour: string) => {
      m.paint(
        new THREE.BoxGeometry(w, h, depth)
          .translate(u, y, inset)
          .rotateY(yaw)
          .translate((x + ex) / 2, 0, (z + ez) / 2),
        colour,
      );
    };
    panel(0, 1, 0, length + 0.1, 3.34, 0.27, limestone);
    for (const y of [0.14, 0.45, 2.45, 2.72]) panel(0, y, 0, length + 0.25, 0.17, 0.51, chalk);
    if (length < 2) continue;
    for (let j = -19; j <= 19; j++) panel(j * 0.404, 2.58, 0.24, 0.18, 0.24, 0.15, grey);
    for (let j = -7; j <= 7; j++) {
      const u = j * 1.02;
      panel(u, 1.36, 0.14, 0.83, 1.61, 0.14, grey);
      for (let k = 0; k < 8; k++) panel(u, 0.81 + k * 0.146, 0.224, 0.59, 0.035, 0.032, limestone);
    }
  }
  for (const [y, r, h] of [
    [2.67, 3.87, 0.32],
    [3, 3.61, 0.39],
    [4.67, 3.28, 3.18],
    [6.36, 3.39, 0.31],
    [6.77, 2.19, 0.57],
  ])
    m.disk(0, y, 0, r, r + 0.09, h, chalk, 12);
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9,
      x = 3.26 * Math.sin(a),
      z = 3.26 * Math.cos(a);
    m.disk(x, 4.39, z, 0.32, 0.51, 2.27, i % 2 ? limestone : chalk, 7);
    m.paint(new THREE.SphereGeometry(0.31, 8, 6).scale(1, 1.28, 1).translate(x, 5.79, z), chalk);
  }
  m.disk(0, 14.66, 0, 1.19, 1.31, 15.64, chalk, 6);
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * Math.PI) / 3;
    for (let j = 0; j < 7; j++) {
      const y = 8.19 + j * 1.94;
      m.paint(new THREE.BoxGeometry(0.37, 1.06, 0.14).translate(0, y, 1.11 - j * 0.012).rotateY(a), '#5a554a');
    }
    const x = Math.sin(a),
      z = Math.cos(a);
    m.disk(x * 1.17, 20.74, z * 1.17, 0.235, 0.29, 1.9, gold, 8);
    m.paint(new THREE.SphereGeometry(0.22, 8, 6).translate(1.17 * x, 21.93, 1.17 * z), gold);
  }
  m.disk(0, 22.56, 0, 0.89, 1.24, 0.54, chalk, 6);
  return m.finish();
}

// De Lijn's brick block on Martelarenplein. Deep metal baffles between
// windows shade the offices above the continuous ground-floor glazing.
export function busOffice() {
  const m = streetModel(),
    brick = '#b45336',
    black = '#303b40',
    glass = '#476172',
    metal = '#8d9394';
  m.box(0, 5.22, -0.18, 29.24, 11.42, 0.84, brick);
  m.box(0, 10.94, -6.7, 29.24, 0.32, 13.4, black);
  for (const side of [-1, 1]) {
    m.box(side * 14.46, 7.2, -6.7, 0.32, 7.42, 13.6, brick);
    for (const y of [5.66, 8.52]) {
      m.box(side * 14.63, y, -6.83, 0.08, 1.52, 10.69, black);
      for (let j = 0; j < 10; j++) m.box(side * 14.7, y, -2.14 - j * 1.04, 0.086, 1.31, 0.943, glass);
    }
    const slope = new THREE.BoxGeometry(29.76, 0.18, 7.82)
      .rotateX(side * 0.437)
      .translate(0, 12.61, -6.7 + side * 3.48);
    m.paint(slope, side > 0 ? '#69717a' : '#505c63');
    for (let i = 0; i < 16; i++) m.box(side * 14.59, 11.12 + i * 0.192, -6.7, 0.12, 0.204, 13.7 - i * 0.858, black);
  }
  for (let i = 0; i < 15; i++) {
    const x = (i - 7) * 1.913;
    for (const y of [5.859, 8.91]) {
      m.box(x, y, 0.294, 1.419, 1.91, 0.145, black);
      for (const s of [-1, 1]) m.box(x + s * 0.323, y, 0.371, 0.594, 1.748, 0.048, i % 4 === 0 ? '#577382' : glass);
      m.box(x, y + 0.488, 0.404, 1.392, 0.083, 0.061, metal);
      m.box(x, y - 0.978, 0.467, 1.48, 0.064, 0.451, black);
    }
    m.box(x, 1.714, 0.273, 1.915, 3.719, 0.14, black);
    for (const s of [-1, 1])
      m.box(x + s * 0.457, 1.73, 0.356, 0.838, 3.383, 0.057, i % 3 === 0 ? '#3a5059' : '#33424d');
    m.box(x, 2.788, 0.409, 1.903, 0.083, 0.095, metal);
    m.box(x, 3.717, 0.481, 1.914, 0.254, 0.78, '#89796d');
    if (i % 2 === 0) m.disk(x - 0.941, 1.711, 0.5, 0.136, 0.136, 4.05, '#b3b0a7', 12);
    for (const s of [-1, 1]) m.box(x + s * 0.718, 7.309, 0.671, 0.048, 6.661, 0.806, black);
  }
  m.box(0, 10.679, 0.547, 29.664, 0.155, 1.247, '#a4a69e');
  // Standing seams on the slate roof and the metal edge of the canopy.
  for (let k = -13; k <= 13; k++) {
    m.rod([k * 1.081, 14.31, -6.7], [k * 1.081, 11.02, 0.31], 0.034, '#838e93', 6);
  }
  m.box(0, 14.266, -6.7, 29.78, 0.11, 0.221, '#81878c');
  for (let i = 0; i < 15; i++) {
    const x = (i - 7) * 1.913;
    m.box(x, 3.54, 0.881, 1.893, 0.07, 0.111, '#d7c6a9');
    for (let j = 0; j < 2; j++) m.box(x - 0.4 + j * 0.8, 1.474, 0.416, 0.192, 0.03, 0.021, '#b8beb9');
  }
  for (const y of [4.23, 7.231, 10.19]) m.box(0, y, 0.689, 28.583, 0.082, 0.062, black);
  return m.finish();
}
