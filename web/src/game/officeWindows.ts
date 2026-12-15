import * as T from 'three';
import { officeSpot, planeTrees, marketSpot } from '../../../shared/vismarkt.ts';
import { U } from '../engine/env.ts';

// A painted reflection of the square in the plane of the nearest tree row.
// Project the reflected ray into this strip so it slides over the real lobby,
// without a second city render or a separate texture for every pane.
function squareReflection() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 384;
  const g = canvas.getContext('2d')!;
  g.setTransform(19.2, 0, 0, -19.2, 576, canvas.height);
  let seed = 1963567;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  g.fillStyle = '#d1e3ee';
  g.fillRect(-30, 0, 80, 20);
  for (let x = -30; x < 50; x += 3.2) {
    const y = 4.1 + random() * 1.94;
    g.fillStyle = random() < 0.55 ? '#a69585' : '#c1bab0';
    g.fillRect(x, 0, 3.2, y);
    g.fillStyle = '#646d74';
    g.fillRect(x, y, 3.2, 0.472);
    g.fillStyle = '#596469';
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) g.fillRect(x + 0.26 + 1.08 * j, y - 1.21 - 1.49 * i, 0.51, 0.92);
  }
  g.fillStyle = '#585f62';
  g.fillRect(-30, 0, 80, 0.72);
  for (let x = -30; x < 50; x += 2.85) {
    if (random() < 0.3) continue;
    g.fillStyle = random() < 0.5 ? '#394146' : '#adafb1';
    g.fillRect(x, 0.28, 2.27, 0.81);
    g.fillRect(x + 0.39, 1.09, 1.46, 0.51);
    g.fillStyle = '#455461';
    g.fillRect(x + 0.46, 1.12, 1.3, 0.37);
  }
  function branch(x: number, y: number, angle: number, length: number, width: number) {
    const end = x + length * Math.sin(angle),
      top = y + length * Math.cos(angle);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 0.3 * (end - x), y + 0.57 * (top - y), end, top);
    g.lineWidth = width;
    g.strokeStyle = '#282f2b';
    g.stroke();
    if (width > 0.043) {
      for (const sign of [-1, 1])
        branch(end, top, angle + sign * (0.25 + 0.54 * random()), length * (0.62 + 0.2 * random()), width * 0.62);
    } else {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = random() > 0.5 ? '#4e5947' : '#394033';
        g.beginPath();
        g.ellipse(end + random() - 0.5, top + random() - 0.5, 0.13, 0.064, random() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  const wall = officeSpot(0, 0);
  for (const [u, d] of planeTrees) {
    if (d < 21) continue;
    const tree = marketSpot(u, d);
    const x = (tree.x - wall.x) * Math.cos(wall.yaw) - (tree.z - wall.z) * Math.sin(wall.yaw);
    branch(x, 0, random() * 0.16 - 0.08, 2.36, 0.553);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function officeWindows() {
  const wall = officeSpot(0, 0);
  const texture = squareReflection();
  const lower = panes(false),
    upper = panes(true);
  return {
    lower,
    upper,
    dispose() {
      lower.dispose();
      upper.dispose();
      texture.dispose();
    },
  };
  function panes(above: boolean) {
    const glass = new T.MeshStandardMaterial({
      roughness: 0.15,
      vertexColors: true,
      transparent: !above,
      depthWrite: above,
    });
    glass.customProgramCacheKey = () => (above ? 'office-upper' : 'office-glass');
    glass.onBeforeCompile = (shader) => {
      shader.uniforms.uMarket = { value: texture };
      shader.uniforms.uWall = { value: new T.Vector4(wall.x, wall.z, Math.cos(wall.yaw), Math.sin(wall.yaw)) };
      shader.uniforms.uLitWindows = U.uLamps;
      shader.fragmentShader =
        `
      uniform sampler2D uMarket;
      uniform vec4 uWall;
      uniform float uLitWindows;
    ` +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      vec3 ray = transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float facing = max(.13, dot(ray.xz, uWall.wz));
      vec3 hit = vStreetWorld + ray * (11.64 / facing);
      float along = dot(hit.xz - uWall.xy, vec2(uWall.z, -uWall.w));
      vec2 uv = vec2((along + 30.) / 80., (hit.y - 19.95) / 20.);
      // Each pane catches the tree line at a slightly different angle.
      float pane = floor(dot(vStreetWorld.xz-uWall.xy, vec2(uWall.z, -uWall.w)) / 1.18);
      uv.x += .002 * sin(pane * 14.11);
      vec3 square = texture2D(uMarket, uv).rgb;
      float grazing = pow(1. - clamp(facing, 0., 1.), 2.);
      vec3 reflection = square * (.21 + uSkyCol * .76) * (1. - .76 * uLitWindows);
      if (vStreetWorld.y > 24.1) {
        float occupied = step(.26, fract(sin(pane * 13.41) * 114.2));
        outgoingLight = .71 * outgoingLight + (.43 + .24 * grazing) * reflection;
        outgoingLight += uLitWindows * occupied * diffuseColor.rgb * vec3(3.41, 1.66, .72);
      } else {
        outgoingLight = .09 * outgoingLight + reflection;
        diffuseColor.a = mix(.32, .68, grazing) * (1. - .54 * uLitWindows);
      }
      #include <opaque_fragment>
    `,
        );
    };
    return glass;
  }
}
