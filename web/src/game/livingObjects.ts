import * as T from 'three';
import { propMaterial, propModel, finish as F } from './livingFinish.ts';
import { receiveStreetSun } from './streetLighting.ts';
export function activityModel(kind: string) {
  const m = propModel(),
    { rod, box, disk, paint } = m;
  const coal = '#31363a',
    brown = '#805d41',
    yellow = '#e4a734';
  function oval(x: number, y: number, z: number, w: number, h: number, d: number, c: string) {
    paint(new T.SphereGeometry(1, 12, 8).scale(w, h, d).translate(x, y, z), c);
  }
  switch (kind) {
    case 'case':
      box(0, 0.084, 0, 1.26, 0.15, 0.46, coal);
      box(0, 0.16, 0, 1.19, 0.022, 0.414, '#692d38', F.cloth);
      for (const x of [-0.47, 0.47]) {
        box(x, 0.093, 0.233, 0.061, 0.071, 0.016, '#b89356', F.chrome);
        box(x, 0.093, 0.243, 0.023, 0.041, 0.013, coal);
      }
      for (let j = 0; j < 12; j++) box(0.411 - 0.029 * j, 0.31, 0, 0.003, 0.006, 0.078, '#c6b398', F.chrome);
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++)
          disk(0.471 + i * 0.04, 0.29, side * 0.057, 0.011, 0.011, 0.062, '#e1cda8', 8, F.chrome);
      paint(new T.BoxGeometry(1.26, 0.43, 0.042).rotateX(-0.32).translate(0, 0.35, -0.28), coal);
      for (const x of [-0.38, -0.16]) disk(x, 0.24, 0, 0.16, 0.17, 0.13, '#c27b39');
      disk(-0.17, 0.31, 0, 0.052, 0.052, 0.01, coal);
      box(0.193, 0.28, 0, 0.64, 0.055, 0.079, brown, F.wood);
      box(0.51, 0.28, 0, 0.135, 0.06, 0.105, '#b67e47');
      for (const z of [-0.025, 0, 0.025]) rod([-0.37, 0.32, z], [0.56, 0.32, z], 0.003, '#e1cda8');
      break;
    case 'fries':
      paint(new T.CylinderGeometry(0.132, 0.024, 0.32, 6).rotateZ(1.31).translate(0, 0.093, 0), '#e7d6ac');
      for (let i = 0; i < 16; i++)
        paint(
          new T.BoxGeometry(0.145, 0.022, 0.021)
            .rotateY(i * 1.3)
            .translate(-0.21 - 0.25 * Math.sin(i) ** 2, 0.023, 0.24 * Math.cos(i * 7)),
          yellow,
        );
      break;
    case 'cat':
      box(0, 0, 0.13, 0.86, 0.06, 0.32, '#998777');
      box(0, 0.42, 0.02, 0.78, 0.81, 0.062, '#28313b');
      oval(0, 0.177, 0.153, 0.127, 0.164, 0.099, coal);
      oval(0, 0.287, 0.205, 0.082, 0.122, 0.061, '#e4d7bf');
      oval(0, 0.394, 0.174, 0.113, 0.096, 0.097, coal);
      for (const side of [-1, 1]) {
        disk(side * 0.07, 0.477, 0.17, 0.004, 0.049, 0.119, coal, 4);
        disk(side * 0.07, 0.476, 0.188, 0.002, 0.033, 0.081, '#a56d62', 4);
        oval(side * 0.045, 0.412, 0.261, 0.017, 0.013, 0.008, '#dbca6c');
        oval(side * 0.045, 0.412, 0.268, 0.004, 0.012, 0.003, '#121518');
        oval(side * 0.021, 0.375, 0.264, 0.026, 0.021, 0.014, '#dfd5c6');
        oval(side * 0.061, 0.157, 0.222, 0.031, 0.118, 0.035, coal);
        oval(side * 0.061, 0.055, 0.235, 0.034, 0.027, 0.049, '#e4d7bf');
        for (let i = -1; i <= 1; i++)
          rod([side * 0.03, 0.372, 0.274], [side * 0.14, 0.364 + i * 0.022, 0.293], 0.0013, '#ccc7bb', 3);
      }
      oval(0, 0.387, 0.278, 0.012, 0.008, 0.006, '#b97d6e');
      paint(
        new T.TubeGeometry(
          new T.CatmullRomCurve3([
            new T.Vector3(0.08, 0.08, 0.17),
            new T.Vector3(0.25, 0.06, 0.192),
            new T.Vector3(0.33, 0.125, 0.203),
            new T.Vector3(0.301, 0.208, 0.22),
          ]),
          18,
          0.023,
          7,
        ),
        coal,
      );
      oval(0.301, 0.208, 0.22, 0.023, 0.023, 0.023, coal);
      break;
    case 'line':
      for (const s of [-1, 1]) rod([s * 1.48, 0.21, 0], [0, 0.05, 0.13], 0.013, coal);
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.49,
          y = 0.05 + 0.055 * Math.abs(i);
        box(
          x,
          y - 0.33,
          0.13 - 0.04 * Math.abs(i),
          0.411,
          0.68,
          0.032,
          ['#d7c5a1', '#708594', '#975347'][(i + 2) % 3],
          F.cloth,
        );
        for (const s of [-1, 1]) box(x + s * 0.15, y, 0.13 - 0.04 * Math.abs(i), 0.025, 0.091, 0.052, brown, F.wood);
      }
      break;
    case 'trolley':
      for (const s of [-1, 1]) {
        rod([-0.44, 0.16, s * 0.24], [0.43, 0.16, s * 0.24], 0.021, coal);
        rod([-0.44, 1, s * 0.24], [-0.27, 0.16, s * 0.24], 0.023, coal);
        for (const x of [-0.34, 0.34])
          paint(new T.CylinderGeometry(0.081, 0.081, 0.05, 9).rotateX(Math.PI / 2).translate(x, 0.086, s * 0.24), coal);
        for (let i = 0; i < 5; i++) box(0.04, 0.44 + i * 0.11, s * 0.24, 0.89, 0.018, 0.018, '#adb5b7');
        for (let i = 0; i < 10; i++) box(-0.4 + i * 0.098, 0.66, s * 0.24, 0.016, 0.45, 0.016, '#adb5b7');
      }
      box(-0.44, 1, 0, 0.07, 0.07, 0.59, '#ce4535');
      box(0.04, 0.44, 0, 0.89, 0.02, 0.48, coal);
      for (let i = 0; i < 5; i++) box(0.48, 0.44 + i * 0.11, 0, 0.018, 0.018, 0.49, '#adb5b7');
      break;
    case 'garland':
    case 'bulbs':
      for (let i = -6; i <= 6; i++) {
        const y = 0.006 * i * i;
        if (kind === 'bulbs') disk(i * 0.215, y - 0.048, 0, 0.034, 0.044, 0.08, i % 4 ? '#ffe9a2' : '#ff8549', 6);
        else if (i !== 6) rod([i * 0.215, y, 0], [(i + 1) * 0.215, 0.006 * (i + 1) ** 2, 0], 0.014, coal);
      }
      break;
    case 'window':
      box(0, 0, 0, 0.93, 0.68, 0.073, '#283139');
      for (let i = -2; i <= 2; i++)
        disk(i * 0.167, -0.09, 0.088, 0.012, 0.099, 0.29 + 0.047 * Math.abs(i), '#ffffff', 6);
      box(0, -0.335, 0.07, 1, 0.065, 0.25, brown, F.wood);
      break;
    case 'stall':
      for (const s of [-1, 1]) {
        for (const z of [-0.56, 0.56]) box(1.16 * s, 1.07, z, 0.064, 2.14, 0.064, brown, F.wood);
        rod([1.16 * s, 2.1, -0.82], [1.16 * s, 2.1, 0.82], 0.026, coal);
        rod([-1.31, 2.08, 0.82 * s], [1.31, 2.08, 0.82 * s], 0.021, coal);
        for (const z of [-0.56, 0.56]) {
          rod([1.16 * s, 1.71, z], [0.79 * s, 2.1, z], 0.024, brown);
          rod([1.16 * s, 2.09, z], [1.16 * s, 2.375, 0], 0.027, coal);
          rod([-1.16, 2.1, z], [1.16, 2.1, z], 0.023, coal);
        }
        // Each stripe sags between seams, with a matching scallop at the eave.
        for (let i = -6; i <= 6; i++) {
          const x = i * 0.206,
            color = i % 2 ? '#963e31' : '#dbc89b';
          const panel = new T.BoxGeometry(0.206, 0.031, 0.917, 6, 1, 6);
          const edge = new T.BoxGeometry(0.206, 0.171, 0.033, 6, 1, 1);
          for (const piece of [panel, edge]) {
            const p = piece.getAttribute('position');
            for (let j = 0; j < p.count; j++) {
              const curve = 1 - (p.getX(j) / 0.103) ** 2;
              const drop = piece === edge ? (p.getY(j) < 0 ? 0.056 : 0) : 0.027 * (1 - (p.getZ(j) / 0.459) ** 2);
              p.setY(j, p.getY(j) - drop * curve);
            }
            piece.computeVertexNormals();
          }
          paint(panel.rotateX(0.34 * s).translate(x, 2.24, 0.43 * s), color, F.cloth);
          paint(edge.translate(x, 2.006, 0.852 * s), color, F.cloth);
          if (i % 2) rod([x, 2.052, 0.83 * s], [x, 2.052, 0.875 * s], 0.014, '#ba9651', 8);
        }
      }
      rod([-1.33, 2.375, 0], [1.33, 2.375, 0], 0.018, coal);
      break;
    case 'crate':
      box(0, 0.044, 0, 0.62, 0.074, 0.42, brown, F.wood);
      for (const s of [-1, 1]) {
        box(s * 0.292, 0.135, 0, 0.04, 0.22, 0.42, '#967049', F.wood);
        for (const y of [0.086, 0.207])
          for (const x of [-0.29, 0.29]) rod([x, y, 0.21 * s], [x, y, 0.224 * s], 0.006, coal);
        box(0.312 * s, 0.188, 0, 0.006, 0.032, 0.141, coal);
        for (let i = 0; i < 2; i++) box(0, 0.086 + 0.121 * i, 0.205 * s, 0.62, 0.072, 0.026, '#ae8054', F.wood);
      }
      break;
    case 'cup':
      disk(0, 0.068, 0, 0.052, 0.041, 0.134, '#c45b49');
      disk(0, 0.14, 0, 0.056, 0.056, 0.016, '#ede7d7');
      break;
    case 'bird':
      oval(0, 0, 0, 0.082, 0.084, 0.144, '#9398a4');
      oval(0, 0.026, -0.074, 0.067, 0.078, 0.073, '#4e646c');
      for (let j = -2; j <= 2; j++) oval(0.019 * j, 0.018, 0.157, 0.015, 0.013, 0.081, coal);
      break;
    case 'pigeon head':
      oval(0, -0.036, 0, 0.057, 0.068, 0.064, '#395e58');
      oval(0, 0.009, -0.021, 0.051, 0.052, 0.051, '#4c5860');
      for (const side of [-1, 1]) {
        oval(0.046 * side, 0.016, -0.038, 0.008, 0.01, 0.009, '#d89845');
        oval(0.052 * side, 0.016, -0.041, 0.005, 0.006, 0.006, '#28202a');
      }
      paint(
        new T.ConeGeometry(0.017, 0.062, 9).scale(1, 1, 0.71).rotateX(-1.75).translate(0, 0.002, -0.081),
        '#4d4448',
      );
      oval(0, 0.012, -0.067, 0.014, 0.009, 0.014, '#dfdad4');
      break;
    case 'pigeon foot':
      for (let j = -1; j <= 1; j++) rod([0, 0.008, 0], [j * 0.018, 0.004, -0.034], 0.004, '#bc594b');
      rod([0, 0.008, 0], [0, 0.004, 0.021], 0.004, '#bc594b');
      rod([0, 0.008, 0], [0, 0.089, 0.009], 0.008, '#a85c46');
      break;
    case 'wing':
      // Both wings pivot at the shoulder. The inner coverts overlap the
      // shafts of the longer flight feathers and two dark bars.
      oval(0.081, 0, 0.012, 0.109, 0.024, 0.094, '#838894');
      for (let i = 0; i < 8; i++) {
        const span = 0.137 - 0.0015 * (i - 2) ** 2;
        paint(
          new T.SphereGeometry(1, 9, 6)
            .scale(span, 0.011, 0.021)
            .rotateY(-0.08 * i)
            .translate(0.176 - 0.009 * i, 0, -0.045 + i * 0.018),
          i % 2 ? '#434957' : '#515768',
        );
      }
      for (const j of [0, 1]) oval(0.082 + j * 0.039, 0, 0.014, 0.012, 0.025, 0.085, '#414857');
      break;
    default:
      throw Error('Unknown activity ' + kind);
  }
  return m.finish();
}
export function objectBatches(scene: T.Scene, compact: boolean) {
  const batches = new Map<string, T.InstancedMesh>();
  const material = propMaterial();
  const glow = new T.MeshBasicMaterial({ vertexColors: true });
  const obj = new T.Object3D(),
    color = new T.Color();
  function draw(
    kind: string,
    x: number,
    y: number,
    z: number,
    yaw: number,
    shade = '#ffffff',
    pitch = 0,
    roll = 0,
    scale = 1,
  ) {
    let batch = batches.get(kind);
    if (!batch) {
      batch = new T.InstancedMesh(activityModel(kind), kind === 'bulbs' ? glow : material, compact ? 96 : 220);
      batch.name = 'Leuven activity ' + kind;
      batch.count = 0;
      if (kind !== 'bulbs') receiveStreetSun(batch, true);
      scene.add(batch);
      batches.set(kind, batch);
    }
    if (batch.count === batch.instanceMatrix.count) return;
    obj.position.set(x, y, z);
    obj.rotation.set(pitch, yaw, roll, 'YXZ');
    obj.scale.setScalar(scale);
    obj.updateMatrix();
    batch.setMatrixAt(batch.count, obj.matrix);
    batch.setColorAt(batch.count++, color.set(shade));
  }
  return {
    draw,
    begin() {
      for (const b of batches.values()) b.count = 0;
    },
    end() {
      for (const b of batches.values()) {
        b.visible = !!b.count;
        if (!b.visible) continue;
        b.instanceMatrix.needsUpdate = true;
        b.instanceColor!.needsUpdate = true;
        b.computeBoundingSphere();
      }
    },
    dispose() {
      for (const b of batches.values()) {
        scene.remove(b);
        b.geometry.dispose();
        b.dispose();
      }
      material.dispose();
      glow.dispose();
    },
  };
}
